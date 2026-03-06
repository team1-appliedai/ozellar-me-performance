'use client'

import { useMemo } from 'react'
import {
  ComposedChart, Scatter, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine,
  ResponsiveContainer, Legend, Cell,
} from 'recharts'
import { MePerformanceDoc } from '@/lib/types'
import { fmt, formatMonth } from '@/lib/utils'
import type { VesselBaselineData } from '@/lib/baseline-types'
import type { PolynomialFit } from '@/lib/baseline-types'
import {
  getBaselineValues, getDeviation, getDeviationStatus,
  statusTextClass, statusBorderClass, generateBaselineCurve, fmtDev,
} from '@/lib/baseline-utils'
import {
  getLoad, getAvgPmax, getAvgPcomp, getAvgExhTemp, getScavPress,
  getAvgFuelIndex, getEngineRPM, getCylinders,
} from './helpers'

export type ParameterType =
  | 'pmax' | 'pcomp' | 'exhaust-temp' | 'scav-press'
  | 'fuel-index' | 'engine-speed' | 'pressure-rise'

interface ParameterConfig {
  title: string
  unit: string
  getActual: (doc: MePerformanceDoc) => number
  getBaseline: (bv: ReturnType<typeof getBaselineValues>) => number | null
  getPolynomialFit: (baseline: VesselBaselineData | null) => PolynomialFit | undefined
  xAxisLabel: string
  higherIsBetter?: boolean
}

const PARAM_CONFIG: Record<ParameterType, ParameterConfig> = {
  pmax: {
    title: 'Maximum Pressure (Pmax)',
    unit: 'bar',
    getActual: getAvgPmax,
    getBaseline: bv => bv.pmax,
    getPolynomialFit: b => b?.shop_trial?.pmax_vs_load,
    xAxisLabel: 'Load (%)',
    higherIsBetter: true,
  },
  pcomp: {
    title: 'Compression Pressure (Pcomp)',
    unit: 'bar',
    getActual: getAvgPcomp,
    getBaseline: bv => bv.pcomp,
    getPolynomialFit: b => b?.shop_trial?.pcomp_vs_load,
    xAxisLabel: 'Load (%)',
    higherIsBetter: true,
  },
  'exhaust-temp': {
    title: 'Exhaust Temperature',
    unit: '°C',
    getActual: getAvgExhTemp,
    getBaseline: bv => bv.exhaustBeforeTC,
    getPolynomialFit: b => b?.shop_trial?.exhaust_before_tc_vs_load,
    xAxisLabel: 'Load (%)',
    higherIsBetter: false,
  },
  'scav-press': {
    title: 'Scavenge Pressure',
    unit: 'bar',
    getActual: getScavPress,
    getBaseline: bv => bv.scavengePressure,
    getPolynomialFit: b => b?.shop_trial?.scavenge_pressure_vs_load,
    xAxisLabel: 'Load (%)',
    higherIsBetter: true,
  },
  'fuel-index': {
    title: 'Fuel Index',
    unit: '%',
    getActual: getAvgFuelIndex,
    getBaseline: bv => bv.fuelIndex,
    getPolynomialFit: b => b?.shop_trial?.fuel_index_vs_load,
    xAxisLabel: 'Load (%)',
    higherIsBetter: false,
  },
  'engine-speed': {
    title: 'Engine Speed (RPM)',
    unit: 'r/min',
    getActual: getEngineRPM,
    getBaseline: bv => bv.engineRpm,
    getPolynomialFit: b => b?.shop_trial?.engine_rpm_vs_load,
    xAxisLabel: 'Load (%)',
    higherIsBetter: true,
  },
  'pressure-rise': {
    title: 'Pressure Rise (Pmax - Pcomp)',
    unit: 'bar',
    getActual: doc => {
      const pmax = getAvgPmax(doc), pcomp = getAvgPcomp(doc)
      return pmax && pcomp ? pmax - pcomp : 0
    },
    getBaseline: bv => (bv.pmax !== null && bv.pcomp !== null) ? bv.pmax - bv.pcomp : null,
    getPolynomialFit: () => undefined,
    xAxisLabel: 'Load (%)',
    higherIsBetter: true,
  },
}

interface Props {
  doc: MePerformanceDoc
  allDocs: MePerformanceDoc[]
  baseline: VesselBaselineData | null
  parameter: ParameterType
}

const PARAM_NOTES: Record<ParameterType, { good: string[]; warning: string[]; critical: string[] }> = {
  pmax: {
    good:     ['Pmax within expected range — combustion quality is normal', 'Continue regular monitoring of injection timing'],
    warning:  ['Pmax slightly off baseline — check fuel injection timing', 'Inspect fuel valve condition and injection pressure'],
    critical: ['Significant Pmax deviation — inspect fuel injectors immediately', 'Check fuel pump index and injection timing on affected cylinders', 'Review combustion indicator cards if available'],
  },
  pcomp: {
    good:     ['Compression pressure normal — piston rings and valve timing intact', 'No action required'],
    warning:  ['Pcomp slightly low — monitor piston ring condition', 'Check exhaust valve timing and seating'],
    critical: ['Low Pcomp indicates compression loss — inspect piston rings and liner', 'Check exhaust valve for leakage or incorrect timing', 'Consider compression ring replacement if trend continues'],
  },
  'exhaust-temp': {
    good:     ['Exhaust temperatures within normal range', 'TC inlet conditions are acceptable'],
    warning:  ['Elevated exhaust temp — check individual cylinder injection timing', 'Monitor TC inlet temperature trend'],
    critical: ['High exhaust temperature — risk of TC overload and component damage', 'Inspect fuel injectors, exhaust valves, and combustion on hot cylinders', 'Check TC nozzle ring condition and turbine fouling'],
  },
  'scav-press': {
    good:     ['Scavenge pressure normal — TC and air cooler performing well', 'Air flow to engine is adequate'],
    warning:  ['Scavenge pressure slightly low — check air cooler differential pressure', 'Consider TC water washing'],
    critical: ['Low scavenge pressure — TC underperforming or air cooler severely fouled', 'Inspect TC compressor side for fouling, check air cooler DP', 'Reduced scav pressure increases thermal load on pistons and liners'],
  },
  'fuel-index': {
    good:     ['Fuel index within expected range at this load', 'Fuel system operating normally'],
    warning:  ['Fuel index elevated — engine may be working harder than expected', 'Check for increased hull resistance, propeller fouling, or load increase'],
    critical: ['High fuel index — investigate cause of overload', 'Check propeller condition, hull fouling, and fuel system efficiency', 'Cross-reference with SFOC trend to confirm fuel over-consumption'],
  },
  'engine-speed': {
    good:     ['Engine RPM tracking propeller law curve normally', 'Governor and propeller pitch settings are correct'],
    warning:  ['RPM deviation from expected — check propeller condition and governor setting', 'Monitor for progressive change indicating propeller fouling'],
    critical: ['Significant RPM anomaly — inspect propeller, shaft, and governor', 'Check for propeller pitch change or blade damage'],
  },
  'pressure-rise': {
    good:     ['Pressure rise (Pmax–Pcomp) within normal combustion range', 'Injection timing appears correct'],
    warning:  ['Pressure rise slightly outside range — check injection timing', 'Inspect fuel valve condition on affected cylinders'],
    critical: ['Abnormal pressure rise — possible injection timing fault or fuel valve issue', 'Risk of mechanical stress if Pmax–Pcomp is too high or too low', 'Conduct combustion analysis and check indicator diagrams'],
  },
}

export default function MEParameterDetail({ doc, allDocs, baseline, parameter }: Props) {
  const config = PARAM_CONFIG[parameter]
  const load = getLoad(doc)
  const bv = useMemo(() => getBaselineValues(baseline, load), [baseline, load])
  const actual = config.getActual(doc)
  const baselineVal = config.getBaseline(bv)
  const deviation = getDeviation(actual, baselineVal)
  const status = getDeviationStatus(deviation)

  // Per-cylinder data (for relevant parameters)
  const cylinders = getCylinders(doc)
  const cylData = useMemo(() => {
    if (!['pmax', 'pcomp', 'exhaust-temp'].includes(parameter)) return []
    return cylinders.map(cyl => {
      const val =
        parameter === 'pmax' ? cyl.pmax :
        parameter === 'pcomp' ? cyl.pcomp :
        parameter === 'exhaust-temp' ? cyl.exhTemp : null
      const avg = cylinders.map(c =>
        parameter === 'pmax' ? c.pmax :
        parameter === 'pcomp' ? c.pcomp :
        parameter === 'exhaust-temp' ? c.exhTemp : null
      ).filter((v): v is number => v !== null)
      const avgVal = avg.length ? avg.reduce((a, b) => a + b, 0) / avg.length : null
      const devVsAvg = avgVal && val ? ((val - avgVal) / Math.abs(avgVal)) * 100 : null
      return { name: `Unit ${cyl.number}`, value: val, devVsAvg }
    })
  }, [cylinders, parameter])

  const cylValues = cylData.map(c => c.value).filter((v): v is number => v !== null)
  const cylAvg = cylValues.length ? cylValues.reduce((a, b) => a + b, 0) / cylValues.length : null
  const cylYMin = cylValues.length ? Math.floor(Math.min(...cylValues) * 0.7) : 0
  const cylYMax = cylValues.length ? Math.ceil(Math.max(...cylValues) * 1.2) : undefined

  // Historical scatter points
  const historicalPoints = useMemo(() =>
    allDocs.map(d => ({
      load: getLoad(d),
      value: config.getActual(d) || null,
      month: formatMonth(d.reportMonth),
      isCurrent: d.reportMonth === doc.reportMonth,
    })).filter(p => p.value !== null && p.load > 0),
    [allDocs, config, doc.reportMonth]
  )

  // Baseline polynomial curve
  const baselineCurve = useMemo(() =>
    generateBaselineCurve(config.getPolynomialFit(baseline), 61)
      .map(p => ({ load: p.x, value: p.baseline })),
    [config, baseline]
  )

  // Historical deviation trend
  const deviationTrend = useMemo(() =>
    allDocs.map(d => {
      const a = config.getActual(d)
      const l = getLoad(d)
      const bvD = getBaselineValues(baseline, l)
      const b = config.getBaseline(bvD)
      const dev = getDeviation(a, b)
      return { month: formatMonth(d.reportMonth), deviation: dev }
    }).filter(d => d.deviation !== null),
    [allDocs, config, baseline]
  )

  return (
    <div className="space-y-4">
      {/* Top 3 KPI cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="glass-card-recessed rounded-xl p-4">
          <div className="label-xs mb-1.5">Measured Value</div>
          <div className="text-3xl font-light text-slate-800">{fmt(actual, 2)}</div>
          <div className="text-xs text-slate-400 mt-0.5">{config.unit}</div>
        </div>
        <div className="glass-card-recessed rounded-xl p-4 border-l-4 border-emerald-400">
          <div className="label-xs mb-1.5">Baseline @ {fmt(load, 0)}% Load</div>
          <div className="text-3xl font-light text-slate-800">{baselineVal !== null ? fmt(baselineVal, 2) : '—'}</div>
          <div className="text-xs text-slate-400 mt-0.5">{config.unit}</div>
        </div>
        <div className={`rounded-xl p-4 border ${statusBorderClass(status)}`}>
          <div className="label-xs mb-1.5">Deviation</div>
          <div className={`text-3xl font-light ${statusTextClass(status)}`}>
            {deviation !== null ? (
              <>{deviation > 0 ? '▼' : '▲'} {Math.abs(deviation).toFixed(2)}%</>
            ) : '—'}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">from baseline</div>
        </div>
      </div>

      {cylData.length > 0 ? (
        /* === Has per-cylinder data: cylinder chart | scatter, then deviation full-width === */
        <>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Per-cylinder bar chart */}
            <div className="glass-card p-4">
              <div className="panel-title">{config.title} vs Cylinder Units</div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={[...cylData, { name: 'Average', value: cylAvg, devVsAvg: 0 }]}
                  margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 10 }} domain={[cylYMin, cylYMax ?? 'auto']} width={55} />
                  <Tooltip formatter={(v: number) => [`${v.toFixed(2)} ${config.unit}`]} />
                  <Bar dataKey="value" name={config.title} radius={[3, 3, 0, 0]}>
                    {[...cylData, { name: 'Average', value: cylAvg, devVsAvg: 0 }].map((entry, i) => {
                      const isAvg = entry.name === 'Average'
                      if (isAvg) return <Cell key={i} fill="#3b82f6" />
                      const abs = Math.abs(entry.devVsAvg ?? 0)
                      const color = abs <= 5 ? '#22c55e' : abs <= 10 ? '#f59e0b' : '#ef4444'
                      return <Cell key={i} fill={color} />
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-3 mt-2 text-xs text-slate-500">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" />±5%</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-amber-500 inline-block" />5-10%</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-red-500 inline-block" />&gt;10%</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-blue-500 inline-block" />Avg</span>
              </div>
            </div>

            {/* Parameter vs Load scatter */}
            <div className="glass-card p-4">
              <div className="panel-title">{config.title} vs Load (%)</div>
              <ResponsiveContainer width="100%" height={220}>
                <ComposedChart margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="load" name="Load" type="number" unit="%" tick={{ fill: '#94a3b8', fontSize: 10 }}
                    domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} />
                  <YAxis dataKey="value" tick={{ fill: '#94a3b8', fontSize: 10 }} domain={['auto', 'auto']} width={55} />
                  <Tooltip />
                  {baselineCurve.length > 0 && (
                    <Line data={baselineCurve} dataKey="value" type="monotone" stroke="#22c55e" strokeWidth={2}
                      dot={false} name="Shop Trial" legendType="line" isAnimationActive={false} />
                  )}
                  <Scatter data={historicalPoints.filter(p => !p.isCurrent)} dataKey="value" fill="#3b82f6" name="Historical" />
                  <Scatter data={historicalPoints.filter(p => p.isCurrent)} dataKey="value" fill="#f59e0b" name="Current" shape="triangle" />
                  <Legend verticalAlign="top" wrapperStyle={{ fontSize: 11, paddingBottom: 4 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Deviation — full width */}
          <div className="glass-card p-4">
            <div className="panel-title">Deviation from Baseline</div>
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={deviationTrend} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} unit="%" width={42} />
                <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`]} />
                <ReferenceLine y={0} stroke="#94a3b8" />
                <Bar dataKey="deviation" radius={[3, 3, 0, 0]}>
                  {deviationTrend.map((entry, i) => {
                    const abs = Math.abs(entry.deviation ?? 0)
                    const color = abs < 3 ? '#22c55e' : abs < 5 ? '#f59e0b' : '#ef4444'
                    return <Cell key={i} fill={color} />
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="flex gap-4 mt-1 text-xs text-slate-500">
              <span className="flex items-center gap-1"><span className="w-3 h-2 inline-block bg-emerald-500 rounded-sm" />&lt;3%</span>
              <span className="flex items-center gap-1"><span className="w-3 h-2 inline-block bg-amber-500 rounded-sm" />3-5%</span>
              <span className="flex items-center gap-1"><span className="w-3 h-2 inline-block bg-red-500 rounded-sm" />&gt;5%</span>
            </div>
          </div>
        </>
      ) : (
        /* === No per-cylinder data: scatter | deviation side-by-side === */
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* Parameter vs Load scatter */}
          <div className="glass-card p-4">
            <div className="panel-title">{config.title} vs Load (%)</div>
            <ResponsiveContainer width="100%" height={220}>
              <ComposedChart margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="load" name="Load" type="number" unit="%" tick={{ fill: '#94a3b8', fontSize: 10 }}
                  domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} />
                <YAxis dataKey="value" tick={{ fill: '#94a3b8', fontSize: 10 }} domain={['auto', 'auto']} width={55} />
                <Tooltip />
                {baselineCurve.length > 0 && (
                  <Line data={baselineCurve} dataKey="value" type="monotone" stroke="#22c55e" strokeWidth={2}
                    dot={false} name="Shop Trial" legendType="line" isAnimationActive={false} />
                )}
                <Scatter data={historicalPoints.filter(p => !p.isCurrent)} dataKey="value" fill="#3b82f6" name="Historical" />
                <Scatter data={historicalPoints.filter(p => p.isCurrent)} dataKey="value" fill="#f59e0b" name="Current" shape="triangle" />
                <Legend verticalAlign="top" wrapperStyle={{ fontSize: 11, paddingBottom: 4 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Deviation — same row */}
          <div className="glass-card p-4">
            <div className="panel-title">Deviation from Baseline</div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={deviationTrend} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} unit="%" width={42} />
                <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`]} />
                <ReferenceLine y={0} stroke="#94a3b8" />
                <Bar dataKey="deviation" radius={[3, 3, 0, 0]}>
                  {deviationTrend.map((entry, i) => {
                    const abs = Math.abs(entry.deviation ?? 0)
                    const color = abs < 3 ? '#22c55e' : abs < 5 ? '#f59e0b' : '#ef4444'
                    return <Cell key={i} fill={color} />
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="flex gap-4 mt-1 text-xs text-slate-500">
              <span className="flex items-center gap-1"><span className="w-3 h-2 inline-block bg-emerald-500 rounded-sm" />&lt;3%</span>
              <span className="flex items-center gap-1"><span className="w-3 h-2 inline-block bg-amber-500 rounded-sm" />3-5%</span>
              <span className="flex items-center gap-1"><span className="w-3 h-2 inline-block bg-red-500 rounded-sm" />&gt;5%</span>
            </div>
          </div>
        </div>
      )}

      {/* Analysis Notes */}
      {PARAM_NOTES[parameter] && (
        <div className="glass-card p-5">
          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-medium mb-4">Analysis Summary</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
              <h4 className="font-medium text-slate-700 mb-3">Current Status</h4>
              <ul className="text-sm text-slate-600 space-y-2">
                <li className="flex items-start gap-2"><span className="text-blue-500">•</span>
                  Measured: <strong className="text-slate-800 ml-1">{actual ? `${actual.toFixed(2)} ${config.unit}` : '—'}</strong>
                </li>
                {baselineVal !== null && (
                  <li className="flex items-start gap-2"><span className="text-blue-500">•</span>
                    Baseline at {load.toFixed(1)}% load: <strong className="text-slate-800 ml-1">{baselineVal.toFixed(2)} {config.unit}</strong>
                  </li>
                )}
                {deviation !== null && (
                  <li className="flex items-start gap-2"><span className="text-blue-500">•</span>
                    Deviation: <strong className={`ml-1 ${status === 'good' ? 'text-emerald-600' : status === 'warning' ? 'text-amber-600' : 'text-red-600'}`}>
                      {deviation > 0 ? '+' : ''}{deviation.toFixed(1)}%
                    </strong>
                  </li>
                )}
              </ul>
            </div>
            <div className={`rounded-xl p-4 border ${
              status === 'good'    ? 'bg-emerald-50 border-emerald-200' :
              status === 'warning' ? 'bg-amber-50 border-amber-200' :
                                     'bg-red-50 border-red-200'
            }`}>
              <h4 className={`font-medium mb-3 ${
                status === 'good' ? 'text-emerald-800' : status === 'warning' ? 'text-amber-800' : 'text-red-800'
              }`}>Recommendations</h4>
              <ul className="text-sm text-slate-600 space-y-1.5">
                {(PARAM_NOTES[parameter][status === 'none' ? 'good' : status]).map((note, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className={status === 'good' ? 'text-emerald-500' : status === 'warning' ? 'text-amber-500' : 'text-red-500'}>•</span>
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
