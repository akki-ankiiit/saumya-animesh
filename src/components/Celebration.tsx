const motifs = {
  'haldi-pool-party': (
    <>
      <path fill="#91ada0" d="M19 47Q23 29 39 37Q36 27 26 23Q48 21 49 42Q55 18 77 25Q58 33 64 43Z" />
      <path fill="#efad33" d="M22 49Q32 41 40 42L50 30Q57 43 65 42L78 49Z" />
      <path fill="#bd692e" d="M20 49H80Q76 68 57 70L63 76H37L43 70Q24 68 20 49Z" />
      <path stroke="#ffe4a1" d="M24 55H76M29 59L36 64L43 59L50 64L57 59L64 64L71 59M42 71H58" />
      <path stroke="#487c74" d="M26 81q6-4 12 0t12 0t12 0t12 0" />
    </>
  ),
  'sangeet-after-party': (
    <>
      <g transform="rotate(-18 50 59)">
        <path fill="#aa3c50" d="M22 39Q51 33 78 39V72Q52 78 22 72Z" />
        <path stroke="#f5c373" d="M25 41L33 71L43 38L53 73L63 38L73 70L76 42" />
        <ellipse cx="22" cy="55.5" rx="6" ry="16.5" fill="#f1b05b" />
        <ellipse cx="78" cy="55.5" rx="7" ry="16.5" fill="#ffdfa2" />
        <ellipse cx="79" cy="56" rx="3" ry="8" fill="#865139" />
      </g>
      <path d="M31 34V20L49 15V29M31 24L49 19" />
      <g fill="#a83f54"><ellipse cx="27" cy="34" rx="4" ry="3"/><ellipse cx="45" cy="29" rx="4" ry="3"/></g>
    </>
  ),
  pheras: (
    <>
      <path fill="#d55c2f" d="M50 65Q23 63 31 34Q35 45 40 44Q52 32 46 14Q64 25 61 44Q68 40 68 33Q79 59 50 65Z" />
      <path fill="#ffd16c" d="M51 64Q36 57 46 44L49 50Q55 44 54 36Q68 56 51 64Z" />
      <path fill="#a84436" d="M22 60H78L66 78H34Z" />
      <path fill="#efb660" d="M19 58H81V63H19ZM30 75H70V80H30Z" />
      <path stroke="#ffe9aa" d="M31 66L37 72L43 66L50 72L57 66L63 72L69 66" />
    </>
  ),
  reception: (
    <>
      <path fill="#689083" d="M23 48Q50 33 77 48V58H23Z" />
      <path fill="#f1ad55" d="M16 48Q26 24 50 22Q74 24 84 48Q76 42 67 48Q50 41 33 48Q25 42 16 48Z" />
      <path d="M33 48Q35 31 50 22Q65 31 67 48M50 22V44M50 22V14M22 48V74M32 49V66M50 46V76M68 49V66M78 48V74" />
      <g fill="#b63253"><circle cx="50" cy="17" r="3"/><circle cx="22" cy="72" r="3"/><circle cx="78" cy="72" r="3"/><circle cx="32" cy="65" r="3"/><circle cx="68" cy="65" r="3"/><path d="M50 60Q35 75 50 81Q65 75 50 60Z"/></g>
    </>
  ),
}

export function Celebration({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" stroke="#86452c" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
      <circle cx="50" cy="50" r="48" stroke="#b37c42" fill="#fff8e7" />
      <circle cx="50" cy="50" r="44" stroke="#c9944c" strokeDasharray=".35 4.25" />
      {motifs[id as keyof typeof motifs]}
    </svg>
  )
}
