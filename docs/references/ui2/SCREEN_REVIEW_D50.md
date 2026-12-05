# UI2 visual review D50 — farm scene

Date: 2026-12-05  
Branch: `remake-v2`  
Baseline tested: CI run `47515041138`, commit `94582088fafedfd9ec8bc5e79e7ffd29e7c4ab3f`.  
Reference source: the ten original UI2 PNGs recovered from ChatGPT Library and listed in `README.md`.  
Actual screenshots: artifact `remake-v2-browser` from CI run `47515041138`.

## Limits of this review

This is a qualitative screen-by-screen review, not a pixel-diff acceptance. The source PNGs are present in the ChatGPT Library and the transfer ZIP, but the original binary files are not yet committed in this repository. The concept images are 941×1672 (portrait) or 1672×941 (landscape), while the available mobile screenshots are 390×844; a matched-viewport comparison still needs a fresh screenshot at the concept aspect ratio after source import.

## Findings

| Screen | Current implementation | UI2 direction | Result / next action |
|---|---|---|---|
| Home | Logo, farmer/animals, large green CTA, six live navigation tiles and wallet are present. | One continuous farm scene, prominent play action, six illustrated tiles. | Structure is close. Increase scene depth through real layered artwork later; no layout rewrite needed now. |
| Campaign map | One continuous winding route, five region backgrounds and 50 live nodes. | One connected route, highlighted current node and stars. | Core composition is aligned. Keep live node numbers/state; improve scene detail only after source import. |
| Gameplay | Live Phaser board, targets/HUD, cannon, booster controls and field background. | Compact HUD, vegetable bubbles, central cannon, boosters, characters outside the playfield. | Functional hierarchy is present. Further character/scene art is pending; do not reduce field area or alter physics. |
| Farm | Three live building cards over a custom SVG landscape. | Rich 2.5D farm landscape with buildings integrated into the scene. | D50 adds layered sky lighting, orchard trees, stream, winding lane, fences, crop rows and flowers. The generated 390×844 and 1440×900 screenshots confirm the new scenery loads on portrait and desktop. It is still vector artwork, not final raster 2.5D; building state, cards and upgrade actions remain live. |
| Harvest | Live crop cards, growth stage, win progress and harvest action. | Featured crop evolution and visible progress. | Functional data is present; a clearer featured crop/progression panel remains a future UI-only task. |
| Collection | Live skin cards with owned/locked/selected states. | Large selected-skin preview, categories and collection progress. | Current grid is functional but lacks the prominent selected preview. Add only when the preview can be derived from actual selected skin state. |
| Shop | Six real booster cards, stock, price and unlock conditions. | Illustrated booster shop with strong product hierarchy. | Current inventory/actions are accurate. Do not copy fictional bundles, currency purchases or discounts from the concept. |
| Victory | Reward summary is shown within the game controls after a win. | Dedicated celebratory result composition with stars and rewards. | Current result is less immersive. A future overlay may improve presentation, but preserve replay/continue, reward idempotency and optional ad behavior. |
| Celebration | No seasonal-event feature is implemented. | Event artwork is shown in one concept. | Treat as artwork reference only; do not add event mechanics or timers from concept-only text. |

## D50 implementation scope

- Reworked `public/ui/farm-landscape.svg` and `public/ui/farm-landscape-wide.svg` as decorative scenery only.
- Added layered sky lighting, rolling fields, orchard trees, stream, winding lane, fences, crop rows, flowers and depth shading.
- Kept the three existing interactive building cards and all prices, stages, upgrade conditions and campaign state unchanged.
- No changes to gameplay, reducers, economy, SDK, ads, storage, platform adapters or deployment configuration.
- The SVG scenes are an improved vector art pass, not final raster UI2 art and not release approval.


## D50 verification

- CI run: `47515929431` — SUCCESS.
- Tests: TypeScript, 145/145 unit tests, production build and complete Chromium browser smoke.
- Browser checks: mobile portrait 320/360/390/430, landscape 844×390, 1280×720, desktop 1440/1920, touch targets, five regions/50 levels, farm/shop/reward flows and VK short iframe 1280×540.
- Screenshots inspected: `browser-farm.png` (390×844) and `browser-desktop-farm.png` (1440×900) from artifact `remake-v2-browser`.
- VK Hosting DEV: uploaded version `1796471230`; https://stage-app54692985-f4d8054f7abd.pages.vk-apps.ru/index.html
- Production was not deployed; `main` and `legacy-v1` remain unchanged.
- Transfer ZIP SHA-256 and all ten PNG hashes were verified locally, but the PNG binaries are still not committed in GitHub. This review is qualitative, not a pixel-diff or final UI2 acceptance.


## D51 source import status (2026-12-05)

The ten original concept PNGs are now committed individually in docs/references/ui2/. The ZIP blob was verified identical to the local archive; all ten extracted sizes and ZIP CRC-32 checks passed, and per-file SHA-256 values match the inventory. This closes source-file availability only. The D50 review remains qualitative: it did not use matched-aspect source captures or pixel-diff. The next visual acceptance step must capture each live screen at the same aspect ratio as its approved source (portrait 941×1672 or landscape 1672×941, or a documented common scaled viewport), then record visible differences. No full-screen reference may replace live UI.
