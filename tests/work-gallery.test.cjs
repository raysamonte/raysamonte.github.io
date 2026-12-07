const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

// A small DOM fixture checks interaction state without a browser dependency.
class Element {
  constructor(tag = 'div') {
    this.tag = tag; this.children = []; this.events = {}; this.attrs = {}; this.dataset = {};
    this.style = { setProperty() {} }; this.className = ''; this.textContent = '';
    this.classList = { add: name => { this.className += ` ${name}`; }, remove() {}, toggle() {} };
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(name, value) { this.attrs[name] = value; }
  addEventListener(event, handler) { this.events[event] = handler; }
  querySelectorAll(tag) { return this.children.flatMap(child => [...(child.tag === tag ? [child] : []), ...child.querySelectorAll(tag)]); }
  click() { this.events.click?.({ target: this }); }
  showModal() { this.open = true; }
  close() { this.open = false; this.events.close?.(); }
  focus() { this.focused = true; }
  pause() { this.paused = true; }
  getBoundingClientRect() { return { height: 96 }; }
}
function setup(config, imageAssets = {}) {
  const nodes = {};
  const get = selector => nodes[selector] ||= new Element();
  const calls = [];
  const context = { window: { PORTFOLIO_IMAGES: imageAssets }, URL, document: { querySelector: get, createElement: tag => new Element(tag), body: new Element() } };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../work-gallery.js'), 'utf8'), context);
  context.window.mountWorkGallery({ config,
    safeUrl: value => typeof value === 'string' && value && !value.startsWith('javascript:') ? value : null,
    youtubeId: value => value === 'valid' ? 'J1yPfOJxFw0' : null,
    loadYoutube: (shell, id, title) => { calls.push({ id, title }); shell.append(new Element('iframe')); },
    youtubeLink: () => new Element('a')
  });
  return { get, calls };
}
const photos = [
  { src: 'one.jpg', fullSrc: 'one-large.jpg', title: 'One', category: 'Portraits', sample: true },
  { src: 'two.jpg', title: 'Two', category: 'Places' },
  { src: 'three.jpg', title: 'Three', category: 'Places' }
];
const videos = [{ youtubeUrl: 'valid', poster: 'poster.jpg', title: 'Edit', role: 'Editor', description: 'My contribution' }];

test('mixes media, filters by type/category, and restores All Work', () => {
  const { get } = setup({ photos, videos });
  const cards = () => get('#work-gallery').children;
  assert.equal(cards().length, 4);
  assert.match(cards()[2].className, /video/);
  get('.media-filters').children.find(el => el.textContent.startsWith('Videos (')).click();
  assert.equal(cards().length, 1);
  assert.equal(get('#sample-note').hidden, true);
  assert.equal(get('.category-filters').hidden, true);
  get('.media-filters').children.find(el => el.textContent.startsWith('Photos (')).click();
  get('.category-filters').children.find(el => el.textContent === 'Places').click();
  assert.equal(cards().length, 2);
  get('.media-filters').children.find(el => el.textContent.startsWith('All (')).click();
  assert.equal(cards().length, 4);
  assert.equal(get('#sample-note').hidden, false);
});

test('viewer shows full photo, navigates to video, and cleans up on close', () => {
  const { get, calls } = setup({ photos, videos });
  const opener = get('#work-gallery').children[0].children[0];
  opener.click();
  assert.equal(get('#work-viewer').open, true);
  assert.equal(get('#viewer-media').children[0].src, 'one-large.jpg');
  assert.equal(get('#close-viewer').focused, true);
  get('#next-work').click(); get('#next-work').click();
  assert.equal(calls[0].title, 'Edit');
  assert.equal(get('#viewer-role').textContent, 'Editor');
  assert.equal(get('#viewer-description').textContent, 'My contribution');
  assert.equal(get('#viewer-link').children.length, 1);
  get('#close-viewer').click();
  assert.equal(get('#viewer-media').children.length, 0);
  assert.equal(get('#viewer-link').children.length, 0);
  assert.equal(opener.focused, true);
});

test('native video controls and cleanup work; missing video shows honest state', () => {
  const { get } = setup({ videos: [{ src: 'film.mp4', title: 'Film', aspectRatio: '9/16' }, { title: 'Soon' }] });
  const card = get('#work-gallery').children[0].children[0];
  assert.equal(card.style.aspectRatio, '9/16');
  card.click();
  const video = get('#viewer-media').children[0];
  assert.equal(video.tag, 'video'); assert.equal(video.controls, true);
  get('#next-work').click();
  assert.equal(video.paused, true);
  assert.equal(get('#viewer-media').children[0].textContent, 'This video is coming soon.');
  get('#next-work').click();
  assert.equal(get('#viewer-title').textContent, 'Film');
});

test('handles empty and invalid input without broken cards', () => {
  const { get } = setup({ photos: [{ src: 'javascript:alert(1)' }], videos: null });
  assert.equal(get('#work-gallery').children.length, 0);
  assert.equal(get('#work-empty').hidden, false);
  assert.equal(get('#work-count').textContent, '0 works');
});

test('social videos open their original URLs and clear the preceding embed', () => {
  const facebook = 'https://www.facebook.com/share/r/1AQMbKwTnc/?mibextid=wwXIfr';
  const tiktok = 'https://vt.tiktok.com/ZSs9rK6s4/';
  const { get } = setup({ videos: [
    ...videos, { externalUrl: facebook }, { externalUrl: tiktok },
    { externalUrl: 'https://facebook.com.example.test/share/r/123' }
  ] });
  get('#work-gallery').children[0].children[0].click();
  const media = get('#viewer-media');
  assert.equal(media.querySelectorAll('iframe').length, 1);
  for (const [url, platform] of [[facebook, 'Facebook'], [tiktok, 'TikTok']]) {
    get('#next-work').click();
    assert.equal(media.querySelectorAll('iframe').length, 0);
    assert.equal(get('#viewer-link').children.length, 0);
    const [link] = media.querySelectorAll('a');
    assert.equal(link.href, url);
    assert.equal(link.textContent, `Watch on ${platform}`);
    assert.equal(link.target, '_blank');
    assert.equal(link.rel, 'noopener noreferrer');
  }
  get('#next-work').click();
  assert.equal(media.querySelectorAll('a').length, 0);
  assert.equal(media.children[0].textContent, 'This video is coming soon.');
});

test('page loads gallery before controller and all local references exist', () => {
  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.indexOf('src="work-gallery.js"') < html.indexOf('src="script.js"'));
  for (const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)) assert.ok(fs.existsSync(path.join(root, match[1])), match[1]);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length);
});

test('approved page order, persistent resume control, and requested content volume', () => {
  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.indexOf('id="about"') < html.indexOf('id="work"'));
  assert.ok(!html.includes('id="showreel"'));
  assert.ok(!html.includes('Featured Showreel'));
  assert.ok(html.indexOf('class="hero"') < html.indexOf('id="about"'));
  const hero = html.slice(html.indexOf('<section class="hero"'), html.indexOf('</section>'));
  assert.match(hero, /href="#work">View selected work/);
  assert.ok(!hero.includes('Download résumé'));
  assert.ok(!html.includes('A glimpse into my work'));
  const nav = html.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.deepEqual([...nav.matchAll(/href="#([^"]+)"/g)].map(match => match[1]), ['about', 'work']);
  const about = html.slice(html.indexOf('id="about"'), html.indexOf('id="work"'));
  assert.match(about, /class="about-portrait"/);
  assert.match(about, /id="about-heading">About(?: Me)?<\/h2>/);
  assert.match(about, /Raymharc Samonte is a videographer/);
  assert.match(about, /KaptureCast Ventures, Inc/);
  assert.ok(!about.includes('An aspiring multimedia practitioner with a passion'));
  assert.equal((html.match(/id="resume-link"/g) || []).length, 1);
  const bar = html.slice(html.indexOf('<aside class="contact-bar"'), html.indexOf('</aside>'));
  assert.match(bar, /id="resume-link"/);
  assert.match(bar, /id="contact-actions"/);
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'portfolio.js'), 'utf8'), context);
  const config = context.window.PORTFOLIO;
  assert.ok(config.videos.length > 0);
  assert.ok(config.photos.length > 0);
  assert.equal(config.additionalPhotos.length, 0);
  assert.equal(config.videos.filter(item => item.placeholder).length, 0);
  assert.equal(config.photos.filter(item => item.placeholder).length, 0);
  assert.equal(new Set(config.photos.filter(item => item.src).map(item => item.src)).size, config.photos.length);
  assert.ok(fs.existsSync(path.join(root, config.resumeUrl)));
  const { get } = setup(config);
  assert.deepEqual(get('.media-filters').children.map(el => el.textContent), [`All (${config.videos.length + config.photos.length})`, `Videos (${config.videos.length})`, `Photos (${config.photos.length})`]);
  assert.equal(get('#work-gallery').children.length, config.videos.length + config.photos.length);
  get('.media-filters').children[1].click();
  const socialVideos = config.videos.filter(item => item.externalUrl);
  assert.ok(socialVideos.length > 0);
  for (const item of socialVideos) {
    const card = get('#work-gallery').children[config.videos.indexOf(item)];
    card.children[0].click();
    const [frame] = get('#viewer-media').querySelectorAll('iframe');
    if (item.title === 'G22') {
      assert.equal(frame, undefined);
      const [link] = get('#viewer-media').querySelectorAll('a');
      assert.equal(link.textContent, 'Watch on TikTok');
      assert.equal(link.href, 'https://www.tiktok.com/@g22official/video/7274940190639000838');
    } else {
      assert.equal(frame.title, item.title);
      const shell = get('#viewer-media').children[0];
      assert.match(shell.className, /\bvideo-shell-social\b/);
      if (item.title === 'EDSA') assert.match(shell.className, /\bvideo-shell-portrait\b/);
      const player = new URL(frame.src);
      assert.equal(player.origin + player.pathname, 'https://www.facebook.com/plugins/video.php');
      assert.equal(player.searchParams.get('href'), item.videoPostUrl);
      assert.equal(get('#viewer-link').children[0].href, item.externalUrl);
    }
    get('#close-viewer').click();
    assert.equal(get('#viewer-media').querySelectorAll('iframe').length, 0);
  }
  for (const [category, count] of Object.entries(config.videos.reduce((counts, item) => { const category = item.category || 'Video Editing'; counts[category] = (counts[category] || 0) + 1; return counts; }, {}))) {
    get('.category-filters').children.find(button => button.textContent === category).click();
    assert.equal(get('#work-count').textContent, `${count} ${count === 1 ? 'work' : 'works'}`);
  }
  const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  assert.match(css, /\.contact-bar\{position:fixed;bottom:0/);
  assert.match(css, /padding-bottom:calc\(var\(--contact-bar-height\)/);
  for (const match of css.matchAll(/url\('([^']+)'\)/g)) assert.ok(fs.existsSync(path.join(root, match[1])), match[1]);
});

test('empty photo slots have a coming-soon viewer rather than a broken image', () => {
  const { get } = setup({ photos: [{ title: 'Photo 18', src: '', placeholder: true, aspectRatio: '3/4' }] });
  assert.equal(get('#work-gallery').children.length, 1);
  const card = get('#work-gallery').children[0].children[0];
  assert.equal(card.querySelectorAll('img').length, 0);
  card.click();
  assert.equal(get('#viewer-media').children[0].textContent, 'This photograph is coming soon.');
  assert.equal(get('#viewer-media').querySelectorAll('img').length, 0);
});

test('controller initializes gallery and resume when the optional resume note is absent', () => {
  const root = path.join(__dirname, '..');
  const nodes = {};
  const get = selector => selector === '#resume-note' ? null : (nodes[selector] ||= new Element());
  let mounted = false;
  const context = {
    window: { PORTFOLIO: { name: 'Ray Samonte', resumeUrl: 'assets/resume.pdf' },
      mountWorkGallery() { mounted = true; }, addEventListener() {} },
    document: { querySelector: get, querySelectorAll: () => [], createElement: tag => new Element(tag), documentElement: new Element(), body: new Element() },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    URL, Date, location: { href: 'https://raysamonte.github.io/', origin: 'https://raysamonte.github.io', protocol: 'https:' }
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'script.js'), 'utf8'), context);
  assert.equal(mounted, true);
  assert.equal(get('#resume-link').href, 'https://raysamonte.github.io/assets/resume.pdf');
  assert.equal(get('#resume-link').attrs.download, '');
});

test('gallery uses responsive thumbnails and loads larger media only when opened', () => {
  const asset = {
    width: 4000, height: 3000,
    variants: [{ src: 'small.webp', width: 360 }, { src: 'medium.webp', width: 640 }, { src: 'large.webp', width: 960 }],
    viewer: { src: 'viewer.webp', width: 2400, height: 1800 }
  };
  const { get } = setup({ photos: [{ src: 'original.jpg', title: 'Test' }] }, { 'original.jpg': asset });
  const card = get('#work-gallery').children[0].children[0];
  const image = card.querySelectorAll('img')[0];
  assert.equal(image.src, 'medium.webp');
  assert.equal(image.loading, 'lazy');
  assert.equal(image.decoding, 'async');
  assert.equal(image.width, 4000);
  assert.match(image.srcset, /small.webp 360w/);
  assert.match(image.sizes, /max-width:500px/);
  assert.equal(get('#viewer-media').children.length, 0);
  card.click();
  assert.equal(get('#viewer-media').children[0].src, 'viewer.webp');
});

test('each video shows a small role line without assigning unconfirmed credits', () => {
  const { get } = setup({ photos: [{ src: 'photo.jpg', title: 'Photo' }], videos: [
    { title: 'Video A', youtubeUrl: 'valid', role: 'Videographer · Video Editor' },
    { title: 'Video B', role: '   ', externalUrl: 'https://www.facebook.com/reel/848038674440486/' }
  ] });
  get('.media-filters').children[1].click();
  get('#work-gallery').children[0].children[0].click();
  assert.equal(get('#viewer-role').textContent, 'Videographer · Video Editor');
  assert.equal(get('#viewer-role').hidden, false);
  get('#next-work').click();
  assert.equal(get('#viewer-role').textContent, 'Role to be added');
  assert.equal(get('#viewer-role').hidden, false);
  get('#close-viewer').click();
  get('.media-filters').children[2].click();
  get('#work-gallery').children[0].children[0].click();
  assert.equal(get('#viewer-role').hidden, true);
  assert.equal(get('#viewer-role').textContent, '');
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../portfolio.js'), 'utf8'), context);
  assert.ok(context.window.PORTFOLIO.videos.every(video => typeof video.role === 'string'));
});

test('optimized manifest and hero have complete local assets and correct loading priority', () => {
  const root = path.join(__dirname, '..');
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'image-manifest.js'), 'utf8'), context);
  for (const [source, asset] of Object.entries(context.window.PORTFOLIO_IMAGES)) {
    assert.ok(fs.existsSync(path.join(root, source)), source);
    assert.ok(asset.width > 0 && asset.height > 0);
    for (const variant of [...asset.variants, asset.viewer]) {
      const data = fs.readFileSync(path.join(root, variant.src));
      assert.equal(data.toString('ascii', 0, 4), 'RIFF');
      assert.equal(data.toString('ascii', 8, 12), 'WEBP');
      assert.equal(data.length, variant.bytes);
    }
  }
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.indexOf('src="image-manifest.js"') < html.indexOf('src="work-gallery.js"'));
  const hero = html.match(/<picture class="hero-picture">([\s\S]*?)<\/picture>/)[1];
  assert.match(hero, /loading="eager"/);
  assert.match(hero, /fetchpriority="high"/);
  assert.match(hero, /srcset=/);
  assert.ok(!fs.readFileSync(path.join(root, 'styles.css'), 'utf8').includes("url('assets/hero-filmmaker.png')"));
});

test('contact spacing uses unscaled bar height once and updates after mobile resize', () => {
  const nodes = {};
  const get = selector => nodes[selector] ||= new Element();
  const root = new Element();
  const writes = [];
  root.style.setProperty = (key, value) => writes.push([key, value]);
  get('#contact').offsetHeight = 96;
  get('#contact').getBoundingClientRect = () => ({ height: 650 });
  let observeResize;
  let viewportResize;
  class ResizeObserver {
    constructor(callback) { observeResize = callback; }
    observe() {}
  }
  const context = {
    window: { PORTFOLIO: {}, mountWorkGallery() {}, addEventListener() {}, ResizeObserver,
      visualViewport: { addEventListener(event, callback) { viewportResize = callback; } } },
    ResizeObserver,
    document: { querySelector: get, querySelectorAll: () => [], createElement: tag => new Element(tag), documentElement: root },
    matchMedia: () => ({ matches: false, addEventListener() {} }), URL, Date,
    location: { href: 'https://raysamonte.github.io/', origin: 'https://raysamonte.github.io', protocol: 'https:' }
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../script.js'), 'utf8'), context);
  assert.deepEqual(writes, [['--contact-bar-height', '96px']]);
  observeResize();
  assert.equal(writes.length, 1, 'unchanged measurements must not retrigger layout');
  get('#contact').offsetHeight = 132;
  viewportResize();
  assert.deepEqual(writes.at(-1), ['--contact-bar-height', '132px']);
  get('#contact').offsetHeight = 0;
  observeResize();
  assert.equal(writes.length, 2, 'ignore hidden or transient zero heights');
  const css = fs.readFileSync(path.join(__dirname, '../styles.css'), 'utf8');
  assert.match(css, /body\{padding-bottom:calc\(var\(--contact-bar-height\) \+ 8px\)\}/);
  assert.ok(!/body\{[^}]*safe-area-inset-bottom/.test(css));
  assert.match(css, /\.work-card,\.work-controls\{position:relative\}/);
});
