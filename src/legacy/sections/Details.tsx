import { wedding } from '../data/wedding'
import { formatInZone, zonedTimeToUtc } from '../lib/dates'
import { Title } from '../lib/text'
import { Arrow, TimelineIcon } from '../components/Ornaments'
import { Picture } from '../components/Picture'
import { Reveal } from '../components/Reveal'

export function Details() {
  const { details, timeline, dressCode, registry, accommodation } = wedding
  const ts = zonedTimeToUtc(wedding.date.local, wedding.date.timeZone)
  const tz = wedding.date.timeZone
  const full = formatInZone(ts, tz, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  const tzName = formatInZone(ts, tz, { timeZoneName: 'short' }).split(', ').pop()

  return (
    <section id="details" className="details" aria-labelledby="details-title">
      <div className="container">
        <Reveal className="details__head">
          <p className="eyebrow">{details.eyebrow}</p>
          <h2 className="display display--xl" id="details-title"><Title text={details.heading} /></h2>
          <img className="divider" src="/assets/stationery/sprig.webp" alt="" width={960} height={120} loading="lazy" />
          <p className="details__when">
            <time dateTime={wedding.date.local}>{full}</time>
            <span>Ceremony at {formatInZone(ts, tz, { hour: 'numeric', minute: '2-digit' })} {tzName}</span>
          </p>
          <p className="prose measure details__intro">{details.intro}</p>
        </Reveal>

        <div className="venues">
          {details.venues.map((v, i) => (
            <article className={`venue ${i % 2 ? 'venue--flip' : ''}`} key={v.id}>
              <Reveal clip className="venue__photo frame">
                <Picture photo={v.photo} sizes="(min-width: 64rem) 42rem, 100vw" />
              </Reveal>
              <Reveal className="venue__plate paper-surface" delay={140}>
                <p className="eyebrow">{v.label}</p>
                <h3 className="venue__name">{v.name}</h3>
                <p className="venue__time script">{v.time}</p>
                <address className="venue__addr">
                  {v.address.map((l) => (
                    <span key={l}>{l}</span>
                  ))}
                </address>
                <p className="prose">{v.note}</p>
                <a className="link-arrow" href={v.mapUrl} target="_blank" rel="noopener noreferrer" aria-label={v.mapLabel}>
                  View map <Arrow />
                </a>
              </Reveal>
            </article>
          ))}
        </div>
      </div>

      <div className="timeline-band paper-surface">
        <div className="container">
          <Reveal className="details__head details__head--tight">
            <p className="eyebrow">{timeline.eyebrow}</p>
            <h2 className="display"><Title text={timeline.heading} /></h2>
          </Reveal>
          <ol className="timeline">
            {timeline.items.map((it, i) => (
              <Reveal as="li" className="timeline__item" key={it.time + it.title} delay={Math.min(i, 3) * 60}>
                <time className="timeline__time">{it.time}</time>
                <span className="timeline__icon"><TimelineIcon name={it.icon} /></span>
                <div className="timeline__body">
                  <h3 className="timeline__title">{it.title}</h3>
                  <p className="prose">{it.text}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>

      <div className="practical">
        <div className="container practical__grid">
          <Reveal className="practical__col" id="dress-code">
            <p className="eyebrow">{dressCode.eyebrow}</p>
            <h2 className="display"><Title text={dressCode.heading} /></h2>
            <p className="practical__title script">{dressCode.title}</p>
            <p className="prose">{dressCode.text}</p>
            <ul className="palette" aria-label="Suggested colours">
              {dressCode.palette.map((c) => (
                <li key={c.name}>
                  <span className="palette__dot" style={{ background: c.hex }} />
                  {c.name}
                </li>
              ))}
            </ul>
            <p className="practical__note">{dressCode.note}</p>
          </Reveal>
          <Reveal className="practical__col" delay={100} id="registry">
            <p className="eyebrow">{registry.eyebrow}</p>
            <h2 className="display"><Title text={registry.heading} /></h2>
            <p className="prose">{registry.text}</p>
            <ul className="linklist">
              {registry.links.map((l) => (
                <li key={l.url}>
                  <a className="link-arrow" href={l.url} target="_blank" rel="noopener noreferrer">
                    {l.label} <Arrow />
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
        <div className="container">
          <Reveal className="stay" id="accommodation">
            <div className="stay__head">
              <p className="eyebrow">{accommodation.eyebrow}</p>
              <h2 className="display"><Title text={accommodation.heading} /></h2>
              <p className="prose">{accommodation.text}</p>
            </div>
            <ul className="stay__list">
              {accommodation.items.map((a) => (
                <li key={a.name} className="stay__item">
                  <div>
                    <h3 className="stay__name">{a.name}</h3>
                    <p className="prose">{a.note}</p>
                  </div>
                  <a className="link-arrow" href={a.url} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${a.name}`}>
                    Visit <Arrow />
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
