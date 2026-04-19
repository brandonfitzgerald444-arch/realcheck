'use client'

import { useState, useCallback, useRef, useEffect } from 'react'

const FREE_SCAN_LIMIT = 3
const STORAGE_KEY = 'realcheck_scans_used'

function getScansUsed(): number {
  if (typeof window === 'undefined') return 0
  return parseInt(localStorage.getItem(STORAGE_KEY) || '0', 10)
}

function incrementScans(): number {
  const next = getScansUsed() + 1
  localStorage.setItem(STORAGE_KEY, String(next))
  return next
}

function levelColor(pct: number) {
  if (pct >= 60) return '#e87a7a'
  if (pct >= 35) return '#e8b87a'
  return 'var(--safe)'
}

function levelClass(pct: number) {
  if (pct >= 60) return 'high'
  if (pct >= 35) return 'medium'
  return 'low'
}

function levelLabel(pct: number) {
  if (pct >= 70) return 'Heavy Editing Likely'
  if (pct >= 45) return 'Some Editing Detected'
  return 'Looks Authentic'
}

interface Signal {
  name: string
  probability: number
  note: string
  region: { x: number; y: number; w: number; h: number } | null
}

interface AnalysisResult {
  overall_probability: number
  verdict_headline: string
  verdict_summary: string
  detail: string
  signals: Signal[]
}

interface ImageData {
  base64: string
  type: string
  url: string
}

const LOADING_MESSAGES = [
  'Scanning visual signals…',
  'Checking skin texture…',
  'Analyzing lighting…',
  'Detecting artifacts…',
  'Cross-referencing patterns…',
]

export default function Home() {
  const [image, setImage] = useState<ImageData | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingMsg, setLoadingMsg] = useState(LOADING_MESSAGES[0])
  const [error, setError] = useState('')
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [dragging, setDragging] = useState(false)
  const [scansUsed, setScansUsed] = useState(0)
  const [activeRegion, setActiveRegion] = useState<number | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const loadingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    setScansUsed(getScansUsed())
  }, [])

  const loadFile = (file: File) => {
    if (!file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = (e) => {
      const full = e.target?.result as string
      setImage({ base64: full.split(',')[1], type: file.type, url: full })
      setResult(null)
      setError('')
      setActiveRegion(null)
    }
    reader.readAsDataURL(file)
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) loadFile(file)
  }, [])

  const drawRegions = useCallback((signals: Signal[], highlight: number | null) => {
    const canvas = canvasRef.current
    const img = imgRef.current
    if (!canvas || !img) return
    canvas.width = img.offsetWidth
    canvas.height = img.offsetHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    signals.forEach((sig, i) => {
      if (!sig.region) return
      const color = levelColor(sig.probability)
      const isActive = highlight === i
      const { x, y, w, h } = sig.region
      const px = (x / 100) * canvas.width
      const py = (y / 100) * canvas.height
      const pw = (w / 100) * canvas.width
      const ph = (h / 100) * canvas.height

      ctx.save()
      ctx.strokeStyle = color
      ctx.lineWidth = isActive ? 3 : 1.5
      ctx.setLineDash(isActive ? [] : [5, 3])
      ctx.fillStyle = color.replace(')', ', ' + (isActive ? '0.25' : '0.12') + ')').replace('rgb', 'rgba')

      // fallback fill approach
      ctx.globalAlpha = isActive ? 0.25 : 0.12
      ctx.fillStyle = color
      ctx.fillRect(px, py, pw, ph)
      ctx.globalAlpha = 1
      ctx.strokeRect(px, py, pw, ph)

      // Label
      const label = sig.name
      ctx.font = `${isActive ? 'bold' : 'normal'} 11px DM Sans, sans-serif`
      const tw = ctx.measureText(label).width
      const lx = px
      const ly = py > 20 ? py - 4 : py + ph + 14
      ctx.fillStyle = color
      ctx.globalAlpha = 0.9
      ctx.fillRect(lx - 2, ly - 13, tw + 8, 17)
      ctx.globalAlpha = 1
      ctx.fillStyle = '#0e0e0f'
      ctx.fillText(label, lx + 2, ly)
      ctx.restore()
    })
  }, [])

  useEffect(() => {
    if (result) drawRegions(result.signals, activeRegion)
  }, [activeRegion, result, drawRegions])

  const analyze = async () => {
    if (!image) return

    if (scansUsed >= FREE_SCAN_LIMIT) {
      setError(`You've used all ${FREE_SCAN_LIMIT} free scans. Paid plans coming soon — check back shortly!`)
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    let msgIdx = 0
    loadingRef.current = setInterval(() => {
      msgIdx = (msgIdx + 1) % LOADING_MESSAGES.length
      setLoadingMsg(LOADING_MESSAGES[msgIdx])
    }, 1400)

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: image.base64, imageType: image.type }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Something went wrong. Please try again.')
        return
      }

      const newCount = incrementScans()
      setScansUsed(newCount)
      setResult(data)
    } catch (err) {
      setError('Network error. Please check your connection and try again.')
    } finally {
      if (loadingRef.current) clearInterval(loadingRef.current)
      setLoading(false)
    }
  }

  const reset = () => {
    setImage(null)
    setResult(null)
    setError('')
    setActiveRegion(null)
  }

  const scansLeft = Math.max(0, FREE_SCAN_LIMIT - scansUsed)
  const score = result?.overall_probability ?? null

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>

      {/* Header */}
      <header style={{
        borderBottom: '1px solid var(--border)',
        padding: '0 24px',
        display: 'flex', alignItems: 'center',
        height: 60, maxWidth: 720, margin: '0 auto',
      }}>
        <div className="font-serif" style={{ fontSize: '1.5rem', letterSpacing: '-0.5px' }}>
          Real<span style={{ color: 'var(--accent)', fontStyle: 'italic' }}>Check</span>
        </div>
        <div style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--muted)', fontFamily: 'DM Mono, monospace' }}>
          {scansLeft} free scan{scansLeft !== 1 ? 's' : ''} remaining
        </div>
      </header>

      <main style={{ maxWidth: 720, margin: '0 auto', padding: '40px 24px 80px', display: 'flex', flexDirection: 'column', gap: 24 }}>

        {/* Hero — shown before any image */}
        {!image && !result && (
          <div style={{ textAlign: 'center', padding: '20px 0 8px' }}>
            <h1 className="font-serif" style={{ fontSize: 'clamp(2rem, 6vw, 3rem)', lineHeight: 1.1, marginBottom: 16 }}>
              Is that photo <span style={{ color: 'var(--accent)', fontStyle: 'italic' }}>real?</span>
            </h1>
            <p style={{ color: 'var(--muted)', fontSize: '1rem', lineHeight: 1.7, maxWidth: 480, margin: '0 auto 32px' }}>
              Upload a dating profile photo and RealCheck will analyze it for retouching, filters, body reshaping, and AI generation — in seconds.
            </p>
          </div>
        )}

        {/* Upload zone */}
        {!image && (
          <div
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => document.getElementById('rc-file')?.click()}
            style={{
              border: `1.5px dashed ${dragging ? 'var(--accent)' : 'var(--border)'}`,
              borderRadius: 16, background: dragging ? '#1a1a1c' : 'var(--surface)',
              padding: '56px 32px', display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: 14, cursor: 'pointer', transition: 'all 0.2s',
            }}
          >
            <div style={{ fontSize: '2.5rem' }}>📷</div>
            <div style={{ fontWeight: 500, fontSize: '1.05rem' }}>Drop a photo or tap to upload</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--muted)', fontFamily: 'DM Mono, monospace' }}>JPG · PNG · WEBP</div>
            <input id="rc-file" type="file" accept="image/*" style={{ display: 'none' }}
              onChange={e => { const f = e.target.files?.[0]; if (f) loadFile(f) }} />
          </div>
        )}

        {/* Preview + analyze button */}
        {image && !result && !loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ borderRadius: 16, overflow: 'hidden', background: 'var(--surface)', border: '1px solid var(--border)', position: 'relative' }}>
              <img ref={imgRef} src={image.url} alt="Preview" style={{ display: 'block', width: '100%', height: 'auto' }} />
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button
                onClick={analyze}
                disabled={scansLeft === 0}
                style={{
                  background: 'var(--accent)', color: '#111', border: 'none', borderRadius: 10,
                  padding: '14px 28px', fontWeight: 600, fontSize: '0.95rem', cursor: scansLeft === 0 ? 'not-allowed' : 'pointer',
                  opacity: scansLeft === 0 ? 0.5 : 1, fontFamily: 'DM Sans, sans-serif',
                  display: 'flex', alignItems: 'center', gap: 8,
                }}
              >
                🔍 Analyze Photo
              </button>
              <button onClick={reset} style={{
                background: 'transparent', border: '1px solid var(--border)', borderRadius: 10,
                padding: '14px 20px', color: 'var(--muted)', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif',
              }}>
                Start over
              </button>
            </div>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <div className="spinner" />
            <div style={{ fontFamily: 'DM Mono, monospace', fontSize: '0.78rem', color: 'var(--muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              {loadingMsg}
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{ background: '#1a1010', border: '1px solid #3a1a1a', borderRadius: 12, padding: '16px 20px', color: 'var(--danger)', fontSize: '0.87rem', wordBreak: 'break-word' }}>
            ⚠ {error}
            {scansLeft === 0 && (
              <div style={{ marginTop: 12, color: 'var(--muted)', fontSize: '0.82rem' }}>
                Want unlimited scans? Paid plans are coming soon. <a href="mailto:hello@realcheck.app" style={{ color: 'var(--accent)' }}>Join the waitlist →</a>
              </div>
            )}
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Image with overlay */}
            <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', background: 'var(--surface)', border: '1px solid var(--border)' }}>
              <img
                ref={imgRef}
                src={image!.url}
                alt="Analyzed"
                style={{ display: 'block', width: '100%', height: 'auto' }}
                onLoad={() => drawRegions(result.signals, activeRegion)}
              />
              <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
            </div>

            {/* Score + verdict */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, display: 'flex', gap: 20, alignItems: 'center' }}>
              <div style={{
                flexShrink: 0, width: 96, height: 96, borderRadius: '50%',
                border: `3px solid ${levelColor(score!)}`,
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              }}>
                <div className="font-serif" style={{ fontSize: '1.8rem', lineHeight: 1, color: levelColor(score!) }}>{score}%</div>
                <div style={{ fontSize: '0.55rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 2, fontFamily: 'DM Mono, monospace' }}>Altered</div>
              </div>
              <div>
                <div className="font-serif" style={{ fontSize: '1.25rem', marginBottom: 6 }}>{result.verdict_headline}</div>
                <div style={{ fontSize: '0.87rem', color: 'var(--muted)', lineHeight: 1.65 }}>{result.verdict_summary}</div>
              </div>
            </div>

            {/* Signal breakdown */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 24 }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--muted)', letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'DM Mono, monospace', marginBottom: 16 }}>
                Signal Breakdown
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {result.signals.map((sig, i) => (
                  <div
                    key={i}
                    onMouseEnter={() => setActiveRegion(sig.region ? i : null)}
                    onMouseLeave={() => setActiveRegion(null)}
                    onClick={() => setActiveRegion(sig.region ? (activeRegion === i ? null : i) : null)}
                    style={{ cursor: sig.region ? 'pointer' : 'default' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ fontSize: '0.87rem', fontWeight: 500, color: activeRegion === i ? 'var(--accent)' : 'var(--text)', transition: 'color 0.15s' }}>
                        {sig.name}{sig.region ? ' 📍' : ''}
                      </span>
                      <span style={{ fontFamily: 'DM Mono, monospace', fontSize: '0.8rem', color: 'var(--muted)' }}>{sig.probability}%</span>
                    </div>
                    <div style={{ height: 5, background: 'var(--border)', borderRadius: 99, overflow: 'hidden', marginBottom: 6 }}>
                      <div style={{ height: '100%', width: `${sig.probability}%`, background: levelColor(sig.probability), borderRadius: 99, transition: 'width 0.8s ease' }} />
                    </div>
                    <div style={{ fontSize: '0.77rem', color: 'var(--muted)', lineHeight: 1.5 }}>{sig.note}</div>
                    {sig.region && (
                      <div style={{ fontSize: '0.7rem', color: 'var(--accent)', fontFamily: 'DM Mono, monospace', marginTop: 3, opacity: 0.7 }}>
                        hover or tap to highlight region on photo ↑
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Detail */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 24 }}>
              <div className="font-serif" style={{ fontSize: '1rem', marginBottom: 10 }}>Detailed Analysis</div>
              <div style={{ fontSize: '0.87rem', color: 'var(--muted)', lineHeight: 1.7 }}>{result.detail}</div>
            </div>

            {/* Scan another / scans left */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <button onClick={reset} style={{
                background: 'transparent', border: '1px solid var(--border)', borderRadius: 10,
                padding: '12px 20px', color: 'var(--muted)', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', fontSize: '0.88rem',
              }}>
                Analyze another photo
              </button>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)', fontFamily: 'DM Mono, monospace' }}>
                {scansLeft} free scan{scansLeft !== 1 ? 's' : ''} remaining
              </div>
            </div>

            {/* Disclaimer */}
            <div style={{ fontSize: '0.72rem', color: '#4a4a50', fontFamily: 'DM Mono, monospace', lineHeight: 1.6, textAlign: 'center' }}>
              RealCheck is AI-assisted and cannot guarantee accuracy. Results are probabilistic estimates, not forensic proof.<br />
              Use as one signal among many — not as a definitive conclusion about any individual.
            </div>
          </div>
        )}

        {/* How it works — shown before upload */}
        {!image && !result && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginTop: 8 }}>
            {[
              { icon: '📷', title: 'Upload any photo', desc: 'Dating profile, selfie, or any image you want to verify.' },
              { icon: '🔍', title: 'AI analyzes it', desc: 'We check for skin smoothing, reshaping, filters, and AI generation.' },
              { icon: '📍', title: 'See exactly where', desc: 'Suspicious regions are highlighted directly on the photo.' },
            ].map((item, i) => (
              <div key={i} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, padding: '20px 18px' }}>
                <div style={{ fontSize: '1.5rem', marginBottom: 10 }}>{item.icon}</div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: 6 }}>{item.title}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--muted)', lineHeight: 1.6 }}>{item.desc}</div>
              </div>
            ))}
          </div>
        )}

      </main>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--border)', padding: '24px', textAlign: 'center' }}>
        <div style={{ fontSize: '0.75rem', color: 'var(--muted)', fontFamily: 'DM Mono, monospace' }}>
          © 2026 RealCheck · <a href="mailto:hello@realcheck.app" style={{ color: 'var(--muted)' }}>hello@realcheck.app</a>
        </div>
      </footer>

    </div>
  )
}
