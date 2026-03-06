import { query } from '@/lib/db'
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
    docs = await query<MePerformanceDoc>(`
      SELECT imo::int, "vesselName", "formName", "techFormNo", path, "noOfUnits",
        to_char("reportMonth" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS') AS "reportMonth",
        to_char("reportDate"  AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS') AS "reportDate",
        to_char("createdAt"   AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US') AS "createdAt",
        "maxPmaxDeviation", "maxPcomDeviation", "maxMeanEffectivePrDeviation",
        "maxIndicatedPrDeviation", "unitExhTempDeviation", "vitIndexDeviation",
        "fuelPumpMarkDeviation", "minJcwTempInlet", "maxJcwTempOutlet",
        "minCylOilFeedRateSetting", "maxCylOilFeedRateSetting",
        "mainEngineMcr", "mainEngineRpm", "mainEngineMaker", "engineType",
        "propellerPitch", "measuredBy", "chiefEngineerName/Sign", remarks, "sfoc(Gm/Kwh)",
        performance, average, turbocharger, "airCooler", "fuelOilSystem",
        "lubOilSystem", "electronicEngineParameters", general, flowmeter, "formInsight"
      FROM me_performance WHERE "vesselName" = $1 ORDER BY "reportMonth" ASC
    `, [vesselName])
  } catch (err) {
    console.error('Failed to load vessel data:', err)
  }

  if (docs.length === 0) notFound()

  return <VesselDetail docs={docs} />
}
