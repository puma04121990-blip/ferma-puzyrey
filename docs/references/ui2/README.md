# UI2 source image inventory

Status: all ten original approved concept PNGs are committed as individual binary files in this directory (D51 import, 2026-12-05).

The semantic PNG filenames in the first column are present in this directory. The original transfer archive remains here as ferma-ui2-originals.zip for provenance.

| Screen | Transfer filename | Original Library filename | Dimensions | Bytes | SHA-256 |
|---|---|---|---:|---:|---|
| Main menu | ui2-home-menu.png | image-gen-1(2).png | 941×1672 | 2,577,632 | e6d245becfebfb8f212d370c28df0a6adb2e19d1ba81404df4ae705a013b9fc0 |
| Campaign map, portrait | ui2-campaign-map-portrait.png | image-gen-2(2).png | 941×1672 | 2,851,502 | 98809d583ec8cff3bf6b91e1e1e594828e628cb704cc63002fdf9cbe2f021f7c |
| Gameplay | ui2-gameplay.png | image-gen-3(2).png | 941×1672 | 2,661,786 | 7b8e0576509e22ed2dcdaf2202896a28fb39785e1cec924fe1fa477689724fe6 |
| Farm | ui2-farm.png | image-gen-4(2).png | 941×1672 | 2,758,485 | 2edea6f83b1b593e1861ff7a5d87d1ccc0cbe4af37d5d1a50a754aa40fe8234a |
| Collection | ui2-collection.png | image-gen-5(1).png | 941×1672 | 2,445,769 | 8af38f6271c423b83e73c61f93bd1ee350344e079bb59c36e3272a3a55ab2617 |
| Shop | ui2-shop.png | image-gen-1(3).png | 941×1672 | 2,591,025 | 94ff9df0c671be9736bc649127c664020afe6c47df7ef5c9f091e964868c55eb |
| Victory | ui2-victory.png | image-gen-2(3).png | 941×1672 | 2,395,511 | 1f397ca621a8d80a0c328ca2bfb62a1a65df5f5a39194a22695729f221d1dac6 |
| Celebration | ui2-celebration.png | image-gen-3(3).png | 941×1672 | 2,755,851 | e37d24aed0455be37f58c771fc6ce071c3d02d017e17e32061025914fcfa6b10 |
| Campaign map, landscape | ui2-campaign-map-landscape.png | image-gen-4(3).png | 1672×941 | 2,813,805 | 136debac6fba119b1806e005ad5bac8688e8da946839e261030b7f66b50bd07e |
| Harvest | ui2-harvest.png | image-gen-5(2).png | 941×1672 | 2,595,355 | 72728258bd09504d488d23051ecb9c9829c52d717947e8dcb3cf4ed8fd659729 |

## Provenance and constraints

- Screen roles are matched by inspecting the image contents. The exported PNGs contain no embedded generation-ID metadata, so this inventory does not claim an exact file-to-generation-ID mapping. The approval IDs remain in docs/UI2_APPROVED.md.
- ferma_art_git_transfer.txt contains the five bubble textures only; it is not the source of these ten concept images.
- Keep the full-screen concepts as visual references only. Do not use a whole screenshot as the clickable game UI. Extract separate background/foreground art layers; keep text, buttons, counters, progress, and game state live.
- Concept-only numbers and features are not product requirements. Preserve the actual product scope: 50 levels, 3 buildings, 5 crops, 10 skins, 6 boosters, and 9 achievements.
- The PNGs are committed here. Compare actual UI screenshots against each reference at matched viewports before replacing provisional scene art.


## Transfer archive validation — 2026-12-05

- Archive: `ferma-ui2-originals.zip`
- Archive SHA-256: `771fe1ea1b19f5fa0f4dc8dc501a5a86412578fcc7af694ab525896b56d36bac`
- Validation: all ten PNGs extracted from the ZIP; each file size and SHA-256 matched the corresponding row in `MANIFEST.md`.
- Historical note (before D51): at the time of this transfer-package check, the ten binary PNGs had not yet been imported individually into GitHub. This was superseded by the D51 import verification below.


## Binary import verification — D51 (2026-12-05)

- Source ZIP: `ferma-ui2-originals.zip`, retained in this directory.
- GitHub ZIP blob SHA: `c1f21e634d9c9b42dc285c6a86c693cc88322d36`, identical to the Git blob SHA of the locally verified archive (26,194,477 bytes; SHA-256 `771fe1ea1b19f5fa0f4dc8dc501a5a86412578fcc7af694ab525896b56d36bac`).
- All ten PNGs extracted from the GitHub-hosted ZIP. Uncompressed sizes matched the manifest and ZIP CRC-32 checks passed.
- Each PNG is stored individually in this directory. Per-file SHA-256 and dimensions are listed above and were independently checked against the local archive.
- The full-screen concepts remain visual references only; do not use them as interactive screens or add concept-only gameplay/economy features.
