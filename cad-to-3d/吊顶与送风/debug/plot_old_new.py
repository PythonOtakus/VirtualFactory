"""Compare old_t3 and new _t3 layout layer groups for Step 1."""
import json
import sys

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection

d = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "debug/cad_1F.json", encoding="utf-8"))
fig, ax = plt.subplots(figsize=(22, 18))

old = []
new = []
other = []
for name, v in d["layers"].items():
    if "old_t3$0$" in name:
        target = old
    elif "A-New area layout_t3$0$" in name:
        target = new
    else:
        target = other
    for s in v["s"]:
        target.append(((s[0], -s[1]), (s[2], -s[3])))

ax.add_collection(LineCollection(other, colors="#e8e8e8", linewidths=0.18))
ax.add_collection(LineCollection(old, colors="#ff7a00", linewidths=0.55, label=f"old_t3 ({len(old)})"))
ax.add_collection(LineCollection(new, colors="#1457ff", linewidths=0.55, label=f"new _t3 ({len(new)})"))

for row in d.get("texts", []):
    t = str(row.get("text", "")).strip()
    if t.startswith("GF-") or "SMD Clean" in t or "Steel Platform" in t:
        ax.text(row["x"], -row["z"], t[:28], fontsize=5, color="#111111")

ax.autoscale()
ax.set_aspect("equal")
ax.set_xlabel("X (m, east)")
ax.set_ylabel("CAD north / -Z (m)")
ax.set_title("Old layout (orange) vs new layout (blue)")
ax.legend(loc="upper right", fontsize=8)
fig.tight_layout()
fig.savefig("debug/old_vs_new.png", dpi=150)
print("wrote debug/old_vs_new.png")
