import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { MePerformanceDoc } from '@/lib/types'
import { toNum, getUnit, getUnitKeys, deviationColorStr } from '@/lib/utils'

interface Props {
  doc: MePerformanceDoc
}

export default function EcuOffsets({ doc }: Props) {
  const units = getUnitKeys(doc)

  const data = units.map((uk) => {
    const u = getUnit(doc, uk)
    return {
      name: uk.replace('unit', 'U'),
      fuelHigh: u ? toNum(u.fuelOffsetHighLoad) : null,
      fuelLow: u ? toNum(u.fuelOffsetLowLoad) : null,
      pMaxOffset: u ? toNum(u.pMaxOffset) : null,
      pCompOffset: u ? toNum(u['pComp/PscavOffset']) : null,
      vvOpen: u ? toNum(u['exhV/VOpenOffset']) : null,
    }
  })

  return (
    <section className="glass-card p-5">
      <h2 className="panel-title">ECU Offset Monitor (ME-C)</h2>

      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} />
          <YAxis tick={{ fill: '#64748b', fontSize: 11 }} width={40} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 10, color: '#64748b' }} />
          <ReferenceLine y={0} stroke="#94a3b8" />
          <Bar dataKey="fuelHigh" name="Fuel Offset HL" fill="#3b82f6" radius={[2, 2, 0, 0]} />
          <Bar dataKey="fuelLow" name="Fuel Offset LL" fill="#10b981" radius={[2, 2, 0, 0]} />
          <Bar dataKey="pMaxOffset" name="Pmax Offset" fill="#f59e0b" radius={[2, 2, 0, 0]} />
          <Bar dataKey="pCompOffset" name="Pcomp/Pscav" fill="#8b5cf6" radius={[2, 2, 0, 0]} />
          <Bar dataKey="vvOpen" name="V/V Open" fill="#f97316" radius={[2, 2, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>

      {/* Status cards */}
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        {[
          { label: 'VIT Index Deviation', value: doc.vitIndexDeviation },
          { label: 'Fuel Pump Mark Dev', value: doc.fuelPumpMarkDeviation },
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
