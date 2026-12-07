# Static multimedia portfolio

Blue portfolio with responsive layouts, device-aware light/dark themes, a YouTube showreel and a Pinterest-inspired mixed-media masonry collection. Plain HTML, CSS and JavaScript: no framework, build, dependencies, database or application server.

## Preview

Images now use generated responsive WebP copies while keeping originals intact. See `IMAGE-OPTIMIZATION.md` for results, regeneration steps and verification limits. Include `image-manifest.js` and `assets/optimized/` when publishing the optimized version.

The main menu is **About → Work**; contact and résumé actions remain in the fixed bottom bar. About Me now uses a rounded grayscale portrait on the left, a vertical divider and the biography on the right. The heading uses the same sans-serif size and weight as Featured Showreel. The layout stacks on phones.

The user's updated biography in `index.html` is preserved. The current About Me portrait is a labeled sample: replace `assets/portrait-2.jpg` in the `.about-portrait` image with your own photo and update the alt text and caption.

The revised page follows **Hero Banner → About Me → Selected Work**. The hero has one View selected work button linking directly to #work. Featured Showreel has been removed. A fixed bottom contact bar includes the configured email action and résumé download. The page reserves the bar's actual height so it does not cover the last works or footer. The showreel caption has been removed.

The collection contains **34 videos and 18 photo slots (52 total)**. The videos include 26 YouTube entries, seven Facebook entries and one TikTok entry. Ten photos contain sample images and eight photo slots are marked coming soon. The featured showreel is separate from the collection's counts.

Open `index.html` in a browser. For embedded YouTube playback, serve over HTTP instead of opening a file URL. From this folder, if Node is installed:

```
node preview.mjs
```

Open http://localhost:4173. Press Ctrl+C to stop the preview. This server is a development convenience only and is not deployed.

## Add your content

Each video's expanded viewer includes a small role line immediately below its title. Enter `role: 'Videographer'`, `role: 'Video Editor'` or `role: 'Videographer · Video Editor'` in that video's entry in `portfolio.js`. Empty roles show “Role to be added” until you provide the actual credit. No badges or extra description are required.

Edit `portfolio.js`:

- `name`: your professional display name.
- `youtubeUrl`: your YouTube watch/share/embed URL. The player loads only when Play is clicked. Allow embedding on YouTube. Until configured, the page clearly says the showreel is coming soon.
- `videos`: individual edited projects displayed alongside photos in **Selected Work**. Add your own entries:

  ```js
  videos: [
    {
      title: 'Your project title',
      youtubeUrl: 'https://www.youtube.com/watch?v=YOUR_VIDEO_ID',
      role: 'Video editing · Color grading',
      description: 'Briefly describe the project and your contribution.',
      poster: 'assets/your-video-cover.jpg'
    }
  ],
  ```

  Add the cover image to `assets/`, or omit `poster` to use a consistent random placeholder from [Lorem Picsum](https://picsum.photos/). If the service is unavailable, the card uses the local image set in `videoCoverFallback`. Playback opens in the page's media viewer. A missing or invalid URL shows a coming-soon message. Alternatively use `src: 'assets/your-video.mp4'` instead of `youtubeUrl` for a local video with native playback controls.

  Use `externalUrl` for the Facebook or TikTok watch button and `videoPostUrl` for the full public Facebook video or Reel URL or TikTok post URL. The player loads when a visitor opens the card, and the watch button opens the original link in a new tab.

  Optional `category: 'Short Films'` creates a category filter. Optional `aspectRatio: '9/16'` makes a portrait video card; otherwise video cards are landscape.
- `resumeUrl`: add your PDF inside `assets/` and enter its relative path.
- `email`, `linkedinUrl`: your public contact details. Empty values show a coming-soon message rather than a broken link.
- `photos`: replace the sample files with your own images. Set titles, categories and meaningful alt text; set `sample: false`. Category buttons are automatic. Optional `fullSrc` can point to a larger copy for the viewer. Photos retain their natural proportions. Optional `width` and `height` reserve image space while loading; optional `aspectRatio: '3/4'` deliberately crops a card.

The collection mixes two photographs followed by a video, then displays the remaining videos. All / Videos / Photos filters show actual entry counts. CSS columns adapt from five on desktop to two on phones. Closing or navigating the viewer stops the previous video.

Replace `assets/showreel.jpg` with your own video cover, or change its path in `index.html`. Replace the generated sample `assets/hero-filmmaker.png` with a still from your work, or change the hero background in `styles.css`. The introduction is in `index.html`.

Sample photographs are layout placeholders, not the portfolio owner's artwork. See `assets/CREDITS.md`. The gallery sample notice disappears after all entries have `sample: false`. Remove placeholder artwork only after adding your own photographs.

## YouTube Error 153

Error 153 indicates missing HTTP Referer or equivalent client identification. Both players use `strict-origin-when-cross-origin` and pass the actual website origin. These settings cannot override a browser extension, app preview or network tool that removes referrer headers.

Test on the published HTTPS GitHub Pages address in a regular browser. For local previews, use `http://localhost:4173` or `http://127.0.0.1:4173` after running `node preview.mjs`; do not open `index.html` as a file. If playback fails only locally, compare with the published site. If needed, test in a clean browser profile to check whether a privacy extension is interfering. Each configured video also has a direct YouTube fallback link. Actual playback depends on YouTube and the video's embedding permissions.

## Themes and controls

The first visit follows device preference. The navigation theme button switches light/dark and remembers the selection locally. Right-click the button to return to device preference. The gallery supports category filters, click-to-enlarge, Escape to close and left/right arrows to navigate.

## Publish on GitHub Pages

1. Create a GitHub account and a public repository, such as `portfolio`.
2. Upload `index.html`, `styles.css`, `script.js`, `work-gallery.js`, `portfolio.js`, `.nojekyll` and the `assets` folder to the repository root. Keep folder structure intact. `preview.mjs` is not required for hosting.
3. Open repository **Settings → Pages**. Choose **Deploy from a branch**, your main branch and **/(root)**, then save.
4. GitHub will provide the portfolio URL after deployment. Relative asset links work for both project sites and a `username.github.io` repository.

YouTube, Facebook and TikTok embeds load on demand. Their direct watch links open in new tabs. Gallery photographs are local files. System fonts avoid external font requests.

## Blue palette revision

Light mode uses ice-blue surfaces and navy text; dark mode uses midnight-navy surfaces and ice-white text. Both use blue action buttons. Device preferences and the manual theme toggle still work. Current portfolio entries and supplied media are preserved; filter counts are generated from those entries rather than the earlier mockup counts. The legacy top-level youtubeUrl is retained in the data but no longer renders a separate showreel.
