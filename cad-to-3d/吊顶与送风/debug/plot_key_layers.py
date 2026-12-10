"""Plot selected CAD layers over a light all-layer background for Step 1 role mapping."""
import json
import math
import sys

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection
from matplotlib.patches import Circle as MplCircle, Arc as MplArc

GROUPS = [
    ("WALL-50厚洁净壁板", "#1457ff", 1.2, "WALL-50 cleanroom panel"),
    ("A-New area layout_t3$0$01粗实线", "#ff7a00", 0.9, "01 thick solid"),
    ("A-New area layout_t3$0$A-METAL-S", "#00a651", 0.9, "A-METAL-S"),
    ("0@ACI7", "#b0b0b0", 0.25, "layer 0 ACI7"),
    ("0@ACI8", "#8a8a8a", 0.35, "layer 0 ACI8"),
    ("0@ACI2", "#d46b6b", 0.35, "layer 0 ACI2"),
    ("0@ACI5", "#6b8ed4", 0.35, "layer 0 ACI5"),
    ("DUCT-送风管", "#d100d1", 0.65, "supply duct"),
    ("DUCT-送风中心线", "#ff66cc", 0.35, "duct center"),
    ("DUCT-送风阀门", "#ff1493", 0.5, "duct valve"),
    ("-吊顶", "#00c8c8", 0.6, "ceiling"),
]


def main(path, out):
    d = json.load(open(path, encoding="utf-8"))
    layers = d["layers"]
    fig, ax = plt.subplots(figsize=(22, 18))
    allseg = []
    for v in layers.values():
        for s in v["s"]:
            allseg.append(((s[0], -s[1]), (s[2], -s[3])))
    ax.add_collection(LineCollection(allseg, colors="#e4e4e4", linewidths=0.18))
    for name, color, width, label in GROUPS:
        v = layers.get(name)
        if not v:
            continue
        segs = [((s[0], -s[1]), (s[2], -s[3])) for s in v["s"]]
        ax.add_collection(LineCollection(segs, colors=color, linewidths=width, label=f"{label} ({len(segs)})"))
    for row in d.get("arcs", []):
        try:
            x, z, r, a1, a2 = row["cx"], row["cz"], row["r"], row.get("a1", 0), row.get("a2", 360)
            if row.get("layer") == "WALL-50厚洁净壁板":
                ax.add_patch(MplArc((x, -z), 2 * r, 2 * r, theta1=a1, theta2=a2, color="#1457ff", lw=0.7))
        except Exception:
            pass
    for row in d.get("texts", []):
        t = str(row.get("text", "")).strip()
        if not t:
            continue
        if any(k in t for k in ("GF-", "A-1F", "A-2F", "B-1F", "SMD", "Room", "Area", "Office", "Locker")):
            ax.text(row["x"], -row["z"], t[:36], fontsize=5.5, color="#222222")
    ax.autoscale()
    ax.set_aspect("equal")
    ax.set_xlabel("X (m, east)")
    ax.set_ylabel("CAD north / -Z (m)")
    ax.set_title("Selected layers — cleanroom plan role check")
    ax.legend(loc="upper right", fontsize=8, framealpha=0.9)
    fig.tight_layout()
    fig.savefig(out, dpi=160)
    print(f"wrote {out}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "debug/cad_1F.json", sys.argv[2] if len(sys.argv) > 2 else "debug/overview_key.png")
