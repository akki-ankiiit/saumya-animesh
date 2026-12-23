// Request sound before downloading the invitation bundle.
const music = new Audio('/assets/mangal-rang.mp3')
music.loop = true
music.preload = 'auto'
void music.play().catch(() => {
  // If autoplay is blocked, the invitation retries on the first guest interaction.
})
void import('./invitation').then(({ renderInvitation }) => renderInvitation(music))
