import { supabase } from '@/app/lib/supabase'
import { render, screen, waitFor } from '@testing-library/react'
import { Valuation } from '../valuation'

jest.mock('@/app/lib/supabase', () => ({
    supabase: {
        auth: { getUser: jest.fn() },
        from: jest.fn(),
    },
}))

jest.mock('@/app/api/market/constants', () => ({
    getMarketTrend: jest.fn().mockReturnValue(0.05),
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

const mockUser = { id: 'user-1', email: 'test@example.com' }
const mockProperty = { address: '10 Test Street', postcode: 'W9 1JH', property_type: 'Flat', bedrooms: 2 }
const mockTransactions = [
    { pricePaid: 300000, transactionDate: '2024-01-01' },
    { pricePaid: 400000, transactionDate: '2024-06-01' },
]

const mockFetch = (transactions = mockTransactions) => {
    global.fetch = jest.fn().mockImplementation((url: string) =>
        String(url).includes('/api/valuation')
            ? Promise.resolve({ json: () => Promise.resolve({ data: transactions }) })
            : Promise.resolve({ json: () => Promise.resolve({ data: { hpIndex: { result: { primaryTopic: {} } } } }) })
    ) as jest.Mock
}

beforeEach(() => {
    jest.clearAllMocks()
    mockGetUser.mockResolvedValue({ data: { user: mockUser } } as never)
})

describe('Valuation', () => {
    it('shows error when no property information found', async () => {
        mockFrom.mockReturnValue(makeChain(null, { data: null }))
        render(<Valuation />)
        await waitFor(() => {
            expect(screen.getByText(/No property information found/)).toBeInTheDocument()
        })
    })

    it('does not render valuation breakdown when no transactions returned', async () => {
        mockFrom.mockImplementation((table: string) => {
            if (table === 'user_property') return makeChain(null, { data: mockProperty })
            return makeChain(null, { data: null })
        })
        mockFetch([])
        render(<Valuation />)
        await waitFor(() => screen.getByText('10 Test Street'))
        expect(screen.queryByText('Estimated Market Value')).not.toBeInTheDocument()
    })

    it('renders breakdown with condition adjustment and correct estimated value', async () => {
        mockFrom.mockImplementation((table: string) => {
            if (table === 'user_property') return makeChain(null, { data: mockProperty })
            return makeChain(null, { data: { ratings: { adjustmentPercent: 0.05 } } })
        })
        mockFetch()
        render(<Valuation />)
        // base 350000, marketTrend 0.05 (mocked), conditionAdj 0.05 → 350000 * 1.10 = 385000
        await waitFor(() => {
            expect(screen.getByText(/Condition Adjustment/)).toBeInTheDocument()
            expect(screen.getAllByText('£385,000')[0]).toBeInTheDocument()
        })
    })

    it('renders property address and estimated value when data available', async () => {
        mockFrom.mockImplementation((table: string) => {
            if (table === 'user_property') return makeChain(null, { data: mockProperty })
            return makeChain(null, { data: { ratings: { adjustmentPercent: 0.05 } } })
        })
        mockFetch()
        render(<Valuation />)
        await waitFor(() => {
            expect(screen.getByText('10 Test Street')).toBeInTheDocument()
            expect(screen.getByText('Estimated Market Value')).toBeInTheDocument()
        })
    })
})
