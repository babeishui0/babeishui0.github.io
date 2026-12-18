# Juice Pocket and Juice Station

Run `python3 _concepts/arcade/build.py` from the project root to build `local/arcade/index.html`. Open the HTML file directly. It contains both devices and embeds all required artwork, fonts, controls, sound and section text. Paper abstracts, blog entries, topic archives and the full CV are included. Feishu reviews, DOI pages and profile links need a connection. Copy link uses the published article address so it can be shared outside this preview.

The default is Pocket. Use `#pocket` or `#station` and optionally append `/about`, `/publications`, `/blog`, `/cv`, `/news` or `/contact`. The devices share the same library and keep each document’s scroll position during the current visit. Examples of deep links include `#pocket/publications/infp`, `#station/blog/2025-12-31` and `#station/cv/full`.

* Click or tap an item to open it. On Pocket, use the directional pad and A. On Station, the shuffle key dispenses a random selection. The keyboard shortcuts are arrows, Enter or A and R on Station.
* Opening a section moves the camera toward the LCD or the rack. Swipe horizontally or use left and right to move between sections or sibling articles. Up and down scroll. A or Aa toggles the text size. B, Escape, the back arrow or the blurred margin goes back one level, then returns the camera to the menu. Browser Back and Forward follow the same path when entering from the menu.
* Use the speaker or M for the optional Web Audio loop and feedback. It stops when the tab is hidden. The site honors reduced motion.

The build reads the original profile and section data through `../worlds/build.py`. Typography uses DM Sans, Silkscreen and Lobster. Each license is embedded in the final HTML. The original Pocket case and music are adapted from the earlier local studies. The existing Macau skyline lives in `../showcase/assets/pixel.jpg`. The new fruits, shells and controls are built with SVG and CSS.

## Juice stand artwork

[Bay](assets/bay.jpg) was generated with the built-in image_gen tool for the Station lightbox. Prompt follows.

Ultra wide panoramic 3:1 pixel art illustration inside a retro handheld arcade device. Background asset only. Charming 16-bit arcade summer scene at a tropical coastal promenade in Macau at golden hour, by a little juice bar. The far right third has a small but beautiful nostalgic ice cream kiosk with cheerful orange and pale cream striped awning, a single gigantic round orange fruit sign with green leaves, cup and bottles, lit fairy lights, a tall palm tree silhouette against the pink and peach sky. The fruit sign and the awning are the focal point at 78 percent width, near the middle vertically. Mid-distance lavender island hills, glimmering lavender and blue sea with ripples, very distant bridge, a tiny white boat with red flag. Soft voluminous peach clouds, a warm yellow glowing sun just right of center. Left 50 percent keep very clean unobstructed blue-purple sky and sea and distant hazy hills, no foreground, reserved for a title added later. Carefully crafted true chunky pixel-art, crisp pixel clusters and stepped edges. Rich palette of twilight lavender-blue, tangerine, coral, cotton candy pink, rich purple shadows and pale yellow highlights. Bright, cozy and luminous. No text, lettering, characters, no icons, no user interface, no borders. Full bleed asset.
