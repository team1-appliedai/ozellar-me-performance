import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import { MePerformanceDoc } from '@/lib/types'
import { toNum, getUnit, getUnitKeys, fmt } from '@/lib/utils'

interface Props {
  doc: MePerformanceDoc
}

export default function CoolingWater({ doc }: Props) {
  const units = getUnitKeys(doc)

  const jcwData = units.map((uk) => {
    const u = getUnit(doc, uk)
    return {
      name: uk.replace('unit', 'U'),
      jcwIn: u ? toNum(u['jcwTempInlet(°C)']) : null,
      jcwOut: u ? toNum(u['jcwTempOutlet(°C)']) : null,
    }
  })

  const pcoData = units.map((uk) => {
    const u = getUnit(doc, uk)
    return {
      name: uk.replace('unit', 'U'),
      pco: u ? toNum(u['pcoTempOutlet(°C)']) : null,
    }
  })

  const minJcwIn = toNum(doc.minJcwTempInlet)
  const maxJcwOut = toNum(doc.maxJcwTempOutlet)

  return (
    <section className="glass-card p-5">
      <h2 className="panel-title">Cooling Water (HT / JCW)</h2>

      <div className="space-y-4">
        {/* JCW per-cylinder chart */}
        <div>
          <p className="text-xs text-slate-500 mb-2">JCW Inlet / Outlet per Cylinder (°C)</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={jcwData} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} width={45} domain={['auto', 'auto']} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 10, color: '#64748b' }} />
              {minJcwIn !== null && (
                <ReferenceLine y={minJcwIn} stroke="#10b981" strokeDasharray="4 2"
                  label={{ value: `Min In ${fmt(minJcwIn)}`, fill: '#10b981', fontSize: 9 }} />
              )}
              {maxJcwOut !== null && (
                <ReferenceLine y={maxJcwOut} stroke="#ef4444" strokeDasharray="4 2"
                  label={{ value: `Max Out ${fmt(maxJcwOut)}`, fill: '#ef4444', fontSize: 9 }} />
              )}
              <Bar dataKey="jcwIn" name="JCW Inlet" fill="#10b981" radius={[2, 2, 0, 0]} />
              <Bar dataKey="jcwOut" name="JCW Outlet" fill="#f97316" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* PCO per-cylinder */}
        <div>
          <p className="text-xs text-slate-500 mb-2">PCO Outlet per Cylinder (°C)</p>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={pcoData} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} width={45} domain={['auto', 'auto']} />
              <Tooltip />
              <Bar dataKey="pco" name="PCO Outlet" fill="#8b5cf6" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  )
}
