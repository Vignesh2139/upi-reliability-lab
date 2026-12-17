"""Capture reproducible, attributed NPCI remitter series from Payments Report."""
import argparse
import csv
import json
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://payments.report"
QUERY = "?v=20261215-ef07749e"
END = "2026-11"
START = "2024-12"
FIELDS = ["bank_id", "bank", "month", "volume", "approved_pct",
          "business_decline_pct", "technical_decline_pct", "volume_rank", "source_url"]


def fetch(path, cached):
    if cached:
        return json.loads(cached.read_text())
    with urlopen(BASE + path + QUERY, timeout=40) as response:
        return json.load(response)


def capture(cache=None):
    # Hold the cohort definition fixed based on the snapshot's final month.
    index_path = "/data/upi/banks.json"
    data = fetch(index_path, cache / "index.json" if cache else None)
    if data["months"]["remitter"] != END:
        raise ValueError("The index month changed. Use the included CSV to rebuild the frozen snapshot.")
    rows = []
    latest = {bank["slug"]: bank for bank in data["remitter"]}
    for bank_id, bank in sorted(latest.items()):
        path = f"/data/banks/{bank_id}.json"
        profile = fetch(path, cache / f"{bank_id}.json" if cache else None)
        series = profile["series"]["upi_rem"]
        series_rows = [dict(zip(series["cols"], row, strict=True)) for row in series["rows"]]
        selected = [row for row in series_rows if START <= row["ym"] <= END]
        final = next(r for r in selected if r["ym"] == END)
        for key in ("vol", "appr", "td", "bd", "rank"):
            if final[key] != bank[key]:
                raise ValueError(f"Latest-month profile/index mismatch for {bank_id}: {key}")
        rows.extend([bank_id, bank["name"], row["ym"], row["vol"], row["appr"],
                     row["bd"], row["td"], row["rank"], BASE + path] for row in selected)
    with (ROOT / "data" / "npci_remitter_snapshot.csv").open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(FIELDS)
        writer.writerows(rows)
    print(f"Captured {len(rows):,} observations from {len(latest)} profiles")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path, help="Optional frozen index.json and bank profile files")
    capture(parser.parse_args().cache)
