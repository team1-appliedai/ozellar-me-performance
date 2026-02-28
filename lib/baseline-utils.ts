import type { VesselBaselineData, BaselineValues, PolynomialFit } from './baseline-types'

/**
 * Evaluate a polynomial at x using Horner's method.
 * Coefficients are in numpy polyfit order: highest degree first.
 * e.g. [a, b, c] => a*x^2 + b*x + c
 */
export function evaluatePolynomial(coefficients: number[], x: number): number {
  return coefficients.reduce((acc, coeff) => acc * x + coeff, 0)
}

/** Get a single baseline value for a given parameter at given load */
export function getParameterAtLoad(
  fit: PolynomialFit | undefined,
  load: number
): number | null {
  if (!fit) return null
  const clamped = Math.max(fit.valid_range.min, Math.min(fit.valid_range.max, load))
  return evaluatePolynomial(fit.coefficients, clamped)
}

/** Get all baseline values at a given load % */
export function getBaselineValues(
  baseline: VesselBaselineData | null,
  load: number
): BaselineValues {
  if (!baseline) {
    return {
      sfoc: null, pmax: null, pcomp: null, tcRpm: null,
      engineRpm: null, fuelIndex: null, scavengePressure: null,
      exhaustBeforeTC: null, exhaustAfterTC: null,
    }
  }
  const st = baseline.shop_trial
  return {
    sfoc:             getParameterAtLoad(st.sfoc_vs_load, load),
    pmax:             getParameterAtLoad(st.pmax_vs_load, load),
    pcomp:            getParameterAtLoad(st.pcomp_vs_load, load),
    tcRpm:            getParameterAtLoad(st.tc_rpm_vs_load, load),
    engineRpm:        getParameterAtLoad(st.engine_rpm_vs_load, load),
    fuelIndex:        getParameterAtLoad(st.fuel_index_vs_load, load),
    scavengePressure: getParameterAtLoad(st.scavenge_pressure_vs_load, load),
    exhaustBeforeTC:  getParameterAtLoad(st.exhaust_before_tc_vs_load, load),
    exhaustAfterTC:   getParameterAtLoad(st.exhaust_after_tc_vs_load, load),
  }
}

/** Calculate deviation % from baseline */
export function getDeviation(actual: number | null, baseline: number | null): number | null {
  if (actual == null || baseline == null || baseline === 0) return null
  return ((actual - baseline) / Math.abs(baseline)) * 100
}

/** Get status from deviation % */
export function getDeviationStatus(
  deviation: number | null
): 'good' | 'warning' | 'critical' | 'none' {
  if (deviation === null) return 'none'
  const abs = Math.abs(deviation)
  if (abs < 5) return 'good'
  if (abs < 10) return 'warning'
  return 'critical'
}

export type Status = 'good' | 'warning' | 'critical' | 'none'

export function statusBgClass(status: Status): string {
  switch (status) {
    case 'good':     return 'bg-emerald-600'
    case 'warning':  return 'bg-amber-500'
    case 'critical': return 'bg-red-600'
    default:         return 'bg-slate-500'
  }
}

export function statusTextClass(status: Status): string {
  switch (status) {
    case 'good':     return 'text-emerald-600'
    case 'warning':  return 'text-amber-600'
    case 'critical': return 'text-red-600'
    default:         return 'text-slate-400'
  }
}

export function statusBorderClass(status: Status): string {
  switch (status) {
    case 'good':     return 'border-emerald-200 bg-emerald-50'
    case 'warning':  return 'border-amber-200 bg-amber-50'
    case 'critical': return 'border-red-200 bg-red-50'
    default:         return 'border-slate-200 bg-slate-50'
  }
}

export function statusLabel(status: Status): string {
  switch (status) {
    case 'good':     return 'Within normal range'
    case 'warning':  return 'Attention recommended'
    case 'critical': return 'Critical deviation'
    default:         return 'No data'
  }
}

/** Generate polynomial curve points for charting */
export function generateBaselineCurve(
  fit: PolynomialFit | undefined,
  steps = 61
): Array<{ x: number; baseline: number }> {
  if (!fit) return []
  const { min, max } = fit.valid_range
  const step = (max - min) / (steps - 1)
  return Array.from({ length: steps }, (_, i) => {
    const x = min + i * step
    return { x: Math.round(x * 10) / 10, baseline: Math.round(evaluatePolynomial(fit.coefficients, x) * 100) / 100 }
  })
}

/** Round to 2 decimal places */
export function r2(n: number | null | undefined): number {
  if (n == null) return 0
  return Math.round(n * 100) / 100
}

/** Format deviation string with sign */
export function fmtDev(dev: number | null): string {
  if (dev === null) return '—'
  return `${dev >= 0 ? '+' : ''}${dev.toFixed(2)}%`
}
