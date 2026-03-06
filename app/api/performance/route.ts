import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { MePerformanceDoc } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const docs = await query<MePerformanceDoc>(`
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
    return NextResponse.json(docs)
  } catch (error) {
    console.error('Failed to fetch ME performance data:', error)
    return NextResponse.json({ error: 'Failed to fetch data' }, { status: 500 })
  }
}
