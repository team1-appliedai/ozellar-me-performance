import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/mongodb'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const imo = searchParams.get('imo')

  if (!imo) {
    return NextResponse.json({ error: 'IMO required' }, { status: 400 })
  }

  try {
    const db = await getDb()
    const baseline = await db
      .collection('vessel_baseline_polynomials')
      .findOne({ imo: parseInt(imo) }, { projection: { _id: 0 } })

    if (!baseline) {
      return NextResponse.json({ error: 'Baseline not found' }, { status: 404 })
    }

    return NextResponse.json(baseline)
  } catch (err) {
    console.error('Error fetching vessel baseline:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
