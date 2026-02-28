import { NextResponse } from 'next/server'
import { getDb } from '@/lib/mongodb'

export async function GET() {
  try {
    const db = await getDb()
    const docs = await db
      .collection('me_performance')
      .find({}, { projection: { _id: 0 } })
      .sort({ reportMonth: 1 })
      .toArray()
    return NextResponse.json(docs)
  } catch (error) {
    console.error('Failed to fetch ME performance data:', error)
    return NextResponse.json({ error: 'Failed to fetch data' }, { status: 500 })
  }
}
