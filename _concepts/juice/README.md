# Juice homepage concepts

Use `python3 _concepts/juice/build.py` from the project root, then open `local/juice/index.html` in a browser. The single HTML file contains the three layouts, the original avatar, fonts, licenses, CSS, JS, and artwork. The page reads no external resources. The profile, navigation, and paper links point at the existing destinations.

The fragments `#glass`, `#doodle`, and `#silicon` select the designs. Appearance is stored separately for each design. The bottom selector is for preview only. Neither the preview output nor this source directory is included in the public Jekyll build.

The builder reads the author details from `_config.yml`, the profile and interests from `_includes/profile-left.html`, main links from `_data/navigation.yml`, text from `_pages/about.md`, and paper URLs from `_publications/`. The footer date is the date displayed by the original homepage when reviewed.

## Artwork and type

The carton, chip, and symbols are inline vector artwork in `doodle.svg`, `board.svg`, and `symbols.svg`. Fonts are local Latin variable builds of DM Sans, Fredoka, Nunito, Caveat, and Space Grotesk from Fontsource. The corresponding OFL files are in `assets/`.

The Glass wallpaper is [assets/citrus.jpg](assets/citrus.jpg), exported as JPEG from the built-in image_gen tool. Final generation prompt follows.

```text
Use case: photorealistic-natural
Asset type: landscape widescreen 16:10 luxury liquid desktop wallpaper. Make a striking underwater sunlit still life shot with a macro underwater camera in the pristine shallow crystal clear cyan blue water of a swimming pool. No horizon, no pool tiles, no floor. A single large, vivid, luminous orange fruit cross-section seen almost face on is suspended on the RIGHT, its center at x=82%, y=33% and diameter about 28% of the frame WIDTH. The juicy orange wheel is slightly obliquely tilted, bright fine translucent pulp, real thin white pith, vibrant orange rind, edged with tiny sparkling clinging bubbles. A natural little green citrus leaf floats near it. Another very close, oversized out-of-focus partial orange slice enters from the far bottom left corner only, mostly outside the frame. Leave all of the middle and upper left empty with a very calm smooth blue aquatic gradient, for a sophisticated wallpaper. Sparse individual tiny silver air bubbles rising naturally around the outer edges. Top tenth of image is the bright dappled undulating rippling underside of water with white caustic highlights and glints of morning sunlight and subtle godrays. The blue transitions from pale, clear turquoise sky blue near the top across to rich swimming-pool azure/cyan and deeper blue at the bottom. High-end minimalist photography, cool crisp touch, idyllic, dreamy, modern, refined. No glass, no bottle, no people, no splashes, no graphics, no border, no type, no logos, no text. 2048x1280.
```
