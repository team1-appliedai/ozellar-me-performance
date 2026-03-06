'use client'

import { useState, useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ResponsiveContainer, Cell,
} from 'recharts'
import { MePerformanceDoc } from '@/lib/types'
import { fmt, toNum, getUnit } from '@/lib/utils'
import type { VesselBaselineData } from '@/lib/baseline-types'
import { getBaselineValues, getDeviation, fmtDev } from '@/lib/baseline-utils'
import { getLoad, getCylinders } from './helpers'
import EcuOffsets from '@/components/EcuOffsets'

interface Props {
  doc: MePerformanceDoc
  baseline: VesselBaselineData | null
}

type ParamKey = 'pmax' | 'pcomp' | 'mip' | 'exhTemp' | 'fuelIndex' | 'power' | 'deltaPmaxPcomp'
  | 'jcwInlet' | 'jcwOutlet' | 'pcoOutlet'

const PARAMS: { key: ParamKey; label: string; unit: string; baselineKey?: keyof ReturnType<typeof getBaselineValues> }[] = [
  { key: 'pmax',         label: 'Maximum Pressure',      unit: 'bar',  baselineKey: 'pmax' },
  { key: 'pcomp',        label: 'Compression Pressure',  unit: 'bar',  baselineKey: 'pcomp' },
  { key: 'mip',          label: 'Mean Indicated Pressure', unit: 'bar' },
  { key: 'exhTemp',      label: 'Exhaust Temp',           unit: '°C',  baselineKey: 'exhaustBeforeTC' },
  { key: 'power',        label: 'Indicated Power',        unit: 'kW' },
  { key: 'deltaPmaxPcomp', label: 'Delta Pmax-Pcomp',    unit: 'bar' },
  { key: 'jcwInlet',    label: 'JCW Inlet Temp',          unit: '°C' },
  { key: 'jcwOutlet',   label: 'JCW Outlet Temp',         unit: '°C' },
  { key: 'pcoOutlet',   label: 'PCO Outlet Temp',         unit: '°C' },
]

function getCylValue(cyl: ReturnType<typeof getCylinders>[0], key: ParamKey, doc: MePerformanceDoc): number | null {
  if (key === 'deltaPmaxPcomp') {
    return (cyl.pmax !== null && cyl.pcomp !== null) ? cyl.pmax - cyl.pcomp : null
  }
  if (key === 'jcwInlet')  return toNum(getUnit(doc, `unit${cyl.number}`)?.[`jcwTempInlet(°C)`])
  if (key === 'jcwOutlet') return toNum(getUnit(doc, `unit${cyl.number}`)?.[`jcwTempOutlet(°C)`])
  if (key === 'pcoOutlet') return toNum(getUnit(doc, `unit${cyl.number}`)?.[`pcoTempOutlet(°C)`])
  return (cyl as any)[key]
}

function barColor(key: ParamKey, value: number | null, avg: number | null): string {
  if (value === null || avg === null) return '#94a3b8'
  const abs = Math.abs(value - avg)
  if (key === 'pmax' || key === 'pcomp' || key === 'deltaPmaxPcomp') {
    return abs <= 3 ? '#22c55e' : abs <= 5 ? '#f59e0b' : '#ef4444'
  }
  if (key === 'mip') {
    return abs <= 0.5 ? '#22c55e' : abs <= 1 ? '#f59e0b' : '#ef4444'
  }
  if (key === 'exhTemp') {
    return abs <= 30 ? '#22c55e' : abs <= 50 ? '#f59e0b' : '#ef4444'
  }
  // power, jcwInlet, jcwOutlet, pcoOutlet — use % deviation ±5/10%
  const pct = Math.abs((value - avg) / Math.abs(avg)) * 100
  return pct <= 5 ? '#22c55e' : pct <= 10 ? '#f59e0b' : '#ef4444'
}

function absDevStatus(key: ParamKey, val: number | null, avg: number | null): 'good' | 'warning' | 'critical' {
  if (val === null || avg === null) return 'good'
  const abs = Math.abs(val - avg)
  if (key === 'pmax' || key === 'pcomp' || key === 'deltaPmaxPcomp')
    return abs <= 3 ? 'good' : abs <= 5 ? 'warning' : 'critical'
  if (key === 'mip')
    return abs <= 0.5 ? 'good' : abs <= 1 ? 'warning' : 'critical'
  if (key === 'exhTemp')
    return abs <= 30 ? 'good' : abs <= 50 ? 'warning' : 'critical'
  const pct = Math.abs((val - avg) / Math.abs(avg)) * 100
  return pct <= 5 ? 'good' : pct <= 10 ? 'warning' : 'critical'
}

function spreadColor(label: string, spread: number): string {
  if (label.includes('PMAX') || label.includes('PCOMP'))
    return spread <= 3 ? 'text-emerald-600' : spread <= 5 ? 'text-amber-600' : 'text-red-600'
  if (label.includes('MIP'))
    return spread <= 0.5 ? 'text-emerald-600' : spread <= 1 ? 'text-amber-600' : 'text-red-600'
  if (label.includes('EXHAUST'))
    return spread <= 30 ? 'text-emerald-600' : spread <= 50 ? 'text-amber-600' : 'text-red-600'
  return spread <= 5 ? 'text-emerald-600' : spread <= 10 ? 'text-amber-600' : 'text-red-600'
}

export default function MECylinderBalance({ doc, baseline }: Props) {
  const [paramIdx, setParamIdx] = useState(0)
  const param = PARAMS[paramIdx]
  const load = getLoad(doc)
  const bv = useMemo(() => getBaselineValues(baseline, load), [baseline, load])
  const cylinders = getCylinders(doc)

  const baselineVal = param.baselineKey ? (bv[param.baselineKey] as number | null) : null

  const data = cylinders.map(cyl => {
    const value = getCylValue(cyl, param.key, doc)
    return { name: `Cyl ${cyl.number}`, value }
  })

  const values = data.map(d => d.value).filter((v): v is number => v !== null)
  const avg = values.length ? values.reduce((a, b) => a + b, 0) / values.length : null
  const min = values.length ? Math.min(...values) : null
  const max = values.length ? Math.max(...values) : null
  const yMin = min !== null ? Math.floor(min * 0.7) : 0
  const yMax = max !== null ? Math.ceil(max * 1.2) : undefined
  const spread = min !== null && max !== null ? max - min : null
  const spreadPct = avg && spread !== null ? ((spread / avg) * 100).toFixed(2) : null

  // Spread KPIs (matching screenshot)
  const pmaxValues = cylinders.map(c => c.pmax).filter((v): v is number => v !== null)
  const pcompValues = cylinders.map(c => c.pcomp).filter((v): v is number => v !== null)
  const mipValues = cylinders.map(c => c.mip).filter((v): v is number => v !== null)
  const exhValues = cylinders.map(c => c.exhTemp).filter((v): v is number => v !== null)
  const powerValues = cylinders.map(c => c.power).filter((v): v is number => v !== null)

  const spreadKpi = (vals: number[], label: string, unit: string) => {
    if (!vals.length) return null
    const mn = Math.min(...vals), mx = Math.max(...vals)
    const av = vals.reduce((a, b) => a + b, 0) / vals.length
    const sp = mx - mn
    const spPct = av ? ((sp / av) * 100).toFixed(2) : null
    return { label, spread: sp, pct: spPct, unit }
  }

  const spreads = [
    spreadKpi(pmaxValues, 'PMAX SPREAD', 'bar'),
    spreadKpi(pcompValues, 'PCOMP SPREAD', 'bar'),
    spreadKpi(mipValues, 'MIP SPREAD', 'bar'),
    spreadKpi(exhValues, 'EXHAUST TEMP SPREAD', '°C'),
    spreadKpi(powerValues, 'POWER SPREAD', 'kW'),
  ].filter(Boolean)

  return (
    <div className="space-y-4">
      {/* Spread KPI row */}
      <div className="glass-card p-4">
        <div className="flex flex-wrap gap-3">
          {spreads.map(s => (
            <div key={s!.label} className="glass-card-recessed rounded-xl p-3 flex-1 min-w-[120px]">
              <div className="label-xs mb-0.5">{s!.label}</div>
              <div className={`text-lg font-medium ${spreadColor(s!.label, s!.spread)}`}>
                {fmt(s!.spread, 2)} {s!.unit}
              </div>
              {s!.pct && <div className="text-[10px] text-slate-400">({s!.pct}% of avg)</div>}
            </div>
          ))}
        </div>
      </div>

      {/* Parameter selector + chart */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-3 mb-4">
          <div>
            <div className="label-xs mb-1">Parameter</div>
            <select
              value={paramIdx}
              onChange={e => setParamIdx(Number(e.target.value))}
              className="bg-white border border-slate-200 text-slate-700 text-sm rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              {PARAMS.map((p, i) => <option key={p.key} value={i}>{p.label}</option>)}
            </select>
          </div>
          {avg !== null && (
            <div className="ml-4">
              <div className="label-xs mb-0.5">Average: {fmt(avg, 2)} {param.unit}</div>
            </div>
          )}
        </div>

        <div className="panel-title">{param.label.toUpperCase()} BY CYLINDER</div>
        {avg !== null && <div className="text-xs text-slate-500 mb-3">Average: {fmt(avg, 2)} {param.unit}</div>}

        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} />
            <YAxis tick={{ fill: '#64748b', fontSize: 11 }} domain={[yMin, yMax ?? 'auto']} width={55} unit={` ${param.unit}`} />
            <Tooltip formatter={(v: number) => [`${v.toFixed(2)} ${param.unit}`, param.label]} />
            {avg !== null && (
              <ReferenceLine y={avg} stroke="#22c55e" strokeDasharray="4 2"
                label={{ value: `Avg ${fmt(avg, 2)}`, fill: '#22c55e', fontSize: 10, position: 'right' }} />
            )}
            <Bar dataKey="value" name={param.label} radius={[3, 3, 0, 0]}>
              {data.map((entry, i) => (
                <Cell key={i} fill={barColor(param.key, entry.value, avg)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Cylinder deviation table */}
      <div className="glass-card p-5">
        <div className="panel-title">Cylinder Deviation Analysis</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="th text-left">Cylinder</th>
                <th className="th text-right">{param.label} ({param.unit})</th>
                <th className="th text-right">vs Average</th>
                {baselineVal !== null && <th className="th text-right">vs Baseline</th>}
                <th className="th text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {cylinders.map(cyl => {
                const val = getCylValue(cyl, param.key, doc)
                const vsAvg = avg !== null && val !== null ? ((val - avg) / Math.abs(avg)) * 100 : null
                const vsBase = baselineVal !== null && val !== null ? getDeviation(val, baselineVal) : null
                const status = absDevStatus(param.key, val, avg)
                const statusTextClass = (s: string) =>
                  s === 'good' ? 'text-emerald-600' : s === 'warning' ? 'text-amber-600' : 'text-red-600'
                return (
                  <tr key={cyl.number} className="tr border-b border-slate-100">
                    <td className="td">Cylinder {cyl.number}</td>
                    <td className="td text-right font-medium">{val !== null ? fmt(val, 2) : '—'}</td>
                    <td className={`td text-right font-medium ${val !== null ? statusTextClass(status) : 'text-slate-400'}`}>
                      {vsAvg !== null ? fmtDev(vsAvg) : '—'}
                    </td>
                    {baselineVal !== null && (
                      <td className={`td text-right font-medium ${vsBase !== null ? statusTextClass(status) : 'text-slate-400'}`}>
                        {vsBase !== null ? fmtDev(vsBase) : '—'}
                      </td>
                    )}
                    <td className="td text-center">
                      <span className={`badge ${
                        status === 'good' ? 'badge-good' :
                        status === 'warning' ? 'badge-warning' : 'badge-critical'
                      }`}>
                        {status === 'good' ? 'GOOD' : status === 'warning' ? 'WARN' : 'CRIT'}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ECU Offsets */}
      <EcuOffsets doc={doc} />

      {/* Cylinder Balance Notes */}
      <div className="glass-card p-5">
        <div className="text-[10px] uppercase tracking-wider text-slate-400 font-medium mb-4">Cylinder Balance Notes</div>
        <ul className="text-sm text-slate-600 space-y-2">
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span><strong className="text-slate-700">Pmax Spread &gt;5 bar:</strong> May indicate fuel injection timing differences or combustion issues between cylinders</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span><strong className="text-slate-700">Exhaust Temp Spread &gt;30°C:</strong> Can indicate uneven fuel distribution or individual injector degradation</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span><strong className="text-slate-700">Pcomp Spread &gt;5 bar:</strong> Suggests differences in compression rings, timing, or exhaust valve condition</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span><strong className="text-slate-700">High Delta from Average:</strong> A cylinder performing significantly outside the fleet average warrants individual inspection</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span><strong className="text-slate-700">Pmax / Pcomp:</strong> Green &lt;3 bar | Amber 3–5 bar | Red &gt;5 bar from average</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span><strong className="text-slate-700">Mean Indicated Pressure:</strong> Green &lt;0.5 bar | Amber 0.5–1 bar | Red &gt;1 bar from average</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span><strong className="text-slate-700">Exhaust Temp:</strong> Green &lt;30°C | Amber 30–50°C | Red &gt;50°C from average</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span><strong className="text-slate-700">Other parameters:</strong> Green ±5% of avg | Amber 5–10% | Red &gt;10%</span>
          </li>
        </ul>
      </div>
    </div>
  )
}
