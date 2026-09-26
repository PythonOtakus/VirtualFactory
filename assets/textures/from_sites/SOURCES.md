# Cleanroom textures (allowed sites)

Downloaded into `assets/textures/from_sites/` for `models/cleanroom.blend`.

## Sources & links

| Material | Primary texture | Source | Link |
|----------|-----------------|--------|------|
| Black duct insulation | Weathered cracked rubber + Asfalt dark overlay | Texturelabs + TransparentTextures | https://texturelabs.org/textures/fabric_159/ · https://www.transparenttextures.com/asfalt-dark.html |
| Yellow steel paint | Weathered steel plate + Dust overlay (tint yellow) | Texturelabs + TransparentTextures | https://texturelabs.org/textures/metal_178/ · https://www.transparenttextures.com/patterns/dust.png |
| Blue roof panel | Corrugated painted metal (+ secondary corrugation detail) | Texturelabs | https://texturelabs.org/textures/metal_222/ · https://texturelabs.org/textures/metal_265/ |
| White cleanroom wall | White painted slats (+ rusted white metal detail) | Texturelabs | https://texturelabs.org/textures/metal_213/ · https://texturelabs.org/textures/metal_145/ |
| Galvanized metal | Galvanized steel sheet + Brushed alum overlay | Texturelabs + TransparentTextures | https://texturelabs.org/textures/metal_205/ · https://www.transparenttextures.com/patterns/brushed-alum.png |
| Cement floor | Weathered floor concrete + Concrete wall overlay | Texturelabs + TransparentTextures | https://texturelabs.org/textures/concrete_188/ · https://www.transparenttextures.com/concrete-wall.html |
| LED plastic shell | White painted slats + Noisy overlay | Texturelabs + TransparentTextures | https://texturelabs.org/textures/metal_213/ · https://www.transparenttextures.com/patterns/noisy.png |
| HEPA filter paper | Paper 280 + Felt overlay | Texturelabs + TransparentTextures | https://texturelabs.org/textures/paper_280/ · https://www.transparenttextures.com/patterns/felt.png |
| Extra rubber grain | Black felt / worn rubber | TransparentTextures / Texturelabs | https://www.transparenttextures.com/black-felt.html · https://texturelabs.org/textures/grunge_261/ |
| Extra galvanized | Corrugated galvanized | Texturelabs | https://texturelabs.org/textures/metal_227/ |
| Freestock samples | Featured cache thumbs (reference only) | Free Stock Textures | https://freestocktextures.com/ |

Notes:
- Texturelabs full-size downloads require account; used free commercial preview JPGs (~960–2k effective) from their CDN.
- `beiz.jp` was probed but did not yield usable direct texture URLs in this run.
- Structure / naming / collections were not changed — materials only.

## Shader parameters (applied)

| Material datablock | Roughness | Metallic | Notes |
|--------------------|-----------|----------|-------|
| `MAT_Insulation` | ~0.90–0.98 | 0.0 | Near-black tint, fine grain bump, very matte |
| `MAT_SteelYellow` | ~0.62–0.82 | 0.25 | Industrial yellow tint over weathered metal |
| `MAT_RoofBlue` | ~0.55 | 0.35 | Blue coat tint over corrugated paint |
| `MAT_WallWhite` | ~0.85 | 0.0 | Matte cleanroom panel |
| `MAT_FloorCement` | ~0.78–0.95 | 0.0 | Rough construction floor |
| `MAT_Galvanized` | ~0.32–0.52 | 0.75 | Mid sheen, not mirror |
| `MAT_DuctMetal` | ~0.4 | 0.8 | Inner duct / flanges |
| `MAT_LightShell` | ~0.55 | 0.0 | Matte plastic |
| `MAT_FilterMedia` | ~0.9 | 0.0 | Alpha ~0.75 hashed |

## Remaining gaps / next steps

1. Texturelabs XL/lossless packs would improve close-ups (account needed).
2. True yellow *paint* photo (not tinted steel) would match site photos better.
3. Dedicated blue coated roof albedo (less generic paint) for closer color match.
4. Optional: bake seamless tile variants to reduce repetition on long duct runs.
5. `beiz.jp` still unused — worth a manual pick for yellow paint / white wall if needed.
