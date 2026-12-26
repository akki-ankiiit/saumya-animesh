import { gsap } from 'gsap'

/** Called inside the page's GSAP context so route changes revert every trigger. */
export function revealText(page: HTMLElement) {
  const blocks = page.querySelectorAll<HTMLElement>(
    '.copy, .calendar, .schedule, .travel, .questions, .farewell',
  )
  for (const block of blocks) {
    // Measure the text itself, not the section: on phones the portrait precedes the invitation.
    const lines = block.querySelectorAll<HTMLElement>(':scope > :is(h1, h2, p, .script)')
    lines.forEach((line, i) => {
      const script = line.classList.contains('script')
      const title = line.matches('h1, h2')
      const start = {
        opacity: 0,
        y: script ? 4 : title ? 22 : 14,
        // Extend the mask past the type box for script flourishes and descenders.
        clipPath: script ? 'inset(-45% 100% -45% -12%)' : 'inset(0% -12% 100% -12%)',
      }
      gsap.fromTo(line, start, {
        opacity: 1,
        y: 0,
        clipPath: 'inset(-45% -12% -45% -12%)',
        duration: script ? 1.05 : title ? .8 : .65,
        ease: script ? 'power2.inOut' : 'power3.out',
        delay: i * .09,
        clearProps: 'opacity,transform,clipPath',
        scrollTrigger: { trigger: line, start: 'clamp(top 91%)', once: true },
      })
    })
  }

  page.querySelectorAll('.schedule li').forEach((row) => {
    const pair = row.querySelectorAll('.moment, strong')
    const entrance = gsap.timeline({
      scrollTrigger: { trigger: row, start: 'center 90%', once: true },
    })
    entrance.from(pair, {
      x: (i) => i ? 14 : -14,
      opacity: 0,
      duration: .68,
      stagger: .08,
      ease: 'power3.out',
      clearProps: 'opacity,transform',
    })
    const note = row.querySelector('.dress-note')
    if (note) {
      entrance
        .from(note.querySelector('img'), {
          opacity: 0, scaleX: .55, scaleY: .7, duration: 1.15, ease: 'power2.out', clearProps: 'opacity,transform',
        }, .12)
        .from(note.querySelector('span'), { opacity: 0, y: 5, duration: .55, ease: 'power2.out' }, .36)
    }
  })
}
