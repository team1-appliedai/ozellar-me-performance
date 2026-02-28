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
import { fmt, toNum, getFuel, getFlowmeter, formatMonth, buildTrend } from '@/lib/utils'

interface Props {
  doc: MePerformanceDoc
  allDocs: MePerformanceDoc[]
}

// ISO 3046 reference values
const LCV_REF = 42.7     // MJ/kg
const DENS_REF = 0.9940  // kg/l

function Row({ label, value, unit }: { label: string; value: string; unit?: string }) {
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

export default function SfocFuelOil({ doc, allDocs }: Props) {
  const fo = getFuel(doc)
  const flow = getFlowmeter(doc)

  // SFOC trend
  const sfocTrend = buildTrend(allDocs, (d) => toNum(getFuel(d)?.['sfoc(g/kWH)']))

  // ISO SFOC correction
  const lcv = toNum(fo?.['correctedLCV(MJ/kg)'] ?? fo?.['foLCV(MJ/Kg)'])
  const density = toNum(fo?.['foCorrectedDensity(Kg/m3)'])
  const sfocMeasured = toNum(fo?.['sfoc(g/kWH)'])
  const sfocIso =
    sfocMeasured && lcv && density
      ? (sfocMeasured * (LCV_REF / lcv) * (DENS_REF / (density / 1000))).toFixed(1)
      : null

  // Flowmeter delta
  const start = toNum(flow?.meFoFlowmeterStartCounter)
  const stop = toNum(flow?.meFoFlowmeterStopCounter)
  const delta = start !== null && stop !== null ? (stop - start).toFixed(0) : null

  return (
    <section className="glass-card p-5">
      <h2 className="panel-title">SFOC &amp; Fuel Oil System</h2>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* SFOC trend */}
        <div className="xl:col-span-2">
          <p className="text-xs text-slate-500 mb-2">SFOC Trend (g/kWh)</p>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={sfocTrend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} width={50} domain={['auto', 'auto']} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="value"
                name="SFOC"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={{ fill: '#3b82f6', r: 3 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>

          {/* ISO correction card */}
          <div className="mt-3 glass-card-recessed p-3 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">ISO SFOC Correction</p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                sfoc_iso = sfoc_meas × (LCV_ref / LCV_act) × (ρ_ref / ρ_corr)
              </p>
              <p className="text-[10px] text-slate-400">
                Ref: LCV = {LCV_REF} MJ/kg, ρ = {DENS_REF} kg/l (ISO 3046)
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-light text-amber-600">
                {sfocIso ?? '—'}
              </p>
              <p className="text-xs text-slate-400">g/kWh (ISO)</p>
            </div>
          </div>
        </div>

        {/* Fuel properties table */}
        <div>
          <p className="text-xs text-slate-500 mb-2">Fuel Properties — {formatMonth(doc.reportMonth)}</p>
          <div className="space-y-0">
            <Row label="FO Grade" value={fo?.foGrade ?? '—'} />
            <Row label="Density @ 15°C" value={fmt(fo?.['foDensity(at15(°C)Kg/M3)'])} unit="kg/m³" />
            <Row label="Corrected Density" value={fmt(fo?.['foCorrectedDensity(Kg/m3)'])} unit="kg/m³" />
            <Row label="Viscosity @ 50°C" value={fmt(fo?.['foViscosity(at50°C)'])} unit="cSt" />
            <Row label="LCV" value={fmt(fo?.['foLCV(MJ/Kg)'] ?? fo?.['correctedLCV(MJ/kg)'])} unit="MJ/kg" />
            <Row label="Sulphur %" value={fmt(fo?.['foSulphur(%)'])} unit="%" />
            <Row label="FO Temp @ Engine" value={fmt(fo?.['foTempAtEngine(°C)'])} unit="°C" />
            <Row label="FO Pressure" value={fmt(fo?.['foPressure(Bar)'])} unit="Bar" />
            <Row label="FO Consumption" value={fmt(fo?.['foConsumption(MT/Hr)'])} unit="MT/hr" />
            <Row label="Flowmeter Δ" value={delta ?? '—'} unit="rev" />
            <Row label="FM Start" value={flow?.meFoFlowmeterStartTime ?? '—'} />
            <Row label="FM Stop" value={flow?.meFoFlowmeterStopTime ?? '—'} />
          </div>
        </div>
      </div>
    </section>
  )
}
