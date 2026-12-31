"""Compare the browser model with independent SQLite queries using fictional data."""
import json
import math
from pathlib import Path
import sqlite3
import subprocess

ROOT = Path(__file__).resolve().parents[1]

# Read the model and export the synthetic records and browser-computed results.
# SQLite is independent of the JavaScript aggregation implementation.
JS_EXPORT = r"""
const fs = require('node:fs');
const vm = require('node:vm');
const model = fs.readFileSync('src/model.js', 'utf8');
const output = vm.runInNewContext(model + `
  (() => {
    const d = synthetic();
    return {
      rows: d.months.flatMap(t => d.all(t).map(r =>
        [r.id, r.name, iso(t), r.v, r.approved, r.business, r.rate])),
      results: d.months.map(t =>
        [iso(t), summary(d.all(t)), drivers(d,t),
         d.all(t).map(r => [r.id, watch(d,t,r.id,.5)])])
    };
  })()
`);
console.log(JSON.stringify(output));
"""
payload = json.loads(subprocess.check_output(["node", "-e", JS_EXPORT], cwd=ROOT, text=True))

def assert_close(sql_value, model_value, label):
    if not math.isclose(sql_value, model_value, rel_tol=1e-12, abs_tol=1e-8):
        raise AssertionError(f"{label}: SQL={sql_value}, JavaScript={model_value}")

def verify():
    months = pairs = watches = 0
    with sqlite3.connect(":memory:") as db:
        db.execute("""
            CREATE TABLE observed (
              bank_id TEXT, bank TEXT, month TEXT, volume INTEGER,
              approved_pct REAL, business_decline_pct REAL, technical_decline_pct REAL,
              PRIMARY KEY(bank_id, month)
            )
        """)
        db.executemany("INSERT INTO observed VALUES (?,?,?,?,?,?,?)", payload["rows"])
        db.executescript((ROOT / "analysis" / "metrics.sql").read_text(encoding="utf-8"))
        for month, summary, drivers, watch_rows in payload["results"]:
            sql = db.execute("SELECT * FROM month_extract WHERE month=?", (month,)).fetchone()
            for index, key in [(1, "n"), (2, "v"), (3, "count"), (5, "rate")]:
                assert_close(sql[index], summary[key], f"{month} {key}")
            months += 1
            if drivers:
                sql = db.execute("SELECT * FROM month_decomposition WHERE month=?", (month,)).fetchone()
                expected = [len(drivers["items"]), drivers["before"]["rate"],
                            drivers["after"]["rate"], drivers["within"], drivers["mix"]]
                for index, value in enumerate(expected, start=1):
                    assert_close(sql[index], value, f"{month} decomposition column {index}")
                assert_close(sql[4] + sql[5], drivers["delta"], f"{month} total effect")
                pairs += 1
            sql_watch = {
                row[1]: (row[2], row[3])
                for row in db.execute("SELECT * FROM recent_watch WHERE month=?", (month,))
            }
            for bank_id, result in watch_rows:
                if sql_watch[bank_id] != (result["total"], result["hit"]):
                    raise AssertionError(f"{month} {bank_id}: watch mismatch")
                watches += 1
    print(f"PASS: {months} monthly summaries, {pairs} matched-month changes, {watches} watch records (fictional data)")

if __name__ == "__main__":
    verify()
