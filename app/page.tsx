'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

const TABS = [100, 300, 200, 1000, 2000, 3000, 5000, 7000]
const SUBTASKS = ['Astaghfirullah', 'Darood', 'Teen Kalima']

type Session = 'morning' | 'evening'
type Store = Record<string, number>

const SESSION_KEY = 'retry-cells'
const THEME_KEY = 'retry-theme'
const NAME_KEY = 'retry-name'
const COLS_KEY = 'retry-cols'
const SESSION_KEY_ACTIVE = 'retry-session'

function storageKey(session: Session, sub: number, tab: number) {
  return `${session}-${sub}-${tab}`
}

interface Particle {
  id: number
  x: number
  y: number
  vx: number
  vy: number
  life: number
  color: string
  char: string
  size: number
}

const COLORS = ['#ff0', '#f0f', '#0ff', '#f00', '#0f0', '#00f', '#ff8800', '#ff0088']
const CHARS = ['✦', '✧', '★', '☆', '•', '♦', '♥', '●', '❖', '✦']

let pid = 0

export default function Page() {
  const [mounted, setMounted] = useState(false)
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [session, setSessionState] = useState<Session>('morning')
  const [subTask, setSubTask] = useState(0)
  const [tab, setTab] = useState(0)
  const [gridName, setGridName] = useState('')
  const [cols, setColsState] = useState(10)
  const [store, setStore] = useState<Store>({})
  const [focused, setFocused] = useState(0)
  const [fitPage, setFitPage] = useState(true)
  const [particles, setParticles] = useState<Particle[]>([])
  const [showHelp, setShowHelp] = useState(false)
  const [confirmResetAll, setConfirmResetAll] = useState(false)
  const gridRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const gridAreaRef = useRef<HTMLDivElement>(null)

  const target = TABS[tab]
  const key = storageKey(session, subTask, tab)
  const filled = store[key] || 0
  const totalCells = target
  const done = filled >= totalCells

  useEffect(() => {
    setMounted(true)
    try {
      const t = localStorage.getItem(THEME_KEY) as 'dark' | 'light' | null
      if (t) setTheme(t)
      const n = localStorage.getItem(NAME_KEY)
      if (n) setGridName(n)
      const c = localStorage.getItem(COLS_KEY)
      if (c) setColsState(Number(c))
      const s = localStorage.getItem(SESSION_KEY_ACTIVE) as Session | null
      if (s) setSessionState(s)
      const raw = localStorage.getItem(SESSION_KEY)
      if (raw) setStore(JSON.parse(raw))
    } catch {}
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  useEffect(() => {
    function calc() {
      if (typeof window === 'undefined') return
      const container = containerRef.current
      if (!container) return
      const w = container.clientWidth
      const optimal = Math.max(5, Math.min(50, Math.floor(w / 24)))
      setColsState(optimal)
    }
    calc()
    window.addEventListener('resize', calc)
    return () => window.removeEventListener('resize', calc)
  }, [])

  useEffect(() => {
    if (totalCells <= 1000) setFitPage(true)
  }, [totalCells])

  useEffect(() => {
    if (particles.length === 0) return
    const interval = setInterval(() => {
      setParticles(prev => {
        const next = prev.map(p => ({
          ...p, x: p.x + p.vx, y: p.y + p.vy,
          vy: p.vy + 0.15, life: p.life - 1,
        })).filter(p => p.life > 0)
        return next
      })
    }, 20)
    return () => clearInterval(interval)
  }, [particles.length])

  const burst = useCallback((cx: number, cy: number, count: number = 30) => {
    const newP: Particle[] = []
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5
      const speed = 2 + Math.random() * 6
      newP.push({
        id: pid++, x: cx, y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3,
        life: 30 + Math.floor(Math.random() * 30),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        char: CHARS[Math.floor(Math.random() * CHARS.length)],
        size: 8 + Math.random() * 10,
      })
    }
    setParticles(prev => [...prev, ...newP])
  }, [])

  const celebrate = useCallback((newFilled: number, total: number) => {
    const rect = gridRef.current?.getBoundingClientRect()
    if (!rect) return
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    burst(cx, cy, 15)
    const milestones = [10, 50, 100, 500, 1000]
    for (const m of milestones) {
      if ((newFilled % m === 0 || newFilled === m) && newFilled > 0) {
        setTimeout(() => burst(cx + (Math.random() - 0.5) * 200, cy + (Math.random() - 0.5) * 200, 40), 100)
      }
    }
    if (newFilled >= total) {
      for (let i = 0; i < 5; i++) {
        setTimeout(() => burst(cx + (Math.random() - 0.5) * 400, cy + (Math.random() - 0.5) * 400, 50), i * 200)
      }
    }
  }, [burst])

  const persistStore = useCallback((s: Store) => {
    setStore(s)
    localStorage.setItem(SESSION_KEY, JSON.stringify(s))
  }, [])

  const increment = useCallback((amount: number) => {
    setStore(prev => {
      const current = prev[key] || 0
      const next = Math.min(current + amount, totalCells)
      const newStore = { ...prev, [key]: next }
      localStorage.setItem(SESSION_KEY, JSON.stringify(newStore))
      if (next > current) celebrate(next, totalCells)
      return newStore
    })
  }, [key, totalCells, celebrate])

  const reset = useCallback(() => {
    setStore(prev => {
      const s = { ...prev }
      delete s[key]
      localStorage.setItem(SESSION_KEY, JSON.stringify(s))
      return s
    })
    setFocused(0)
  }, [key])

  const resetAll = useCallback(() => {
    setStore({})
    localStorage.setItem(SESSION_KEY, JSON.stringify({}))
    setFocused(0)
    setConfirmResetAll(false)
  }, [])

  const handleKey = useCallback((e: React.KeyboardEvent) => {
    const keyMap: Record<string, number> = {
      ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols,
      d: 1, a: -1, s: cols, w: -cols,
      D: 1, A: -1, S: cols, W: -cols,
    }
    if (e.key in keyMap) {
      e.preventDefault()
      const idx = Math.max(0, Math.min(totalCells - 1, focused + keyMap[e.key]))
      setFocused(idx)
      increment(1)
      const el = gridRef.current?.querySelector(`[data-idx="${idx}"]`) as HTMLElement
      el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      increment(1)
    }
  }, [focused, cols, totalCells, increment])

  const setSession = useCallback((s: Session) => {
    setSessionState(s)
    localStorage.setItem(SESSION_KEY_ACTIVE, s)
    setFocused(0)
  }, [])

  if (!mounted) return null

  const containerW = containerRef.current?.clientWidth ?? 400
  const gap = totalCells <= 1000 ? 1 : 0.5

  function calcCellSize(): number {
    const w = containerW
    const headerEl = gridAreaRef.current?.previousElementSibling
    const footerEl = gridAreaRef.current?.parentElement?.lastElementChild
    const headerH = headerEl instanceof HTMLElement ? headerEl.offsetHeight : 0
    const footerH = footerEl instanceof HTMLElement ? footerEl.offsetHeight : 0
    const extraH = headerH + footerH + 60
    const h = typeof window !== 'undefined' ? window.innerHeight - extraH : 600
    const rows = Math.ceil(totalCells / cols)
    const fromW = (w - (cols - 1) * gap) / cols
    const fromH = (h - (rows - 1) * gap) / rows
    const s = fitPage ? Math.min(fromW, fromH) : fromW
    return Math.max(8, Math.floor(s))
  }

  const cellSize = calcCellSize()

  return (
    <div className="min-h-dvh flex flex-col"
      style={{ background: 'var(--bg)', color: 'var(--fg)' }}>

      {/* Particle layer */}
      <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
        {particles.map(p => (
          <span key={p.id} className="absolute"
            style={{
              left: p.x, top: p.y, color: p.color,
              fontSize: p.size, opacity: Math.max(0, p.life / 60),
              transform: `rotate(${p.life * 10}deg)`,
            }}>
            {p.char}
          </span>
        ))}
      </div>

      {/* Help overlay */}
      {showHelp && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.6)' }} onClick={() => setShowHelp(false)}>
          <div className="rounded-xl p-5 max-w-sm w-full text-sm leading-relaxed"
            style={{ background: 'var(--bg)', color: 'var(--fg)', border: '1px solid var(--cell-border)' }}
            onClick={e => e.stopPropagation()}>
            <h2 className="text-base font-bold mb-3">How to use Retry</h2>
            <ul className="space-y-2 opacity-80">
              <li><strong>Sessions</strong> — Morning / Evening for your daily adhkar</li>
              <li><strong>Sub-tasks</strong> — Astaghfirullah, Darood, Teen Kalima</li>
              <li><strong>Count tabs</strong> — 100, 300, 200, 1k, 2k, 3k, 5k, 7k targets</li>
              <li><strong>Click</strong> any cell to fill it — confetti bursts!</li>
              <li><strong>Arrow keys</strong> or <strong>WASD</strong> move and auto-fill each cell</li>
              <li><strong>Space / Enter</strong> fills the focused cell</li>
              <li><strong>+1 / +10 / +100</strong> buttons for quick counts</li>
              <li><strong>∞ / ⇱</strong> toggles fit-all-on-page mode (large grids)</li>
              <li><strong>Name</strong> your grid — saved in localStorage</li>
              <li><strong>Dark/Light</strong> toggle for your preference</li>
            </ul>
            <button onClick={() => setShowHelp(false)}
              className="mt-4 w-full py-2 rounded-lg text-sm font-semibold"
              style={{ background: 'var(--tab-active)', color: '#fff' }}>
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Confirm Reset All */}
      {confirmResetAll && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.6)' }} onClick={() => setConfirmResetAll(false)}>
          <div className="rounded-xl p-5 max-w-xs w-full text-sm text-center"
            style={{ background: 'var(--bg)', color: 'var(--fg)', border: '1px solid var(--cell-border)' }}
            onClick={e => e.stopPropagation()}>
            <p className="mb-4 font-semibold">Reset ALL progress?</p>
            <p className="text-xs opacity-60 mb-4">This clears every session, sub-task, and count.</p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmResetAll(false)}
                className="flex-1 py-2 rounded-lg text-sm" style={{ background: 'var(--tab-bg)' }}>
                Cancel
              </button>
              <button onClick={resetAll}
                className="flex-1 py-2 rounded-lg text-sm font-semibold text-white"
                style={{ background: '#ef4444' }}>
                Reset All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="flex items-center justify-between px-2 py-1 sticky top-0 z-10"
        style={{ background: 'var(--bg)', borderBottom: '1px solid var(--cell-border)' }}>
        <input
          value={gridName}
          onChange={e => { setGridName(e.target.value); localStorage.setItem(NAME_KEY, e.target.value) }}
          placeholder="Name"
          className="bg-transparent border-0 outline-none text-sm font-semibold w-20"
          style={{ color: 'var(--fg)' }}
        />
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-mono opacity-60">{filled}/{totalCells}</span>
          {totalCells > 1000 && (
            <button onClick={() => setFitPage(p => !p)}
              className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: 'var(--tab-bg)' }}>
              {fitPage ? '∞' : '⇱'}
            </button>
          )}
              <button onClick={() => setConfirmResetAll(true)}
            className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: 'var(--tab-bg)' }}>
            ↺A
          </button>
          <button onClick={() => setShowHelp(true)}
            className="text-xs px-2 py-0.5 rounded font-bold" style={{ background: 'var(--tab-bg)' }}>
            ?
          </button>
          <button onClick={reset}
            className="text-xs px-1.5 py-1 rounded" style={{ background: 'var(--tab-bg)' }}>
            ↺
          </button>
          <button onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
            className="text-xs px-1.5 py-1 rounded" style={{ background: 'var(--tab-bg)' }}>
            {theme === 'dark' ? '☀' : '🌙'}
          </button>
        </div>
      </header>

      {/* Session + SubTask */}
      <div className="flex items-center gap-1 px-2 pt-1.5 pb-1 overflow-x-auto">
        {(['morning', 'evening'] as const).map(s => (
          <button key={s} onClick={() => setSession(s)}
            className="text-[11px] px-2.5 py-1 rounded font-medium capitalize"
            style={{
              background: session === s ? 'var(--tab-active)' : 'var(--tab-bg)',
              color: session === s ? '#fff' : undefined,
            }}>
            {s}
          </button>
        ))}
        <span className="text-xs opacity-30 mx-1">|</span>
        {SUBTASKS.map((s, i) => (
          <button key={i} onClick={() => { setSubTask(i); setFocused(0) }}
            className="text-[11px] px-2.5 py-1 rounded-full whitespace-nowrap"
            style={{
              background: subTask === i ? 'var(--tab-active)' : 'var(--tab-bg)',
              color: subTask === i ? '#fff' : undefined,
            }}>
            {s}
          </button>
        ))}
      </div>

      {/* Count Tabs */}
      <div className="flex gap-1 px-2 pb-1.5 overflow-x-auto">
        {TABS.map((t, i) => (
          <button key={t} onClick={() => { setTab(i); setFocused(0) }}
            className="text-[11px] px-2.5 py-1.5 rounded whitespace-nowrap font-medium"
            style={{
              background: tab === i ? 'var(--tab-active)' : 'var(--tab-bg)',
              color: tab === i ? '#fff' : undefined,
            }}>
            {t >= 1000 ? `${(t / 1000).toFixed(t % 1000 === 0 ? 0 : 1)}k` : t}
          </button>
        ))}
      </div>

      {/* Grid area */}
      <div ref={gridAreaRef} className="flex-1 overflow-auto px-2 pb-2" tabIndex={0}
        onKeyDown={handleKey} style={{ outline: 'none' }}>
        {done && (
          <div className="text-center py-2 text-sm font-bold opacity-70">
            ✓ {totalCells}
          </div>
        )}

        {!done && (
          <div className="flex gap-1 pb-1.5">
            <button onClick={() => increment(1)}
              className="flex-1 text-[10px] py-1 rounded font-medium"
              style={{ background: 'var(--tab-bg)' }}>+1</button>
            <button onClick={() => increment(10)}
              className="flex-1 text-[10px] py-1 rounded font-medium"
              style={{ background: 'var(--tab-bg)' }}>+10</button>
            <button onClick={() => increment(100)}
              className="flex-1 text-[10px] py-1 rounded font-medium"
              style={{ background: 'var(--tab-bg)' }}>+100</button>
          </div>
        )}

        <div ref={gridRef}
          className="grid mx-auto"
          style={{
            gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
            gap, width: 'fit-content',
          }}>
          {Array.from({ length: totalCells }, (_, i) => (
            <div key={i} data-idx={i}
              onClick={e => {
                const r = (e.target as HTMLElement).getBoundingClientRect()
                burst(r.left + r.width / 2, r.top + r.height / 2, 10)
                increment(1)
              }}
              className="cursor-pointer transition-colors flex items-center justify-center overflow-hidden select-none"
              style={{
                width: cellSize, height: cellSize,
                background: i < filled
                  ? 'var(--cell-filled)'
                  : focused === i ? 'var(--tab-active)' : 'var(--cell-bg)',
                border: focused === i ? '2px solid var(--fg)' : '1px solid var(--cell-border)',
                borderRadius: 1, opacity: done ? 0.5 : 1,
                fontSize: Math.max(5, Math.min(8, cellSize * 0.22)),
                lineHeight: 1, fontWeight: 600,
                color: i < filled || focused === i ? '#fff' : 'var(--fg)',
              }}>
              {i + 1}
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between px-2 py-1 text-[10px] opacity-40 sticky bottom-0"
        style={{ background: 'var(--bg)', borderTop: '1px solid var(--cell-border)' }}>
        <span>←↑↓→ wasd · auto-fill</span>
        <span>{cols}c · {totalCells <= 1000 ? 'fit' : fitPage ? 'fit' : 'scroll'} · {cellSize}px</span>
      </div>
    </div>
  )
}
