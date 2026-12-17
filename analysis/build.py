"""Validate source rows, export SQL results, and build a single offline dashboard."""
import csv
import json
import math
import re
import sqlite3
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data" / "npci_remitter_snapshot.csv"
KEYS = ["bank_id", "bank", "month", "volume", "approved_pct", "business_decline_pct",
        "technical_decline_pct", "volume_rank"]


def validate():
    rows, seen, rounded = [], set(), []
    with SOURCE.open(encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            bank, month = row["bank_id"], row["month"]
            key = bank, month
            assert re.fullmatch(r"[a-z0-9-]+", bank) and row["bank"].strip()
            assert re.fullmatch(r"20\d\d-(0[1-9]|1[0-2])", month)
            assert key not in seen, f"Duplicate {key}"
            seen.add(key)
            assert float(row["volume"]).is_integer() and float(row["volume"]) > 0, key
            row["volume"] = int(float(row["volume"]))
            for field in KEYS[4:7]:
                row[field] = float(row[field])
                assert 0 <= row[field] <= 100 and math.isfinite(row[field]), (key, field)
            row["volume_rank"] = int(row["volume_rank"])
            assert 1 <= row["volume_rank"] <= 50, key
            rate_total = sum(row[field] for field in KEYS[4:7])
            if abs(rate_total - 100) > .021:
                rounded.append([bank, month, round(rate_total, 2)])
            rows.append([row[field] for field in KEYS])
    return rows, rounded


def records(db, query):
    return [dict(row) for row in db.execute(query)]


def build():
    rows, rate_mismatches = validate()
    by_month = Counter(r[2] for r in rows)
    assert len(by_month) == 24 and by_month["2026-11"] == 50
    assert len({r[0] for r in rows}) == 50
    with sqlite3.connect(":memory:") as db:
        db.row_factory = sqlite3.Row
        db.execute("""CREATE TABLE observed (bank_id TEXT, bank TEXT, month TEXT, volume INTEGER,
                    approved_pct REAL, business_decline_pct REAL, technical_decline_pct REAL,
                    volume_rank INTEGER, PRIMARY KEY (bank_id, month))""")
        db.executemany("INSERT INTO observed VALUES (?, ?, ?, ?, ?, ?, ?, ?)", rows)
        db.executescript((ROOT / "analysis" / "metrics.sql").read_text())
        monthly = records(db, "SELECT * FROM month_extract ORDER BY month")
        effects = records(db, "SELECT * FROM month_decomposition ORDER BY month")
        watch = records(db, "SELECT * FROM recent_watch ORDER BY month, bank_id")
        assert len(effects) == len(by_month) - 1
        for r in effects:
            assert math.isclose(100*(r["current_rate_pct"]-r["prior_rate_pct"]),
                                r["rate_effect_bp"]+r["mix_effect_bp"], abs_tol=1e-8)
        for name, table in (("monthly_coverage", monthly), ("matched_decomposition", effects),
                            ("persistence_watch", watch)):
            with (ROOT / "data" / f"{name}.csv").open("w", newline="", encoding="utf-8") as f:
                out = csv.DictWriter(f, fieldnames=table[0].keys())
                out.writeheader()
                out.writerows(table)
    payload = {"rows": rows, "months": monthly, "effects": effects,
               "watch": watch, "qa": rate_mismatches}
    data = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    html = (ROOT / "app" / "index.html").read_text()
    for token, path in (("CSS", "style.css"), ("JS", "dashboard.js")):
        html = html.replace(f"__{token}__", (ROOT / "app" / path).read_text())
    (ROOT / "OPEN_DASHBOARD.html").write_text(html.replace("__DATA__", data))
    print(f"Built {len(rows)} bank-month observations across {len(by_month)} months; {len(rate_mismatches)} source rate-sum flags.")
    print(monthly[-1])
    print(effects[-1])
    print(rate_mismatches[:20])


if __name__ == "__main__":
    build()
