import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/**
 * GET /api/health — public uptime probe for Super Admin. Reports only
 * that the app responds and which public env-backed integrations are
 * configured (booleans, never values). No session or user data.
 */
export async function GET() {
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
