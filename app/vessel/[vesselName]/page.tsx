import { getDb } from '@/lib/mongodb'
import { MePerformanceDoc } from '@/lib/types'
import VesselDetail from './VesselDetail'
import { notFound } from 'next/navigation'

interface Props {
  params: { vesselName: string }
}

export default async function Page({ params }: Props) {
  const vesselName = decodeURIComponent(params.vesselName)

  let docs: MePerformanceDoc[] = []
  try {
    const db = await getDb()
    const raw = await db
      .collection('me_performance')
      .find({ vesselName }, { projection: { _id: 0 } })
      .sort({ reportMonth: 1 })
      .toArray()
    docs = JSON.parse(JSON.stringify(raw)) as MePerformanceDoc[]
  } catch (err) {
    console.error('Failed to load vessel data:', err)
  }

  if (docs.length === 0) notFound()

  return <VesselDetail docs={docs} />
}
