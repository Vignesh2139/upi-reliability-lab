# UPI Reliability Lab

An offline analytics dashboard for investigating UPI payment reliability. Explore bank-level technical declines, compare historical trends and model potential improvements using aggregate payment data.

[**Download dashboard (ZIP)**](https://github.com/Vignesh2139/upi-reliability-lab/raw/refs/heads/main/downloads/UPI-Reliability-Lab.zip) · [**Download HTML file**](UPI-Reliability-Lab.html) · [**Download source code**](https://github.com/Vignesh2139/upi-reliability-lab/archive/refs/heads/main.zip) · [Data policy](docs/DATA_POLICY.md)

![UPI Reliability Lab overview with fictional bank data, volume-weighted metrics, trends and investigation priorities](docs/images/overview.jpg)

*V2 dashboard. The example figures and bank labels are synthetic.*

## Why this project exists

UPI reliability is often discussed in terms of failure rates. For operational analysis, the number of attempted payments also matters. A bank with a low decline rate and a large volume may account for more technical declines than a smaller bank with a higher rate.

The lab brings those two perspectives together. It helps an analyst decide which observations deserve closer investigation, understand what changed across reporting months and explore the potential effect of a lower decline rate.

## Get started

1. Select **Download dashboard (ZIP)** above and extract the archive.
2. Double-click `UPI-Reliability-Lab.html` to open it in a modern browser. Chrome has been tested.
3. Explore the built-in demonstration or select **Import data** to load an aggregate CSV you are permitted to use.

The HTML file includes the application and sample data. There is no server to run, no sign-in, no package installation and no API key. Once downloaded, it works offline. GitHub previews the HTML as source code, so use the download icon on its file page if you choose to download the single file.

A small [fictional CSV example](examples/sample.csv) is available for import practice. The dashboard also produces a CSV template with a fictional example row from its Data page.

## What you can do

| View | What it helps you investigate |
| --- | --- |
| Overview | Weighted approval and technical decline rates, estimated counts, priority banks, recurring threshold crossings and a sortable triage queue |
| Banks | Differences between two banks by rate or estimated count, historical observations and the sensitivity of counts to rounded rates |
| Drivers | How changes in individual bank decline rates and the distribution of payment volume contribute to the month-to-month movement |
| Scenario | The estimated number of technical declines avoided at a chosen relative reduction, assuming unchanged attempts |
| Data | Monthly coverage, missing observations, validation flags and CSV templates |

Filter the eligible banks by monthly payment volume, switch between light and dark themes, export tables as CSV or use the browser's print dialog to save a report. When sharing an exported report, record the selected months, minimum-volume filter and whether the data is synthetic or imported.

### Bank comparison

![Bank comparison view showing two fictional banks and their monthly rate trends](docs/images/bank-comparison.jpg)

### Change analysis and scenarios

<table>
  <tr>
    <td width="50%"><img src="docs/images/change-drivers.jpg" alt="Change drivers showing matched-bank rate and payment-mix effects"></td>
    <td width="50%"><img src="docs/images/scenario.jpg" alt="Scenario planner modelling a relative decline-rate reduction"></td>
  </tr>
  <tr>
    <td><strong>Change drivers</strong><br>Separate the rate effect from the volume-mix effect.</td>
    <td><strong>Scenario planner</strong><br>Explore what-if reductions in technical declines.</td>
  </tr>
</table>

<details>
<summary>Mobile dashboard preview</summary>

<img src="docs/images/mobile-overview.jpg" alt="Dashboard overview at a 390-pixel mobile viewport" width="330">

</details>

## How it works

The application uses plain HTML, CSS and JavaScript. A small Python build script combines the source into a single portable HTML file. There are no runtime packages or external services.

```mermaid
flowchart TD
    A["Synthetic demo or local CSV / V1 HTML"] --> B["Validate and normalize records"]
    B --> C["Aggregate and compare bank-months"]
    C --> D["Interactive dashboard"]
    D --> E["Local CSV or print / PDF"]
```

| Method | Calculation |
| --- | --- |
| Estimated technical declines | Attempts × technical decline percentage ÷ 100 |
| Weighted decline rate | Sum of estimated declines ÷ sum of attempts × 100 |
| Monthly change | Difference between rates in basis points (1 bp = 0.01 percentage points) |
| Change decomposition | Compare banks eligible in both adjacent months. Sum average volume share × rate change and average rate × share change. |
| Persistence | Number of observed months at or above a selected threshold in the preceding six-calendar-month window |
| Scenario | Baseline estimated declines × relative reduction percentage ÷ 100 |

Missing bank-months are kept distinct from observations with a reported zero rate. Counts derived from rounded percentages are estimates. The decomposition reconciles to the matched rate change, but it does not establish causality.

## Who can use it

- **Students and educators** can explore weighted averages, missing data, analytical decomposition and scenario modelling with a reproducible sample.
- **Data and business analysts** can practise testing hypotheses, comparing rates with volume and producing a prioritised investigation queue.
- **Payments researchers and developers** can reuse the calculation model, validate their own permitted aggregate data and contribute new analytical methods.

The software helps with retrospective analysis. It cannot monitor live outages, forecast customer-level payment outcomes or identify which system caused a decline.

## Data responsibility

The default demo is generated from fictional bank-month records, with 50 bank labels over 24 calendar months. No real bank or transaction is represented. The application reads compatible files locally and keeps imported records in memory. Refreshing the page returns to the demo.

Earlier development used UPI remitter performance statistics published by NPCI and compiled by Payments Report. Permissions for redistribution of the underlying NPCI statistics have not been resolved, so V2 excludes the historical dataset, derived historical tables and screenshots of real bank records. Existing users can privately import local V1 files they are permitted to process.

| Capability | V2 status |
| --- | --- |
| Synthetic sample and local import | Available |
| Public redistribution of historical bank data | Excluded pending rights review |
| Automated scraping and live feeds | Not included. Requires suitable access rights, reliable sources and validation. |
| Official UPI or bank branding | Excluded. The interface uses an independent visual identity. |
| Cloud storage, accounts or user tracking | Not needed for the offline workflow |

See [Data policy](docs/DATA_POLICY.md) for input format, attribution, privacy and redistribution boundaries.

## Build and verify

For developers, Python 3.9+ and Node.js 20+ are used only to rebuild and test. The end-user HTML file has no installation requirements.

```bash
python3 build.py
node --test test.cjs
python3 analysis/verify.py
```

| Verification | Result |
| --- | --- |
| Automated JavaScript tests | 16 passed |
| Historical validation during development | 24 monthly summaries, 23 matched-month decompositions and 1,150 watch records checked against independent SQL |
| Simulated historical view rendering | 240 renders across 2 import formats, 24 months and 5 dashboard views |
| Browser layout review | Desktop Chromium plus 320, 390 and 520-pixel mobile-width simulations |

The included SQL check uses only the synthetic demo, so it can be reproduced without historical data. Broader device and browser testing remains a useful contribution. See [Validation notes](docs/VALIDATION.md) for details and limitations.

### Repository structure

```text
UPI-Reliability-Lab.html       Standalone application
src/                           Editable UI, interaction and analytics source
analysis/                      Independent SQLite analytics and verifier
examples/sample.csv            Fictional import example
docs/                          Data policy, validation notes and screenshots
build.py                       Self-contained HTML build
test.cjs                       Dependency-free automated tests
downloads/                     Ready-to-use offline dashboard archive
```

## Roadmap

- Expand synthetic fixtures for unusual coverage gaps, rate precision and changing reporting cohorts.
- Improve keyboard and screen-reader accessibility, and test Safari and mobile browsers.
- Add optional exportable analysis summaries and clearer data-quality diagnostics.
- Support reproducible data adapters if the source terms permit access and redistribution.
- Document validated real-world workflows and incorporate genuine user feedback.

## Contributing

Feedback on the user experience, accessibility, analytical methods and edge cases is welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for a local development workflow and data-handling expectations.

## Licence and disclaimer

The original V2 software and accompanying project documentation are available under the [MIT licence](LICENSE). The licence does not grant rights to third-party datasets, trademarks or previously committed historical material.

UPI Reliability Lab is an independent educational and analytical project maintained by Vignesh S. It is unaffiliated with NPCI, RBI or any bank. It is not a payment service, live status monitor or a recommendation to use a particular bank.
