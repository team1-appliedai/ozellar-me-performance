'use client'

import { useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { MePerformanceDoc } from '@/lib/types'
import { fmt, toNum, getUnit, getAverage, getUnitKeys, deviationColorStr } from '@/lib/utils'

interface Props {
  doc: MePerformanceDoc
}

type ParamKey =
  | 'pMax(Bar)'
  | 'pComp(Bar)'
  | 'exhaustTemp(°C)'
  | 'indicatedPressure(Bar)'
  | 'meanEffectivePresure(Bar)'
  | 'indicatedPower(kW)'
  | 'jcwTempOutlet(°C)'
  | 'pcoTempOutlet(°C)'
  | 'pumpMark/FuelIndex'

const PARAM_OPTIONS: { key: ParamKey; label: string; avgKey?: string }[] = [
  { key: 'pMax(Bar)', label: 'Pmax (Bar)', avgKey: 'averagePmax(Bar)' },
  { key: 'pComp(Bar)', label: 'Pcomp (Bar)', avgKey: 'averagePcomp(Bar)' },
  { key: 'exhaustTemp(°C)', label: 'Exhaust Temp (°C)', avgKey: 'averageExhaustTemp(°C)' },
  { key: 'indicatedPressure(Bar)', label: 'Indicated Pr (Bar)' },
  { key: 'meanEffectivePresure(Bar)', label: 'Mean Effective Pr (Bar)', avgKey: 'averageMeanEffectivePresure(Bar)' },
  { key: 'indicatedPower(kW)', label: 'Indicated Power (kW)', avgKey: 'averageIndicatedPower(kW)' },
  { key: 'jcwTempOutlet(°C)', label: 'JCW Outlet Temp (°C)', avgKey: 'averageJcwTempOutlet(°C)' },
  { key: 'pcoTempOutlet(°C)', label: 'PCO Outlet Temp (°C)', avgKey: 'averagePcoTempOutlet(°C)' },
  { key: 'pumpMark/FuelIndex', label: 'Pump Mark / Fuel Index', avgKey: 'averagePumpMark/FuelIndex' },
]

const BAR_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#f97316']

export default function CylinderBalance({ doc }: Props) {
  const [paramIdx, setParamIdx] = useState(0)
  const param = PARAM_OPTIONS[paramIdx]
  const units = getUnitKeys(doc)
  const avg = getAverage(doc)

  const data = units.map((uk) => {
    const unit = getUnit(doc, uk)
    const val = unit ? toNum(unit[param.key as keyof typeof unit] as any) : null
    return { name: uk.replace('unit', 'U'), value: val }
  })

  const values = data.map((d) => d.value).filter((v): v is number => v !== null)
  const min = values.length ? Math.min(...values) : null
  const max = values.length ? Math.max(...values) : null
  const mean = values.length ? values.reduce((a, b) => a + b, 0) / values.length : null
  const spread = min !== null && max !== null ? max - min : null
  const spreadPct = mean && spread !== null ? ((spread / mean) * 100).toFixed(1) : null

  const avgVal = param.avgKey && avg ? toNum((avg as any)[param.avgKey]) : mean

  return (
    <section className="glass-card p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="panel-title mb-0">Cylinder Balance</h2>
        <select
          value={paramIdx}
          onChange={(e) => setParamIdx(Number(e.target.value))}
          className="bg-white/80 border border-slate-200 text-slate-700 text-xs rounded-xl px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-400"
        >
          {PARAM_OPTIONS.map((p, i) => (
            <option key={p.key} value={i}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} />
          <YAxis tick={{ fill: '#64748b', fontSize: 11 }} width={50} />
          <Tooltip />
          {avgVal !== null && (
            <ReferenceLine y={avgVal} stroke="#f59e0b" strokeDasharray="4 2" label={{ value: `Avg ${fmt(avgVal)}`, fill: '#f59e0b', fontSize: 10 }} />
          )}
          <Bar dataKey="value" name={param.label} radius={[3, 3, 0, 0]}>
            {data.map((_, i) => (
              <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Stats row */}
      <div className="mt-3 grid grid-cols-5 gap-2 text-center text-xs">
        {[
          { label: 'Min', value: fmt(min) },
          { label: 'Max', value: fmt(max) },
          { label: 'Average', value: fmt(mean) },
          { label: 'Spread', value: fmt(spread) },
          { label: 'Spread %', value: spreadPct ? `${spreadPct}%` : '—' },
        ].map((s) => (
          <div key={s.label} className="glass-card-recessed p-2">
            <div className="text-slate-500">{s.label}</div>
            <div className="text-slate-800 font-medium mt-0.5">{s.value}</div>
          </div>
        ))}
      </div>

      {/* Deviation cards */}
      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        {[
          { label: 'Max Pmax Dev', value: doc.maxPmaxDeviation },
          { label: 'Max Pcomp Dev', value: doc.maxPcomDeviation },
          { label: 'Exh Temp Dev', value: doc.unitExhTempDeviation },
        ].map((d) => (
          <div key={d.label} className="glass-card-recessed p-2">
            <div className="text-slate-500">{d.label}</div>
            <div className={`font-medium mt-0.5 ${deviationColorStr(d.value)}`}>
              {d.value ?? '—'}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
