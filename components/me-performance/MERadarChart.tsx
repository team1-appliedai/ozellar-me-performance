'use client'

import { useMemo } from 'react'
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Legend,
} from 'recharts'
import { MePerformanceDoc } from '@/lib/types'
import { fmt, formatMonth } from '@/lib/utils'
import type { VesselBaselineData } from '@/lib/baseline-types'
import {
  getBaselineValues, getDeviation, getDeviationStatus,
  statusTextClass, statusBorderClass, statusLabel, fmtDev,
} from '@/lib/baseline-utils'
import {
  getLoad, getEngineRPM, getRunningHrs, getSFOC, getShaftPower,
  getAvgPmax, getAvgPcomp, getScavPress, getAvgFuelIndex, getTcRPM,
} from './helpers'

interface Props {
  doc: MePerformanceDoc
  allDocs: MePerformanceDoc[]
  baseline: VesselBaselineData | null
}

export default function MERadarChart({ doc, allDocs, baseline }: Props) {
  const load = getLoad(doc)
  const bv = useMemo(() => getBaselineValues(baseline, load), [baseline, load])
  const sfoc = getSFOC(doc)
  const tcRpm = getTcRPM(doc)

  const radarData = useMemo(() => [
    {
      parameter: 'TC RPM',
      deviation: getDeviation(tcRpm, bv.tcRpm) ?? 0,
      actual: tcRpm, baseline: bv.tcRpm, unit: 'RPM',
    },
    {
      parameter: 'SFOC',
      deviation: getDeviation(sfoc, bv.sfoc) ?? 0,
      actual: sfoc, baseline: bv.sfoc, unit: 'g/kWh',
    },
    {
      parameter: 'Pcomp',
      deviation: getDeviation(getAvgPcomp(doc), bv.pcomp) ?? 0,
      actual: getAvgPcomp(doc), baseline: bv.pcomp, unit: 'bar',
    },
    {
      parameter: 'Pmax',
      deviation: getDeviation(getAvgPmax(doc), bv.pmax) ?? 0,
      actual: getAvgPmax(doc), baseline: bv.pmax, unit: 'bar',
    },
    {
      parameter: 'Scav. Press.',
      deviation: getDeviation(getScavPress(doc), bv.scavengePressure) ?? 0,
      actual: getScavPress(doc), baseline: bv.scavengePressure, unit: 'bar',
    },
    {
      parameter: 'Fuel Index',
      deviation: getDeviation(getAvgFuelIndex(doc), bv.fuelIndex) ?? 0,
      actual: getAvgFuelIndex(doc), baseline: bv.fuelIndex, unit: '%',
    },
  ], [doc, bv, sfoc, tcRpm])

  return (
    <div className="space-y-5">
      {/* Performance summary */}
      <div className="glass-card p-5">
        <div className="panel-title">Performance Summary</div>
        <div className="glass-card-recessed rounded-xl p-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div>
              <div className="label-xs mb-1">Engine Load</div>
              <div className="text-2xl font-light text-slate-800">{fmt(load, 2)}%</div>
            </div>
            <div>
              <div className="label-xs mb-1">Shaft Power</div>
              <div className="text-2xl font-light text-slate-800">{fmt(getShaftPower(doc), 0)} kW</div>
            </div>
            <div>
              <div className="label-xs mb-1">Engine RPM</div>
              <div className="text-2xl font-light text-slate-800">{fmt(getEngineRPM(doc), 2)} r/min</div>
            </div>
            <div>
              <div className="label-xs mb-1">Engine Hours</div>
              <div className="text-2xl font-light text-slate-800">{fmt(getRunningHrs(doc), 0)}</div>
            </div>
          </div>
          <div className="mt-4 text-sm text-slate-500 text-center">
            Performance data for <span className="font-medium text-slate-700">{doc.vesselName}</span> — {formatMonth(doc.reportMonth)}
            <br />
            <span className="text-xs text-slate-400">
              Baselines calculated at {fmt(load, 2)}% load using polynomial curves
            </span>
          </div>
        </div>
      </div>

      {/* Radar chart */}
      <div className="glass-card p-5">
        <div className="panel-title">Performance Radar Chart</div>
        <p className="text-sm text-slate-500 mb-4">
          Deviation from polynomial baseline values at {fmt(load, 2)}% load
        </p>

        <div className="flex justify-center">
          <div className="w-full max-w-xl">
            <ResponsiveContainer width="100%" height={380}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="parameter" tick={{ fill: '#64748b', fontSize: 12 }} />
                <PolarRadiusAxis
                  angle={90}
                  domain={[-20, 20]}
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  tickCount={5}
                  tickFormatter={(v) => `${v.toFixed(0)}%`}
                />
                <Radar
                  name="Current Performance"
                  dataKey="deviation"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.35}
                />
                <Legend
                  wrapperStyle={{ fontSize: 12, color: '#64748b' }}
                  iconType="circle"
                  iconSize={8}
                />
              </RadarChart>
            </ResponsiveContainer>

            <div className="mt-3 text-center text-sm">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-xl">
                <div className="w-3 h-3 bg-slate-800 rounded-full" />
                <span className="text-slate-600">
                  <strong>0% Line:</strong> Represents perfect performance matching baseline values
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Deviation cards */}
        <div className="mt-5 grid grid-cols-2 md:grid-cols-3 gap-3">
          {radarData.map((item) => {
            const status = getDeviationStatus(item.deviation)
            return (
              <div key={item.parameter} className={`rounded-xl p-4 border ${statusBorderClass(status)}`}>
                <div className="label-xs mb-1">{item.parameter}</div>
                <div className={`text-2xl font-light ${statusTextClass(status)}`}>
                  {fmtDev(item.deviation)}
                </div>
                <div className="text-xs text-slate-500 mt-2">
                  Actual: <span className="font-medium text-slate-700">{fmt(item.actual)} {item.unit}</span>
                </div>
                <div className="text-xs text-slate-400">
                  Baseline: {item.baseline !== null ? `${fmt(item.baseline)} ${item.unit}` : '—'}
                </div>
                <div className={`text-xs mt-1.5 font-medium ${statusTextClass(status)}`}>
                  {statusLabel(status)}
                </div>
              </div>
            )
          })}
        </div>

        {/* Legend */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-emerald-600">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Normal (&lt;5%)
          </span>
          <span className="flex items-center gap-1.5 text-amber-600">
            <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" /> Warning (5-10%)
          </span>
          <span className="flex items-center gap-1.5 text-red-600">
            <span className="w-2 h-2 rounded-full bg-red-500 inline-block" /> Critical (&gt;10%)
          </span>
        </div>
      </div>
    </div>
  )
}
