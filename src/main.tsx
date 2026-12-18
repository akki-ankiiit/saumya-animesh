if (/^\/admin(?:\/|$)/.test(location.pathname)) {
  void import('./admin/main')
} else {
  // Request sound before downloading the invitation bundle. Admin pages stay silent.
  const music = new Audio('/assets/mangal-rang.mp3')
  music.loop = true
  music.preload = 'auto'
  void music.play().catch(() => {
    // If autoplay is blocked, the invitation retries on the first guest interaction.
  })
  void import('./invitation').then(({ renderInvitation }) => renderInvitation(music))
}
