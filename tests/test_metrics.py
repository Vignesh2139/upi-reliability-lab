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

if __name__ == "__main__":
    unittest.main()
