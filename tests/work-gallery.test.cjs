const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

// A small DOM fixture checks interaction state without a browser dependency.
class Element {
  constructor(tag = 'div') {
    this.tag = tag; this.children = []; this.events = {}; this.attrs = {};
    this.style = {}; this.className = ''; this.textContent = '';
    this.classList = { add: name => { this.className += ` ${name}`; }, remove() {} };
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
}
function setup(config) {
  const nodes = {};
  const get = selector => nodes[selector] ||= new Element();
  const calls = [];
  const context = { window: {}, document: { querySelector: get, createElement: tag => new Element(tag), body: new Element() } };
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
  assert.ok(html.indexOf('id="about"') < html.indexOf('id="showreel"'));
  assert.ok(html.indexOf('id="showreel"') < html.indexOf('id="work"'));
  assert.ok(html.indexOf('class="hero"') < html.indexOf('id="about"'));
  const hero = html.slice(html.indexOf('<section class="hero"'), html.indexOf('</section>'));
  assert.match(hero, /Watch showreel/);
  assert.ok(!hero.includes('Download résumé'));
  assert.ok(!html.includes('A glimpse into my work'));
  assert.equal((html.match(/id="resume-link"/g) || []).length, 1);
  const bar = html.slice(html.indexOf('<aside class="contact-bar"'), html.indexOf('</aside>'));
  assert.match(bar, /id="resume-link"/);
  assert.match(bar, /id="contact-actions"/);
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'portfolio.js'), 'utf8'), context);
  const config = context.window.PORTFOLIO;
  assert.equal(config.videos.length, 23);
  assert.equal(config.photos.length, 18);
  assert.equal(config.additionalPhotos.length, 0);
  assert.equal(config.videos.filter(item => item.placeholder).length, 21);
  assert.equal(config.photos.filter(item => item.placeholder).length, 8);
  assert.equal(new Set(config.photos.filter(item => item.src).map(item => item.src)).size, 10);
  assert.ok(fs.existsSync(path.join(root, config.resumeUrl)));
  const { get } = setup(config);
  assert.deepEqual(get('.media-filters').children.map(el => el.textContent), ['All (41)', 'Videos (23)', 'Photos (18)']);
  assert.equal(get('#work-gallery').children.length, 41);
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
