import { createServerClient } from '@supabase/ssr'
import { NextRequest, NextResponse } from 'next/server'

export async function middleware(req: NextRequest) {
    const authRdir = NextResponse.next()
    const supaServer = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
        process.env.NEXT_PUBLIC_SUPABASE_KEY ?? '',
        {
            cookies: {
                getAll: () => req.cookies.getAll(),
                setAll: (cookies) =>
                    cookies.forEach(({ name, value, options }) =>
                        authRdir.cookies.set(name, value, options)
                    ),
            },
        }
    )
    const {
        data: { session },
    } = await supaServer.auth.getSession()

    if (!session) {
        return NextResponse.redirect(new URL('/login', req.url))
    }
    return authRdir
}
export const config = {
    matcher: ['/', '/documents', '/valuations', '/insights', '/onboarding'],
}
