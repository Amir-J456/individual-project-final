import { supabase } from '@/app/lib/supabase'
import { render, screen, waitFor } from '@testing-library/react'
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
