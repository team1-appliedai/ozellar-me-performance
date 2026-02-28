import { getDb } from '@/lib/mongodb'
import { MePerformanceDoc } from '@/lib/types'
import FleetOverview from './FleetOverview'

export default async function Page() {
  let docs: MePerformanceDoc[] = []

  try {
    const db = await getDb()
    const raw = await db
      .collection('me_performance')
      .find({}, { projection: { _id: 0 } })
      .sort({ reportMonth: 1 })
      .toArray()
    docs = JSON.parse(JSON.stringify(raw)) as MePerformanceDoc[]
  } catch (err) {
    console.error('Failed to load ME performance data:', err)
  }

  return <FleetOverview docs={docs} />
}
