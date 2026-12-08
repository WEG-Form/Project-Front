import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
} from 'react'
import { usePreferences } from './PreferencesProvider'
import { controlMessages } from '../locales/controlMessages'
import '../styles/scrollbar.css'

type Metrics = { max: number; top: number; height: number; travel: number }
const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value))

export function PageScrollbar() {
  const { locale } = usePreferences()
  const labels = controlMessages[locale]
  const rail = useRef<HTMLDivElement>(null)
  const drag = useRef<{ pointerId: number; offset: number } | null>(null)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const touch = useRef(false)
  const near = useRef(false)
  const [visible, setVisible] = useState(false)
  const [metrics, setMetrics] = useState<Metrics>({
    max: 0,
    top: 0,
    height: 36,
    travel: 0,
  })

  const reveal = () => {
    clearTimeout(hideTimer.current)
    hideTimer.current = undefined
    setVisible(true)
  }
  const retract = () => {
    if (
      touch.current ||
      near.current ||
      drag.current ||
      document.activeElement === rail.current ||
      hideTimer.current
    )
      return
    hideTimer.current = setTimeout(() => {
      hideTimer.current = undefined
      if (
        !touch.current &&
        !near.current &&
        !drag.current &&
        document.activeElement !== rail.current
      )
        setVisible(false)
    }, 220)
  }

  useEffect(() => {
    const root = document.documentElement
    const media = window.matchMedia(
      '(max-width: 800px), (hover: none), (pointer: coarse)',
    )
    let frame = 0
    const measure = () => {
      frame = 0
      const viewport = window.innerHeight
      const track = Math.max(0, viewport - 8)
      const max = Math.max(0, root.scrollHeight - viewport)
      const height = Math.min(
        track,
        Math.max(
          36,
          (track * viewport) / Math.max(viewport, root.scrollHeight),
        ),
      )
      setMetrics({
        max,
        top: clamp(window.scrollY, max),
        height,
        travel: Math.max(0, track - height),
      })
    }
    const requestMeasure = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    const modeChanged = () => {
      touch.current = media.matches
      near.current = false
      clearTimeout(hideTimer.current)
      hideTimer.current = undefined
      setVisible(media.matches)
      requestMeasure()
    }
    const pointerMoved = (event: globalThis.PointerEvent) => {
      if (touch.current || event.pointerType === 'touch') return
      near.current = event.clientX >= window.innerWidth - 44
      if (near.current) reveal()
      else retract()
    }
    const pointerLeft = () => {
      near.current = false
      retract()
    }
    root.dataset.pageScrollbar = 'custom'
    modeChanged()
    const observer = new ResizeObserver(requestMeasure)
    observer.observe(document.body)
    observer.observe(root)
    window.addEventListener('scroll', requestMeasure, { passive: true })
    window.addEventListener('resize', requestMeasure)
    window.addEventListener('pointermove', pointerMoved, { passive: true })
    document.addEventListener('pointerleave', pointerLeft)
    media.addEventListener('change', modeChanged)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      clearTimeout(hideTimer.current)
      window.removeEventListener('scroll', requestMeasure)
      window.removeEventListener('resize', requestMeasure)
      window.removeEventListener('pointermove', pointerMoved)
      document.removeEventListener('pointerleave', pointerLeft)
      media.removeEventListener('change', modeChanged)
      delete root.dataset.pageScrollbar
    }
  }, [])

  const position = metrics.max
    ? (metrics.top / metrics.max) * metrics.travel
    : 0
  const moveToPointer = (clientY: number, offset: number) => {
    if (!rail.current || !metrics.travel) return
    const local = clientY - rail.current.getBoundingClientRect().top - offset
    window.scrollTo({
      top: clamp((local / metrics.travel) * metrics.max, metrics.max),
      behavior: 'instant',
    })
  }
  const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !event.isPrimary) return
    event.preventDefault()
    reveal()
    const local =
      event.clientY - event.currentTarget.getBoundingClientRect().top
    const offset =
      local >= position && local <= position + metrics.height
        ? local - position
        : metrics.height / 2
    drag.current = { pointerId: event.pointerId, offset }
    event.currentTarget.setPointerCapture(event.pointerId)
    moveToPointer(event.clientY, offset)
  }
  const finishDrag = () => {
    drag.current = null
    retract()
  }
  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const targets: Record<string, number> = {
      ArrowDown: metrics.top + 40,
      ArrowUp: metrics.top - 40,
      PageDown: metrics.top + innerHeight * 0.85,
      PageUp: metrics.top - innerHeight * 0.85,
      Home: 0,
      End: metrics.max,
      ' ': metrics.top + innerHeight * (event.shiftKey ? -0.85 : 0.85),
    }
    if (!(event.key in targets)) return
    event.preventDefault()
    reveal()
    window.scrollTo({
      top: clamp(targets[event.key] ?? metrics.top, metrics.max),
      behavior: 'instant',
    })
  }

  if (!metrics.max) return null
  return (
    <div
      ref={rail}
      className="page-scrollbar"
      data-visible={visible}
      role="scrollbar"
      aria-label={labels.pageScroll}
      aria-controls="root"
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={Math.ceil(metrics.max)}
      aria-valuenow={Math.round(metrics.top)}
      aria-valuetext={`${Math.round((metrics.top / metrics.max) * 100)}% ${labels.pageProgress}`}
      tabIndex={0}
      onFocus={reveal}
      onBlur={retract}
      onPointerEnter={reveal}
      onPointerDown={pointerDown}
      onPointerMove={(event) => {
        if (drag.current?.pointerId === event.pointerId)
          moveToPointer(event.clientY, drag.current.offset)
      }}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onLostPointerCapture={finishDrag}
      onKeyDown={keyDown}
    >
      <div
        className="page-scrollbar-thumb"
        style={{
          height: metrics.height,
          transform: `translateY(${position}px)`,
        }}
      />
    </div>
  )
}
