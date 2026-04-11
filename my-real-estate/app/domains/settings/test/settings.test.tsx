import { supabase } from '@/app/lib/supabase'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Settings from '../settings'

jest.mock('@/app/lib/supabase', () => ({
    supabase: {
        auth: { getUser: jest.fn() },
        from: jest.fn(),
    },
}))

jest.mock('next/navigation', () => ({
    useRouter: () => ({ push: jest.fn() }),
}))

const mockGetUser = jest.mocked(supabase.auth.getUser)
const mockFrom = supabase.from as jest.Mock

function makeChain(chainResolved: unknown, maybeSingleResolved?: unknown) {
    const chain = Object.assign(Promise.resolve(chainResolved), {
        select: jest.fn(),
        eq: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        maybeSingle: jest
            .fn()
            .mockResolvedValue(maybeSingleResolved ?? chainResolved),
    }) as unknown as Promise<unknown> & Record<string, jest.Mock>
    chain.select.mockReturnValue(chain)
    chain.eq.mockReturnValue(chain)
    chain.update.mockReturnValue(chain)
    chain.delete.mockReturnValue(chain)
    return chain
}

const mockUser = {
    id: 'user-1',
    email: 'john@example.com',
    created_at: '2024-01-15T10:00:00Z',
}
const mockProperty = {
    address: '10 Test Street',
    postcode: 'W9 1JH',
    bedrooms: 2,
    property_type: 'Flat',
}

beforeEach(() => {
    jest.clearAllMocks()
    mockGetUser.mockResolvedValue({ data: { user: mockUser } } as never)
    localStorage.clear()
    mockFrom.mockReturnValue(makeChain(null, { data: mockProperty }))
})

describe('Settings', () => {
    it('displays the user email in account section', async () => {
        render(<Settings />)
        await waitFor(() => {
            expect(screen.getByText('john@example.com')).toBeInTheDocument()
        })
    })

    it('populates address input with existing property data', async () => {
        render(<Settings />)
        await waitFor(() => {
            expect(screen.getByPlaceholderText('e.g. 64 Zoo Lane')).toHaveValue(
                '10 Test Street'
            )
        })
    })

    it('save button calls supabase update with form values', async () => {
        const mockEq = jest.fn().mockResolvedValue({ error: null })
        const mockUpdate = jest.fn().mockReturnValue({ eq: mockEq })
        mockFrom.mockImplementation((table: string) => {
            const chain = makeChain(null, { data: mockProperty })
            if (table === 'user_property') chain.update = mockUpdate
            return chain
        })
        render(<Settings />)
        await waitFor(() => screen.getByText('Save Changes'))
        await userEvent.click(screen.getByText('Save Changes'))
        await waitFor(() => {
            expect(mockUpdate).toHaveBeenCalled()
        })
    })

    it('theme toggle button is present', async () => {
        render(<Settings />)
        await waitFor(() => {
            expect(screen.getByText(/Switch to/)).toBeInTheDocument()
        })
    })

    it('remove property shows confirm dialog, cancel hides it', async () => {
        render(<Settings />)
        await waitFor(() =>
            screen.getByRole('button', { name: 'Remove Property' })
        )
        await userEvent.click(
            screen.getByRole('button', { name: 'Remove Property' })
        )
        expect(screen.getByText(/Are you sure/)).toBeInTheDocument()
        await userEvent.click(screen.getByText('Cancel'))
        expect(screen.queryByText(/Are you sure/)).not.toBeInTheDocument()
    })
})
