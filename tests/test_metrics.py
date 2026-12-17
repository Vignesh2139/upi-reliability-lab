"""Independent checks for unit conversions, matching and case-study numbers."""
import csv
import math
import sqlite3
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "analysis"))
from build import validate  # noqa: E402


class ReliabilityChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows, cls.flags = validate()
        cls.db = sqlite3.connect(":memory:")
        cls.db.row_factory = sqlite3.Row
        cls.db.execute("""CREATE TABLE observed(bank_id TEXT, bank TEXT, month TEXT,
          volume INTEGER, approved_pct REAL, business_decline_pct REAL,
          technical_decline_pct REAL, volume_rank INTEGER)""")
        cls.db.executemany("INSERT INTO observed VALUES (?,?,?,?,?,?,?,?)", cls.rows)
        cls.db.executescript((ROOT / "analysis/metrics.sql").read_text())

    def test_source_shape_and_rounding(self):
        self.assertEqual((len(self.rows), len(self.flags)), (1150, 0))
        self.assertEqual(len(set(row[0] for row in self.rows)), 50)
        self.assertEqual(len(set(row[2] for row in self.rows)), 24)

    def test_august_source_crosscheck(self):
        fields = {r[0]:r[3:7] for r in self.rows if r[2] == "2025-08"}
        self.assertEqual(fields["state-bank-of-india"], [5_368_740_000,93.66,5.92,.42])
        self.assertEqual(fields["hdfc-bank"], [1_581_090_000,95.37,4.63,.01])
        self.assertEqual(fields["bank-of-india"], [605_100_000,88.96,6.72,4.32])

    def test_snapshot_rates_and_distinct_priority(self):
        nov = [r for r in self.rows if r[2] == "2026-11"]
        self.assertEqual(len(nov), 50)
        self.assertEqual(sum(r[3] for r in nov),27_106_937_970)
        expected = sum(r[3]*r[6] for r in nov) / sum(r[3] for r in nov)
        actual = self.db.execute("SELECT td_pct FROM month_extract WHERE month='2026-11'").fetchone()[0]
        self.assertAlmostEqual(expected, actual, places=12)
        self.assertEqual(max(nov,key=lambda r:r[3]*r[6])[0],"state-bank-of-india")
        self.assertEqual(max(nov,key=lambda r:r[6])[0],"baroda-u-p-bank")

    def test_decomposition_identity_and_matching(self):
        cumulative = list(self.db.execute("SELECT * FROM month_decomposition"))
        self.assertEqual(len(cumulative),23)
        for r in cumulative:
            self.assertTrue(math.isclose(r["rate_effect_bp"]+r["mix_effect_bp"],
                100*(r["current_rate_pct"]-r["prior_rate_pct"]),abs_tol=1e-8))
        check = self.db.execute("SELECT * FROM month_decomposition WHERE month='2025-09'").fetchone()
        prev = {r[0] for r in self.rows if r[2]=="2025-08"}
        now = {r[0] for r in self.rows if r[2]=="2025-09"}
        self.assertEqual(check["matched_banks"],len(prev & now))

    def test_persistence_respects_missing_months(self):
        with (ROOT/"data/persistence_watch.csv").open(newline="") as f:
            w = next(r for r in csv.DictReader(f) if r["month"]=="2025-05" and
                     r["bank_id"]=="baroda-u-p-bank")
        actual = [r for r in self.rows if r[0]=="baroda-u-p-bank" and "2024-12" <= r[2] <= "2025-05"]
        self.assertEqual(int(w["observed_months"]), len(actual))
        self.assertEqual(int(w["at_or_above_half_pct"]), sum(r[6]>=0.50 for r in actual))


if __name__ == "__main__":
    unittest.main()
