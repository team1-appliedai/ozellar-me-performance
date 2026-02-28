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
import { fmt, toNum, getTurbo, buildTrend } from '@/lib/utils'

interface Props {
  doc: MePerformanceDoc
  allDocs: MePerformanceDoc[]
}

function KpiRow({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="metric-row">
      <span className="metric-label">{label}</span>
      <span className="metric-value">
        {value}
        {unit && <span className="metric-unit">{unit}</span>}
      </span>
    </div>
  )
}

export default function Turbocharger({ doc, allDocs }: Props) {
  const tc = getTurbo(doc)?.tc1 ?? null

  const tcRpmTrend = buildTrend(allDocs, (d) =>
    toNum(getTurbo(d)?.tc1?.turnochargerRpm)
  )

  const vtaPos = tc?.variableTurbineAreaActualNozPos
  const showVta = vtaPos && vtaPos !== '0' && vtaPos !== 'None' && vtaPos !== 'null'

  return (
    <section className="glass-card p-5">
      <h2 className="panel-title">Turbocharger Performance (TC1)</h2>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div>
          <KpiRow label="TC RPM" value={fmt(tc?.turnochargerRpm, 0)} unit="rpm" />
          <KpiRow label="Exh Gas Temp T/C Inlet" value={fmt(tc?.['exhaustGasTempT/CInlet(°C)'])} unit="°C" />
          <KpiRow label="Exh Gas Temp T/C Outlet" value={fmt(tc?.['exhaustGasTempT/COutlet(°C)'])} unit="°C" />
          <KpiRow label="Air Inlet Temp" value={fmt(tc?.['turbochargerAirInletTemp(°C)'])} unit="°C" />
          <KpiRow label="LO Pressure T/C Inlet" value={fmt(tc?.['loPressT/CInlet(Bar)'])} unit="Bar" />
          <KpiRow label="LO Temp T/C Inlet" value={fmt(tc?.['loTempT/CInlet(°C)'])} unit="°C" />
          <KpiRow label="LO Temp T/C Outlet" value={fmt(tc?.['loTempT/COutlet(°C)'])} unit="°C" />
          <KpiRow label="Pressure Drop T/C Filter" value={fmt(tc?.['pressureDropAcrossT/CFilter(mmHշO)'], 0)} unit="mmH₂O" />
          <KpiRow label="Exhaust Bypass Valve" value={fmt(tc?.['exhaustBypassValue(%)'])} unit="%" />
          {showVta && (
            <KpiRow label="VTA Actual Noz Pos" value={vtaPos!} />
          )}
        </div>

        <div>
          <p className="text-xs text-slate-500 mb-2">TC RPM Trend</p>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={tcRpmTrend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} width={50} domain={['auto', 'auto']} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="value"
                name="TC RPM"
                stroke="#8b5cf6"
                strokeWidth={2}
                dot={{ fill: '#8b5cf6', r: 3 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  )
}
