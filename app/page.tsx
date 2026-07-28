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
  const gridRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const target = TABS[tab]
  const key = storageKey(session, subTask, tab)
  const filled = store[key] || 0
  const totalCells = target
  const done = filled >= totalCells

  // --- Initialization ---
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

  // --- Persist theme ---
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  // --- Auto-calculate cols based on width ---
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

  // --- Helpers ---
  const persistStore = useCallback((s: Store) => {
    setStore(s)
    localStorage.setItem(SESSION_KEY, JSON.stringify(s))
  }, [])

  const increment = useCallback((amount: number) => {
    const current = store[key] || 0
    const next = Math.min(current + amount, totalCells)
    persistStore({ ...store, [key]: next })
  }, [key, store, totalCells, persistStore])

  const reset = useCallback(() => {
    const s = { ...store }
    delete s[key]
    persistStore(s)
    setFocused(0)
  }, [key, store, persistStore])

  const handleKey = useCallback((e: React.KeyboardEvent) => {
    let idx = focused
    switch (e.key) {
      case 'ArrowRight': idx = Math.min(idx + 1, totalCells - 1); break
      case 'ArrowLeft': idx = Math.max(idx - 1, 0); break
      case 'ArrowDown': idx = Math.min(idx + cols, totalCells - 1); break
      case 'ArrowUp': idx = Math.max(idx - cols, 0); break
      case ' ':
      case 'Enter':
        e.preventDefault()
        increment(1)
        return
      default: return
    }
    e.preventDefault()
    setFocused(idx)
    const el = gridRef.current?.querySelector(`[data-idx="${idx}"]`) as HTMLElement
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [focused, cols, totalCells, increment])

  const setSession = useCallback((s: Session) => {
    setSessionState(s)
    localStorage.setItem(SESSION_KEY_ACTIVE, s)
    setFocused(0)
  }, [])

  if (!mounted) return null

  const containerW = containerRef.current?.clientWidth ?? 400
  const cellSize = Math.max(16, Math.floor((containerW - (cols - 1) * 1.5) / cols))

  return (
    <div className="min-h-dvh flex flex-col" style={{ background: 'var(--bg)', color: 'var(--fg)' }}>
      {/* Header */}
      <header className="flex items-center justify-between px-2 py-1.5 sticky top-0 z-10"
        style={{ background: 'var(--bg)', borderBottom: '1px solid var(--cell-border)' }}>
        <input
          value={gridName}
          onChange={e => { setGridName(e.target.value); localStorage.setItem(NAME_KEY, e.target.value) }}
          placeholder="Name this grid"
          className="bg-transparent border-0 outline-none text-sm font-semibold w-28"
          style={{ color: 'var(--fg)' }}
        />
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-mono opacity-60">{filled}/{totalCells}</span>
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
            className="text-xs px-2.5 py-1 rounded font-medium capitalize"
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
            className="text-xs px-2.5 py-1 rounded-full whitespace-nowrap"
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
      <div ref={containerRef} className="flex-1 overflow-auto px-2 pb-4" tabIndex={0}
        onKeyDown={handleKey} style={{ outline: 'none' }}>
        {/* Completion overlay */}
        {done && (
          <div className="text-center py-4 text-sm font-bold opacity-70">
            ✓ Completed {totalCells}
          </div>
        )}

        {!done && (
          <div className="flex gap-2 pb-2">
            <button onClick={() => increment(1)}
              className="flex-1 text-xs py-1.5 rounded font-medium"
              style={{ background: 'var(--tab-bg)' }}>+1</button>
            <button onClick={() => increment(10)}
              className="flex-1 text-xs py-1.5 rounded font-medium"
              style={{ background: 'var(--tab-bg)' }}>+10</button>
            <button onClick={() => increment(100)}
              className="flex-1 text-xs py-1.5 rounded font-medium"
              style={{ background: 'var(--tab-bg)' }}>+100</button>
          </div>
        )}

        <div ref={gridRef}
          className="grid gap-[1.5px] mx-auto"
          style={{
            gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
            width: 'fit-content',
          }}>
          {Array.from({ length: totalCells }, (_, i) => (
            <div key={i} data-idx={i}
              onClick={() => increment(1)}
              className="rounded-sm cursor-pointer transition-colors"
              style={{
                width: cellSize,
                height: cellSize,
                background: i < filled
                  ? 'var(--cell-filled)'
                  : focused === i
                    ? done ? 'var(--cell-filled)' : 'var(--tab-active)'
                    : 'var(--cell-bg)',
                border: focused === i ? '2px solid var(--fg)' : '1px solid var(--cell-border)',
                opacity: done ? 0.5 : 1,
              }}
            />
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between px-2 py-1 text-[10px] opacity-40 sticky bottom-0"
        style={{ background: 'var(--bg)', borderTop: '1px solid var(--cell-border)' }}>
        <span>←↑↓→ · ␣</span>
        <span>{cols}c · {cellSize}px</span>
      </div>
    </div>
  )
}
