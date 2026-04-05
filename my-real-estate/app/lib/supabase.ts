import { createBrowserClient } from '@supabase/ssr'

const Url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const Key = process.env.NEXT_PUBLIC_SUPABASE_KEY || ''

export const supabase = createBrowserClient(Url, Key)
