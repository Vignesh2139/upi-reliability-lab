# UPI Reliability Lab

Version 1 is a historical, offline release. It has no hosted dashboard or video.
![Offline dashboard preview](Dashboard-Preview.png)

An India payments operations case study. A high percentage of technical failures and a high number of affected payments can point to very different banks. The dashboard answers: **which bank-month should a payments team investigate first, and why?**

## Open on a Mac or PC

On GitHub, choose **Code → Download ZIP**, unzip the folder, and double-click **OPEN_DASHBOARD.html**. It works offline in a modern browser; no account, data connection or installation is needed for viewing. Use **Download filtered CSV** to take the current triage queue into Excel or a BI tool.

1. Choose a reporting month and, if needed, a minimum number of attempts.
2. Compare the high-impact and high-rate cards. Sort or search the full queue, and select a bank to see its trend.
3. Check whether the month-to-month change came from bank-level rates or shifting payment volume. Try a relative reduction in the scenario tool.

## Findings

| November 2026, observed cohort | What it suggests |
| --- | --- |
| 50 reported banks, 27.11B attempted payments, 0.2702% volume-weighted technical failure rate | The extract accounts for an estimated 73.23M technical declines. These are **attempts** in the extract, not national successful payments or unique people. |
| State Bank of India: 0.27%, about 18.73M technical declines | Highest estimated technical impact in the cohort; investigate where the scale of failures merits attention. |
| Baroda U.P. Bank: 2.52%, about 3.12M technical declines | Highest reported technical failure rate despite a smaller volume. Rate-based and count-based queues serve different purposes. |
| October → November, same 50 banks: 0.4605% → 0.2702% | A decrease of about 19.04 basis points. Within-bank rate changes account for about −19.03 bp and payment mix about −0.01 bp. This is an accounting breakdown, not a causal conclusion. |

For example, SBI’s estimated technical declines are 6,938,035,132 attempts × 0.27% ≈ 18.73M. A hypothetical **25% relative** reduction in that rate at the same volume corresponds to about 4.68M fewer technical declines. It does not predict recoverable sales or assume every such attempt would be completed.

## Data and limitations

- **1,150 bank-month observations** covering December 2024–November 2026. The cohort is the 50 remitter banks in the November 2026 table, traced backwards where observed. Monthly coverage ranges from 45 to 50. The latest 50 are a *fixed cohort*, not a claim that these were the exact same top 50 in every month. Rankings exclude banks outside that cohort.
- **Original publisher:** [NPCI’s UPI ecosystem statistics](https://www.npci.org.in/what-we-do/upi/upi-ecosystem-statistics), specifically the top member remitter performance tables. **Archive used:** [Payments Report](https://payments.report/upi/banks), including its bank-level series and monthly index, retrieved at the December 15, 2026 publication snapshot. The archive’s [download page](https://payments.report/data) allows reuse with attribution; it lists [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Per-bank archive data URLs are included in the source CSV. Credit to NPCI and Payments Report; the dashboard, cohort, calculations and interpretations are independent additions.
- **Source cross-check:** NPCI’s August 2025 page reports SBI (5,368.74M, 0.42% tech), HDFC (1,581.09M, 0.01% tech), and Bank of India (605.10M, 4.32% tech); the archive matches those rows, including approved and business-decline rates. All 50 November rows also matched the archive’s November index on volume, approval, business decline, technical decline and volume rank. Historical rows were not all checked individually against NPCI.
- **Focus is outgoing bank performance.** App, beneficiary, payer PSP and payee PSP figures are different views and may refer to the same transactions; they are not added to the remitter figures. The extract cannot say that a specific customer, app or merchant will see a certain failure rate.
- **Technical vs. business declines:** NPCI technical declines include system and network problems at banks or NPCI; the aggregates do not establish which party caused a failure. Other declines may reflect factors such as insufficient funds or limits. Do not read either as fraud, final customer loss, or pending cash refunds.
- **Estimated counts, not exact event counts.** Rates are published to limited precision. A displayed 0.00% does not prove zero failures. For a two-decimal rounded rate, a 0.005 percentage-point change at 1B attempts moves the estimate by 50,000, so nearby values should not be overinterpreted. Missing observations are not imputed.
- **Watch rule:** ≥0.50% in up to six observed months, including the selected month. This is a triage threshold, not an industry or regulator threshold. Counts always show the observed denominator. The presentation is historical, not a live outage, consumer bank recommendation or financial advice.

## Reproduce

The included CSV is the frozen source snapshot. The offline app uses HTML, CSS and JavaScript. Python's standard-library SQLite builds all derived tables; no external runtime packages are required for the build. Use Python 3.10 or later.

```sh
python3 analysis/build.py
python3 -m unittest discover -s tests -p 'test_metrics.py'
```

| File | Purpose |
| --- | --- |
| `data/npci_remitter_snapshot.csv` | Bank and month; attempted payments as counts; approved, business and technical declines as percentage points; source rank and URL. |
| `analysis/metrics.sql` | Weighted rates, adjacent-month matched cohort, decomposition and persistence. |
| `data/monthly_coverage.csv` | Cohort coverage, weighted rate and estimated counts by month. |
| `data/matched_decomposition.csv` | Paired bank count, available paired volumes, matched rates and rate/mix contributions. |
| `data/persistence_watch.csv` | Observations and threshold crossings in each bank's six-month watch window. |
| `analysis/capture.py` | Documents construction from the archive. Rebuilds use the frozen CSV; live endpoints may change. |
| `app/` | Editable dashboard sources, built with no CDN or runtime network requests. |
| `tests/` | Standalone SQL/metric tests and an optional real-browser end-to-end suite. |

### Calculation notes

Estimated technical failures sum the individual banks’ `attempts × technical decline % / 100`. The aggregate technical rate is `sum of estimated failures ÷ sum of attempts × 100`, not an average of bank rates. A trend view shows all observed banks each month; the change breakdown matches banks present at both ends, regardless of the visual volume filter.

For a given bank, let `s` be its share of attempts among the matched cohort and `r` its reported rate in percentage points. The within-bank contribution is `average(s_old,s_new) × (r_new − r_old)`; the mix contribution is `average(r_old,r_new) × (s_new − s_old)`. Sum over matched banks and multiply by 100 for basis points. Their sum is the aggregate change by construction.
