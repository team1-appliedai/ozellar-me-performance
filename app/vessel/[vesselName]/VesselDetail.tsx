'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { MePerformanceDoc } from '@/lib/types'
import { formatMonth } from '@/lib/utils'
import { useVesselBaseline } from '@/hooks/useVesselBaseline'

// ME Performance Analysis components (baseline-powered)
import MEEngineOverview from '@/components/me-performance/MEEngineOverview'
import MERadarChart from '@/components/me-performance/MERadarChart'
import MESFOCAnalysis from '@/components/me-performance/MESFOCAnalysis'
import MECylinderBalance from '@/components/me-performance/MECylinderBalance'
import METCPerformance from '@/components/me-performance/METCPerformance'
import MEParameterDetail, { type ParameterType } from '@/components/me-performance/MEParameterDetail'

// Raw data panel components
import EngineOverview from '@/components/EngineOverview'
import CylinderBalance from '@/components/CylinderBalance'
import EcuOffsets from '@/components/EcuOffsets'
import SfocFuelOil from '@/components/SfocFuelOil'
import LubeOil from '@/components/LubeOil'
import Turbocharger from '@/components/Turbocharger'
import AirCoolerScavenge from '@/components/AirCoolerScavenge'
import CoolingWater from '@/components/CoolingWater'
import ElectronicParams from '@/components/ElectronicParams'
import EplPowerMgmt from '@/components/EplPowerMgmt'
import EnvironmentNav from '@/components/EnvironmentNav'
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

type RawTab =
  | 'raw-overview'
  | 'raw-cylinders'
  | 'raw-sfoc-fuel'
  | 'raw-lube-oil'
  | 'raw-turbocharger'
  | 'raw-air-cooling'
  | 'raw-ecu-epl'
  | 'raw-environment'
  | 'raw-deviations'

type Tab = METab | RawTab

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
]

const RAW_TABS: { id: RawTab; label: string }[] = [
  { id: 'raw-overview',     label: 'Overview' },
  { id: 'raw-cylinders',    label: 'Cylinders' },
  { id: 'raw-sfoc-fuel',    label: 'SFOC & Fuel' },
  { id: 'raw-lube-oil',     label: 'Lube Oil' },
  { id: 'raw-turbocharger', label: 'Turbocharger' },
  { id: 'raw-air-cooling',  label: 'Air & Cooling' },
  { id: 'raw-ecu-epl',      label: 'ECU & EPL' },
  { id: 'raw-environment',  label: 'Environment' },
  { id: 'raw-deviations',   label: 'CE Deviations' },
]

type Section = 'performance' | 'raw'

interface Props { docs: MePerformanceDoc[] }

export default function VesselDetail({ docs }: Props) {
  const [selectedMonth, setSelectedMonth] = useState(docs[docs.length - 1]?.reportMonth ?? '')
  const [section, setSection] = useState<Section>('performance')
  const [activeTab, setActiveTab] = useState<Tab>('me-overview')

  const doc = useMemo(
    () => docs.find((d) => d.reportMonth === selectedMonth) ?? docs[docs.length - 1],
    [docs, selectedMonth]
  )

  const { baseline } = useVesselBaseline(doc?.imo)

  if (!doc) return null

  const eplActive = doc.general?.[0]?.eplImplemented?.toLowerCase() === 'yes'
  const formOk = doc.formInsight?.internalRemarks === 'File Processed'

  const activeMETab = ME_TABS.find(t => t.id === activeTab)
  const paramTab = activeMETab?.param as ParameterType | undefined

  const switchSection = (s: Section) => {
    setSection(s)
    if (s === 'performance') setActiveTab('me-overview')
    else setActiveTab('raw-overview')
  }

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
          <span className={`badge ${formOk ? 'badge-info' : 'badge-critical'}`}>
            {doc.formInsight?.internalRemarks ?? '—'}
          </span>
        </div>

        {/* ── Section switcher + Tab bar ── */}
        <div className="max-w-[1400px] mx-auto px-5 pb-3 space-y-2">
          {/* Section switcher */}
          <div className="flex gap-1">
            <button
              onClick={() => switchSection('performance')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                section === 'performance'
                  ? 'bg-blue-600 text-white shadow'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              ME Performance Analysis
            </button>
            <button
              onClick={() => switchSection('raw')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                section === 'raw'
                  ? 'bg-slate-700 text-white shadow'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              Raw Data
            </button>
          </div>

          {/* Tab bar */}
          <div className="tab-bar overflow-x-auto">
            {section === 'performance'
              ? ME_TABS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    className={`tab-btn whitespace-nowrap ${activeTab === t.id ? 'tab-btn-active' : 'tab-btn-inactive'}`}
                  >
                    {t.label}
                  </button>
                ))
              : RAW_TABS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    className={`tab-btn whitespace-nowrap ${activeTab === t.id ? 'tab-btn-active' : 'tab-btn-inactive'}`}
                  >
                    {t.label}
                  </button>
                ))
            }
          </div>
        </div>
      </header>

      {/* ── Tab content ── */}
      <main className="max-w-[1400px] mx-auto px-5 py-6 fade-up">

        {/* ── ME Performance Analysis tabs ── */}
        {activeTab === 'me-overview' && (
          <MEEngineOverview doc={doc} allDocs={docs} baseline={baseline} />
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
          <MEParameterDetail doc={doc} allDocs={docs} baseline={baseline} parameter={paramTab} />
        )}

        {/* ── Raw Data tabs ── */}
        {activeTab === 'raw-overview' && (
          <EngineOverview doc={doc} />
        )}

        {activeTab === 'raw-cylinders' && (
          <div className="space-y-5">
            <CylinderBalance doc={doc} />
            <EcuOffsets doc={doc} />
          </div>
        )}

        {activeTab === 'raw-sfoc-fuel' && (
          <SfocFuelOil doc={doc} allDocs={docs} />
        )}

        {activeTab === 'raw-lube-oil' && (
          <LubeOil doc={doc} allDocs={docs} />
        )}

        {activeTab === 'raw-turbocharger' && (
          <Turbocharger doc={doc} allDocs={docs} />
        )}

        {activeTab === 'raw-air-cooling' && (
          <div className="space-y-5">
            <AirCoolerScavenge doc={doc} />
            <CoolingWater doc={doc} />
          </div>
        )}

        {activeTab === 'raw-ecu-epl' && (
          <div className="space-y-5">
            <ElectronicParams doc={doc} allDocs={docs} />
            <EplPowerMgmt doc={doc} allDocs={docs} />
          </div>
        )}

        {activeTab === 'raw-environment' && (
          <EnvironmentNav doc={doc} />
        )}

        {activeTab === 'raw-deviations' && (
          <DeviationSummary doc={doc} />
        )}
      </main>
    </div>
  )
}
