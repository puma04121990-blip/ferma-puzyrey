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
| Farm | Three live building cards over a custom SVG landscape. | Rich 2.5D farm landscape with buildings integrated into the scene. | Largest art gap: previous scene had broad flat sky/hills and sparse scenery. D50 replaces only the decorative portrait/wide backgrounds with more layered orchard, stream, path, crop rows and foliage. Building state, cards and upgrade actions remain live. |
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
