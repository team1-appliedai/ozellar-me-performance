'use client'

import { MePerformanceDoc } from '@/lib/types'
import { formatMonth } from '@/lib/utils'

interface Props {
  docs: MePerformanceDoc[]
  selectedDoc: MePerformanceDoc
  selectedMonth: string
  onMonthChange: (m: string) => void
}

export default function Header({ docs, selectedDoc, selectedMonth, onMonthChange }: Props) {
  const first = docs[0]
  const eplActive =
    selectedDoc.general?.[0]?.eplImplemented?.toLowerCase() === 'yes'

  const formStatus = selectedDoc.formInsight?.internalRemarks ?? '—'
  const statusOk = formStatus === 'File Processed'

  return (
    <header className="sticky top-0 z-50 bg-slate-900 border-b border-slate-800 shadow-lg">
      <div className="max-w-[1600px] mx-auto px-4 py-3 flex flex-wrap items-center gap-4">
        {/* Vessel info */}
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-bold text-white leading-tight">
            MV {first?.vesselName ?? 'AM KIRTI'}
          </h1>
          <p className="text-xs text-slate-400 font-mono">
            IMO {first?.imo ?? '9832925'} &nbsp;|&nbsp;
            {first?.engineType ?? '6G70ME-C9.5'} &nbsp;|&nbsp;
            MCR {first?.mainEngineMcr ?? '—'} kW @ {first?.mainEngineRpm ?? '—'} RPM
          </p>
        </div>

        {/* Month selector */}
        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-400 whitespace-nowrap">Report Month</label>
          <select
            value={selectedMonth}
            onChange={(e) => onMonthChange(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-white text-sm rounded px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-sky-500 cursor-pointer"
          >
            {docs.map((d) => (
              <option key={d.reportMonth} value={d.reportMonth}>
                {formatMonth(d.reportMonth)}
              </option>
            ))}
          </select>
        </div>

        {/* EPL badge */}
        <span
          className={`text-xs font-semibold px-3 py-1 rounded-full border ${
            eplActive
              ? 'bg-amber-500/10 border-amber-500/40 text-amber-400'
              : 'bg-green-500/10 border-green-500/40 text-green-400'
          }`}
        >
          {eplActive ? 'EPL ACTIVE' : 'NO EPL'}
        </span>

        {/* Form status badge */}
        <span
          className={`text-xs font-semibold px-3 py-1 rounded-full border ${
            statusOk
              ? 'bg-sky-500/10 border-sky-500/40 text-sky-400'
              : 'bg-red-500/10 border-red-500/40 text-red-400'
          }`}
        >
          {formStatus}
        </span>
      </div>
    </header>
  )
}
