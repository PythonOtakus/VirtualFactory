# Realistic interior asset pack

This folder contains the current runtime asset pack used by the **真实样板**
and **别墅真实样板**:

- `models/` — 23 optimized GLB models, each with a matching thumbnail
- `thumbnails/` — Blender-rendered 512×512 previews
- `manifest.json` — dimensions, file paths, source links, licenses
- `CREDITS.md` — human-readable model and material credits

The realistic sample loads 18 modern assets from
`public/samples/realistic-living.vfz`; the villa sample loads 21 from
`public/samples/villa-sample.vfz`. The source glTF files and Blender work files
are local-only and excluded from Git under `local-assets/`.

Regeneration:

```bash
node scripts/realistic-assets/download-polyhaven.mjs
& "E:\Blender\blender.exe" --background --python scripts/realistic-assets/process_models.py
node scripts/realistic-assets/build-sample.mjs
```

All source models and materials are CC0 (Poly Haven / ambientCG); the media
console, rug and floor lamp are original Blender models created for this
project.
