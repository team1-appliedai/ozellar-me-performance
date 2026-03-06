'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { MePerformanceDoc } from '@/lib/types'
import { formatMonth } from '@/lib/utils'
import { useVesselBaseline } from '@/hooks/useVesselBaseline'

import MEEngineVisualCyber from '@/components/me-performance/MEEngineVisualCyber'
import MERadarChart from '@/components/me-performance/MERadarChart'
import MESFOCAnalysis from '@/components/me-performance/MESFOCAnalysis'
import MECylinderBalance from '@/components/me-performance/MECylinderBalance'
import METCPerformance from '@/components/me-performance/METCPerformance'
import MEParameterDetail, { type ParameterType } from '@/components/me-performance/MEParameterDetail'
import EcuOffsets from '@/components/EcuOffsets'
import LubeOil from '@/components/LubeOil'
import AirCoolerScavenge from '@/components/AirCoolerScavenge'
import EplPowerMgmt from '@/components/EplPowerMgmt'
import DeviationSummary from '@/components/DeviationSummary'

type METab =
  | 'me-overview'
  | 'me-radar'
  | 'me-sfoc'
  | 'me-cylinders'
  | 'me-tc'
  | 'me-pmax'
  | 'me-pcomp'
  | 'me-exhaust-temp'
  | 'me-scav-press'
  | 'me-fuel-index'
  | 'me-engine-speed'
  | 'me-pressure-rise'
  | 'me-lube-oil'
  | 'me-ecu-epl-ce'

const ME_TABS: { id: METab; label: string; param?: ParameterType }[] = [
  { id: 'me-overview',      label: 'Engine Overview' },
  { id: 'me-radar',         label: 'Radar Chart' },
  { id: 'me-sfoc',          label: 'SFOC Analysis' },
  { id: 'me-cylinders',     label: 'Cylinder Balance' },
  { id: 'me-tc',            label: 'TC Performance' },
  { id: 'me-pmax',          label: 'Pmax',         param: 'pmax' },
  { id: 'me-pcomp',         label: 'Pcomp',        param: 'pcomp' },
  { id: 'me-exhaust-temp',  label: 'Exh. Temp',    param: 'exhaust-temp' },
  { id: 'me-scav-press',    label: 'Scav. Press',  param: 'scav-press' },
  { id: 'me-fuel-index',    label: 'Fuel Index',   param: 'fuel-index' },
  { id: 'me-engine-speed',  label: 'Engine Speed', param: 'engine-speed' },
  { id: 'me-pressure-rise', label: 'Pmax-Pcomp',   param: 'pressure-rise' },
  { id: 'me-lube-oil',      label: 'Lube Oil' },
  { id: 'me-ecu-epl-ce',   label: 'ECU / EPL / CE' },
]

interface Props { docs: MePerformanceDoc[] }

export default function VesselDetail({ docs }: Props) {
  const [selectedMonth, setSelectedMonth] = useState(docs[docs.length - 1]?.reportMonth ?? '')
  const [activeTab, setActiveTab] = useState<METab>('me-overview')

  const doc = useMemo(
    () => docs.find((d) => d.reportMonth === selectedMonth) ?? docs[docs.length - 1],
    [docs, selectedMonth]
  )

  const { baseline } = useVesselBaseline(doc?.imo)

  if (!doc) return null

  const eplActive = doc.general?.[0]?.eplImplemented?.toLowerCase() === 'yes'

  const activeMETab = ME_TABS.find(t => t.id === activeTab)
  const paramTab = activeMETab?.param as ParameterType | undefined

  return (
    <div className="min-h-screen">
      {/* ── Sticky header ── */}
      <header className="glass-nav sticky top-0 z-50">
        <div className="max-w-[1400px] mx-auto px-5 py-3 flex flex-wrap items-center gap-4">
          {/* Back link */}
          <Link href="/" className="text-slate-400 hover:text-slate-600 transition-colors text-sm mr-1">
            ← Fleet
          </Link>

          {/* Vessel info */}
          <div className="flex-1 min-w-0">
            <h1 className="text-base font-semibold text-slate-800 leading-tight">
              MV {doc.vesselName}
            </h1>
            <p className="text-xs text-slate-400">
              IMO {doc.imo} &nbsp;|&nbsp; {doc.engineType ?? '—'} &nbsp;|&nbsp;
              MCR {doc.mainEngineMcr ?? '—'} kW @ {doc.mainEngineRpm ?? '—'} RPM
              {baseline && <span className="text-emerald-500 ml-2">• Baseline loaded</span>}
            </p>
          </div>

          {/* Month selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Report Month</span>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="text-sm bg-white/80 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-400 cursor-pointer"
            >
              {docs.map((d) => (
                <option key={d.reportMonth} value={d.reportMonth}>
                  {formatMonth(d.reportMonth)}
                </option>
              ))}
            </select>
          </div>

          {/* Badges */}
          <span className={`badge ${eplActive ? 'badge-warning' : 'badge-good'}`}>
            {eplActive ? 'EPL ACTIVE' : 'No EPL'}
          </span>
        </div>

        {/* ── Tab bar ── */}
        <div className="max-w-[1400px] mx-auto px-5 pb-3">
          <div className="tab-bar overflow-x-auto">
            {ME_TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`tab-btn whitespace-nowrap ${activeTab === t.id ? 'tab-btn-active' : 'tab-btn-inactive'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* ── Tab content ── */}
      <main className="max-w-[1400px] mx-auto px-5 py-6 fade-up">

        {activeTab === 'me-overview' && (
          <MEEngineVisualCyber doc={doc} allDocs={docs} baseline={baseline} />
        )}

        {activeTab === 'me-radar' && (
          <MERadarChart doc={doc} allDocs={docs} baseline={baseline} />
        )}

        {activeTab === 'me-sfoc' && (
          <MESFOCAnalysis doc={doc} allDocs={docs} baseline={baseline} />
        )}

        {activeTab === 'me-cylinders' && (
          <MECylinderBalance doc={doc} baseline={baseline} />
        )}

        {activeTab === 'me-tc' && (
          <METCPerformance doc={doc} allDocs={docs} baseline={baseline} />
        )}

        {paramTab && (
          <div className="space-y-5">
            <MEParameterDetail doc={doc} allDocs={docs} baseline={baseline} parameter={paramTab} />
            {activeTab === 'me-scav-press' && <AirCoolerScavenge doc={doc} />}
          </div>
        )}

        {activeTab === 'me-lube-oil' && (
          <LubeOil doc={doc} allDocs={docs} />
        )}

        {activeTab === 'me-ecu-epl-ce' && (
          <div className="space-y-5">
            <EcuOffsets doc={doc} />
            <EplPowerMgmt doc={doc} allDocs={docs} />
            <DeviationSummary doc={doc} />
          </div>
        )}

      </main>
    </div>
  )
}
