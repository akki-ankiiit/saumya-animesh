import { wedding } from '../data/wedding'

export function WaxSeal({ className = '' }: { className?: string }) {
  const { partnerOne, partnerTwo, joiner } = wedding.couple
  return (
    <span className={`seal ${className}`} aria-hidden="true">
      <img src="/assets/wax-seal.webp" alt="" width={512} height={512} decoding="async" draggable={false} />
      <span className="seal__mono">
        <span>{partnerOne.initial}</span>
        <i>{joiner}</i>
        <span>{partnerTwo.initial}</span>
      </span>
    </span>
  )
}
