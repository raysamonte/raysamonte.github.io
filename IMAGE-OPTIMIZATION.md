# Local image optimization results

No changes have been published. The source images and portfolio content are preserved.

| Images | Original files | All 640px copies | Reduction |
| --- | ---: | ---: | ---: |
| Gallery: 54 covers/photos | 172.6 MB | 1.90 MB | 98.9% |
| Hero | 6.01 MB | 25.9 KB | 99.6% |
| About portrait | 2.13 MB | 16.7 KB | 99.2% |

These are decimal file-size comparisons, **not measured browser timings or initial page transfer sizes**. Browsers select an appropriate variant based on screen size and pixel density. The lazy-loaded gallery only requests nearby thumbnails, rather than the entire collection initially. The 1920px hero is 175 KB.

## Changes

- Local WebP thumbnails at 360, 640 and 960px widths, without upscaling small originals.
- Hero variants through 1920px and a high-priority, eagerly loaded responsive image in place of the original CSS background. There is no duplicate original hero request.
- Responsive About portrait; existing grayscale styling and cropping are retained.
- Gallery `srcset` and `sizes` follow the masonry breakpoints. Original dimensions reserve space while images load; lazy loading and asynchronous decoding remain enabled.
- Larger WebP viewer images, up to 2400px on the longest edge, are requested only when a photograph is opened. Explicit custom `fullSrc` still takes precedence.
- Native video poster images also use optimized copies; video provider links and playback behavior are preserved.
- Sources not present in the manifest continue to work using the existing fallback.

## Regenerate after adding or replacing images

With Node and Python/Pillow (WebP support) available, run from the repository folder:

```text
python scripts/optimize-images.py
node --test tests/work-gallery.test.cjs
```

The generator reads `portfolio.js`, preserves the originals, generates `assets/optimized/`, writes `image-manifest.js` and `image-optimization-report.json`, and updates the hero/portrait markup. It automatically corrects EXIF orientation, converts embedded color profiles to sRGB when supported and removes metadata from delivery copies. Content hashes in filenames avoid stale image caches when originals change. Changed originals create new derivative filenames; old derivatives are not automatically deleted.

Publish the updated HTML, CSS, gallery script, manifest and optimized directory together only after approval. Keep original files as archival sources; production pages request derivatives for the optimized paths.

## Verification and remaining limitation

Eleven automated checks passed: filters, image/video viewers, social playback configuration, résumé startup, thumbnail selection, viewer-on-demand loading, dimensions, local WebP integrity and hero priority. Representative gallery/hero outputs were visually inspected. Original media files have no working-tree changes.

Browser preview access was previously denied, so this run does not include a rendered mobile layout check, throttled network waterfall, Lighthouse score, LCP or CLS measurement. Before publishing, compare a clean-cache mobile load under the same viewport and network settings against the current live site; verify thumbnail sharpness, portrait cropping, gallery stability, filters and provider playback. No specific load-time improvement is claimed without that test.
