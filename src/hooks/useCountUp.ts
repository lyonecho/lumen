import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from './useReducedMotion'

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

/**
 * Animate a number from its current displayed value to `target` over
 * `duration` ms. Honors prefers-reduced-motion (jumps straight to the target).
 */
export function useCountUp(target: number, duration = 1100): number {
  const reduced = useReducedMotion()
  const [value, setValue] = useState(target)
  // Mirror the latest displayed value so a new animation starts from where we are.
  const valueRef = useRef(target)
  valueRef.current = value

  useEffect(() => {
    if (reduced) {
      setValue(target)
      return
    }
    const from = valueRef.current
    if (from === target) return
    let raf = 0
    // Measure elapsed against a wall clock captured now — not against the first
    // rAF timestamp. rAF is paint-driven and throttles in offscreen/background
    // tabs; with a wall clock even a late first frame computes the right t and
    // converges instead of freezing near the start value.
    const startWall = performance.now()
    const step = () => {
      const t = Math.min((performance.now() - startWall) / duration, 1)
      setValue(from + (target - from) * easeOut(t))
      if (t < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    // Final safety net in case rAF never fires at all.
    const settle = window.setTimeout(() => setValue(target), duration + 120)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(settle)
    }
  }, [target, duration, reduced])

  return value
}
