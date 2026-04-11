import { supabase } from '@/app/lib/supabase'
import { render, screen, waitFor } from '@testing-library/react'
import SideBarNav from '../sideBarNav'

jest.mock('@/app/lib/supabase', () => ({
    supabase: {
        auth: {
            getUser: jest.fn(),
            signOut: jest.fn().mockResolvedValue({}),
        },
        from: jest.fn(),
    },
}))

jest.mock('next/navigation', () => ({
    usePathname: () => '/overview',
}))

const mockGetUser = jest.mocked(supabase.auth.getUser)
const mockFrom = supabase.from as jest.Mock

function makeChain(chainResolved: unknown, maybeSingleResolved?: unknown) {
    const chain = Object.assign(Promise.resolve(chainResolved), {
        select: jest.fn(),
        eq: jest.fn(),
        maybeSingle: jest
            .fn()
            .mockResolvedValue(maybeSingleResolved ?? chainResolved),
    }) as unknown as Promise<unknown> & Record<string, jest.Mock>
    chain.select.mockReturnValue(chain)
    chain.eq.mockReturnValue(chain)
    return chain
}

const mockUser = {
    id: 'user-1',
    email: 'john@example.com',
    created_at: '2024-01-15T10:00:00Z',
}

beforeEach(() => {
    jest.clearAllMocks()
    mockGetUser.mockResolvedValue({ data: { user: mockUser } } as never)
    mockFrom.mockImplementation(() => makeChain({ count: 0 }, { data: null }))
})

describe('SideBarNav', () => {
    it('renders the HomePal logo', () => {
        render(<SideBarNav />)
        expect(screen.getByText('HomePal')).toBeInTheDocument()
    })

    it('shows username derived from email', async () => {
        render(<SideBarNav />)
        await waitFor(() => {
            expect(screen.getByText('john')).toBeInTheDocument()
        })
    })

    it('renders Settings navigation link', () => {
        render(<SideBarNav />)
        expect(screen.getByText('Settings')).toBeInTheDocument()
    })

    it('shows document count in quick stats', async () => {
        mockFrom.mockImplementation((table: string) => {
            if (table === 'property_docs') return makeChain({ count: 4 })
            return makeChain({ count: 0 }, { data: null })
        })
        render(<SideBarNav />)
        await waitFor(() => {
            expect(screen.getByText('4')).toBeInTheDocument()
        })
    })
})
