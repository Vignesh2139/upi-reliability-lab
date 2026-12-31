# Data, privacy and reuse

## Built-in sample

V2 uses independently generated fictional data. The labels Bank 01 through Bank 50 do not identify any actual payment institution. The CSV in `examples/` is also fictional. All public screenshots and included tests use fictional inputs.

## Historical data

Earlier development used the NPCI UPI ecosystem remitter statistics, compiled by Payments Report. Relevant source references:

- [NPCI ecosystem statistics](https://www.npci.org.in/what-we-do/upi/upi-ecosystem-statistics)
- [Payments Report downloads and attribution](https://payments.report/data)
- [Payments Report terms and licence](https://payments.report/legal)
- [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

Payments Report licenses its compilation under CC BY 4.0. Its terms separately explain that it cannot grant rights to NPCI's underlying statistics. V2 removes the V1 snapshots, derived historical tables and historical screenshot from the current release. Git history has been preserved, so older revisions may still contain earlier material. The software licence is not a redistribution grant for that material. Do not redistribute it without resolving the applicable rights.

When analysing a permitted local V1 snapshot, attribute the source as NPCI, compiled by Payments Report (payments.report), compilation CC BY 4.0, and identify the dashboard's independent calculations. Verify the publisher's figures and reporting period before using results.

## Local input format

Select Import data or drop a local file onto the dashboard. Use one outgoing remitter-bank observation per bank and calendar month. V1's existing `OPEN_DASHBOARD.html` or `npci_remitter_snapshot.csv` can be imported if you have a permitted copy. No V1 scripts are executed.

| CSV field | Expected value |
| --- | --- |
| bank_id | Stable identifier, letters or numbers with optional dots, underscores and hyphens |
| bank | Consistent bank label |
| month | YYYY-MM |
| volume | Positive whole number of attempted payments |
| approved_pct | Approval rate in percentage points |
| business_decline_pct | Business decline rate in percentage points |
| technical_decline_pct | Technical decline rate in percentage points |

For example, use 0.27 to represent 0.27%. Leave absent bank-month rows out. Rates should total 100 within the rounding tolerance. The app flags deviations over 0.02 percentage points and rejects deviations over 0.05. Limits are 5 MB, 30,000 records, 500 banks and 120 calendar months.

The importer validates structure and numeric consistency. It does not authenticate publishers or verify whether the file is lawful to process.

## Privacy and publication

All imported data is processed in browser memory. No accounts, database, analytics, tracking, external requests or persistent storage are used by the dashboard. The file and exported reports stay on your device unless you choose to share them. Reload the page to clear the import. A downloaded report is a separate file and is not removed by restarting the browser.

Use aggregate data only. Do not include UPI IDs, transaction identifiers, names of customers, phone numbers, account numbers or other personal data. When contributing, use fictional examples. Check your rights before publishing any imported records, derived reports or screenshots.

The dashboard uses original graphics and system fonts. It is independent of NPCI, RBI and the institutions named in input files. No formal legal opinion or trademark clearance is claimed.
