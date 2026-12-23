/**
 * Single source of truth for the invitation.
 * Every name, date, venue, link, photograph and paragraph shown on the site comes from here.
 * Saumya & Animesh. Core facts come from ./saumya-animesh.json; unconfirmed fields (times, address,
 * RSVP deadline) are left null / empty and the matching sections are hidden or disabled.
 */

export type IconName = 'arrival' | 'ceremony' | 'cocktail' | 'dinner' | 'dance' | 'farewell'

export interface Photo {
  src: string
  alt: string
  /** intrinsic size, used to reserve space and avoid layout shift */
  width: number
  height: number
}

export interface Venue {
  id: 'ceremony' | 'reception'
  label: string
  name: string
  address: string[]
  city: string
  time: string
  note: string
  mapUrl: string
  mapLabel: string
  photo: Photo
}

import data from './saumya-animesh.json'

const photo = (i: number): Photo => ({ src: data.photos[i].file, alt: data.photos[i].alt, width: data.photos[i].width, height: data.photos[i].height })
const MAP_URL = data.venue.mapUrl

export const wedding = {
  placeholder: false,

  siteTitle: 'Saumya & Animesh',

  couple: {
    partnerOne: { first: 'Saumya', full: 'Saumya', initial: 'S' },
    partnerTwo: { first: 'Animesh', full: 'Animesh', initial: 'A' },
    joiner: '&',
  },

  /** Local start of the Pheras in Bilaspur. */
  date: {
    local: data.countdownTarget as string | null,
    timeZone: data.timezone,
    rsvpDeadline: null as string | null,
    display: data.dateDisplay,
  },

  invitationType: data.invitationType,
  welcomeNote: data.welcome,
  guestMessage: data.guestMessage,
  closingLine: data.closing,
  signature: data.signature,

  envelope: {
    eyebrow: 'Saumya & Animesh',
    script: 'Wedding Invitation',
    openHint: 'Tap the seal to open',
    openHintPointer: 'Click the seal to open',
    sealLabel: 'Open the invitation',
    afterOpenEyebrow: 'Hi!',
    afterOpenLine: data.welcome,
    cardTitle: 'You’re invited',
  },

  photos: {
    card: photo(8),
    welcome: photo(1),
    banner: photo(5),
    storyPortrait: photo(2),
    storyLandscape: photo(3),
    closing: photo(4),
    gallery: [photo(2), photo(6), photo(7)] as Photo[],
    hanging: [photo(6), photo(7), photo(10), photo(9)] as Photo[],
  },

  events: data.events,

  venue: { name: data.venue.name, city: data.venue.city, mapUrl: MAP_URL },

  intro: { eyebrow: 'Wedding Invitation', heading: 'are getting married', paragraphs: [data.welcome] },

  welcome: { eyebrow: 'Hi!', heading: 'Welcome', paragraphs: [data.welcome, data.guestMessage], signature: 'Saumya & Animesh' },

  countdown: {
    enabled: data.countdownTarget !== null,
    heading: 'Mark your calendar',
    doneText: 'It’s our wedding day!',
    labels: { days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds' },
  },

  closing: { eyebrow: 'With love', heading: data.closing, paragraphs: [data.signature], signature: 'Saumya and Animesh' },

  details: {
    eyebrow: 'The celebrations',
    heading: 'Date and venue',
    intro: `${data.dateDisplay}, ${data.venue.name}, ${data.venue.city}.`,
    venues: [
      {
        id: 'ceremony',
        label: 'Venue',
        name: data.venue.name,
        address: [data.venue.city],
        city: data.venue.city,
        time: 'Times to be confirmed',
        note: 'Please use the venue map for directions to Grand Lotus.',
        mapUrl: MAP_URL,
        mapLabel: 'Open Grand Lotus in Maps',
        photo: photo(1),
      },
    ] as Venue[],
  },

  timeline: {
    eyebrow: 'The schedule',
    heading: 'Two days of celebration',
    items: data.events.map((e, i) => ({
      time: `${e.day}${e.day === 23 ? 'rd' : 'th'} ${e.month.slice(0, 3)}, ${e.timeLabel}`,
      title: e.name,
      text: '',
      icon: (['cocktail', 'dance', 'ceremony', 'dinner'] as IconName[])[i],
    })) as { time: string; title: string; text: string; icon: IconName }[],
  },

  /** Unconfirmed: dress code, registry and accommodation are intentionally empty and not displayed. */
  dressCode: { eyebrow: '', heading: '', title: '', text: '', palette: [] as { name: string; hex: string }[], note: '' },
  registry: { eyebrow: '', heading: '', text: '', links: [] as { label: string; url: string }[] },
  accommodation: { eyebrow: '', heading: '', text: '', items: [] as { name: string; note: string; url: string }[] },
  story: { pullQuote: '', eyebrow: '', heading: '', chapters: [] as { title: string; paragraphs: string[] }[] },

  rsvp: {
    eyebrow: 'Kindly reply',
    heading: 'RSVP',
    intro: data.guestMessage,
    allowPlusOne: true,
    maxMessageLength: 500,
    maxGuests: 10,
    labels: {
      name: 'Full name',
      attending: 'Will you be joining us?',
      yes: 'Joyfully accepts',
      no: 'Regretfully declines',
      plusOne: 'I will bring a guest',
      plusOneName: 'Guest full name',
      dietary: 'Dietary requirements',
      dietaryHint: 'Allergies, vegetarian, vegan or anything else we should know.',
      message: 'A message for Saumya & Animesh',
      optional: 'optional',
      submit: 'Submit RSVP',
    },
    thanksAccepted: data.closing,
    thanksDeclined: 'We will miss you, and thank you for letting us know.',
  },

  faq: { eyebrow: 'Questions', heading: 'Good to know', items: [] as { q: string; a: string }[] },

  footer: { text: data.signature, placeholderNote: '' },
}

export type Wedding = typeof wedding
