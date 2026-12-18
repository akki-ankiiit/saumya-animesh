/**
 * Single source of truth for the invitation.
 * Every name, date, venue, link, photograph and paragraph shown on the site comes from here.
 * All values below are TEMPORARY SAMPLE DATA. Replace them (and the files in public/assets/photos)
 * to personalise the invitation, then set `placeholder` to false to hide the sample-data note.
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

export const wedding = {
  /** true while the content is sample data; shows a small note in the footer */
  placeholder: true,

  siteTitle: 'You are invited',

  couple: {
    partnerOne: { first: 'Avery', full: 'Avery Marlowe', initial: 'A' },
    partnerTwo: { first: 'Jordan', full: 'Jordan Ellis', initial: 'J' },
    /** joiner used between the names, e.g. "&" or "and" */
    joiner: '&',
  },

  /** Wall-clock ceremony start and the IANA timezone it is expressed in. Drives the countdown and all date text. */
  date: {
    local: '2027-11-27T17:00:00',
    timeZone: 'America/New_York',
    rsvpDeadline: '2027-10-01',
  },

  envelope: {
    eyebrow: 'You are invited',
    script: 'to celebrate our love',
    openHint: 'Tap the seal to open',
    openHintPointer: 'Click the seal to open',
    sealLabel: 'Open the invitation',
    afterOpenEyebrow: 'Together with their families',
    afterOpenLine: 'This is where our love begins',
    cardTitle: 'Save the date',
  },

  photos: {
    card: { src: '/assets/photos/card.webp', alt: 'Sample photograph: a bride\u2019s braided hair and lace back, held by her groom', width: 900, height: 1200 },
    welcome: { src: '/assets/photos/welcome.webp', alt: 'Sample photograph: a wedding dress hanging in a sunlit hall', width: 1000, height: 1250 },
    banner: { src: '/assets/photos/banner.webp', alt: 'Sample photograph: a couple seated beside a lake at sunset', width: 1800, height: 900 },
    storyPortrait: { src: '/assets/photos/story-1.webp', alt: 'Sample photograph: a bouquet of pink roses held against a white dress', width: 1200, height: 1500 },
    storyLandscape: { src: '/assets/photos/story-2.webp', alt: 'Sample photograph: a couple walking away down a country road', width: 1200, height: 900 },
    closing: { src: '/assets/photos/closing.webp', alt: 'Sample photograph: a bride holding a bouquet of pink and white flowers', width: 1800, height: 1000 },
    gallery: [
      { src: '/assets/photos/gallery-1.webp', alt: 'Sample photograph: a bride standing among river rocks in soft light', width: 1200, height: 1500 },
      { src: '/assets/photos/gallery-2.webp', alt: 'Sample photograph: two wedding rings resting in open hands', width: 1200, height: 800 },
      { src: '/assets/photos/gallery-3.webp', alt: 'Sample photograph: a couple kissing beneath a windblown veil, in black and white', width: 1200, height: 800 },
      { src: '/assets/photos/gallery-4.webp', alt: 'Sample photograph: a bride seen from behind among cherry blossoms', width: 1200, height: 800 },
    ] as Photo[],
  },

  intro: {
    eyebrow: 'Save the date',
    heading: 'are getting married',
    paragraphs: [
      'Avery and Jordan invite you to share in the beginning of their next chapter, an afternoon of vows, good food and long tables beneath the trees.',
    ],
  },

  welcome: {
    eyebrow: 'A note from us',
    heading: 'Welcome',
    paragraphs: [
      'Thank you for being part of the story that brought us here. Every conversation, every kindness and every long drive to see us has shaped this day.',
      'We cannot wait to celebrate with the people who have loved us best. Please take a look around, and let us know that you are coming.',
    ],
    signature: 'Avery & Jordan',
  },

  countdown: {
    heading: 'Our next chapter begins in',
    doneText: 'Today is the day',
    labels: { days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds' },
  },

  story: {
    pullQuote: 'Every love story is beautiful, but ours is our favourite.',
    eyebrow: 'Our story',
    heading: 'How it began',
    chapters: [
      {
        title: 'A chance hello',
        paragraphs: [
          'We met on a rainy Tuesday in a bookshop neither of us meant to visit. One of us was hiding from the weather; the other was reaching for the same worn paperback.',
          'We talked until the shop closed, then kept talking on the pavement outside.',
        ],
      },
      {
        title: 'Slow summers',
        paragraphs: [
          'The seasons that followed were made of small things: markets on Saturday mornings, a borrowed bicycle, letters left in coat pockets.',
          'Somewhere between the first road trip and the hundredth cup of tea, home stopped being a place and became a person.',
        ],
      },
      {
        title: 'The question',
        paragraphs: [
          'On a quiet evening at the edge of the sea, with the light turning to rose, one of us asked and the other said yes before the question was finished.',
          'Now we are planning the happiest day of our lives, and we want you there.',
        ],
      },
    ],
  },

  closing: {
    eyebrow: 'With love',
    heading: 'Until we celebrate together',
    paragraphs: [
      'Your presence is the greatest gift. We hope this day is as joyful for you as it will be for us.',
    ],
    signature: 'Avery & Jordan',
  },

  details: {
    eyebrow: 'The day',
    heading: 'Date and venue',
    intro: 'Everything you need to find us, arrive comfortably and enjoy the day.',
    venues: [
      {
        id: 'ceremony',
        label: 'Ceremony',
        name: 'Fairholme Gardens',
        address: ['14 Orchard Lane', 'Hudson Valley, NY 12000'],
        city: 'Hudson Valley, NY',
        time: '4:00 PM',
        note: 'The ceremony takes place outdoors on the lower lawn. Please arrive by 3:30 PM.',
        mapUrl: 'https://maps.google.com/?q=Hudson+Valley+NY',
        mapLabel: 'Open ceremony location in Maps',
        photo: { src: '/assets/photos/ceremony.webp', alt: 'Sample photograph: an outdoor ceremony aisle with a floral arch', width: 1400, height: 933 },
      },
      {
        id: 'reception',
        label: 'Reception',
        name: 'The Glasshouse',
        address: ['2 Mill Road', 'Hudson Valley, NY 12000'],
        city: 'Hudson Valley, NY',
        time: '6:00 PM',
        note: 'A short walk from the ceremony lawn. Dinner, toasts and dancing follow.',
        mapUrl: 'https://maps.google.com/?q=Hudson+Valley+NY+glasshouse',
        mapLabel: 'Open reception location in Maps',
        photo: { src: '/assets/photos/reception.webp', alt: 'Sample photograph: a reception table with a pine-cone place card', width: 1400, height: 933 },
      },
    ] as Venue[],
  },

  timeline: {
    eyebrow: 'The schedule',
    heading: 'The day, hour by hour',
    items: [
      { time: '3:30 PM', title: 'Guests arrive', text: 'Find a seat on the lawn. Welcome drinks are served.', icon: 'arrival' },
      { time: '4:00 PM', title: 'Ceremony', text: 'Vows beneath the trees.', icon: 'ceremony' },
      { time: '5:00 PM', title: 'Cocktail hour', text: 'Canapés and garden games while we take photographs.', icon: 'cocktail' },
      { time: '6:30 PM', title: 'Dinner', text: 'A seated dinner with toasts between courses.', icon: 'dinner' },
      { time: '8:30 PM', title: 'Dancing', text: 'First dance, then the floor is yours.', icon: 'dance' },
      { time: '11:00 PM', title: 'Farewell', text: 'Sparklers and a send-off at the front gate.', icon: 'farewell' },
    ] as { time: string; title: string; text: string; icon: IconName }[],
  },

  dressCode: {
    eyebrow: 'What to wear',
    heading: 'Dress code',
    title: 'Garden formal',
    text: 'Think elegant summer-evening dress: floor-length or midi dresses, suits and light-coloured jackets. The ceremony is on grass, so block heels or flats are kind to your feet.',
    palette: [
      { name: 'Wine', hex: '#6e1b2b' },
      { name: 'Champagne', hex: '#d9c29b' },
      { name: 'Sage', hex: '#8a9a80' },
      { name: 'Ivory', hex: '#f3ebdd' },
    ],
    note: 'We kindly ask guests to avoid white and ivory.',
  },

  registry: {
    eyebrow: 'Gifts',
    heading: 'Registry',
    text: 'Your presence is the greatest gift. If you would like to give something, we have gathered a few things we would love for our home.',
    links: [
      { label: 'Home and kitchen registry', url: 'https://example.com/registry' },
      { label: 'Honeymoon fund', url: 'https://example.com/honeymoon' },
    ],
  },

  accommodation: {
    eyebrow: 'Where to stay',
    heading: 'Accommodation',
    text: 'We have noted a few places nearby. Please book early, as the area is busy in October.',
    items: [
      { name: 'The Orchard Inn', note: '5 minutes from the ceremony. Ask for the Marlowe–Ellis rate.', url: 'https://example.com/orchard-inn' },
      { name: 'Millbrook Guest House', note: 'A quiet bed and breakfast, 10 minutes away.', url: 'https://example.com/millbrook' },
      { name: 'Riverside Hotel', note: 'More rooms, 20 minutes away. Shuttle available after the reception.', url: 'https://example.com/riverside' },
    ],
  },

  rsvp: {
    eyebrow: 'Kindly reply',
    heading: 'RSVP',
    intro: 'Please let us know whether you can join us.',
    /** Submissions are POSTed here as JSON. Leave empty to run in explicit development mode. Can be set with VITE_RSVP_ENDPOINT. */
    endpoint: (import.meta.env.VITE_RSVP_ENDPOINT as string | undefined) ?? '',
    allowPlusOne: true,
    maxMessageLength: 500,
    labels: {
      name: 'Full name',
      attending: 'Will you be joining us?',
      yes: 'Joyfully accepts',
      no: 'Regretfully declines',
      plusOne: 'I will bring a guest',
      plusOneName: 'Guest full name',
      dietary: 'Dietary requirements',
      dietaryHint: 'Allergies, vegetarian, vegan or anything else we should know.',
      message: 'A message for the couple',
      optional: 'optional',
      submit: 'Send reply',
    },
    thanksAccepted: 'We cannot wait to celebrate with you.',
    thanksDeclined: 'We will miss you, and thank you for letting us know.',
  },

  faq: {
    eyebrow: 'Questions',
    heading: 'Good to know',
    items: [
      { q: 'Can I bring a guest?', a: 'Your invitation lists who is invited. If you have a plus one, you can add their name on the RSVP form.' },
      { q: 'Are children welcome?', a: 'We love your little ones, but we have planned an adults-only evening. Children under 12 are welcome at the ceremony only.' },
      { q: 'What should I wear?', a: 'Garden formal. The ceremony is on grass, so comfortable shoes are a good idea. Please see the dress code above.' },
      { q: 'Where is parking?', a: 'There is free parking at both venues. A shuttle runs between the Riverside Hotel and the reception.' },
      { q: 'What time should I arrive?', a: 'Please arrive by 3:30 PM. The ceremony begins at 4:00 PM sharp.' },
      { q: 'Is the ceremony indoors or outdoors?', a: 'Outdoors, weather permitting. A covered alternative is ready if it rains.' },
      { q: 'When should I reply by?', a: 'Please reply by the date shown on the RSVP form so we can finalise numbers.' },
    ],
  },

  footer: {
    text: 'Made with love',
    placeholderNote: 'Sample details. Replace everything in src/data/wedding.ts.',
  },
}

export type Wedding = typeof wedding
