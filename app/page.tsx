import { query } from '@/lib/db'
import { MePerformanceDoc } from '@/lib/types'
import FleetOverview from './FleetOverview'

export default async function Page() {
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
      FROM me_performance ORDER BY "reportMonth" ASC
    `)
  } catch (err) {
    console.error('Failed to load ME performance data:', err)
  }
  return <FleetOverview docs={docs} />
}
