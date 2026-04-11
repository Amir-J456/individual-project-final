import { supabase } from '@/app/lib/supabase'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Documents from '../documents'

jest.mock('@/app/lib/supabase', () => ({
    supabase: {
        auth: { getUser: jest.fn() },
        from: jest.fn(),
        storage: { from: jest.fn() },
    },
}))

const mockGetUser = jest.mocked(supabase.auth.getUser)
const mockFrom = supabase.from as jest.Mock
const mockStorageFrom = (supabase.storage as unknown as { from: jest.Mock })
    .from

function makeChain(chainResolved: unknown) {
    const chain = Object.assign(Promise.resolve(chainResolved), {
        select: jest.fn(),
        eq: jest.fn(),
        order: jest.fn(),
        delete: jest.fn(),
        insert: jest.fn().mockResolvedValue({ error: null }),
    }) as unknown as Promise<unknown> & Record<string, jest.Mock>
    chain.select.mockReturnValue(chain)
    chain.eq.mockReturnValue(chain)
    chain.order.mockReturnValue(chain)
    chain.delete.mockReturnValue(chain)
    return chain
}

const mockUser = { id: 'user-1', email: 'test@example.com' }
const mockDocs = [
    {
        pd_id: 1,
        name: 'contract.pdf',
        tag: 'Legal',
        size: 102400,
        uploaded_at: '2025-01-15T10:00:00Z',
        file_path: 'user-1/contract.pdf',
    },
    {
        pd_id: 2,
        name: 'survey.pdf',
        tag: 'Survey',
        size: 204800,
        uploaded_at: '2025-01-10T10:00:00Z',
        file_path: 'user-1/survey.pdf',
    },
]

beforeEach(() => {
    jest.clearAllMocks()
    mockGetUser.mockResolvedValue({ data: { user: mockUser } } as never)
    mockStorageFrom.mockReturnValue({
        upload: jest.fn().mockResolvedValue({ error: null }),
        remove: jest.fn().mockResolvedValue({ error: null }),
        createSignedUrl: jest
            .fn()
            .mockResolvedValue({
                data: { signedUrl: 'http://test' },
                error: null,
            }),
    })
})

describe('Documents', () => {
    it('shows empty state when no documents uploaded', async () => {
        mockFrom.mockReturnValue(makeChain({ data: [] }))
        render(<Documents />)
        await waitFor(() => {
            expect(screen.getByText(/No documents yet/)).toBeInTheDocument()
        })
    })

    it('renders document names when documents exist', async () => {
        mockFrom.mockReturnValue(makeChain({ data: mockDocs }))
        render(<Documents />)
        await waitFor(() => {
            expect(screen.getByText('contract.pdf')).toBeInTheDocument()
            expect(screen.getByText('survey.pdf')).toBeInTheDocument()
        })
    })

    it('shows total document count in stats', async () => {
        mockFrom.mockReturnValue(makeChain({ data: mockDocs }))
        render(<Documents />)
        await waitFor(() => {
            expect(screen.getByText('2')).toBeInTheDocument()
        })
    })

    it('search term filters visible documents', async () => {
        mockFrom.mockReturnValue(makeChain({ data: mockDocs }))
        render(<Documents />)
        await waitFor(() => screen.getByText('contract.pdf'))
        await userEvent.type(screen.getByPlaceholderText('search...'), 'survey')
        expect(screen.queryByText('contract.pdf')).not.toBeInTheDocument()
        expect(screen.getByText('survey.pdf')).toBeInTheDocument()
    })
})
