import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import type { CSSProperties } from 'react'

type RevealProps = {
  children: ReactNode
  className?: string
  delay?: number
  as?: 'div' | 'section'
}

export default function Reveal({
  children,
  className = '',
  delay = 0,
  as = 'div',
}: RevealProps) {
  const ref = useRef<HTMLDivElement | HTMLElement>(null)
  
  const [isVisible, setIsVisible] = useState(() => {
    if (typeof window === 'undefined') return false

    return (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    )
  })

  useEffect(() => {
    const element = ref.current

    if (!element || isVisible) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.unobserve(entry.target)
        }
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px',
      },
    )

    observer.observe(element)

    return () => observer.disconnect()
  }, [isVisible])

  const Tag = as

  return (
    <Tag
      ref={ref as never}
      className={[
        'reveal',
        isVisible ? 'reveal-visible' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ '--reveal-delay': `${Math.max(0, delay)}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  )
}