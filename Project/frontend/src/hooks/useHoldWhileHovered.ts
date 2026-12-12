import { useState } from 'react'

/**
 * Freezes the displayed data while the pointer is over a live-updating list (or while explicitly paused),
 * so rows do not shift under the cursor. A change of `key` (filters, page) always shows fresh data.
 */
export function useHoldWhileHovered<T>(data: T | undefined, key: string) {
  const [hovering, setHovering] = useState(false)
  const [paused, setPaused] = useState(false)
  const [snapshot, setSnapshot] = useState<{ key: string; data: T } | null>(null)

  const capture = () => {
    if (data !== undefined) setSnapshot({ key, data })
  }
  const hold = hovering || paused

  return {
    shown: hold && snapshot?.key === key ? snapshot.data : data,
    hovering,
    paused,
    held: hold,
    togglePaused: () => {
      capture()
      setPaused((p) => !p)
    },
    hoverHandlers: {
      onMouseEnter: () => {
        capture()
        setHovering(true)
      },
      onMouseLeave: () => setHovering(false),
    },
  }
}
