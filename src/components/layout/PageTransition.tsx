import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'

type PageTransitionProps = {
  children: ReactNode
}

export default function PageTransition({
  children,
}: PageTransitionProps) {
  const location = useLocation()

  return (
    <div key={location.pathname} className="page-transition">
      {children}
    </div>
  )
}
