import { wedding } from '../data/wedding'
import { formatInZone, zonedTimeToUtc } from '../lib/dates'
import { Title } from '../lib/text'
import { Countdown } from '../components/Countdown'
import { Picture } from '../components/Picture'
import { Reveal } from '../components/Reveal'

export function OurStory() {
  const { couple, intro, welcome, countdown, story, photos, details } = wedding
  const ts = zonedTimeToUtc(wedding.date.local, wedding.date.timeZone)
  const tz = wedding.date.timeZone
  const weekday = formatInZone(ts, tz, { weekday: 'long' })
  const dateLong = formatInZone(ts, tz, { month: 'long', day: 'numeric', year: 'numeric' })
  const time = formatInZone(ts, tz, { hour: 'numeric', minute: '2-digit' })

  return (
    <section id="our-story" className="story" aria-labelledby="story-title">
      <div className="intro on-wine">
        <div className="container intro__grid">
          <Reveal clip className="intro__photo frame frame--arch">
            <Picture photo={photos.card} eager sizes="(min-width: 48rem) 30rem, 80vw" />
          </Reveal>
          <Reveal className="intro__text" delay={120}>
            <p className="eyebrow">{intro.eyebrow}</p>
            <h2 className="intro__names" id="story-title">
              <span>{couple.partnerOne.first}</span>
              <span className="amp">{couple.joiner}</span>
              <span>{couple.partnerTwo.first}</span>
            </h2>
            <p className="intro__lead">{intro.heading}</p>
            <p className="intro__date">
              <span className="script">{weekday}</span>
              <time dateTime={wedding.date.local}>{dateLong}</time>
              <span className="intro__time">at {time} · {details.venues[0].city}</span>
            </p>
            {intro.paragraphs.map((p) => (
              <p className="prose intro__p" key={p}>{p}</p>
            ))}
          </Reveal>
        </div>
        <Reveal className="container count" delay={80}>
          <p className="eyebrow">{countdown.heading}</p>
          <Countdown />
        </Reveal>
      </div>

      <div className="welcome paper-surface">
        <div className="container welcome__grid">
          <Reveal clip className="welcome__photo frame">
            <Picture photo={photos.welcome} sizes="(min-width: 48rem) 28rem, 90vw" />
          </Reveal>
          <Reveal className="welcome__text" delay={120}>
            <p className="eyebrow">{welcome.eyebrow}</p>
            <h2 className="display"><Title text={welcome.heading} /></h2>
            <div className="prose measure">
              {welcome.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <p className="script signature">{welcome.signature}</p>
          </Reveal>
        </div>
      </div>

      <div className="chapters">
        <div className="container">
          <Reveal className="chapters__head">
            <p className="eyebrow">{story.eyebrow}</p>
            <h2 className="display"><Title text={story.heading} /></h2>
          </Reveal>
          <div className="chapters__grid">
            <div className="chapters__list">
              {story.chapters.map((c, i) => (
                <Reveal as="article" className="chapter" key={c.title}>
                  <span className="chapter__num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="chapter__title">{c.title}</h3>
                  <div className="prose">
                    {c.paragraphs.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                </Reveal>
              ))}
            </div>
            <div className="collage">
              <Reveal clip className="collage__a frame">
                <Picture photo={photos.storyPortrait} sizes="(min-width: 64rem) 24rem, 70vw" />
              </Reveal>
              <Reveal clip className="collage__b frame" delay={180}>
                <Picture photo={photos.storyLandscape} sizes="(min-width: 64rem) 20rem, 60vw" />
              </Reveal>
            </div>
          </div>
        </div>
      </div>

      <figure className="quote">
        <Picture className="quote__img" photo={photos.banner} sizes="100vw" />
        <Reveal as="blockquote" className="quote__text">
          <p className="script">{story.pullQuote}</p>
        </Reveal>
      </figure>

      <div className="gallery">
        <div className="container">
          <ul className="gallery__grid">
            {photos.gallery.map((p, i) => (
              <Reveal as="li" key={p.src} className={`gallery__item gallery__item--${i + 1}`} delay={i * 80}>
                <Picture photo={p} sizes="(min-width: 48rem) 30rem, 50vw" />
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
