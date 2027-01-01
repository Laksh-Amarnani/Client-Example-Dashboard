"""Totals train.csv with the standard library only, sharing no code with the app."""
import csv
import json
from collections import defaultdict
from pathlib import Path

root = Path(__file__).resolve().parent.parent
with open(root / "train.csv", encoding="utf-8", newline="") as file:
    rows = list(csv.DictReader(file))

by_category, by_region = defaultdict(float), defaultdict(float)
for row in rows:
    by_category[row["Category"]] += float(row["Sales"])
    by_region[row["Region"]] += float(row["Sales"])

result = {
    "rows": len(rows),
    "totalSales": round(sum(float(row["Sales"]) for row in rows), 4),
    "orders": len({row["Order ID"] for row in rows}),
    "byCategory": {k: round(v, 4) for k, v in sorted(by_category.items())},
    "byRegion": {k: round(v, 4) for k, v in sorted(by_region.items())},
}
(root / "tests/fixtures/expected-totals.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
print(json.dumps(result, indent=2))
