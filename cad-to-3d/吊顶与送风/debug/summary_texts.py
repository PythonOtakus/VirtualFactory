import json
import re
from collections import Counter

d = json.load(open("debug/cad_1F.json", encoding="utf-8"))

print("ROOM / AREA TEXT LABELS")
seen = set()
rows = []
for t in d.get("texts", []):
    s = str(t.get("text", "")).strip().replace("\n", " ")
    if not s or s in seen:
        continue
    if re.search(
        r"GF-|SMD|Main|MM-|Room|Area|Office|Locker|X-Ray|Meeting|Server|IQC|OQC|PQC|WIP|MRO|Battery|Lounge|Packing|Kitting|Clean|Air Curtain|Platform|Storage|Toilet|Rest|Lobby|Corridor|Hall|Warehouse|Inspection|Repair",
        s,
        re.I,
    ):
        seen.add(s)
        rows.append((t.get("x"), t.get("z"), s))
for x, z, s in sorted(rows, key=lambda r: (-round(r[1], 1), r[0])):
    print(f"{x:7.1f} {z:7.1f}  {s}")
print("count", len(rows))

print("\nARCS BY LAYER")
for k, v in Counter(a.get("layer") for a in d.get("arcs", [])).most_common(30):
    print(f"  {k}: {v}")

print("\nCIRCLES BY LAYER")
for k, v in Counter(a.get("layer") for a in d.get("circles", [])).most_common(30):
    print(f"  {k}: {v}")

print("\nINSERTS BY NAME")
for k, v in Counter(a.get("name") for a in d.get("inserts", [])).most_common(30):
    print(f"  {k}: {v}")
