import { NextResponse, connection } from 'next/server'

/**
 * GET /api/health — public uptime probe for Super Admin. Reports only
 * that the app responds and which public env-backed integrations are
 * configured (booleans, never values). No session or user data.
 *
 * `connection()` (not a `dynamic` route segment config, which is
 * incompatible with `cacheComponents` and fails the Turbopack build)
 * opts this handler out of prerendering so `time` and the configured
 * booleans are evaluated per request.
 */
export async function GET() {
  await connection()
  return NextResponse.json(
    {
      ok: true,
      service: 'super-admin',
      configured: {
        supabase: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
      },
      time: new Date().toISOString(),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
