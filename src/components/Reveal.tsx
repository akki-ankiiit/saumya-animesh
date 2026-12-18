import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from 'react'

interface Props {
  as?: ElementType
  className?: string
  delay?: number
  clip?: boolean
  children: ReactNode
  style?: CSSProperties
  id?: string
}

export function Reveal({ as: Tag = 'div', className = '', delay = 0, clip = false, children, style, id }: Props) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) {
      el.classList.add('is-in')
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <Tag
      ref={ref}
      id={id}
      className={`${clip ? 'reveal-host' : 'reveal'} ${className}`}
      style={{ ['--reveal-delay' as string]: `${delay}ms`, ...style }}
    >
      {clip ? <div className="reveal-clip">{children}</div> : children}
    </Tag>
  )
}
