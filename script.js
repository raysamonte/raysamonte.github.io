(() => {
  'use strict';
  const config = window.PORTFOLIO || {};
  const $ = (selector) => document.querySelector(selector);
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  const themeButton = $('.theme-toggle');
  const currentTheme = () => document.documentElement.dataset.theme || (systemTheme.matches ? 'dark' : 'light');
  function updateTheme() {
    const dark = currentTheme() === 'dark';
    themeButton.classList.toggle('is-dark', dark);
    themeButton.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} mode`);
    themeButton.title = `Switch to ${dark ? 'light' : 'dark'} mode (right-click to follow device)`;
    $('meta[name="theme-color"]').content = dark ? '#211a1e' : '#f4eee5';
  }
  themeButton.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('portfolio-theme', next); } catch {}
    updateTheme();
  });
  themeButton.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    delete document.documentElement.dataset.theme;
    try { localStorage.removeItem('portfolio-theme'); } catch {}
    updateTheme();
  });
  systemTheme.addEventListener('change', updateTheme);
  updateTheme();
  document.querySelectorAll('[data-display-name]').forEach(el => {
    el.textContent = config.name || 'YOUR NAME';
  });
  if (config.name && config.name !== 'YOUR NAME') document.title = `${config.name} — Multimedia Practitioner`;
  $('#year').textContent = new Date().getFullYear();

  function safeUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return null;
    try {
      const url = new URL(value, location.href);
      return ['https:', 'http:', 'file:'].includes(url.protocol) ? url.href : null;
    } catch { return null; }
  }
  const resumeUrl = safeUrl(config.resumeUrl);
  if (resumeUrl) {
    $('#resume-link').href = resumeUrl;
    $('#resume-link').setAttribute('download', '');
    const resumeNote = $('#resume-note');
    if (resumeNote) resumeNote.hidden = true;
  }
  const contact = $('#contact-actions');
  if (config.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.email)) {
    contact.replaceChildren();
    const email = document.createElement('a');
    email.href = `mailto:${config.email}`;
    email.className = 'button button-primary';
    email.textContent = 'Get in touch';
    contact.append(email);
  }
  const linkedin = safeUrl(config.linkedinUrl);
  if (linkedin) {
    contact.querySelector('.contact-placeholder')?.remove();
    const link = document.createElement('a');
    link.href = linkedin; link.textContent = 'LinkedIn'; link.target = '_blank'; link.rel = 'noopener noreferrer';
    contact.append(link);
  }

  function youtubeId(value) {
    if (!value) return null;
    try {
      const url = new URL(value);
      const host = url.hostname.replace(/^www\./, '');
      let id;
      if (host === 'youtu.be') id = url.pathname.split('/')[1];
      if (['youtube.com', 'm.youtube.com', 'youtube-nocookie.com'].includes(host)) {
        id = url.searchParams.get('v') || (/^\/(embed|shorts|live)\//.test(url.pathname) ? url.pathname.split('/')[2] : null);
      }
      return /^[a-zA-Z0-9_-]{11}$/.test(id || '') ? id : null;
    } catch { return null; }
  }
  function youtubeLink(id) {
    const link = document.createElement('a');
    link.href = `https://www.youtube.com/watch?v=${id}`;
    link.textContent = 'Watch on YouTube';
    link.className = 'youtube-fallback';
    link.target = '_blank';
    link.rel = 'noopener';
    return link;
  }
  function loadYoutube(shell, id, title) {
    if (!['http:', 'https:'].includes(location.protocol)) {
      const message = document.createElement('p');
      message.className = 'video-preview-message';
      message.textContent = 'To play this video here, open the website through localhost or its published HTTPS address.';
      shell.replaceChildren(message, youtubeLink(id));
      return;
    }
    const frame = document.createElement('iframe');
    // Set the policy before navigation. YouTube requires an HTTP Referer.
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.title = title;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    const source = new URL(`https://www.youtube-nocookie.com/embed/${id}`);
    source.searchParams.set('autoplay', '1');
    source.searchParams.set('rel', '0');
    source.searchParams.set('origin', location.origin);
    frame.src = source.href;
    // Stop playback in other YouTube embeds before opening this one.
    document.querySelectorAll('.video-shell iframe').forEach(other => {
      const previous = new URL(other.src);
      previous.searchParams.set('autoplay', '0');
      other.src = previous.href;
    });
    shell.replaceChildren(frame);
    frame.focus();
  }
  const videoId = youtubeId(config.youtubeUrl);
  const playButton = $('#play-showreel');
  if (videoId) {
    $('#showreel-note').hidden = true;
    $('#video-helper').textContent = 'Play video · YouTube';
    $('#showreel-note').after(youtubeLink(videoId));
    playButton.addEventListener('click', () => {
      loadYoutube($('#video-shell'), videoId, 'Portfolio showreel');
    });
  } else {
    playButton.disabled = true;
    playButton.setAttribute('aria-label', 'Showreel coming soon');
  }

  window.mountWorkGallery({ config, safeUrl, youtubeId, loadYoutube, youtubeLink });
  // Reserve the actual bar height, including wrapped mobile buttons and text zoom.
  const contactBar = $('#contact');
  const reserveContactSpace = () => {
    document.documentElement.style.setProperty('--contact-bar-height', `${Math.ceil(contactBar.getBoundingClientRect().height)}px`);
  };
  reserveContactSpace();
  if ('ResizeObserver' in window) new ResizeObserver(reserveContactSpace).observe(contactBar);
  window.addEventListener('resize', reserveContactSpace);
})();
