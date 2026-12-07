// A single mixed collection, powered by the existing photos/videos in portfolio.js.
// CSS columns preserve natural photo proportions without layout dependencies.
window.mountWorkGallery = ({ config, safeUrl, youtubeId, loadYoutube, youtubeLink }) => {
  const $ = selector => document.querySelector(selector);
  const imageAssets = window.PORTFOLIO_IMAGES || {};
  const gallerySizes = '(max-width:350px) calc(100vw - 40px), (max-width:500px) calc((100vw - 52px) / 2), (max-width:760px) calc((100vw - 64px) / 3), (max-width:1100px) calc((100vw - 122px) / 4), (max-width:1520px) calc((100vw - 136px) / 5), 277px';
  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  };
  const photos = (Array.isArray(config.photos) ? config.photos : [])
    .filter(item => item && (safeUrl(item.src) || item.placeholder)).map(item => ({ ...item, type: 'photo' }));
  const videos = (Array.isArray(config.videos) ? config.videos : [])
    .filter(item => item && typeof item === 'object').map(item => ({ ...item, type: 'video' }));
  // Distribute videos among photographs instead of separating the two media.
  const collection = [];
  let photoIndex = 0;
  let videoIndex = 0;
  while (photoIndex < photos.length || videoIndex < videos.length) {
    collection.push(...photos.slice(photoIndex, photoIndex + 2));
    photoIndex += 2;
    if (videoIndex < videos.length) collection.push(videos[videoIndex++]);
  }
  let type = 'all';
  let category = '';
  let visible = collection;
  let selected = 0;
  let opener;
  const viewer = $('#work-viewer');
  const gallery = $('#work-gallery');
  const categoryOf = item => item.category || (item.type === 'video' ? 'Video Editing' : 'Photography');
  const titleOf = item => item.title || (item.type === 'video' ? 'Video project' : 'Photograph');
  const externalPlatforms = new Map([
    ['facebook.com', 'Facebook'],
    ['tiktok.com', 'TikTok'],
    ['vt.tiktok.com', 'TikTok']
  ]);
  function externalVideoLink(value) {
    if (!value) return null;
    let url;
    try { url = new URL(value); } catch { return null; }
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    const platform = externalPlatforms.get(url.hostname.replace(/^www\./, ''));
    if (!platform) return null;
    const link = make('a', 'button button-outline', `Watch on ${platform}`);
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }
  function socialPlayerUrl(value) {
    if (!value) return null;
    let post;
    try { post = new URL(value); } catch { return null; }
    if (post.protocol !== 'https:' || post.username || post.password || post.port) return null;
    const host = post.hostname.replace(/^www\./, '');
    if (host === 'facebook.com' && /^\/(?:reel|[^/]+\/videos)\/\d+\/?$/.test(post.pathname)) {
      const player = new URL('https://www.facebook.com/plugins/video.php');
      player.searchParams.set('href', `https://www.facebook.com${post.pathname}`);
      player.searchParams.set('show_text', 'false');
      return player.href;
    }
    const id = host === 'tiktok.com' && post.pathname.match(/^\/@[^/]+\/video\/(\d+)\/?$/)?.[1];
    return id ? `https://www.tiktok.com/player/v1/${id}` : null;
  }
  function filterButton(label, active, action) {
    const button = make('button', `work-filter${active ? ' active' : ''}`, label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(active));
    button.addEventListener('click', action);
    return button;
  }
  function renderFilters() {
    const media = $('.media-filters');
    media.replaceChildren();
    [['all', 'All'], ['video', 'Videos'], ['photo', 'Photos']].forEach(([value, name]) => {
      const count = value === 'all' ? collection.length : collection.filter(item => item.type === value).length;
      const label = `${name} (${count})`;
      media.append(filterButton(label, type === value, () => {
        type = value; category = ''; render();
        Array.from(media.children).find(button => button.textContent === label)?.focus();
      }));
    });
    const categories = [...new Set(collection.filter(item => type === 'all' || item.type === type).map(categoryOf))];
    const group = $('.category-filters');
    group.replaceChildren();
    group.hidden = categories.length < 2;
    if (categories.length > 1) {
      group.append(filterButton('All categories', !category, () => {
        category = ''; render(); group.children[0]?.focus();
      }));
      categories.forEach(value => group.append(filterButton(value, category === value, () => {
        category = value; render();
        Array.from(group.children).find(button => button.textContent === value)?.focus();
      })));
    }
  }
  function render() {
    visible = collection.filter(item => (type === 'all' || item.type === type) && (!category || categoryOf(item) === category));
    renderFilters();
    gallery.replaceChildren();
    visible.forEach((item, index) => {
      const card = make('article', `work-card work-card-${item.type}`);
      if (item.placeholder) card.classList.add('work-card-placeholder');
      const button = make('button', 'work-card-open');
      button.type = 'button';
      button.setAttribute('aria-label', `${item.type === 'video' ? 'Watch' : 'Enlarge'} ${titleOf(item)}${item.sample ? ' (sample image)' : ''}`);
      let poster = safeUrl(item.type === 'photo' ? item.src : item.poster);
      const generatedCover = !poster && item.type === 'video' && !item.placeholder
        && (item.youtubeUrl || item.externalUrl || item.src);
      if (generatedCover) {
        const seed = encodeURIComponent(`${categoryOf(item)}-${titleOf(item)}`);
        const size = item.aspectRatio === '9/16' ? '360/640' : '640/400';
        poster = `https://picsum.photos/seed/${seed}/${size}`;
      }
      if (poster) {
        const image = make('img');
        image.alt = generatedCover ? '' : item.alt || titleOf(item);
        image.loading = 'lazy'; image.decoding = 'async';
        const asset = imageAssets[item.type === 'photo' ? item.src : item.poster];
        if (asset) {
          image.width = asset.width; image.height = asset.height;
          image.srcset = asset.variants.map(variant => `${variant.src} ${variant.width}w`).join(', ');
          image.sizes = gallerySizes;
          poster = (asset.variants.find(variant => variant.width >= 640) || asset.variants.at(-1)).src;
        } else if (Number(item.width) > 0 && Number(item.height) > 0) { image.width = item.width; image.height = item.height; }
        if (generatedCover) {
          image.referrerPolicy = 'no-referrer';
          const fallback = safeUrl(config.videoCoverFallback);
          image.addEventListener('error', () => {
            if (fallback && image.getAttribute('src') !== fallback) image.src = fallback;
            else {
              image.remove();
              button.classList.add('no-poster');
            }
          });
        }
        image.src = poster;
        button.append(image);
      } else button.classList.add('no-poster');
      // Optional ratio supports portrait reels or deliberately cropped photo cards.
      if (typeof item.aspectRatio === 'string' && /^\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?$/.test(item.aspectRatio)) {
        button.style.aspectRatio = item.aspectRatio;
        button.classList.add('custom-ratio');
      }
      const badge = make('span', 'work-badge', item.placeholder ? 'Coming soon' : item.type === 'video' ? '▶ Video' : 'Photo');
      button.append(badge);
      if (item.type === 'video' && !item.placeholder) button.append(make('span', 'card-play', '▶'));
      if (item.placeholder) button.append(make('span', 'placeholder-label', titleOf(item)));
      const overlay = make('span', 'work-card-overlay');
      overlay.append(make('span', 'work-card-title', titleOf(item)), make('span', 'work-card-category', categoryOf(item)));
      button.append(overlay);
      const caption = make('div', 'work-card-caption');
      caption.append(make('h3', '', titleOf(item)), make('span', '', categoryOf(item)));
      card.append(button, caption); gallery.append(card);
      button.addEventListener('click', () => {
        selected = index; opener = button;
        viewer.showModal(); document.body.classList.add('modal-open');
        updateViewer();
        $('#close-viewer').focus();
      });
    });
    $('#work-count').textContent = `${visible.length} ${visible.length === 1 ? 'work' : 'works'}`;
    $('#work-empty').hidden = visible.length > 0;
    $('#sample-note').hidden = !visible.some(item => item.sample);
  }
  function clearMedia() {
    $('#viewer-media').querySelectorAll('video').forEach(video => video.pause());
    // Removing the iframe stops embedded playback on close and navigation.
    $('#viewer-media').replaceChildren();
    $('#viewer-link').replaceChildren();
  }
  function updateViewer() {
    clearMedia();
    const item = visible[selected];
    const media = $('#viewer-media');
    media.className = item.type === 'video' ? 'viewer-video' : 'viewer-photo';
    $('#viewer-title').textContent = titleOf(item);
    $('#viewer-category').textContent = `${categoryOf(item)}${item.sample ? ' · Sample image' : ''}`;
    const role = typeof item.role === 'string' ? item.role.trim() : '';
    $('#viewer-role').textContent = role || (item.type === 'video' ? 'Role to be added' : '');
    $('#viewer-role').hidden = !role && item.type !== 'video';
    $('#viewer-description').textContent = item.description || '';
    $('#viewer-description').hidden = !item.description;
    $('#viewer-counter').textContent = `${selected + 1} / ${visible.length}`;
    $('#previous-work').disabled = $('#next-work').disabled = visible.length < 2;
    if (item.placeholder) {
      media.append(make('p', 'viewer-coming-soon', item.type === 'photo' ? 'This photograph is coming soon.' : 'This video is coming soon.'));
    } else if (item.type === 'photo') {
      const image = make('img');
      const source = safeUrl(item.fullSrc) ? item.fullSrc : item.src;
      const asset = imageAssets[source];
      image.src = asset ? asset.viewer.src : source;
      image.decoding = 'async';
      if (asset) { image.width = asset.viewer.width; image.height = asset.viewer.height; }
      image.alt = item.alt || titleOf(item); media.append(image);
    } else {
      const id = youtubeId(item.youtubeUrl);
      if (id) {
        const shell = make('div', 'video-shell'); media.append(shell);
        loadYoutube(shell, id, titleOf(item));
        $('#viewer-link').append(youtubeLink(id));
      } else if (safeUrl(item.src)) {
        const video = make('video'); video.src = item.src;
        video.controls = true; video.playsInline = true; video.preload = 'metadata';
        if (safeUrl(item.poster)) video.poster = imageAssets[item.poster]?.variants.at(-1)?.src || item.poster;
        media.append(video);
      } else {
        const link = externalVideoLink(item.externalUrl);
        const player = socialPlayerUrl(item.videoPostUrl);
        if (link && player) {
          const shell = make('div', 'video-shell video-shell-social');
          if (item.aspectRatio === '9/16') shell.classList.add('video-shell-portrait');
          const frame = make('iframe');
          frame.title = titleOf(item);
          frame.allow = 'fullscreen; picture-in-picture; encrypted-media';
          frame.allowFullscreen = true;
          frame.src = player;
          shell.append(frame);
          media.append(shell);
          $('#viewer-link').append(link);
        } else if (link) {
          const panel = make('div', 'viewer-external');
          panel.append(link);
          media.append(panel);
        } else media.append(make('p', 'viewer-coming-soon', 'This video is coming soon.'));
      }
    }
  }
  function move(direction) {
    if (!visible.length) return;
    selected = (selected + direction + visible.length) % visible.length;
    updateViewer();
  }
  $('#previous-work').addEventListener('click', () => move(-1));
  $('#next-work').addEventListener('click', () => move(1));
  $('#close-viewer').addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => { clearMedia(); document.body.classList.remove('modal-open'); opener?.focus(); });
  viewer.addEventListener('keydown', event => {
    // Preserve arrow-key seeking within native video controls.
    if (event.target.closest?.('video')) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const bounds = viewer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
  });
  render();
};
