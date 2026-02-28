'use client'

import Link from 'next/link'
import { MePerformanceDoc } from '@/lib/types'
import { formatMonth, toNum, getFuel, getGeneral, getTurbo, getAverage } from '@/lib/utils'

interface Props { docs: MePerformanceDoc[] }

function dot(ok: boolean | null) {
  if (ok === null) return <div className="w-2.5 h-2.5 rounded-full bg-slate-300 mx-auto" />
  return <div className={`w-2.5 h-2.5 rounded-full mx-auto ${ok ? 'bg-emerald-500' : 'bg-red-500'}`} />
}

function inRange(val: string | number | null | undefined, lo: number, hi: number): boolean | null {
  const n = toNum(val)
  if (n === null) return null
  return n >= lo && n <= hi
}

export default function FleetOverview({ docs }: Props) {
  if (docs.length === 0) {
    return (
      <div className="min-h-screen p-8">
        <div className="empty-state">
          <div className="text-center">
            <p className="text-slate-600 font-medium">No performance data found</p>
            <p className="text-slate-400 text-sm mt-1">Run the batch extraction script to populate the database</p>
          </div>
        </div>
      </div>
    )
  }

  // Group by vessel
  const vesselMap = new Map<string, { docs: MePerformanceDoc[]; latest: MePerformanceDoc }>()
  for (const doc of docs) {
    const key = doc.vesselName
    if (!vesselMap.has(key)) vesselMap.set(key, { docs: [], latest: doc })
    const entry = vesselMap.get(key)!
    entry.docs.push(doc)
    if (new Date(doc.reportMonth) > new Date(entry.latest.reportMonth)) {
      entry.latest = doc
    }
  }

  const vessels = Array.from(vesselMap.values())
  const totalReports = docs.length
  const latestDoc = docs[docs.length - 1]
  const latestSfoc = toNum(getFuel(latestDoc)?.['sfoc(g/kWH)'])

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-light text-slate-800">Fleet Performance Summary</h1>
            <p className="text-slate-500 text-sm mt-1">Main engine performance across your fleet</p>
          </div>
          <p className="text-xs text-slate-400">{totalReports} reports in database</p>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="kpi-card kpi-card-good">
            <div className="label-xs mb-2">Total Vessels</div>
            <div className="value-xl">{vessels.length}</div>
            <p className="text-xs text-slate-500 mt-2">Active in database</p>
          </div>
          <div className="kpi-card kpi-card-accent">
            <div className="label-xs mb-2">Total Reports</div>
            <div className="value-xl">{totalReports}</div>
            <p className="text-xs text-slate-500 mt-2">
              Latest: {formatMonth(latestDoc?.reportMonth)}
            </p>
          </div>
          <div className="kpi-card kpi-card-neutral">
            <div className="label-xs mb-2">Latest SFOC</div>
            <div className="value-xl">
              {latestSfoc ? latestSfoc.toFixed(1) : '—'}
              <span className="unit-text">g/kWh</span>
            </div>
            <p className="text-xs text-slate-500 mt-2">{latestDoc?.vesselName}</p>
          </div>
        </div>

        {/* Status legend */}
        <div className="glass-card p-4">
          <div className="label-xs mb-3">Performance Status</div>
          <div className="flex flex-wrap gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="text-slate-600">In Range</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
              <span className="text-slate-600">Out of Range</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
              <span className="text-slate-600">No Data</span>
            </div>
          </div>
        </div>

        {/* Fleet Table */}
        <div className="table-container overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr>
                <th className="th">Vessel</th>
                <th className="th">IMO</th>
                <th className="th">Latest Report</th>
                <th className="th">Reports</th>
                <th className="th text-center">Load %</th>
                <th className="th text-center">RPM</th>
                <th className="th text-center">SFOC</th>
                <th className="th text-center">Avg Pmax</th>
                <th className="th text-center">Avg Exh Temp</th>
                <th className="th text-center">TC RPM</th>
                <th className="th text-center">LO Pressure</th>
                <th className="th"></th>
              </tr>
            </thead>
            <tbody>
              {vessels.map(({ latest, docs: vDocs }) => {
                const g = getGeneral(latest)
                const fo = getFuel(latest)
                const tc = getTurbo(latest)?.tc1
                const avg = getAverage(latest)
                const lo = latest.lubOilSystem?.[0]

                return (
                  <tr key={latest.vesselName} className="tr">
                    <td className="td">
                      <Link href={`/vessel/${encodeURIComponent(latest.vesselName)}`}>
                        <span className="font-medium text-blue-600 hover:text-blue-700 transition-colors">
                          {latest.vesselName}
                        </span>
                      </Link>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {latest.engineType ?? latest.formName ?? '—'}
                      </div>
                    </td>
                    <td className="td font-mono text-slate-600">{latest.imo}</td>
                    <td className="td text-slate-600">{formatMonth(latest.reportMonth)}</td>
                    <td className="td">
                      <span className="badge badge-info">{vDocs.length} reports</span>
                    </td>
                    <td className="td text-center">{dot(inRange(g?.load, 50, 95))}</td>
                    <td className="td text-center">{dot(inRange(g?.engineRpm, 50, 80))}</td>
                    <td className="td text-center">{dot(inRange(fo?.['sfoc(g/kWH)'], 140, 180))}</td>
                    <td className="td text-center">{dot(inRange(avg?.['averagePmax(Bar)'], 140, 200))}</td>
                    <td className="td text-center">{dot(inRange(avg?.['averageExhaustTemp(°C)'], 280, 420))}</td>
                    <td className="td text-center">{dot(inRange(tc?.turnochargerRpm, 5000, 9000))}</td>
                    <td className="td text-center">{dot(inRange(lo?.['loPressureEng(Bar)'], 3, 6))}</td>
                    <td className="td">
                      <Link
                        href={`/vessel/${encodeURIComponent(latest.vesselName)}`}
                        className="text-xs text-blue-600 hover:text-blue-700 font-medium whitespace-nowrap"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
