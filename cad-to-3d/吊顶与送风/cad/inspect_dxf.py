"""Read-only DXF inspection for Step 1: layers, header, block/text distribution."""
import json
import math
import sys
from collections import Counter, defaultdict

import ezdxf


def main(path):
    doc = ezdxf.readfile(path)
    msp = doc.modelspace()
    header = doc.header
    print("header:")
    for key in ("$ACADVER", "$INSUNITS", "$MEASUREMENT", "$LTSCALE", "$EXTMIN", "$EXTMAX"):
        try:
            print(f"  {key} = {header.get(key)}")
        except Exception as exc:  # noqa: BLE001
            print(f"  {key} = <error: {exc}>")

    print(f"layouts: {[l.name for l in doc.layouts]}")
    print(f"layers: {len(doc.layers)}")

    type_counts = Counter()
    layer_counts = Counter()
    layer_pts = defaultdict(lambda: [1e30, 1e30, -1e30, -1e30])
    texts = []
    inserts = Counter()
    insert_positions = defaultdict(list)

    def expand(layer, x, y):
        if not (math.isfinite(x) and math.isfinite(y)):
            return
        b = layer_pts[layer]
        b[0] = min(b[0], x)
        b[1] = min(b[1], y)
        b[2] = max(b[2], x)
        b[3] = max(b[3], y)

    for e in msp:
        try:
            t = e.dxftype()
            layer = e.dxf.layer
            type_counts[t] += 1
            layer_counts[layer] += 1
            if t == "LINE":
                expand(layer, e.dxf.start.x, e.dxf.start.y)
                expand(layer, e.dxf.end.x, e.dxf.end.y)
            elif t in ("LWPOLYLINE", "POLYLINE"):
                try:
                    for p in e.get_points("xy"):
                        expand(layer, p[0], p[1])
                except Exception:
                    pass
            elif t in ("CIRCLE", "ARC"):
                c = e.dxf.center
                r = e.dxf.radius
                expand(layer, c.x - r, c.y - r)
                expand(layer, c.x + r, c.y + r)
            elif t == "TEXT":
                p = e.dxf.insert
                expand(layer, p.x, p.y)
                if e.dxf.text.strip():
                    texts.append((p.x, p.y, e.dxf.text.strip()[:60], layer))
            elif t == "MTEXT":
                p = e.dxf.insert
                expand(layer, p.x, p.y)
                s = e.plain_text().strip().replace("\n", " ")
                if s:
                    texts.append((p.x, p.y, s[:60], layer))
            elif t == "INSERT":
                p = e.dxf.insert
                expand(layer, p.x, p.y)
                name = e.dxf.name
                inserts[name] += 1
                if len(insert_positions[name]) < 20:
                    insert_positions[name].append((round(p.x, 1), round(p.y, 1)))
            elif t == "HATCH":
                # Only bounds; HATCH boundary extraction is intentionally omitted.
                pass
        except Exception:
            continue

    print("entity types:")
    for k, v in type_counts.most_common():
        print(f"  {k}: {v}")

    print("top layers:")
    for layer, count in layer_counts.most_common(60):
        b = layer_pts.get(layer)
        bb = "" if not b or b[0] > b[2] else f"  bbox=({b[0]:.0f},{b[1]:.0f})..({b[2]:.0f},{b[3]:.0f})"
        print(f"  {layer}: {count}{bb}")

    print("insert blocks:")
    for name, count in inserts.most_common(40):
        print(f"  {name}: {count}  at {insert_positions[name][:5]}")

    print("text clusters (20m grid, text positions in raw units):")
    grid = defaultdict(list)
    for x, y, t, layer in texts:
        grid[(int(x // 20000), int(y // 20000))].append((x, y, t, layer))
    for (i, j), items in sorted(
        grid.items(), key=lambda kv: (-len(kv[1]), -kv[0][1], kv[0][0])
    )[:40]:
        xs = [p[0] for p in items]
        ys = [p[1] for p in items]
        samples = " / ".join(p[2] for p in items[:8])
        print(
            f"  x={min(xs):.0f}..{max(xs):.0f} y={min(ys):.0f}..{max(ys):.0f} "
            f"n={len(items)}: {samples}"
        )

    out = {
        "header": {
            k: str(header.get(k))
            for k in ("$ACADVER", "$INSUNITS", "$MEASUREMENT", "$LTSCALE")
        },
        "layouts": [l.name for l in doc.layouts],
        "entityTypes": dict(type_counts),
        "layers": [
            {
                "name": layer,
                "count": count,
                "bbox": layer_pts.get(layer),
            }
            for layer, count in layer_counts.most_common()
        ],
        "inserts": [
            {"name": name, "count": count, "positions": insert_positions[name]}
            for name, count in inserts.most_common()
        ],
        "texts": [
            {"x": x, "y": y, "text": t, "layer": layer}
            for x, y, t, layer in texts
        ],
    }
    with open("cad/inspect.json", "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
    print(f"wrote cad/inspect.json ({len(texts)} texts)")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "cad/source.dxf")
