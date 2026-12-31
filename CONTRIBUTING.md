# Contributing

Contributions are welcome, especially improvements to accessibility, calculation accuracy, validation, documentation and browser compatibility.

## Before opening a change

1. Check existing issues for related feedback.
2. For a bug, describe what you expected, what happened, your browser and a minimal fictional input that reproduces it.
3. For a larger feature, open an issue describing the use case and proposed approach.

## Local development

Fork and clone the repository, create a branch and edit the files under `src/`. Run Python 3.9+ and Node.js 20+:

```bash
python3 build.py
node --test test.cjs
python3 analysis/verify.py
```

Open `UPI-Reliability-Lab.html` locally to check the UI. Verify normal and empty states, mobile layout and any changed export or import behaviour. Rebuild the standalone HTML when source files change. Include automated tests for new calculations or edge cases.

## Data and dependencies

- Use clearly labelled fictional fixtures in issues, screenshots and pull requests.
- Keep real historical exports, personal data, secrets and credentials out of Git.
- Preserve offline operation. New packages or network services require a clear reason and a rights and privacy review.
- Preserve source attribution and distinguish measured observations from estimates or scenario outputs.

The current V2 original software uses the MIT licence. Contributions should be material you have permission to submit under that licence.

Open a focused pull request with a clear description and test results. Respect other contributors and keep discussion constructive.
