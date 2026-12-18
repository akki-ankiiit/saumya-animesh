export function Lotus() {
  return (
    <svg
      className="lotus"
      viewBox="0 0 120 54"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <path d="M60 46Q37 29 60 3Q83 29 60 46ZM60 46Q33 44 32 13Q57 20 60 46Q63 20 88 13Q87 44 60 46ZM60 46Q28 54 12 29Q39 27 60 46Q81 27 108 29Q92 54 60 46Z" />
      <path d="M60 43V16M22 19l5 4m71-4-5 4" />
      <circle cx="60" cy="50" r="2" />
    </svg>
  )
}

export function Artwork() {
  return (
    <div className="art" aria-hidden="true">
      {['left', 'right'].map((side) => (
        <div className={side} key={side}>
          <img src="/assets/lotus-garden.svg" alt="" />
          <svg viewBox="0 0 300 290" fill="none" stroke="#e3ba79" strokeWidth="1.5">
            <path
              d="M-10 0Q87 180 281-6M-10 0Q137 126 312-10"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray=".5 8"
            />
            {[
              [49, 188],
              [118, 120],
              [191, 78],
            ].map(([x, y]) => (
              <g key={x} transform={`translate(${x} 0)`}>
                <g className="bell-swing">
                  <path d={`M0 0V${y}`} strokeDasharray="2 4" strokeWidth="3" />
                  <g transform={`translate(0 ${y})`}>
                    <path d="M0-34l5 9-5 9-5-9Z" fill="#edac81" />
                    <circle r="5" />
                    <path fill="#b4773d" d="M-25 39C-10 24-22 6 0 4C22 6 10 24 25 39Z" />
                    <path d="M-25 36H25M-16 24H16M-14 15H14M-21 30H21" strokeWidth="3" />
                    <path d="M-12 17l6 6 6-6 6 6 6-6M-10 13Q0 3 10 13" />
                    <circle className="bell-clapper" cy="45" r="4" fill="#edc68a" />
                  </g>
                </g>
              </g>
            ))}
          </svg>
        </div>
      ))}
    </div>
  )
}
