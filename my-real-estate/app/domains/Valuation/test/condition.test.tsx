import { supabase } from '@/app/lib/supabase'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Condition } from '../condition'
import { ASSESSMENT_ITEMS } from '../valuation.models'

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
        maybeSingle: jest.fn().mockResolvedValue(maybeSingleResolved ?? chainResolved),
        upsert: jest.fn().mockResolvedValue({ error: null }),
    }) as unknown as Promise<unknown> & Record<string, jest.Mock>
    chain.select.mockReturnValue(chain)
    chain.eq.mockReturnValue(chain)
    return chain
}

const mockUser = { id: 'user-1', email: 'test@example.com' }

beforeEach(() => {
    jest.clearAllMocks()
    mockGetUser.mockResolvedValue({ data: { user: mockUser } } as never)
    mockFrom.mockReturnValue(makeChain(null, { data: null }))
})

afterEach(() => {
    jest.useRealTimers()
})

describe('Condition', () => {
    it('renders Start Assessment button when no prior data', async () => {
        render(<Condition />)
        await waitFor(() => {
            expect(screen.getByText('Start Assessment')).toBeInTheDocument()
        })
    })

    it('shows first question after clicking Start Assessment', async () => {
        render(<Condition />)
        await waitFor(() => screen.getByText('Start Assessment'))
        await userEvent.click(screen.getByText('Start Assessment'))
        expect(screen.getByText(/Roof in good condition/)).toBeInTheDocument()
    })

    it('shows Yes and No response buttons during assessment', async () => {
        render(<Condition />)
        await waitFor(() => screen.getByText('Start Assessment'))
        await userEvent.click(screen.getByText('Start Assessment'))
        expect(screen.getByText('Yes')).toBeInTheDocument()
        expect(screen.getByText('No')).toBeInTheDocument()
    })

    it('completes all yes answers, shows 10/10 and saves with adjustmentPercent 0.1', async () => {
        const mockUpsert = jest.fn().mockResolvedValue({ error: null })
        mockFrom.mockImplementation((table: string) => {
            const chain = makeChain(null, { data: null })
            if (table === 'property_valuations') chain.upsert = mockUpsert
            return chain
        })
        jest.useFakeTimers()
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
        render(<Condition />)
        await waitFor(() => screen.getByText('Start Assessment'))
        await user.click(screen.getByText('Start Assessment'))
        for (let i = 0; i < ASSESSMENT_ITEMS.length; i++) {
            await waitFor(() => screen.getByText('Yes'))
            await user.click(screen.getByText('Yes'))
            await act(async () => { jest.advanceTimersByTime(300) })
        }
        jest.useRealTimers()
        await waitFor(() => screen.getByText('Excellent'))
        expect(screen.getAllByText('10/10').length).toBeGreaterThan(0)
        await userEvent.click(screen.getByText('Save Assessment'))
        await waitFor(() => expect(mockUpsert).toHaveBeenCalled())
        const [savedData] = mockUpsert.mock.calls[0]
        expect(savedData.ratings.adjustmentPercent).toBe(0.1)
    })

    it('shows Retake Assessment and score when prior data is loaded', async () => {
        const allYes = Object.fromEntries(ASSESSMENT_ITEMS.map((item) => [item.id, 'yes']))
        mockFrom.mockReturnValue(
            makeChain(null, { data: { ratings: { assessmentResp: allYes } } })
        )
        render(<Condition />)
        await waitFor(() => {
            expect(screen.getByText('Retake Assessment')).toBeInTheDocument()
            expect(screen.getByText('10/10')).toBeInTheDocument()
        })
    })
})
