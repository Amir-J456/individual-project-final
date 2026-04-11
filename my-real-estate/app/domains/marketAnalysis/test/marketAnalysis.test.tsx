import { supabase } from '@/app/lib/supabase'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MarketAnalysisInsights from '../marketAnalysis'

jest.mock('recharts', () => ({
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
        <div>{children}</div>
    ),
    LineChart: ({ children }: { children: React.ReactNode }) => (
        <div>{children}</div>
    ),
    BarChart: ({ children }: { children: React.ReactNode }) => (
        <div>{children}</div>
    ),
    Line: () => null,
    Bar: () => null,
    XAxis: () => null,
    YAxis: () => null,
    CartesianGrid: () => null,
    Tooltip: () => null,
}))

jest.mock('@/app/api/market/constants', () => ({
    getMarketTrend: jest.fn().mockReturnValue(0.05),
}))

jest.mock('@/app/lib/supabase', () => ({
    supabase: {
        auth: { getUser: jest.fn() },
        from: jest.fn(),
    },
}))

const mockGetUser = jest.mocked(supabase.auth.getUser)
const mockFrom = supabase.from as jest.Mock

function makeChain(chainResolved: unknown, maybeSingleResolved?: unknown) {
    const chain = Object.assign(Promise.resolve(chainResolved), {
        select: jest.fn(),
        eq: jest.fn(),
        delete: jest.fn(),
        maybeSingle: jest
            .fn()
            .mockResolvedValue(maybeSingleResolved ?? chainResolved),
    }) as unknown as Promise<unknown> & Record<string, jest.Mock>
    chain.select.mockReturnValue(chain)
    chain.eq.mockReturnValue(chain)
    chain.delete.mockReturnValue(chain)
    return chain
}

const mockUser = { id: 'user-1', email: 'test@example.com' }
const mockTransaction = {
    pricePaid: 350000,
    transactionDate: '2024-01-01',
    propertyType: { prefLabel: 'Flat' },
}

beforeEach(() => {
    jest.clearAllMocks()
    mockGetUser.mockResolvedValue({ data: { user: mockUser } } as never)
    global.fetch = jest.fn().mockImplementation((url: string) => {
        if (String(url).includes('/api/valuation')) {
            return Promise.resolve({
                json: () => Promise.resolve({ data: [mockTransaction] }),
            })
        }
        return Promise.resolve({
            json: () =>
                Promise.resolve({
                    data: { hpIndex: { result: { primaryTopic: {} } } },
                }),
        })
    }) as jest.Mock
})

describe('MarketAnalysisInsights', () => {
    it('always renders the Market Analysis heading', () => {
        mockFrom.mockReturnValue(makeChain(null, { data: null }))
        render(<MarketAnalysisInsights />)
        expect(screen.getByText('Market Analysis')).toBeInTheDocument()
    })

    it('shows postcode area insights after data loads', async () => {
        mockFrom.mockImplementation((table: string) => {
            if (table === 'user_property') {
                return makeChain(null, {
                    data: { postcode: 'W9 1JH', property_type: 'Flat' },
                })
            }
            return makeChain(null, { data: null })
        })
        render(<MarketAnalysisInsights />)
        await waitFor(() => {
            expect(screen.getByText(/W9 1JH Area Insights/)).toBeInTheDocument()
        })
    })

    it('refresh button calls delete on property_market_info cache', async () => {
        const mockDelete = jest
            .fn()
            .mockReturnValue({
                eq: jest.fn().mockResolvedValue({ error: null }),
            })
        mockFrom.mockImplementation((table: string) => {
            if (table === 'user_property') {
                return makeChain(null, {
                    data: { postcode: 'W9 1JH', property_type: 'Flat' },
                })
            }
            const chain = makeChain(null, { data: null })
            if (table === 'property_market_info') chain.delete = mockDelete
            return chain
        })
        render(<MarketAnalysisInsights />)
        await waitFor(() => screen.getByText('Refresh Data'))
        await userEvent.click(screen.getByText('Refresh Data'))
        await waitFor(() => {
            expect(mockDelete).toHaveBeenCalled()
        })
    })
})
