import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db'
import { VesselBaselineData } from '@/lib/baseline-types'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const imo = new URL(request.url).searchParams.get('imo')
  if (!imo) return NextResponse.json({ error: 'IMO required' }, { status: 400 })

  try {
    const baseline = await queryOne<VesselBaselineData>(
      `SELECT imo::int, vessel_name, engine_maker, engine_model, mcr_kw, mcr_rpm, source, shop_trial
       FROM vessel_baseline_polynomials WHERE imo = $1`,
      [parseInt(imo)]
    )
    if (!baseline) return NextResponse.json({ error: 'Baseline not found' }, { status: 404 })
    return NextResponse.json(baseline)
  } catch (err) {
    console.error('Error fetching vessel baseline:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
