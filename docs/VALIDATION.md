# Validation

## Checks in V2

| Check | Evidence |
| --- | --- |
| JavaScript tests | 16 tests cover build freshness, dependencies, calculation units, weighted rates, missing months, threshold counts, input validation, import and export, scenario limits and direction colours. |
| Independent SQL | Previous private validation compared 24 monthly summaries, 23 adjacent-month decompositions and 1,150 watch records against the original SQL. |
| Historical render tests | Both historical file formats were evaluated through five views and 24 months in a simulated document (240 renders). |
| Browser review | Desktop Chromium, plus 320, 390 and 520 CSS-pixel wide layouts. Reviewed both themes, filtering, comparison, driver and scenario views, coverage and CSV download. V2 documentation screenshots were captured in Chrome on macOS. |

The historical comparisons establish agreement with the prior dataset and SQL formulas. They do not establish the accuracy of the publisher's underlying figures. The historical inputs are not distributed here.

## Reproduce using fictional data

```bash
python3 build.py
node --test test.cjs
python3 analysis/verify.py
```

The included verifier independently calculates the same monthly summaries, matched-month contributions and six-month watch observations for the synthetic data using Python's SQLite standard library.

## Known limitations

- Import validation and the file handler pass automated tests. A browser-level file picker could not be verified end-to-end in the development environment. The latest Chrome session confirmed the import dialog, but browser permissions prevented automated local-file selection.
- Phone widths were simulated. Physical iOS and Android testing, Safari and Firefox validation, screen-reader testing and print pagination are still pending.
- Historical rates were published at limited precision, and missing records or cohort changes can affect comparisons.
- A hypothetical reduction does not predict successful payments, people affected, recovered revenue or fault.
- The app is intended for offline aggregate analysis. It has no live status feed or verified real-world deployment history.
