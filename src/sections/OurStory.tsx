import { wedding } from '../data/wedding'
import { formatInZone, zonedTimeToUtc } from '../lib/dates'
import { Countdown } from '../components/Countdown'
import { Picture } from '../components/Picture'
import { Reveal } from '../components/Reveal'
import { Sprig } from '../components/Ornaments'

export function OurStory() {
  const { intro, welcome, countdown, story, photos } = wedding
  const ts = zonedTimeToUtc(wedding.date.local, wedding.date.timeZone)
  const tz = wedding.date.timeZone
  const weekday = formatInZone(ts, tz, { weekday: 'long' })
  const dateLong = formatInZone(ts, tz, { month: 'long', day: 'numeric', year: 'numeric' })
  const time = formatInZone(ts, tz, { hour: 'numeric', minute: '2-digit' })

  return (
    <section id="our-story" className="section story" aria-labelledby="story-title">
      <div className="story__save on-wine">
        <div className="container save__inner">
          <Reveal className="save__head">
            <p className="eyebrow">{intro.eyebrow}</p>
            <h2 className="display save__date" id="story-title">
              <span className="save__weekday script">{weekday}</span>
              <span>{dateLong}</span>
            </h2>
            <p className="save__time">at {time}</p>
            <Sprig className="ornament" />
            <p className="save__lead">{intro.heading}</p>
            {intro.paragraphs.map((p) => (
              <p className="prose save__p" key={p}>{p}</p>
            ))}
          </Reveal>
          <Reveal clip className="save__banner">
            <Picture photo={photos.banner} eager sizes="(min-width: 74rem) 70rem, 100vw" />
          </Reveal>
          <Reveal className="save__count" delay={100}>
            <p className="eyebrow">{countdown.heading}</p>
            <Countdown />
          </Reveal>
        </div>
      </div>

      <div className="welcome paper-surface">
        <div className="container welcome__grid">
          <Reveal clip className="welcome__photo">
            <Picture photo={photos.welcome} sizes="(min-width: 48rem) 32rem, 90vw" />
          </Reveal>
          <Reveal className="welcome__text" delay={120}>
            <p className="eyebrow">{welcome.eyebrow}</p>
            <h2 className="display">{welcome.heading}</h2>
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
            <h2 className="display">{story.heading}</h2>
          </Reveal>
          <div className="chapters__grid">
            {story.chapters.map((c, i) => (
              <Reveal as="article" className={`chapter chapter--${i + 1}`} key={c.title}>
                <span className="chapter__num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="chapter__title">{c.title}</h3>
                <div className="prose">
                  {c.paragraphs.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
              </Reveal>
            ))}
            <Reveal clip className="chapters__img chapters__img--a">
              <Picture photo={photos.storyPortrait} sizes="(min-width: 48rem) 28rem, 80vw" />
            </Reveal>
            <Reveal clip className="chapters__img chapters__img--b">
              <Picture photo={photos.storyLandscape} sizes="(min-width: 48rem) 34rem, 100vw" />
            </Reveal>
          </div>
        </div>
      </div>

      <div className="gallery">
        <div className="container">
          <Reveal className="gallery__head">
            <Sprig className="ornament" />
          </Reveal>
          <ul className="gallery__grid">
            {photos.gallery.map((p, i) => (
              <Reveal as="li" key={p.src} className={`gallery__item gallery__item--${i + 1}`} delay={i * 90}>
                <Picture photo={p} sizes="(min-width: 48rem) 22rem, 46vw" />
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
