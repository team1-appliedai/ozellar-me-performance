'use client'

import { useMemo } from 'react'
import {
  LineChart, Line, ComposedChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'
import { MePerformanceDoc } from '@/lib/types'
import { fmt, formatMonth } from '@/lib/utils'
import type { VesselBaselineData } from '@/lib/baseline-types'
import {
  getBaselineValues, getDeviation, getDeviationStatus,
  statusTextClass, statusBorderClass, generateBaselineCurve, fmtDev,
} from '@/lib/baseline-utils'
import {
  getLoad, getTcRPM, getExhBeforeTC, getExhAfterTC,
  getAirCoolerInletTemp, getAirCoolerOutletTemp, getCwInletTemp, getCwOutletTemp,
  getScavPress,
} from './helpers'
import { getTurbo, toNum } from '@/lib/utils'

interface Props {
  doc: MePerformanceDoc
  allDocs: MePerformanceDoc[]
  baseline: VesselBaselineData | null
}

function KpiCard({ title, value, unit, sub, statusDev }: {
  title: string; value: string; unit?: string; sub?: string; statusDev?: number | null
}) {
  const status = getDeviationStatus(statusDev ?? null)
  return (
    <div className="glass-card-recessed rounded-xl p-4">
      <div className="label-xs mb-1.5">{title}</div>
      <div className={`text-2xl font-light ${statusDev !== undefined ? statusTextClass(status) : 'text-slate-800'}`}>
        {value}
        {unit && <span className="text-sm text-slate-400 ml-1">{unit}</span>}
      </div>
      {sub && <div className="text-xs text-slate-400 mt-1">{sub}</div>}
    </div>
  )
}

export default function METCPerformance({ doc, allDocs, baseline }: Props) {
  const tc1 = getTurbo(doc)?.tc1 ?? null
  const load = getLoad(doc)
  const tcRpm = getTcRPM(doc)
  const exhBefore = getExhBeforeTC(doc)
  const exhAfter = getExhAfterTC(doc)
  const scavPress = getScavPress(doc)
  const bv = useMemo(() => getBaselineValues(baseline, load), [baseline, load])

  const tcRpmDev = getDeviation(tcRpm, bv.tcRpm)
  const exhBeforeDev = getDeviation(exhBefore, bv.exhaustBeforeTC)
  const exhAfterDev = getDeviation(exhAfter, bv.exhaustAfterTC)
  const scavDev = getDeviation(scavPress, bv.scavengePressure)

  // Historical TC RPM trend — baseline recalculated at each month's actual load
  const tcRpmTrend = useMemo(() =>
    allDocs.map(d => {
      const l = getLoad(d)
      const bvD = getBaselineValues(baseline, l)
      return {
        month: formatMonth(d.reportMonth),
        tcRpm: getTcRPM(d) || null,
        baseline: bvD.tcRpm,
      }
    }).filter(d => d.tcRpm !== null),
    [allDocs, baseline]
  )

  // TC RPM vs Load scatter
  const tcScatterPoints = useMemo(() =>
    allDocs.map(d => ({
      load: getLoad(d),
      tcRpm: getTcRPM(d) || null,
      isCurrent: d.reportMonth === doc.reportMonth,
    })).filter(d => d.tcRpm !== null && d.load > 0),
    [allDocs, doc.reportMonth]
  )

  // Baseline curve for TC RPM vs load
  const tcBaselineCurve = useMemo(() =>
    generateBaselineCurve(baseline?.shop_trial?.tc_rpm_vs_load, 61)
      .map(p => ({ load: p.x, tcRpm: p.baseline })),
    [baseline]
  )

  return (
    <div className="space-y-4">
      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard
          title="TC RPM (Avg)"
          value={fmt(tcRpm, 0)}
          unit="RPM"
          sub={bv.tcRpm ? `Baseline: ${fmt(bv.tcRpm, 0)} RPM` : undefined}
          statusDev={tcRpmDev}
        />
        <KpiCard
          title="Exh Before TC"
          value={fmt(exhBefore, 2)}
          unit="°C"
          sub={bv.exhaustBeforeTC ? `Baseline: ${fmt(bv.exhaustBeforeTC, 2)}°C` : undefined}
          statusDev={exhBeforeDev}
        />
        <KpiCard
          title="Exh After TC"
          value={fmt(exhAfter, 2)}
          unit="°C"
          sub={bv.exhaustAfterTC ? `Baseline: ${fmt(bv.exhaustAfterTC, 2)}°C` : undefined}
          statusDev={exhAfterDev}
        />
        <KpiCard
          title="Scavenge Pressure"
          value={fmt(scavPress, 3)}
          unit="bar"
          sub={bv.scavengePressure ? `Baseline: ${fmt(bv.scavengePressure, 3)} bar` : undefined}
          statusDev={scavDev}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* TC RPM trend */}
        <div className="glass-card p-4">
          <div className="panel-title">TC RPM Historical Trend</div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={tcRpmTrend} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 10 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} domain={['auto', 'auto']} width={60} />
              <Tooltip />
              <Line type="monotone" dataKey="baseline" name="Baseline" stroke="#22c55e" strokeWidth={2}
                strokeDasharray="4 2" dot={false} connectNulls />
              <Line type="monotone" dataKey="tcRpm" name="TC RPM" stroke="#8b5cf6" strokeWidth={2}
                dot={{ fill: '#8b5cf6', r: 4 }} connectNulls />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* TC RPM vs Load */}
        <div className="glass-card p-4">
          <div className="panel-title">TC RPM vs Engine Load</div>
          <ResponsiveContainer width="100%" height={240}>
            <ComposedChart margin={{ top: 5, right: 20, left: 0, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="load" name="Load" type="number" unit="%" tick={{ fill: '#94a3b8', fontSize: 10 }} domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                label={{ value: 'Load (%)', position: 'insideBottom', offset: -10, fontSize: 10, fill: '#94a3b8' }} />
              <YAxis dataKey="tcRpm" tick={{ fill: '#94a3b8', fontSize: 10 }} domain={['auto', 'auto']} width={60} />
              <Tooltip />
              {tcBaselineCurve.length > 0 && (
                <Line data={tcBaselineCurve} dataKey="tcRpm" type="monotone"
                  stroke="#22c55e" strokeWidth={2} dot={false} name="Baseline" legendType="line" isAnimationActive={false} />
              )}
              <Scatter data={tcScatterPoints.filter(p => !p.isCurrent)} dataKey="tcRpm" fill="#8b5cf6" name="Historical" />
              <Scatter data={tcScatterPoints.filter(p => p.isCurrent)} dataKey="tcRpm" fill="#f59e0b" name="Current" shape="triangle" />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Deviation summary + Air Cooler */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="glass-card p-4">
          <div className="panel-title">TC Parameter Deviations</div>
          {[
            { label: 'TC RPM', actual: tcRpm, baseline: bv.tcRpm, unit: 'RPM', dev: tcRpmDev },
            { label: 'Exhaust Before TC', actual: exhBefore, baseline: bv.exhaustBeforeTC, unit: '°C', dev: exhBeforeDev },
            { label: 'Exhaust After TC',  actual: exhAfter,  baseline: bv.exhaustAfterTC,  unit: '°C', dev: exhAfterDev },
            { label: 'Scavenge Pressure', actual: scavPress, baseline: bv.scavengePressure, unit: 'bar', dev: scavDev },
          ].map(item => {
            const status = getDeviationStatus(item.dev)
            return (
              <div key={item.label} className={`rounded-xl p-3 border mb-2 ${statusBorderClass(status)}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-medium text-slate-600">{item.label}</div>
                    <div className="text-sm text-slate-500 mt-0.5">
                      Actual: <span className="font-medium text-slate-700">{fmt(item.actual, 2)} {item.unit}</span>
                      {item.baseline !== null && (
                        <span className="ml-2 text-slate-400">Baseline: {fmt(item.baseline, 2)} {item.unit}</span>
                      )}
                    </div>
                  </div>
                  <div className={`text-xl font-light ${statusTextClass(status)}`}>{fmtDev(item.dev)}</div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="glass-card p-4">
          <div className="panel-title">Air Cooler</div>
          {[
            { label: 'Air Before',  value: fmt(getAirCoolerInletTemp(doc), 2),  unit: '°C' },
            { label: 'Air After',   value: fmt(getAirCoolerOutletTemp(doc), 2), unit: '°C' },
            { label: 'CW Before',   value: fmt(getCwInletTemp(doc), 2),  unit: '°C' },
            { label: 'CW After',    value: fmt(getCwOutletTemp(doc), 2), unit: '°C' },
          ].map(row => (
            <div key={row.label} className="flex justify-between items-center py-2.5 border-b border-slate-100 last:border-0">
              <span className="text-sm text-slate-500">{row.label}</span>
              <span className="text-sm font-medium text-slate-700">{row.value} <span className="text-slate-400 font-normal">{row.unit}</span></span>
            </div>
          ))}
        </div>
      </div>

      {/* TC Operating Data */}
      <div className="glass-card p-5">
        <div className="panel-title">TC Operating Data (TC1)</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
          <KpiCard title="Exh Gas Temp Inlet"   value={fmt(toNum(tc1?.['exhaustGasTempT/CInlet(°C)']))}    unit="°C" />
          <KpiCard title="Exh Gas Temp Outlet"  value={fmt(toNum(tc1?.['exhaustGasTempT/COutlet(°C)']))}   unit="°C" />
          <KpiCard title="Air Inlet Temp"        value={fmt(toNum(tc1?.['turbochargerAirInletTemp(°C)']))}  unit="°C" />
          <KpiCard title="LO Pressure Inlet"    value={fmt(toNum(tc1?.['loPressT/CInlet(Bar)']))}           unit="Bar" />
          <KpiCard title="LO Temp Inlet"        value={fmt(toNum(tc1?.['loTempT/CInlet(°C)']))}             unit="°C" />
          <KpiCard title="LO Temp Outlet"       value={fmt(toNum(tc1?.['loTempT/COutlet(°C)']))}            unit="°C" />
          <KpiCard title="Filter Pressure Drop" value={fmt(toNum(tc1?.['pressureDropAcrossT/CFilter(mmHշO)']))} unit="mmH₂O" />
          <KpiCard title="Exhaust Bypass Valve" value={fmt(toNum(tc1?.['exhaustBypassValue(%)']))}           unit="%" />
          {tc1?.variableTurbineAreaActualNozPos && (
            <KpiCard title="VTA Nozzle Position" value={String(tc1.variableTurbineAreaActualNozPos)} />
          )}
        </div>
      </div>

      {/* Analysis Notes */}
      <div className="glass-card p-5">
        <div className="text-[10px] uppercase tracking-wider text-slate-400 font-medium mb-4">TC Performance Analysis Notes</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-200">
            <h4 className="font-medium text-emerald-800 mb-2">Indicators of Good TC Performance</h4>
            <ul className="text-sm text-slate-600 space-y-1.5">
              <li className="flex items-start gap-2"><span className="text-emerald-500">•</span>TC RPM within ±5% of baseline at same load</li>
              <li className="flex items-start gap-2"><span className="text-emerald-500">•</span>Linear relationship between scavenge pressure and TC RPM</li>
              <li className="flex items-start gap-2"><span className="text-emerald-500">•</span>Consistent temperature drop across turbine</li>
              <li className="flex items-start gap-2"><span className="text-emerald-500">•</span>No sudden changes in TC RPM trend over time</li>
            </ul>
          </div>
          <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
            <h4 className="font-medium text-amber-800 mb-2">Warning Signs</h4>
            <ul className="text-sm text-slate-600 space-y-1.5">
              <li className="flex items-start gap-2"><span className="text-amber-500">•</span>TC RPM deviation &gt;10% from baseline — possible fouling or nozzle ring erosion</li>
              <li className="flex items-start gap-2"><span className="text-amber-500">•</span>Scattered TC RPM vs scavenge pressure relationship</li>
              <li className="flex items-start gap-2"><span className="text-amber-500">•</span>Decreasing temperature drop across turbine (turbine side fouling)</li>
              <li className="flex items-start gap-2"><span className="text-amber-500">•</span>Progressive deviation increase over time — schedule TC inspection</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
