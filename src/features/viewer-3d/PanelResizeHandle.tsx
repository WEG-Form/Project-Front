import { useRef } from 'react'

export function PanelResizeHandle({
  label,
  value,
  onChange,
  side,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  side: 'left' | 'right'
}) {
  const start = useRef({ x: 0, value: 0 })
  const direction = side === 'left' ? 1 : -1
  const change = (next: number) =>
    onChange(
      Math.round(Math.max(208, Math.min(420, window.innerWidth * 0.32, next))),
    )
  return (
    <div
      className={`panel-resize panel-resize-${side}`}
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={208}
      aria-valuemax={420}
      aria-valuenow={value}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        event.preventDefault()
        start.current = { x: event.clientX, value }
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId))
          change(
            start.current.value + (event.clientX - start.current.x) * direction,
          )
      }}
      onPointerUp={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId))
          event.currentTarget.releasePointerCapture(event.pointerId)
      }}
      onKeyDown={(event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key))
          return
        event.preventDefault()
        change(
          event.key === 'Home'
            ? 208
            : event.key === 'End'
              ? 420
              : value + (event.key === 'ArrowRight' ? 24 : -24) * direction,
        )
      }}
    >
      <span />
    </div>
  )
}
