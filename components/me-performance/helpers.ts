import { MePerformanceDoc } from '@/lib/types'
import { toNum, getGeneral, getFuel, getTurbo, getAverage, getUnit, getUnitCount } from '@/lib/utils'

export interface CylData {
  number: number
  pmax: number | null
  pcomp: number | null
  exhTemp: number | null
  power: number | null
  mip: number | null
  fuelIndex: number | null
}

export const getLoad = (doc: MePerformanceDoc): number =>
  toNum(getGeneral(doc)?.load) ?? 0

export const getEngineRPM = (doc: MePerformanceDoc): number =>
  toNum(getGeneral(doc)?.engineRpm) ?? 0

export const getRunningHrs = (doc: MePerformanceDoc): number =>
  toNum(getGeneral(doc)?.mainEngineRunningHrs) ?? 0

export const getShaftPower = (doc: MePerformanceDoc): number =>
  toNum((getGeneral(doc) as any)?.['shaftPower(kW)'] ??
        (getGeneral(doc) as any)?.['effectivePower(kW)']) ?? 0

export const getSFOC = (doc: MePerformanceDoc): number =>
  toNum((getFuel(doc) as any)?.['sfoc(g/kWH)']) ?? 0

export const getAvgPmax = (doc: MePerformanceDoc): number =>
  toNum((getAverage(doc) as any)?.['averagePmax(Bar)']) ?? 0

export const getAvgPcomp = (doc: MePerformanceDoc): number =>
  toNum((getAverage(doc) as any)?.['averagePcomp(Bar)']) ?? 0

export const getAvgExhTemp = (doc: MePerformanceDoc): number =>
  toNum((getAverage(doc) as any)?.['averageExhaustTemp(°C)']) ?? 0

export const getScavPress = (doc: MePerformanceDoc): number =>
  toNum((getGeneral(doc) as any)?.['scavengePressure(Bar)']) ?? 0

export const getScavTemp = (doc: MePerformanceDoc): number =>
  toNum((getGeneral(doc) as any)?.['scavengeTemp(°C)']) ?? 0

export const getAvgFuelIndex = (doc: MePerformanceDoc): number =>
  toNum(
    (getAverage(doc) as any)?.['averagePumpMark/FuelIndex'] ??
    (getAverage(doc) as any)?.['averageFuelIndex'] ??
    (getAverage(doc) as any)?.['fuelIndex']
  ) ?? 0

export const getTcRPM = (doc: MePerformanceDoc): number =>
  toNum(getTurbo(doc)?.tc1?.turnochargerRpm) ?? 0

export const getExhBeforeTC = (doc: MePerformanceDoc): number =>
  toNum((getTurbo(doc)?.tc1 as any)?.['exhaustGasTempT/CInlet(°C)']) ?? 0

export const getExhAfterTC = (doc: MePerformanceDoc): number =>
  toNum((getTurbo(doc)?.tc1 as any)?.['exhaustGasTempT/COutlet(°C)']) ?? 0

export const getAirCoolerInletTemp = (doc: MePerformanceDoc): number =>
  toNum((doc.airCooler?.[0]?.ac1 as any)?.['airTempAirCoolerInlet(°C)']) ?? 0

export const getAirCoolerOutletTemp = (doc: MePerformanceDoc): number =>
  toNum((doc.airCooler?.[0]?.ac1 as any)?.['airTempAirCoolerOutlet(°C)']) ?? 0

export const getCwInletTemp = (doc: MePerformanceDoc): number =>
  toNum((doc.airCooler?.[0]?.ac1 as any)?.['cwTempAirCoolerInlet(°C)']) ?? 0

export const getCwOutletTemp = (doc: MePerformanceDoc): number =>
  toNum((doc.airCooler?.[0]?.ac1 as any)?.['cwTempAirCoolerOutlet(°C)']) ?? 0

export const getFoTempC = (doc: MePerformanceDoc): number =>
  toNum((getFuel(doc) as any)?.['foTempAtEngine(°C)']) ?? 0

export const getFoViscosity = (doc: MePerformanceDoc): number =>
  toNum((getFuel(doc) as any)?.['foViscosity(at50°C)']) ?? 0

export const getLCV = (doc: MePerformanceDoc): number =>
  toNum((getFuel(doc) as any)?.['foLCV(MJ/Kg)'] ??
        (getFuel(doc) as any)?.['correctedLCV(MJ/kg)']) ?? 0

export const getFoConsumptionLh = (doc: MePerformanceDoc): number => {
  const mthr = toNum((getFuel(doc) as any)?.['foConsumption(MT/Hr)'])
  const density = toNum(
    (getFuel(doc) as any)?.['foCorrectedDensity(Kg/m3)'] ??
    (getFuel(doc) as any)?.['foDensity(at15(°C)Kg/M3)']
  )
  if (!mthr || !density || density === 0) return 0
  return Math.round((mthr * 1e6) / density)
}

export const getCylOilConsumption = (doc: MePerformanceDoc): number =>
  toNum((doc.lubOilSystem?.[0] as any)?.['cylOilConsumption(Ltrs/Day)']) ?? 0

export const getCylOilFeedRate = (doc: MePerformanceDoc): number =>
  toNum((doc.lubOilSystem?.[0] as any)?.['scyloc(Actual)(G/Kwhr)']) ?? 0

/** ISO SFOC correction per ISO 3046 */
export const getIsoSFOC = (doc: MePerformanceDoc): number | null => {
  const sfoc = getSFOC(doc)
  const lcv = getLCV(doc)
  const LCV_REF = 42.7
  if (!sfoc || !lcv) return null
  return Math.round(sfoc * (LCV_REF / lcv) * 100) / 100
}

export const getCylinders = (doc: MePerformanceDoc): CylData[] => {
  const count = getUnitCount(doc)
  return Array.from({ length: count }, (_, i) => {
    const unit = getUnit(doc, `unit${i + 1}`) as any
    return {
      number: i + 1,
      pmax:      toNum(unit?.['pMax(Bar)']),
      pcomp:     toNum(unit?.['pComp(Bar)']),
      exhTemp:   toNum(unit?.['exhaustTemp(°C)']),
      power:     toNum(unit?.['indicatedPower(kW)']),
      mip:       toNum(unit?.['meanEffectivePresure(Bar)']),
      fuelIndex: toNum(unit?.['pumpMark/FuelIndex']),
    }
  })
}
