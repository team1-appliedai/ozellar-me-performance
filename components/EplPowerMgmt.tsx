import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { MePerformanceDoc } from '@/lib/types'
import { fmt, toNum, getGeneral, buildTrend, formatMonth } from '@/lib/utils'

interface Props {
  doc: MePerformanceDoc
  allDocs: MePerformanceDoc[]
}

export default function EplPowerMgmt({ doc, allDocs }: Props) {
  const g = getGeneral(doc)
  const eplActive = g?.eplImplemented?.toLowerCase() === 'yes'

  const actualLoad = toNum(g?.load)
  const eplLoadLimit = toNum(g?.['maxLoadLimit(%)AferEPL'])
  const headroom = eplActive && actualLoad !== null && eplLoadLimit !== null
    ? (eplLoadLimit - actualLoad).toFixed(1)
    : null

  const mcrKw = toNum(doc.mainEngineMcr)
  const eplLimitKw = toNum(g?.['maxPowerLimit(KW)afterEPL'])

  const loadTrend = allDocs.map((d) => ({
    month: formatMonth(d.reportMonth),
    load: toNum(getGeneral(d)?.load),
    eplLimit: toNum(getGeneral(d)?.['maxLoadLimit(%)AferEPL']),
  }))

  return (
    <section className="glass-card p-5">
      <h2 className="panel-title">EPL &amp; Power Management</h2>

      {/* Status row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        <div className="glass-card-recessed p-3 text-center">
          <div className="label-xs mb-1">EPL Status</div>
          <div className={`text-lg font-medium ${eplActive ? 'text-amber-600' : 'text-emerald-600'}`}>
            {eplActive ? 'ACTIVE' : 'NO EPL'}
          </div>
        </div>
        <div className="glass-card-recessed p-3 text-center">
          <div className="label-xs mb-1">MCR</div>
          <div className="text-lg font-light text-slate-800">
            {fmt(mcrKw, 0)} <span className="text-xs text-slate-400">kW</span>
          </div>
          <div className="text-xs text-slate-400">@ {doc.mainEngineRpm ?? '—'} RPM</div>
        </div>
        <div className="glass-card-recessed p-3 text-center">
          <div className="label-xs mb-1">EPL Power Limit</div>
          <div className={`text-lg font-light ${eplActive ? 'text-amber-600' : 'text-slate-400'}`}>
            {eplActive ? fmt(eplLimitKw, 0) : '—'} <span className="text-xs text-slate-400">{eplActive ? 'kW' : ''}</span>
          </div>
        </div>
        <div className="glass-card-recessed p-3 text-center">
          <div className="label-xs mb-1">EPL Load Limit</div>
          <div className={`text-lg font-light ${eplActive ? 'text-amber-600' : 'text-slate-400'}`}>
            {eplActive ? fmt(eplLoadLimit, 0) : '—'} <span className="text-xs text-slate-400">{eplActive ? '%' : ''}</span>
          </div>
        </div>
      </div>

      {/* Actual vs limit bar */}
      {eplActive && actualLoad !== null && eplLoadLimit !== null && (
        <div className="mb-4 glass-card-recessed p-3">
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>Actual Load: {fmt(actualLoad, 1)}%</span>
            <span>EPL Limit: {fmt(eplLoadLimit, 0)}% &nbsp; Headroom: {headroom}%</span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-4 relative">
            <div
              className="h-4 rounded-full bg-blue-500"
              style={{ width: `${Math.min(100, (actualLoad / eplLoadLimit) * 100)}%` }}
            />
            <div
              className="absolute top-0 h-4 w-0.5 bg-amber-500"
              style={{ left: `${Math.min(100, eplLoadLimit)}%` }}
            />
          </div>
        </div>
      )}

      {/* Load trend */}
      <p className="text-xs text-slate-500 mb-2">Load % Trend vs EPL Ceiling</p>
      <ResponsiveContainer width="100%" height={160}>
        <LineChart data={loadTrend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 10 }} />
          <YAxis tick={{ fill: '#64748b', fontSize: 10 }} width={40} domain={[0, 100]} />
          <Tooltip />
          <Line
            type="monotone"
            dataKey="load"
            name="Load %"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={{ fill: '#3b82f6', r: 3 }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="eplLimit"
            name="EPL Limit %"
            stroke="#f59e0b"
            strokeWidth={1.5}
            strokeDasharray="4 2"
            dot={false}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </section>
  )
}
