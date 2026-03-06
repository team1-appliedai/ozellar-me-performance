'use client'

import { useState, useRef, useEffect, useMemo } from 'react'
import { MePerformanceDoc } from '@/lib/types'
import { fmt } from '@/lib/utils'
import type { VesselBaselineData } from '@/lib/baseline-types'
import {
  getBaselineValues, getDeviation,
  fmtDev,
} from '@/lib/baseline-utils'
import {
  getLoad, getEngineRPM, getRunningHrs, getSFOC, getIsoSFOC,
  getAvgPmax, getAvgPcomp, getAvgExhTemp,
  getScavPress, getScavTemp,
  getTcRPM, getExhBeforeTC,
  getFoTempC, getFoViscosity, getFoConsumptionLh,
  getShaftPower, getCylinders,
} from './helpers'
import MESFOCAnalysis from './MESFOCAnalysis'
import MECylinderBalance from './MECylinderBalance'
import METCPerformance from './METCPerformance'
import MERadarChart from './MERadarChart'
import MEParameterDetail, { type ParameterType } from './MEParameterDetail'
import EnvironmentNav from '@/components/EnvironmentNav'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type CardId =
  | 'speed' | 'sfoc' | 'radar' | 'stats' | 'pressureRise' | 'cyls'
  | 'fuel' | 'turbo' | 'pmax' | 'exh' | 'pcomp' | 'mip' | 'scav'

interface CardConfig {
  title: string
  x: number  // % from left (card center)
  y: number  // % from top (card center)
}

interface Props {
  doc: MePerformanceDoc
  allDocs: MePerformanceDoc[]
  baseline: VesselBaselineData | null
}

// ---------------------------------------------------------------------------
// Card layout (13 cards positioned radially around engine)
// ---------------------------------------------------------------------------

const CARD_CONFIG: Record<CardId, CardConfig> = {
  speed:        { title: 'Engine Speed',       x: 26, y: 12 },
  sfoc:         { title: 'SFOC',               x: 50, y: 10 },
  radar:        { title: 'Perf. Radar',        x: 74, y: 12 },
  stats:        { title: 'Engine Stats',       x: 10, y: 32 },
  pressureRise: { title: 'Pressure Rise',      x:  8, y: 53 },
  cyls:         { title: 'Cylinder Monitor',   x:  8, y: 74 },
  fuel:         { title: 'Fuel Consumption',   x: 91, y: 32 },
  turbo:        { title: 'Turbocharger',       x: 91, y: 53 },
  pmax:         { title: 'Max Pressure',       x: 91, y: 74 },
  exh:          { title: 'Exhaust Manifold',   x: 18, y: 90 },
  pcomp:        { title: 'Comp. Pressure',     x: 36, y: 90 },
  mip:          { title: 'Mean Ind. Pressure', x: 62, y: 90 },
  scav:         { title: 'Scavenge Air',       x: 80, y: 90 },
}

const CARD_IDS = Object.keys(CARD_CONFIG) as CardId[]

// Engine image center as fraction of container width/height
const ENGINE_CENTER_X = 0.495
const ENGINE_CENTER_Y = 0.50

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function devColor(dev: number | null): string {
  if (dev === null) return '#94a3b8'
  const abs = Math.abs(dev)
  if (abs < 5) return '#10b981'
  if (abs < 10) return '#f59e0b'
  return '#ef4444'
}

function devArrow(dev: number | null): string {
  if (dev === null) return ''
  return dev > 0 ? ' ↑' : ' ↓'
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function DataRow({ label, value, unit, color }: {
  label: string; value: string; unit?: string; color?: string
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
      <span style={{ fontSize: 9, color: '#94a3b8', flexShrink: 0, marginRight: 4 }}>{label}</span>
      <span style={{ fontSize: 10, fontWeight: 600, color: color ?? '#334155', textAlign: 'right' }}>
        {value}
        {unit && <span style={{ fontWeight: 400, color: '#94a3b8', fontSize: 9 }}> {unit}</span>}
      </span>
    </div>
  )
}

function CardTitle({ title }: { title: string }) {
  return (
    <div style={{
      fontSize: 9, fontWeight: 700, textTransform: 'uppercase' as const,
      letterSpacing: '0.08em', color: '#64748b', marginBottom: 6,
      borderBottom: '1px solid rgba(148,163,184,0.2)', paddingBottom: 4,
    }}>
      {title}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function MEEngineVisualCyber({ doc, allDocs, baseline }: Props) {
  const [activeCard, setActiveCard] = useState<CardId | null>(null)
  const [hoveredCard, setHoveredCard] = useState<CardId | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 })

  // Track container size for SVG line recalculation
  useEffect(() => {
    if (!containerRef.current) return
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        setContainerSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        })
      }
    })
    ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [])

  // ---------------------------------------------------------------------------
  // Computed values
  // ---------------------------------------------------------------------------

  const load = getLoad(doc)
  const rpm = getEngineRPM(doc)
  const runningHrs = getRunningHrs(doc)
  const sfoc = getSFOC(doc)
  const sfocIso = getIsoSFOC(doc)
  const avgPmax = getAvgPmax(doc)
  const avgPcomp = getAvgPcomp(doc)
  const avgExhTemp = getAvgExhTemp(doc)
  const scavPress = getScavPress(doc)
  const scavTemp = getScavTemp(doc)
  const tcRpm = getTcRPM(doc)
  const exhBefore = getExhBeforeTC(doc)
  const foLh = getFoConsumptionLh(doc)
  const foTemp = getFoTempC(doc)
  const foVisc = getFoViscosity(doc)
  const shaftPower = getShaftPower(doc)

  const bv = useMemo(() => getBaselineValues(baseline, load), [baseline, load])

  // Average MIP from per-cylinder data
  const avgMip = useMemo(() => {
    const cyls = getCylinders(doc)
    const vals = cyls.map(c => c.mip).filter((v): v is number => v != null && v > 0)
    if (!vals.length) return 0
    return vals.reduce((a, b) => a + b, 0) / vals.length
  }, [doc])

  const pressureRise = avgPmax - avgPcomp

  // Deviations
  const sfocDev = getDeviation(sfocIso ?? sfoc, bv.sfoc)
  const pmaxDev = getDeviation(avgPmax, bv.pmax)
  const pcompDev = getDeviation(avgPcomp, bv.pcomp)
  const exhDev = getDeviation(avgExhTemp, bv.exhaustBeforeTC)
  const tcRpmDev = getDeviation(tcRpm, bv.tcRpm)
  const scavDev = getDeviation(scavPress, bv.scavengePressure)

  // ---------------------------------------------------------------------------
  // SVG connector lines
  // ---------------------------------------------------------------------------

  const svgLines = useMemo(() => {
    const { width: W, height: H } = containerSize
    if (!W || !H) return []
    const cx = W * ENGINE_CENTER_X
    const cy = H * ENGINE_CENTER_Y

    return CARD_IDS.map(id => {
      const cfg = CARD_CONFIG[id]
      const ex = (cfg.x / 100) * W  // card center x in px
      const ey = (cfg.y / 100) * H  // card center y in px

      // L-shaped path: mostly horizontal → H first; mostly vertical → V first
      const dx = Math.abs(ex - cx)
      const dy = Math.abs(ey - cy)
      const path = dy < dx * 0.6
        ? `M ${cx} ${cy} H ${ex} V ${ey}`
        : `M ${cx} ${cy} V ${ey} H ${ex}`

      const highlighted = activeCard === id || hoveredCard === id
      return { id, path, highlighted }
    })
  }, [containerSize, activeCard, hoveredCard])

  // ---------------------------------------------------------------------------
  // Card content per cardId
  // ---------------------------------------------------------------------------

  function renderCardContent(id: CardId) {
    switch (id) {
      case 'speed':
        return (
          <>
            <CardTitle title={CARD_CONFIG.speed.title} />
            <DataRow label="RPM" value={fmt(rpm, 1)} />
            <DataRow label="Load" value={`${fmt(load, 1)}%`} />
            {bv.engineRpm ? <DataRow label="BL RPM" value={fmt(bv.engineRpm, 1)} color="#94a3b8" /> : null}
          </>
        )

      case 'sfoc':
        return (
          <>
            <CardTitle title={CARD_CONFIG.sfoc.title} />
            <DataRow label="SFOC" value={fmt(sfoc, 1)} unit="g/kWh" />
            {sfocIso ? <DataRow label="ISO" value={fmt(sfocIso, 1)} unit="g/kWh" /> : null}
            {sfocDev !== null
              ? <DataRow label="vs BL" value={`${fmtDev(sfocDev)}${devArrow(sfocDev)}`} color={devColor(sfocDev)} />
              : null}
          </>
        )

      case 'radar':
        return (
          <>
            <CardTitle title={CARD_CONFIG.radar.title} />
            <DataRow
              label="SFOC dev"
              value={sfocDev !== null ? `${sfocDev.toFixed(1)}%` : '—'}
              color={devColor(sfocDev)}
            />
            <DataRow
              label="TC dev"
              value={tcRpmDev !== null ? `${tcRpmDev.toFixed(1)}%` : '—'}
              color={devColor(tcRpmDev)}
            />
          </>
        )

      case 'stats':
        return (
          <>
            <CardTitle title={CARD_CONFIG.stats.title} />
            <DataRow label="Hrs" value={fmt(runningHrs, 0)} />
            <DataRow label="Load" value={`${fmt(load, 1)}%`} />
            <DataRow label="RPM" value={fmt(rpm, 1)} />
            <DataRow label="Power" value={fmt(shaftPower, 0)} unit="kW" />
          </>
        )

      case 'pressureRise':
        return (
          <>
            <CardTitle title={CARD_CONFIG.pressureRise.title} />
            <DataRow label="Pmax–Pcomp" value={fmt(pressureRise, 1)} unit="bar" />
            <DataRow label="Pmax avg" value={fmt(avgPmax, 1)} unit="bar" />
            <DataRow label="Pcomp avg" value={fmt(avgPcomp, 1)} unit="bar" />
          </>
        )

      case 'cyls':
        return (
          <>
            <CardTitle title={CARD_CONFIG.cyls.title} />
            <DataRow label="Avg Pmax" value={fmt(avgPmax, 1)} unit="bar" color={devColor(pmaxDev)} />
            <DataRow label="Avg Pcomp" value={fmt(avgPcomp, 1)} unit="bar" color={devColor(pcompDev)} />
            <DataRow label="Avg MIP" value={fmt(avgMip, 2)} unit="bar" />
          </>
        )

      case 'fuel':
        return (
          <>
            <CardTitle title={CARD_CONFIG.fuel.title} />
            <DataRow label="Flow" value={foLh > 0 ? fmt(foLh, 0) : '—'} unit="L/h" />
            <DataRow label="FO Temp" value={fmt(foTemp, 1)} unit="°C" />
            <DataRow label="Viscosity" value={fmt(foVisc, 1)} unit="cSt" />
          </>
        )

      case 'turbo':
        return (
          <>
            <CardTitle title={CARD_CONFIG.turbo.title} />
            <DataRow label="TC RPM" value={fmt(tcRpm, 0)} color={devColor(tcRpmDev)} />
            {bv.tcRpm ? <DataRow label="BL RPM" value={fmt(bv.tcRpm, 0)} color="#94a3b8" /> : null}
            <DataRow label="Exh In" value={fmt(exhBefore, 1)} unit="°C" />
          </>
        )

      case 'pmax':
        return (
          <>
            <CardTitle title={CARD_CONFIG.pmax.title} />
            <DataRow label="Avg Pmax" value={fmt(avgPmax, 1)} unit="bar" color={devColor(pmaxDev)} />
            {bv.pmax ? <DataRow label="Baseline" value={fmt(bv.pmax, 1)} unit="bar" color="#94a3b8" /> : null}
            {pmaxDev !== null
              ? <DataRow label="Dev" value={`${fmtDev(pmaxDev)}${devArrow(pmaxDev)}`} color={devColor(pmaxDev)} />
              : null}
          </>
        )

      case 'exh':
        return (
          <>
            <CardTitle title={CARD_CONFIG.exh.title} />
            <DataRow label="Avg Exh" value={fmt(avgExhTemp, 1)} unit="°C" color={devColor(exhDev)} />
            {bv.exhaustBeforeTC
              ? <DataRow label="Baseline" value={fmt(bv.exhaustBeforeTC, 1)} unit="°C" color="#94a3b8" />
              : null}
            {exhDev !== null
              ? <DataRow label="Dev" value={`${fmtDev(exhDev)}${devArrow(exhDev)}`} color={devColor(exhDev)} />
              : null}
          </>
        )

      case 'pcomp':
        return (
          <>
            <CardTitle title={CARD_CONFIG.pcomp.title} />
            <DataRow label="Avg Pcomp" value={fmt(avgPcomp, 1)} unit="bar" color={devColor(pcompDev)} />
            {bv.pcomp ? <DataRow label="Baseline" value={fmt(bv.pcomp, 1)} unit="bar" color="#94a3b8" /> : null}
            {pcompDev !== null
              ? <DataRow label="Dev" value={`${fmtDev(pcompDev)}${devArrow(pcompDev)}`} color={devColor(pcompDev)} />
              : null}
          </>
        )

      case 'mip':
        return (
          <>
            <CardTitle title={CARD_CONFIG.mip.title} />
            <DataRow label="Avg MIP" value={fmt(avgMip, 2)} unit="bar" />
            <DataRow label="Pmax" value={fmt(avgPmax, 1)} unit="bar" />
            <DataRow label="Pcomp" value={fmt(avgPcomp, 1)} unit="bar" />
          </>
        )

      case 'scav':
        return (
          <>
            <CardTitle title={CARD_CONFIG.scav.title} />
            <DataRow label="Press." value={fmt(scavPress, 2)} unit="bar" color={devColor(scavDev)} />
            <DataRow label="Temp" value={fmt(scavTemp, 1)} unit="°C" />
            {scavDev !== null
              ? <DataRow label="Dev" value={`${fmtDev(scavDev)}${devArrow(scavDev)}`} color={devColor(scavDev)} />
              : null}
          </>
        )

      default:
        return null
    }
  }

  // ---------------------------------------------------------------------------
  // Drawer content per cardId
  // ---------------------------------------------------------------------------

  function renderDrawerContent(id: CardId) {
    switch (id) {
      case 'sfoc':
        return <MESFOCAnalysis doc={doc} allDocs={allDocs} baseline={baseline} />
      case 'cyls':
      case 'mip':
        return <MECylinderBalance doc={doc} baseline={baseline} />
      case 'turbo':
        return <METCPerformance doc={doc} allDocs={allDocs} baseline={baseline} />
      case 'radar':
        return <MERadarChart doc={doc} allDocs={allDocs} baseline={baseline} />
      case 'pmax':
        return <MEParameterDetail doc={doc} allDocs={allDocs} baseline={baseline} parameter="pmax" />
      case 'pcomp':
        return <MEParameterDetail doc={doc} allDocs={allDocs} baseline={baseline} parameter="pcomp" />
      case 'exh':
        return <MEParameterDetail doc={doc} allDocs={allDocs} baseline={baseline} parameter="exhaust-temp" />
      case 'scav':
        return <MEParameterDetail doc={doc} allDocs={allDocs} baseline={baseline} parameter="scav-press" />
      case 'fuel':
        return <MEParameterDetail doc={doc} allDocs={allDocs} baseline={baseline} parameter="fuel-index" />
      case 'speed':
      case 'stats':
        return <MEParameterDetail doc={doc} allDocs={allDocs} baseline={baseline} parameter="engine-speed" />
      case 'pressureRise':
        return <MEParameterDetail doc={doc} allDocs={allDocs} baseline={baseline} parameter="pressure-rise" />
      default:
        return null
    }
  }

  // Responsive card width
  const cardWidth = containerSize.width > 0
    ? Math.max(140, Math.min(210, containerSize.width * 0.165))
    : 160

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div style={{ position: 'relative' }}>

      {/* Environment strip above hero */}
      <EnvironmentNav doc={doc} />

      {/* ── Visual monitor container ── */}
      <div
        ref={containerRef}
        style={{
          position: 'relative',
          minHeight: 'calc(100vh - 160px)',
          background: 'linear-gradient(135deg, #f0f4f8 0%, #e8edf2 100%)',
          borderRadius: 16,
          overflow: 'hidden',
          border: '1px solid rgba(148,163,184,0.2)',
        }}
      >
        {/* SVG connector lines */}
        <svg
          style={{
            position: 'absolute', inset: 0,
            width: '100%', height: '100%',
            pointerEvents: 'none', zIndex: 1,
          }}
        >
          {svgLines.map(({ id, path, highlighted }) => (
            <path
              key={id}
              d={path}
              fill="none"
              stroke={highlighted ? 'rgba(59,130,246,0.5)' : 'rgba(0,0,0,0.12)'}
              strokeWidth={highlighted ? 1.2 : 0.6}
              strokeDasharray={highlighted ? undefined : '4 3'}
            />
          ))}
        </svg>

        {/* Engine image (centered) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/engine.png"
          alt="Main Engine"
          style={{
            position: 'absolute',
            left: '21%', top: '50%',
            transform: 'translateY(-50%)',
            width: '57%', height: 'auto',
            objectFit: 'contain',
            zIndex: 2,
            filter: 'drop-shadow(0 8px 32px rgba(0,0,0,0.12))',
            pointerEvents: 'none',
          }}
        />

        {/* Floating cards */}
        {CARD_IDS.map(id => {
          const config = CARD_CONFIG[id]
          const isActive = activeCard === id
          const isHovered = hoveredCard === id

          return (
            <div
              key={id}
              onClick={() => setActiveCard(isActive ? null : id)}
              onMouseEnter={() => setHoveredCard(id)}
              onMouseLeave={() => setHoveredCard(null)}
              style={{
                position: 'absolute',
                left: `${config.x}%`,
                top: `${config.y}%`,
                transform: 'translate(-50%, -50%)',
                width: cardWidth,
                background: isActive
                  ? 'rgba(255,255,255,0.97)'
                  : 'rgba(255,255,255,0.86)',
                backdropFilter: 'blur(12px)',
                borderRadius: 8,
                border: `1.5px solid ${isActive
                  ? 'rgba(59,130,246,0.4)'
                  : isHovered
                    ? 'rgba(59,130,246,0.25)'
                    : 'rgba(148,163,184,0.3)'}`,
                boxShadow: isActive
                  ? '0 8px 24px rgba(59,130,246,0.12), 0 2px 8px rgba(0,0,0,0.06)'
                  : '0 4px 16px rgba(0,0,0,0.08)',
                cursor: 'pointer',
                zIndex: 10,
                transition: 'border-color 0.18s, box-shadow 0.18s, background 0.18s',
                padding: '8px 10px',
                minHeight: 72,
              }}
            >
              {renderCardContent(id)}
            </div>
          )
        })}

        {/* Hint text when no card selected */}
        {!activeCard && (
          <div style={{
            position: 'absolute', bottom: 16, left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(255,255,255,0.7)',
            backdropFilter: 'blur(8px)',
            borderRadius: 20,
            padding: '4px 14px',
            fontSize: 10,
            color: '#64748b',
            zIndex: 5,
            border: '1px solid rgba(148,163,184,0.3)',
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          }}>
            Click any card for detailed analysis
          </div>
        )}
      </div>

      {/* ── Slide-in drawer (fixed, 54% width from right) ── */}
      <div
        style={{
          position: 'fixed',
          top: 0, right: 0, bottom: 0,
          width: '54%',
          transform: activeCard ? 'translateX(0)' : 'translateX(102%)',
          transition: 'transform 0.32s cubic-bezier(0.4,0,0.2,1)',
          visibility: activeCard ? 'visible' : 'hidden',
          background: '#f8fafc',
          borderLeft: '1px solid rgba(0,0,0,0.08)',
          zIndex: 100,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: activeCard ? '-8px 0 40px rgba(0,0,0,0.12)' : 'none',
        }}
      >
        {/* Drawer header */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '14px 20px',
          borderBottom: '1px solid rgba(0,0,0,0.07)',
          background: '#ffffff',
          flexShrink: 0,
        }}>
          <div>
            <div style={{
              fontSize: 9, textTransform: 'uppercase' as const,
              letterSpacing: '0.1em', color: '#94a3b8', fontWeight: 600,
            }}>
              Detail Analysis
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#1e293b', marginTop: 1 }}>
              {activeCard ? CARD_CONFIG[activeCard].title : ''}
            </div>
          </div>
          <button
            onClick={() => setActiveCard(null)}
            style={{
              marginLeft: 'auto',
              width: 30, height: 30,
              borderRadius: 8,
              border: '1px solid rgba(148,163,184,0.3)',
              background: 'white',
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14, color: '#64748b',
              flexShrink: 0,
            }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Drawer scrollable content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
          {activeCard && renderDrawerContent(activeCard)}
        </div>
      </div>

      {/* Backdrop — click to close drawer */}
      {activeCard && (
        <div
          onClick={() => setActiveCard(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.08)',
            zIndex: 99,
            cursor: 'pointer',
          }}
        />
      )}
    </div>
  )
}
