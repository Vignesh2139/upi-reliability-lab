# UPI Reliability Lab

Version 1 is an archived development stage. Historical data, generated dashboards, screenshots and measured results have been removed pending redistribution-rights verification. For the usable offline application, see V2 on the default branch.

An India payments operations case study. A high percentage of technical failures and a high number of affected payments can point to very different banks. The dashboard answers: **which bank-month should a payments team investigate first, and why?**

## Workflow

1. Choose a reporting month and a minimum number of attempts.
2. Compare rate-based and impact-based queues.
3. Investigate differences over time and model a relative reduction.

## Findings

A basis point (bp) equals 0.01 percentage points.

Historical quantitative findings removed pending redistribution-rights verification.

## Data and limitations

- **Historical source:** NPCI UPI ecosystem statistics, compiled by Payments Report. The underlying statistics are not redistributed here.
- **Focus is outgoing bank performance.** App, beneficiary, payer PSP and payee PSP figures are different views and may refer to the same transactions; they are not added to the remitter figures. The extract cannot say that a specific customer, app or merchant will see a certain failure rate.
- **Technical vs. business declines:** NPCI technical declines include system and network problems at banks or NPCI; the aggregates do not establish which party caused a failure. Other declines may reflect factors such as insufficient funds or limits. Do not read either as fraud, final customer loss, or pending cash refunds.
- **Estimated counts, not exact event counts.** Rates are published to limited precision. A displayed 0.00% does not prove zero failures. For a two-decimal rounded rate, a 0.005 percentage-point change at 1B attempts moves the estimate by 50,000, so nearby values should not be overinterpreted. Missing observations are not imputed.
- **Watch rule:** ≥0.50% in up to six observed months, including the selected month. This is a triage threshold, not an industry or regulator threshold. Counts always show the observed denominator. The presentation is historical, not a live outage, consumer bank recommendation or financial advice.

## Reproduce

The historical source snapshot is not included. Use the current offline dashboard with the synthetic demo or data you have permission to process. The historical analytical source is retained to document development.

### Calculation notes

Estimated technical failures sum the individual banks’ `attempts × technical decline % / 100`. The aggregate technical rate is `sum of estimated failures ÷ sum of attempts × 100`, not an average of bank rates. A trend view shows all observed banks each month; the change breakdown matches banks present at both ends, regardless of the visual volume filter.

For a given bank, let `s` be its share of attempts among the matched cohort and `r` its reported rate in percentage points. The within-bank contribution is `average(s_old,s_new) × (r_new − r_old)`; the mix contribution is `average(r_old,r_new) × (s_new − s_old)`. Sum over matched banks and multiply by 100 for basis points. Their sum is the aggregate change by construction.
