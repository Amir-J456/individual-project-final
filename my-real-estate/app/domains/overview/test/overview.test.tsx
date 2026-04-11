import { supabase } from '@/app/lib/supabase'
import { render, screen, waitFor } from '@testing-library/react'
import { Overview } from '../overview'

jest.mock('@/app/lib/supabase', () => ({
    supabase: {
        auth: { getUser: jest.fn() },
        from: jest.fn(),
    },
}))

jest.mock('next/navigation', () => ({
    useRouter: () => ({ push: jest.fn() }),
    usePathname: () => '/',
}))

const mockGetUser = jest.mocked(supabase.auth.getUser)
const mockFrom = supabase.from as jest.Mock

function makeChain(chainResolved: unknown, maybeSingleResolved?: unknown) {
    const chain = Object.assign(Promise.resolve(chainResolved), {
        select: jest.fn(),
        eq: jest.fn(),
        maybeSingle: jest.fn().mockResolvedValue(maybeSingleResolved ?? chainResolved),
    }) as unknown as Promise<unknown> & Record<string, jest.Mock>
    chain.select.mockReturnValue(chain)
    chain.eq.mockReturnValue(chain)
    return chain
}

const mockUser = { id: 'user-1', email: 'john@example.com' }
const mockProperty = {
    address: '10 Downing Street',
    postcode: 'SW1A 2AA',
    property_type: 'Flat',
    bedrooms: 2,
}

beforeEach(() => {
    jest.clearAllMocks()
    mockGetUser.mockResolvedValue({ data: { user: mockUser } } as never)
})

describe('Overview', () => {
    it('shows welcome message with username from email', async () => {
        mockFrom.mockImplementation((table: string) => {
            if (table === 'user_property') return makeChain(null, { data: mockProperty })
            if (table === 'property_docs') return makeChain({ count: 0 })
            return makeChain(null, { data: null })
        })
        render(<Overview />)
        await waitFor(() => {
            expect(screen.getByText(/Welcome back, john/)).toBeInTheDocument()
        })
    })

    it('shows No Property Registered when no property data', async () => {
        mockFrom.mockImplementation(() => makeChain({ data: null, count: 0 }, { data: null }))
        render(<Overview />)
        await waitFor(() => {
            expect(screen.getByText('No Property Registered')).toBeInTheDocument()
        })
    })

    it('shows property address and postcode when property exists', async () => {
        mockFrom.mockImplementation((table: string) => {
            if (table === 'user_property') return makeChain(null, { data: mockProperty })
            if (table === 'property_docs') return makeChain({ count: 0 })
            return makeChain(null, { data: null })
        })
        render(<Overview />)
        await waitFor(() => {
            expect(screen.getByText('10 Downing Street')).toBeInTheDocument()
            expect(screen.getByText('SW1A 2AA')).toBeInTheDocument()
        })
    })

    it('shows document count in stats', async () => {
        mockFrom.mockImplementation((table: string) => {
            if (table === 'user_property') return makeChain(null, { data: mockProperty })
            if (table === 'property_docs') return makeChain({ count: 5 })
            return makeChain(null, { data: null })
        })
        render(<Overview />)
        await waitFor(() => {
            expect(screen.getByText('5 stored')).toBeInTheDocument()
        })
    })
})
