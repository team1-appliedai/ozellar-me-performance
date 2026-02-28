'use client'

import { useMemo, useState } from 'react'
import { MePerformanceDoc } from '@/lib/types'
import { fmt } from '@/lib/utils'
import type { VesselBaselineData } from '@/lib/baseline-types'
import {
  getBaselineValues, getDeviation, getDeviationStatus,
  statusBgClass, statusTextClass, fmtDev, type Status,
} from '@/lib/baseline-utils'
import {
  getLoad, getEngineRPM, getRunningHrs, getSFOC, getIsoSFOC,
  getAvgPmax, getAvgPcomp, getAvgExhTemp, getScavPress, getScavTemp,
  getTcRPM, getExhBeforeTC, getExhAfterTC,
  getAirCoolerInletTemp, getAirCoolerOutletTemp, getCwInletTemp, getCwOutletTemp,
  getFoTempC, getFoViscosity, getLCV, getFoConsumptionLh,
  getCylOilConsumption, getCylOilFeedRate, getCylinders,
} from './helpers'

interface Props {
  doc: MePerformanceDoc
  allDocs: MePerformanceDoc[]
  baseline: VesselBaselineData | null
}

function StatusDot({ status }: { status: Status }) {
  const colors: Record<Status, string> = {
    good: 'bg-emerald-500',
    warning: 'bg-amber-500',
    critical: 'bg-red-500',
    none: 'bg-slate-300',
  }
  return <span className={`inline-block w-2 h-2 rounded-full ${colors[status]}`} />
}

function TrendArrow({ current, previous, invertColor = false }: {
  current: number; previous: number; invertColor?: boolean
}) {
  if (!current || !previous || previous === 0) return null
  const pct = ((current - previous) / previous) * 100
  if (Math.abs(pct) < 1) return <span className="text-slate-400 text-xs ml-1">→</span>
  const isUp = pct > 0
  const color = invertColor
    ? (isUp ? 'text-red-500' : 'text-emerald-500')
    : (isUp ? 'text-amber-500' : 'text-blue-500')
  return (
    <span className={`${color} text-xs ml-1 font-medium`} title={`${pct >= 0 ? '+' : ''}${pct.toFixed(1)}% vs previous`}>
      {isUp ? '↑' : '↓'}
    </span>
  )
}

function CylBox({
  label, value, unit, bgClass
}: { label: string; value: string; unit: string; bgClass: string }) {
  return (
    <div className={`${bgClass} rounded-lg p-1.5 text-center min-w-[56px]`}>
      <div className="text-white font-bold text-sm leading-tight">{value}</div>
      <div className="text-white/70 text-[9px]">{unit}</div>
      <div className="text-white/60 text-[9px]">{label}</div>
    </div>
  )
}

function MetricBlock({ label, value, unit, sub }: {
  label: string; value: string; unit?: string; sub?: string
}) {
  return (
    <div className="text-center">
      <div className="label-xs mb-0.5">{label}</div>
      <div className="flex items-baseline justify-center gap-1">
        <span className="text-2xl font-light text-slate-800">{value}</span>
        {unit && <span className="text-xs text-slate-400">{unit}</span>}
      </div>
      {sub && <div className="text-[10px] text-slate-400 mt-0.5">{sub}</div>}
    </div>
  )
}

function SideCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl p-3 backdrop-blur-sm"
      style={{
        background: 'rgba(255,255,255,0.72)',
        border: '1.5px solid rgba(148,163,184,0.35)',
        boxShadow: '0 2px 8px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.9)',
      }}>
      <div className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold mb-3">{title}</div>
      {children}
    </div>
  )
}

function SideRow({ label, value, unit, color }: { label: string; value: string; unit?: string; color?: string }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
      <span className="text-xs text-slate-500">{label}</span>
      <span className={`text-xs font-medium ${color ?? 'text-slate-700'}`}>
        {value}{unit && <span className="text-slate-400 ml-0.5 font-normal">{unit}</span>}
      </span>
    </div>
  )
}

function generateInsights(params: {
  sfocDev: number | null; tcRpmDev: number | null; scavDev: number | null
  exhBeforeDev: number | null; cylWithStatus: { pmaxStatus: string; pcompStatus: string; exhStatus: string }[]
  sfoc: number; bvSfoc: number | null; tcRpm: number; bvTcRpm: number | null
  scavPress: number; bvScav: number | null; avgExhTemp: number; bvExh: number | null
}): { level: 'good' | 'warning' | 'critical'; text: string }[] {
  const findings: { level: 'good' | 'warning' | 'critical'; text: string }[] = []

  if (params.sfocDev !== null) {
    const abs = Math.abs(params.sfocDev)
    if (abs > 10) findings.push({ level: 'critical', text: `SFOC is ${params.sfocDev.toFixed(1)}% above baseline (${params.sfoc.toFixed(1)} vs ${params.bvSfoc?.toFixed(1)} g/kWh) — significant fuel over-consumption. Inspect fuel system, injectors, and combustion quality.` })
    else if (abs > 5) findings.push({ level: 'warning', text: `SFOC is ${params.sfocDev.toFixed(1)}% above baseline — moderate over-consumption. Monitor trend and check FO temperature, viscosity, and injection timing.` })
    else findings.push({ level: 'good', text: `SFOC within ${abs.toFixed(1)}% of baseline — fuel consumption is normal.` })
  }

  if (params.tcRpmDev !== null) {
    const abs = Math.abs(params.tcRpmDev)
    if (abs > 10) findings.push({ level: 'critical', text: `TC RPM is ${params.tcRpmDev.toFixed(1)}% from baseline (${params.tcRpm.toFixed(0)} vs ${params.bvTcRpm?.toFixed(0)} RPM) — possible TC fouling, nozzle ring erosion, or blower side contamination. Schedule TC inspection.` })
    else if (abs > 5) findings.push({ level: 'warning', text: `TC RPM deviation of ${params.tcRpmDev.toFixed(1)}% — consider TC water washing and monitor air cooler differential pressure.` })
    else findings.push({ level: 'good', text: `TC RPM within normal range (${params.tcRpm.toFixed(0)} RPM).` })
  }

  if (params.scavDev !== null) {
    const abs = Math.abs(params.scavDev)
    if (abs > 10) findings.push({ level: 'critical', text: `Scavenge pressure is ${params.scavDev.toFixed(1)}% below baseline (${params.scavPress.toFixed(2)} vs ${params.bvScav?.toFixed(2)} bar) — TC underperforming or air cooler fouled. Check air cooler DP and TC condition.` })
    else if (abs > 5) findings.push({ level: 'warning', text: `Scavenge pressure ${params.scavDev.toFixed(1)}% below baseline — monitor TC RPM trend and air cooler cleanliness.` })
  }

  if (params.exhBeforeDev !== null && params.exhBeforeDev > 5) {
    findings.push({ level: 'warning', text: `Average exhaust temperature before TC is ${params.exhBeforeDev.toFixed(1)}% above baseline (${params.avgExhTemp.toFixed(0)} vs ${params.bvExh?.toFixed(0)}°C) — check for increased thermal load or individual cylinder imbalance.` })
  }

  const critCyls = params.cylWithStatus.filter(c => c.pmaxStatus === 'critical' || c.pcompStatus === 'critical' || c.exhStatus === 'critical')
  const warnCyls = params.cylWithStatus.filter(c => c.pmaxStatus === 'warning' || c.pcompStatus === 'warning' || c.exhStatus === 'warning')
  if (critCyls.length > 0) {
    findings.push({ level: 'critical', text: `${critCyls.length} cylinder(s) showing critical deviation — check individual cylinder Pmax, Pcomp, or exhaust temp for injector or valve issues.` })
  } else if (warnCyls.length > 0) {
    findings.push({ level: 'warning', text: `${warnCyls.length} cylinder(s) in warning range — monitor closely for further deterioration.` })
  }

  if (findings.length === 0) findings.push({ level: 'good', text: 'All monitored parameters are within acceptable deviation from baseline. Engine performance is normal.' })
  return findings
}

export default function MEEngineOverview({ doc, allDocs, baseline }: Props) {
  const [showInsights, setShowInsights] = useState(false)
  const load = getLoad(doc)
  const rpm = getEngineRPM(doc)
  const runningHrs = getRunningHrs(doc)
  const sfoc = getSFOC(doc)
  const sfocIso = getIsoSFOC(doc)
  const avgPmax = getAvgPmax(doc)
  const avgPcomp = getAvgPcomp(doc)
  const avgExhTemp = getAvgExhTemp(doc)
  const scavPress = getScavPress(doc)
  const scavTemp = getScavTemp(doc)
  const tcRpm = getTcRPM(doc)
  const exhBefore = getExhBeforeTC(doc)
  const exhAfter = getExhAfterTC(doc)
  const foLh = getFoConsumptionLh(doc)
  const cylinders = getCylinders(doc)

  const bv = useMemo(() => getBaselineValues(baseline, load), [baseline, load])

  // Previous doc for trend arrows
  const prevDoc = useMemo(() => {
    const sorted = [...allDocs].sort((a, b) =>
      new Date(b.reportMonth).getTime() - new Date(a.reportMonth).getTime()
    )
    const idx = sorted.findIndex(d => d.reportMonth === doc.reportMonth)
    return idx >= 0 && idx < sorted.length - 1 ? sorted[idx + 1] : null
  }, [allDocs, doc.reportMonth])

  const sfocDev = getDeviation(sfoc, bv.sfoc)
  const sfocStatus = getDeviationStatus(sfocDev)
  const sfocIsoDev = getDeviation(sfocIso, bv.sfoc)

  const tcRpmDev = getDeviation(tcRpm, bv.tcRpm)
  const tcStatus = getDeviationStatus(tcRpmDev)

  const exhBeforeDev = getDeviation(exhBefore, bv.exhaustBeforeTC)
  const scavDev = getDeviation(scavPress, bv.scavengePressure)

  // Per-cylinder coloring
  const cylWithStatus = cylinders.map(cyl => ({
    ...cyl,
    pmaxStatus:  getDeviationStatus(getDeviation(cyl.pmax, bv.pmax)),
    pcompStatus: getDeviationStatus(getDeviation(cyl.pcomp, bv.pcomp)),
    exhStatus:   getDeviationStatus(getDeviation(cyl.exhTemp, bv.exhaustBeforeTC)),
  }))

  const hasBaseline = baseline !== null

  const insights = useMemo(() => generateInsights({
    sfocDev, tcRpmDev, scavDev, exhBeforeDev,
    cylWithStatus, sfoc, bvSfoc: bv.sfoc, tcRpm,
    bvTcRpm: bv.tcRpm, scavPress, bvScav: bv.scavengePressure,
    avgExhTemp, bvExh: bv.exhaustBeforeTC,
  }), [sfocDev, tcRpmDev, scavDev, exhBeforeDev, cylWithStatus, sfoc, bv, tcRpm, scavPress, avgExhTemp])

  return (
    <div className="space-y-4">
      {/* Status legend */}
      <div className="glass-card px-5 py-3">
        <div className="text-[9px] uppercase tracking-widest text-slate-400 font-semibold mb-2">
          Status Indicators (vs Polynomial Baseline)
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1.5"><StatusDot status="good" /> Normal (&lt;5% deviation)</span>
          <span className="flex items-center gap-1.5"><StatusDot status="warning" /> Warning (5-10% deviation)</span>
          <span className="flex items-center gap-1.5"><StatusDot status="critical" /> Critical (&gt;10% deviation)</span>
          <span className="flex items-center gap-1.5"><StatusDot status="none" /> No data</span>
        </div>
      </div>

      {/* Main visual monitor card */}
      <div className="glass-card p-5">
        <div className="text-center mb-4">
          <h2 className="text-lg font-light text-slate-800">Main Engine Visual Monitor</h2>
          <p className="text-sm text-slate-400">{doc.engineType ?? `${doc.mainEngineMaker ?? ''} ${doc.vesselName}`}</p>
        </div>

        {/* Top KPIs */}
        <div className="glass-card-recessed rounded-xl p-4 mb-5">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <MetricBlock label="Engine Hours" value={fmt(runningHrs, 0)} />
            <MetricBlock label="Engine Load" value={`${fmt(load, 2)}%`} />
            <MetricBlock label="Engine RPM" value={fmt(rpm, 2)} />
            <div className="text-center">
              <div className="label-xs mb-0.5">SFOC (Measured) g/kWh</div>
              <div className={`flex items-baseline justify-center gap-1 ${statusTextClass(sfocStatus)}`}>
                <span className="text-2xl font-light">{fmt(sfoc, 2)}</span>
                {prevDoc && <TrendArrow current={sfoc} previous={getSFOC(prevDoc)} invertColor />}
              </div>
              {hasBaseline && bv.sfoc && (
                <div className="text-[10px] text-slate-400 mt-0.5">Baseline: {fmt(bv.sfoc, 2)}</div>
              )}
            </div>
            <div className="text-center">
              <div className="label-xs mb-0.5">SFOC (ISO) g/kWh</div>
              {sfocIso ? (
                <>
                  <div className={`text-2xl font-light ${statusTextClass(getDeviationStatus(sfocIsoDev))}`}>
                    {fmt(sfocIso, 2)}
                  </div>
                  {hasBaseline && bv.sfoc && (
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {fmtDev(sfocIsoDev)} vs baseline
                    </div>
                  )}
                </>
              ) : <span className="text-2xl font-light text-slate-300">—</span>}
            </div>
          </div>
        </div>

        {/* Three-column layout */}
        <div className="grid grid-cols-[160px_1fr_200px] gap-4 items-start">

          {/* LEFT: Fuel System */}
          <div className="space-y-2">
            <SideCard title="Fuel System">
              <SideRow label="FO Consumption" value={foLh > 0 ? fmt(foLh, 0) : '—'} unit=" L/h" />
              <SideRow label="FO Temperature" value={fmt(getFoTempC(doc), 2)} unit="°C" />
              <SideRow label="FO Viscosity" value={fmt(getFoViscosity(doc), 2)} unit=" cSt" />
              <SideRow label="LCV" value={fmt(getLCV(doc), 2)} unit=" MJ/kg" />
            </SideCard>
            {getCylOilConsumption(doc) > 0 && (
              <SideCard title="Cylinder Oil">
                <SideRow
                  label="Consumption"
                  value={fmt(getCylOilConsumption(doc), 2)}
                  unit=" L/day"
                  color="text-amber-600"
                />
                <SideRow
                  label="Feed Rate"
                  value={fmt(getCylOilFeedRate(doc), 2)}
                  unit=" g/kWh"
                  color={getCylOilFeedRate(doc) > 0 ? 'text-amber-600' : undefined}
                />
              </SideCard>
            )}
          </div>

          {/* CENTER: Engine block */}
          <div>
            {/* Exhaust manifold */}
            <div className="rounded-xl border-2 border-red-300 bg-red-50/50 p-3 mb-2 text-center">
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Exhaust Manifold</div>
              <div className={`text-sm font-medium mt-0.5 ${
                exhBeforeDev !== null ? statusTextClass(getDeviationStatus(exhBeforeDev)) : 'text-slate-700'
              }`}>
                Avg: {fmt(avgExhTemp, 2)}°C
                {exhBeforeDev !== null && (
                  <span className="text-slate-400 ml-1 font-normal">
                    {exhBeforeDev > 0 ? '↑' : '↓'}
                  </span>
                )}
              </div>
              {hasBaseline && bv.exhaustBeforeTC && (
                <div className="text-[10px] text-slate-400">(Baseline: {fmt(bv.exhaustBeforeTC, 2)}°C)</div>
              )}
            </div>

            {/* Cylinder grid */}
            <div
              className="rounded-xl p-4"
              style={{ background: '#1a1f2e', border: '1px solid #2d3748' }}
            >
              <div
                className="grid gap-2"
                style={{ gridTemplateColumns: `repeat(${cylinders.length}, minmax(56px, 1fr))` }}
              >
                {cylWithStatus.map((cyl) => (
                  <div key={cyl.number} className="flex flex-col items-center gap-1">
                    {/* Cylinder number */}
                    <div className="text-amber-400 font-bold text-xs">#{cyl.number}</div>

                    {/* Pmax */}
                    <CylBox
                      label="Pmax"
                      value={fmt(cyl.pmax, 0)}
                      unit="bar"
                      bgClass={statusBgClass(cyl.pmaxStatus)}
                    />

                    {/* Pcomp */}
                    <CylBox
                      label="Pcomp"
                      value={fmt(cyl.pcomp, 0)}
                      unit="bar"
                      bgClass={statusBgClass(cyl.pcompStatus)}
                    />

                    {/* MIP */}
                    <CylBox
                      label="MIP(bar)"
                      value={fmt(cyl.mip, 2)}
                      unit=""
                      bgClass="bg-emerald-700"
                    />

                    {/* Indicated Power */}
                    <CylBox
                      label="Pwr(kW)"
                      value={fmt(cyl.power, 0)}
                      unit=""
                      bgClass="bg-blue-700"
                    />

                    {/* Exhaust Temp */}
                    <CylBox
                      label="Exh°C"
                      value={fmt(cyl.exhTemp, 0)}
                      unit=""
                      bgClass={statusBgClass(cyl.exhStatus)}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Scavenge air manifold */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 mt-2">
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide text-center mb-2">
                Scavenge Air Manifold
              </div>
              <div className="flex items-start justify-center gap-6">
                {/* Pressure */}
                <div className="text-center" style={{ minWidth: 90 }}>
                  <div className="text-[10px] text-slate-400 mb-0.5">Pressure</div>
                  <div className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${
                    scavDev !== null
                      ? (Math.abs(scavDev) < 5 ? 'border-emerald-300 text-emerald-700' : 'border-red-300 text-red-700')
                      : 'border-slate-300 text-slate-700'
                  }`}>
                    {fmt(scavPress, 2)} bar
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5" style={{ minHeight: 14 }}>
                    {hasBaseline && bv.scavengePressure ? `Baseline: ${fmt(bv.scavengePressure, 2)} bar` : ''}
                  </div>
                </div>
                {/* Temperature */}
                <div className="text-center" style={{ minWidth: 90 }}>
                  <div className="text-[10px] text-slate-400 mb-0.5">Temperature</div>
                  <div className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700">
                    {fmt(scavTemp, 2)} °C
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5" style={{ minHeight: 14 }} />
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Turbocharger + Air Cooler */}
          <div className="space-y-2">
            <SideCard title="Turbocharger">
              <div className="text-[10px] text-slate-400 uppercase tracking-wide mb-1">TC Performance (Avg)</div>
              <div className="flex items-baseline gap-1 mb-2">
                <span className={`text-2xl font-light ${statusTextClass(tcStatus)}`}>
                  {fmt(tcRpm, 0)}
                </span>
                <span className="text-xs text-slate-400">RPM</span>
                {prevDoc && <TrendArrow current={tcRpm} previous={getTcRPM(prevDoc)} />}
              </div>
              {hasBaseline && bv.tcRpm && (
                <div className="text-[10px] text-slate-400 mb-2">Baseline: {fmt(bv.tcRpm, 0)} RPM</div>
              )}
              <SideRow
                label="Exh Before TC"
                value={fmt(exhBefore, 2)}
                unit="°C"
                color={exhBefore > 400 ? 'text-red-600' : 'text-slate-700'}
              />
              <SideRow
                label="Exh After TC"
                value={fmt(exhAfter, 2)}
                unit="°C"
                color={exhAfter > 320 ? 'text-amber-600' : 'text-slate-700'}
              />
            </SideCard>

            <SideCard title="Air Cooler">
              <SideRow label="Air Before"  value={fmt(getAirCoolerInletTemp(doc), 2)}  unit="°C" />
              <SideRow label="Air After"   value={fmt(getAirCoolerOutletTemp(doc), 2)} unit="°C" />
              <SideRow label="CW Before"   value={fmt(getCwInletTemp(doc), 2)}  unit="°C" />
              <SideRow label="CW After"    value={fmt(getCwOutletTemp(doc), 2)} unit="°C" />
            </SideCard>
          </div>
        </div>

        {/* AI Insight button */}
        <div className="mt-4 flex justify-center">
          <button
            onClick={() => setShowInsights(v => !v)}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-medium transition-all shadow-sm ${
              showInsights
                ? 'bg-violet-600 text-white shadow-violet-200'
                : 'bg-white border border-violet-200 text-violet-600 hover:bg-violet-50'
            }`}
          >
            <span>✦</span>
            {showInsights ? 'Hide AI Performance Insights' : 'AI Performance Insights'}
            {!showInsights && insights.some(i => i.level === 'critical') && (
              <span className="ml-1 w-2 h-2 rounded-full bg-red-500 inline-block" />
            )}
            {!showInsights && !insights.some(i => i.level === 'critical') && insights.some(i => i.level === 'warning') && (
              <span className="ml-1 w-2 h-2 rounded-full bg-amber-500 inline-block" />
            )}
          </button>
        </div>
      </div>

      {/* AI Insight panel */}
      {showInsights && (
        <div className="glass-card p-5 space-y-3 border-l-4 border-violet-400">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-violet-500 text-base">✦</span>
            <span className="text-sm font-semibold text-slate-700">Performance Analysis</span>
            <span className="text-[10px] text-slate-400 ml-auto">Based on polynomial baseline at {fmt(load, 1)}% load</span>
          </div>
          {insights.map((ins, i) => (
            <div key={i} className={`flex gap-3 rounded-lg p-3 text-sm ${
              ins.level === 'critical' ? 'bg-red-50 border border-red-200' :
              ins.level === 'warning'  ? 'bg-amber-50 border border-amber-200' :
              'bg-emerald-50 border border-emerald-200'
            }`}>
              <span className="mt-0.5 shrink-0 text-base">
                {ins.level === 'critical' ? '🔴' : ins.level === 'warning' ? '🟡' : '🟢'}
              </span>
              <span className={`leading-relaxed ${
                ins.level === 'critical' ? 'text-red-800' :
                ins.level === 'warning'  ? 'text-amber-800' :
                'text-emerald-800'
              }`}>{ins.text}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
