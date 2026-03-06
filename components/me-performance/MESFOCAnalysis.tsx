'use client'

import { useMemo } from 'react'
import {
  LineChart, Line, ComposedChart, Scatter, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, Cell,
} from 'recharts'
import { MePerformanceDoc } from '@/lib/types'
import { fmt, formatMonth } from '@/lib/utils'
import type { VesselBaselineData } from '@/lib/baseline-types'
import {
  getBaselineValues, getDeviation, getDeviationStatus,
  statusTextClass, statusBorderClass, generateBaselineCurve, fmtDev,
} from '@/lib/baseline-utils'
import {
  getLoad, getSFOC, getIsoSFOC, getShaftPower, getFoConsumptionLh,
  getLCV,
} from './helpers'
import { getFuel, getFlowmeter } from '@/lib/utils'

interface Props {
  doc: MePerformanceDoc
  allDocs: MePerformanceDoc[]
  baseline: VesselBaselineData | null
}

const LCV_REF = 42.7

function KpiCard({
  title, value, unit, sub, color = 'text-slate-800'
}: { title: string; value: string; unit?: string; sub?: string; color?: string }) {
  return (
    <div className="glass-card-recessed p-4 rounded-xl">
      <div className="label-xs mb-1.5">{title}</div>
      <div className={`text-2xl font-light ${color}`}>{value}</div>
      {unit && <div className="text-xs text-slate-400 mt-0.5">{unit}</div>}
      {sub && <div className="text-xs text-slate-500 mt-1">{sub}</div>}
    </div>
  )
}

function FuelCell({ label, value, unit }: { label: string; value: string | number | null | undefined; unit?: string }) {
  return (
    <div className="glass-card-recessed p-3 rounded-xl">
      <div className="label-xs mb-1">{label}</div>
      <div className="text-sm font-medium text-slate-700">
        {value !== null && value !== undefined && value !== '' ? String(value) : '—'}
        {unit && <span className="text-xs text-slate-400 ml-1">{unit}</span>}
      </div>
    </div>
  )
}

export default function MESFOCAnalysis({ doc, allDocs, baseline }: Props) {
  const load = getLoad(doc)
  const sfoc = getSFOC(doc)
  const fuel = getFuel(doc)
  const flowmeter = getFlowmeter(doc)
  const sfocIso = getIsoSFOC(doc)
  const bv = useMemo(() => getBaselineValues(baseline, load), [baseline, load])
  const sfocDev = getDeviation(sfoc, bv.sfoc)
  const sfocIsoDev = getDeviation(sfocIso, bv.sfoc)
  const sfocStatus = getDeviationStatus(sfocDev)
  const sfocIsoStatus = getDeviationStatus(sfocIsoDev)

  // Historical SFOC trend — baseline recalculated at each month's actual load
  const historicalTrend = useMemo(() =>
    allDocs.map(d => {
      const l = getLoad(d)
      const bvD = getBaselineValues(baseline, l)
      return {
        month: formatMonth(d.reportMonth),
        sfoc: getSFOC(d) || null,
        baseline: bvD.sfoc,
        load: l || null,
      }
    }).filter(d => d.sfoc !== null),
    [allDocs, baseline]
  )

  // Monthly deviation from baseline
  const monthlyDeviation = useMemo(() =>
    allDocs.map(d => {
      const s = getSFOC(d)
      const l = getLoad(d)
      const bvD = getBaselineValues(baseline, l)
      const dev = getDeviation(s, bvD.sfoc)
      return {
        month: formatMonth(d.reportMonth),
        deviation: dev !== null ? Math.round(dev * 10) / 10 : null,
      }
    }).filter(d => d.deviation !== null),
    [allDocs, baseline]
  )

  // SFOC vs Load scatter (historical)
  const scatterPoints = useMemo(() =>
    allDocs.map((d, i) => ({
      load: getLoad(d),
      sfoc: getSFOC(d) || null,
      month: formatMonth(d.reportMonth),
      isCurrent: d.reportMonth === doc.reportMonth,
    })).filter(d => d.sfoc !== null && d.load > 0),
    [allDocs, doc.reportMonth]
  )

  // Polynomial baseline curve
  const baselineCurve = useMemo(() =>
    generateBaselineCurve(baseline?.shop_trial?.sfoc_vs_load, 61)
      .map(p => ({ load: p.x, sfoc: p.baseline })),
    [baseline]
  )

  // Trend: compare last 3 SFOC readings (chronological order)
  const sfocTrend = useMemo(() => {
    const sorted = [...allDocs]
      .sort((a, b) => a.reportMonth.localeCompare(b.reportMonth))
      .map(d => getSFOC(d))
      .filter(v => v > 0)
    if (sorted.length < 2) return 'stable'
    const last = sorted[sorted.length - 1]
    const ref  = sorted[Math.max(0, sorted.length - 3)]
    const pct  = ((last - ref) / ref) * 100
    if (pct > 2)  return 'up'
    if (pct < -2) return 'down'
    return 'stable'
  }, [allDocs])

  // Stats
  const sfocValues = allDocs.map(d => getSFOC(d)).filter(v => v > 0)
  const sfocHistAvg = sfocValues.length ? sfocValues.reduce((a, b) => a + b, 0) / sfocValues.length : null
  const sfocMin = sfocValues.length ? Math.min(...sfocValues) : null
  const sfocMax = sfocValues.length ? Math.max(...sfocValues) : null

  const lcv = getLCV(doc)
  const kFactor = lcv && sfocIso && sfoc
    ? ((1 - sfocIso / sfoc) * 100).toFixed(2)
    : null

  return (
    <div className="space-y-4">
      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KpiCard
          title="Current SFOC"
          value={fmt(sfoc, 2)}
          unit="g/kWh"
          sub={`At ${fmt(load, 2)}% load`}
          color={statusTextClass(sfocStatus)}
        />
        <KpiCard
          title="ISO Corrected SFOC"
          value={sfocIso !== null ? fmt(sfocIso, 2) : '—'}
          unit="g/kWh"
          sub={kFactor !== null ? `K factor: ${kFactor}%` : undefined}
          color={statusTextClass(sfocIsoStatus)}
        />
        <KpiCard
          title="Baseline SFOC"
          value={bv.sfoc !== null ? fmt(bv.sfoc, 2) : '—'}
          unit="g/kWh"
          sub={`Expected at ${fmt(load, 2)}% load`}
        />
        <div className={`rounded-xl p-4 border ${statusBorderClass(sfocStatus)}`}>
          <div className="label-xs mb-1.5">Deviation</div>
          <div className={`text-2xl font-light ${statusTextClass(sfocStatus)}`}>
            {fmtDev(sfocDev)}
            {sfocDev !== null && <span className="text-lg ml-0.5">{sfocDev > 0 ? '↓' : '↑'}</span>}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {sfocDev !== null && Math.abs(sfocDev) > 5 ? 'Needs attention' : 'Within range'}
          </div>
        </div>
        <KpiCard
          title="Historical Average"
          value={sfocHistAvg !== null ? fmt(sfocHistAvg, 2) : '—'}
          unit="g/kWh"
          sub={sfocMin && sfocMax ? `Range: ${fmt(sfocMin, 2)} – ${fmt(sfocMax, 2)}` : undefined}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Historical trend chart — dual Y axis */}
        <div className="glass-card p-4">
          <div className="panel-title">SFOC Historical Trend</div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={historicalTrend} margin={{ top: 5, right: 45, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 10 }} />
              <YAxis yAxisId="sfoc" tick={{ fill: '#94a3b8', fontSize: 10 }} domain={['auto', 'auto']} width={50}
                label={{ value: 'g/kWh', angle: -90, position: 'insideLeft', offset: 10, fontSize: 10, fill: '#94a3b8' }} />
              <YAxis yAxisId="load" orientation="right" tick={{ fill: '#94a3b8', fontSize: 10 }}
                domain={[0, 100]} width={40} unit="%" tickCount={5}
                label={{ value: 'Load %', angle: 90, position: 'insideRight', offset: 10, fontSize: 10, fill: '#94a3b8' }} />
              <Tooltip formatter={(v: number, name: string) =>
                name === 'Load %' ? [`${Number(v).toFixed(1)}%`, name] : [`${Number(v).toFixed(2)} g/kWh`, name]
              } />
              <Line yAxisId="sfoc" type="monotone" dataKey="baseline" name="Baseline SFOC" stroke="#22c55e" strokeWidth={2}
                strokeDasharray="4 2" dot={false} connectNulls />
              <Line yAxisId="sfoc" type="monotone" dataKey="sfoc" name="Actual SFOC" stroke="#3b82f6" strokeWidth={2}
                dot={{ fill: '#3b82f6', r: 4 }} connectNulls />
              <Line yAxisId="load" type="monotone" dataKey="load" name="Load %" stroke="#94a3b8" strokeWidth={1.5}
                strokeDasharray="2 2" dot={false} connectNulls />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* SFOC vs Load scatter */}
        <div className="glass-card p-4">
          <div className="panel-title">SFOC vs Engine Load (%)</div>
          <ResponsiveContainer width="100%" height={240}>
            <ComposedChart margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="load" name="Load" type="number" unit="%" tick={{ fill: '#94a3b8', fontSize: 10 }}
                domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} />
              <YAxis dataKey="sfoc" tick={{ fill: '#94a3b8', fontSize: 10 }} domain={['auto', 'auto']} width={50}
                label={{ value: 'g/kWh', angle: -90, position: 'insideLeft', offset: 10, fontSize: 10, fill: '#94a3b8' }} />
              <Tooltip formatter={(v: number, name: string) => [`${Number(v).toFixed(2)} g/kWh`, name]} />
              {baselineCurve.length > 0 && (
                <Line data={baselineCurve} dataKey="sfoc" type="monotone"
                  stroke="#22c55e" strokeWidth={2} dot={false} name="Shop Trial Baseline"
                  legendType="line" isAnimationActive={false} />
              )}
              <Scatter data={scatterPoints.filter(p => !p.isCurrent)} dataKey="sfoc" fill="#3b82f6" name="Historical" />
              <Scatter data={scatterPoints.filter(p => p.isCurrent)} dataKey="sfoc" fill="#f59e0b" name="Latest" shape="triangle" />
              <Legend verticalAlign="top" wrapperStyle={{ fontSize: 11, paddingBottom: 4 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Monthly deviation bar chart */}
        <div className="glass-card p-4">
          <div className="panel-title">Monthly SFOC Deviation</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={monthlyDeviation} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 10 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} unit="%" width={42} />
              <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`]} />
              <Bar dataKey="deviation" name="Deviation" radius={[3, 3, 0, 0]}>
                {monthlyDeviation.map((entry, i) => {
                  const abs = Math.abs(entry.deviation ?? 0)
                  const color = abs <= 5 ? '#22c55e' : abs <= 10 ? '#f59e0b' : '#ef4444'
                  return <Cell key={i} fill={color} />
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="flex items-center gap-4 mt-2 text-xs">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" />≤5%</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-amber-500 inline-block" />5-10%</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-red-500 inline-block" />&gt;10%</span>
          </div>
        </div>

        {/* Calculation details */}
        <div className="glass-card p-4">
          <div className="panel-title">SFOC Calculation Details</div>
          <div className="space-y-2 text-sm">
            <div className="grid grid-cols-2 gap-x-4">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Fuel Consumption</span>
                <span className="font-medium">{getFoConsumptionLh(doc) > 0 ? `${fmt(getFoConsumptionLh(doc), 0)} L/h` : '—'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Shaft Power</span>
                <span className="font-medium">{fmt(getShaftPower(doc), 0)} kW</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">LCV</span>
                <span className="font-medium">{lcv ? `${fmt(lcv, 2)} MJ/kg` : '—'}</span>
              </div>
            </div>

            <div className="glass-card-recessed rounded-xl p-3 mt-3 font-mono text-xs text-slate-600 space-y-1">
              <div className="text-slate-400 font-sans text-[10px] uppercase tracking-wide mb-1">ISO Correction (ISO 3046)</div>
              {lcv > 0 && sfocIso !== null ? (
                <>
                  <div>SFOC<sub>ISO</sub> = SFOC × (LCV / {LCV_REF})</div>
                  <div>= {fmt(sfoc, 2)} × ({fmt(lcv, 3)} / {LCV_REF})</div>
                  <div className="text-blue-600 font-semibold">= {fmt(sfocIso, 2)} g/kWh</div>
                </>
              ) : (
                <div className="font-sans text-amber-600 text-[11px]">
                  Cannot compute — LCV not reported in this period.
                  Chief Engineer must enter fuel LCV on the performance form.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Fuel Oil Properties */}
      <div className="glass-card p-5">
        <div className="panel-title">Fuel Oil Properties</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
          <FuelCell label="FO Grade" value={fuel?.foGrade} />
          <FuelCell label="Density @15°C" value={fuel?.['foDensity(at15(°C)Kg/M3)']} unit="kg/m³" />
          <FuelCell label="Corrected Density" value={fuel?.['foCorrectedDensity(Kg/m3)']} unit="kg/m³" />
          <FuelCell label="Viscosity @50°C" value={fuel?.['foViscosity(at50°C)']} unit="cSt" />
          <FuelCell label="LCV" value={fuel?.['foLCV(MJ/Kg)'] ?? fuel?.['correctedLCV(MJ/kg)']} unit="MJ/kg" />
          <FuelCell label="Sulphur" value={fuel?.['foSulphur(%)']} unit="%" />
          <FuelCell label="FO Temp @ Engine" value={fuel?.['foTempAtEngine(°C)']} unit="°C" />
          <FuelCell label="FO Pressure" value={fuel?.['foPressure(Bar)']} unit="Bar" />
          <FuelCell label="FO Consumption" value={fuel?.['foConsumption(MT/Hr)']} unit="MT/hr" />
          <FuelCell label="FM Start Counter" value={flowmeter?.meFoFlowmeterStartCounter} />
          <FuelCell label="FM Stop Counter" value={flowmeter?.meFoFlowmeterStopCounter} />
          <FuelCell label="FM Start Time" value={flowmeter?.meFoFlowmeterStartTime} />
        </div>
      </div>

      {/* Analysis Summary */}
      <div className="glass-card p-5">
        <div className="text-[10px] uppercase tracking-wider text-slate-400 font-medium mb-4">Analysis Summary</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
            <h4 className="font-medium text-slate-700 mb-3">Current Status</h4>
            <ul className="text-sm text-slate-600 space-y-2">
              <li className="flex items-start gap-2"><span className="text-blue-500">•</span>
                Current SFOC: <strong className="text-slate-800 ml-1">{fmt(sfoc, 2)} g/kWh</strong>
              </li>
              {sfocIso !== null && (
                <li className="flex items-start gap-2"><span className="text-blue-500">•</span>
                  ISO Corrected SFOC: <strong className="text-slate-800 ml-1">{fmt(sfocIso, 2)} g/kWh</strong>
                </li>
              )}
              {bv.sfoc !== null && (
                <li className="flex items-start gap-2"><span className="text-blue-500">•</span>
                  Baseline at {fmt(load, 1)}% load: <strong className="text-slate-800 ml-1">{fmt(bv.sfoc, 2)} g/kWh</strong>
                </li>
              )}
              {sfocDev !== null && (
                <li className="flex items-start gap-2"><span className="text-blue-500">•</span>
                  Deviation: <strong className={`ml-1 ${sfocStatus === 'good' ? 'text-emerald-600' : sfocStatus === 'warning' ? 'text-amber-600' : 'text-red-600'}`}>
                    {sfocDev > 0 ? '+' : ''}{sfocDev.toFixed(1)}%
                  </strong>
                </li>
              )}
              <li className="flex items-start gap-2"><span className="text-blue-500">•</span>
                Trend: <strong className="ml-1">{sfocTrend === 'up' ? '↑ Rising' : sfocTrend === 'down' ? '↓ Improving' : '→ Stable'}</strong>
              </li>
            </ul>
          </div>
          <div className={`rounded-xl p-4 border ${
            sfocStatus === 'good'    ? 'bg-emerald-50 border-emerald-200' :
            sfocStatus === 'warning' ? 'bg-amber-50 border-amber-200' :
                                       'bg-red-50 border-red-200'
          }`}>
            <h4 className={`font-medium mb-3 ${
              sfocStatus === 'good' ? 'text-emerald-800' : sfocStatus === 'warning' ? 'text-amber-800' : 'text-red-800'
            }`}>Recommendations</h4>
            <ul className="text-sm text-slate-600 space-y-2">
              {sfocStatus === 'critical' && (<>
                <li className="flex items-start gap-2"><span className="text-red-500">•</span>High SFOC deviation detected — investigate fuel system</li>
                <li className="flex items-start gap-2"><span className="text-red-500">•</span>Check fuel injection timing and pressure</li>
                <li className="flex items-start gap-2"><span className="text-red-500">•</span>Verify fuel quality, LCV, and temperature</li>
              </>)}
              {sfocStatus === 'warning' && (<>
                <li className="flex items-start gap-2"><span className="text-amber-500">•</span>SFOC slightly elevated — monitor closely</li>
                <li className="flex items-start gap-2"><span className="text-amber-500">•</span>Consider checking fuel pump index settings</li>
              </>)}
              {sfocStatus === 'good' && (<>
                <li className="flex items-start gap-2"><span className="text-emerald-500">•</span>SFOC within normal operating range</li>
                <li className="flex items-start gap-2"><span className="text-emerald-500">•</span>Continue regular monitoring</li>
              </>)}
              {sfocTrend === 'up' && <li className="flex items-start gap-2"><span className="text-amber-500">•</span>SFOC trending upward — schedule maintenance check</li>}
              {sfocTrend === 'down' && <li className="flex items-start gap-2"><span className="text-emerald-500">•</span>SFOC improving over recent months — good trend</li>}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
