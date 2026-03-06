import { MePerformanceDoc } from './types'

/** Format ISO date string → "Jan 2025" */
export function formatMonth(iso: string | null | undefined): string {
  if (!iso) return '—'
  try {
    const d = new Date(iso)
    return d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
  } catch {
    return iso
  }
}

/** Safe number formatter — returns '—' for null/undefined/NaN */
export function fmt(value: string | number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || value === '') return '—'
  const n = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(n)) return '—'
  return n.toFixed(decimals)
}

/** Parse to number, return null if invalid */
export function toNum(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null
  const n = typeof v === 'string' ? parseFloat(v) : v
  return isNaN(n) ? null : n
}

/** Color coding based on deviation % */
export function deviationColor(pct: number | null): string {
  if (pct === null) return 'text-slate-400'
  const abs = Math.abs(pct)
  if (abs <= 5) return 'text-emerald-600'
  if (abs <= 10) return 'text-amber-600'
  return 'text-red-600'
}

/** Color for a deviation string value like "2.3" */
export function deviationColorStr(val: string | number | null | undefined): string {
  const n = toNum(val)
  return deviationColor(n)
}

/** Get number of units (cylinders) from doc */
export function getUnitCount(doc: MePerformanceDoc): number {
  const n = toNum(doc.noOfUnits)
  return n ?? 6
}

/** Get unit keys e.g. ['unit1','unit2',...,'unit6'] */
export function getUnitKeys(doc: MePerformanceDoc): string[] {
  const count = getUnitCount(doc)
  return Array.from({ length: count }, (_, i) => `unit${i + 1}`)
}

/** Get general section safely */
export function getGeneral(doc: MePerformanceDoc) {
  return doc.general?.[0] ?? null
}

/** Get performance unit data */
export function getUnit(doc: MePerformanceDoc, unitKey: string) {
  return doc.performance?.[0]?.[unitKey] ?? null
}

/** Get average section */
export function getAverage(doc: MePerformanceDoc) {
  return doc.average?.[0] ?? null
}

/** Get fuel oil system */
export function getFuel(doc: MePerformanceDoc) {
  return doc.fuelOilSystem?.[0] ?? null
}

/** Get lube oil system */
export function getLube(doc: MePerformanceDoc) {
  return doc.lubOilSystem?.[0] ?? null
}

/** Get turbocharger section */
export function getTurbo(doc: MePerformanceDoc) {
  return doc.turbocharger?.[0] ?? null
}

/** Get air cooler section */
export function getAirCooler(doc: MePerformanceDoc, unit: 'ac1' | 'ac2' | 'ac3' = 'ac1') {
  return doc.airCooler?.[0]?.[unit] ?? null
}

/** Get electronic engine params */
export function getElectronic(doc: MePerformanceDoc) {
  return doc.electronicEngineParameters?.[0] ?? null
}

/** Get flowmeter section */
export function getFlowmeter(doc: MePerformanceDoc) {
  return doc.flowmeter?.[0] ?? null
}

/** Build sorted trend data for line charts */
export function buildTrend(
  docs: MePerformanceDoc[],
  getValue: (doc: MePerformanceDoc) => number | null
): Array<{ month: string; value: number | null }> {
  return docs.map((doc) => ({
    month: formatMonth(doc.reportMonth),
    value: getValue(doc),
  }))
}
