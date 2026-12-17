"""Exercise the shipped offline HTML in Chrome. Requires Python Playwright."""
import csv
import os
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
ROWS = list(csv.DictReader((ROOT / "data/npci_remitter_snapshot.csv").open(newline="")))


def check():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM"),
                                              args=["--no-sandbox"])
        context = browser.new_context(viewport={"width": 1360, "height": 1010}, offline=True)
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto((ROOT / "OPEN_DASHBOARD.html").as_uri())
        expect(page.locator("#scope-status")).to_contain_text("Nov 2026 · 50 of 50")
        expect(page.locator("#metrics")).to_contain_text("27.11B")
        expect(page.locator("#metrics")).to_contain_text("0.27%")
        expect(page.locator("#story")).to_contain_text("State Bank of India")
        expect(page.locator("#story")).to_contain_text("Baroda U.P. Bank")
        expect(page.locator("#drivers")).to_contain_text("−19.04 bp")
        expect(page.locator("#queue tr").first).to_contain_text("State Bank of India")
        expect(page.locator("#scenario-count")).to_have_text("≈ 46,83,174")
        if os.environ.get("PREVIEW"):
            page.screenshot(path=os.environ["PREVIEW"])

        page.locator("#sort").select_option("rate")
        expect(page.locator("#queue tr").first).to_contain_text("Baroda U.P. Bank")
        page.get_by_role("button",name="Show analysis for Baroda U.P. Bank").click()
        expect(page.locator("#bank")).to_have_value("baroda-u-p-bank")
        expect(page.locator("#chart-note")).to_contain_text("2.52%")
        page.locator("#reduction").fill("50")
        expect(page.locator("#scenario-rate")).to_contain_text("1.26% scenario")
        page.locator("#reduction").fill("0")
        expect(page.locator("#scenario-count")).to_have_text("≈ 0")
        page.locator("#min-volume").select_option("500000000")
        expect(page.locator("#queue")).not_to_contain_text("Baroda U.P. Bank")
        expect(page.locator("#scenario-bank")).to_contain_text("Baroda U.P. Bank")
        page.locator("#search").fill("not a bank")
        expect(page.locator("#queue")).to_contain_text("No matching banks")
        expect(page.locator("#export")).to_be_disabled()
        page.locator("#search").fill("State Bank")
        expect(page.locator("#queue tr")).to_have_count(1)
        with page.expect_download() as incoming:
            page.locator("#export").click()
        result = incoming.value
        assert result.suggested_filename == "upi-reliability-2026-11.csv"
        with open(result.path(),newline="") as f:
            items = list(csv.DictReader(f))
        assert len(items) == 1 and items[0]["attempts"] == "6938035132"

        early = "2024-12"
        latest_banks = {r["bank_id"] for r in ROWS if r["month"]=="2026-11"}
        earlier_banks = {r["bank_id"] for r in ROWS if r["month"]==early}
        page.locator("#month").select_option(early)
        page.locator("#bank").select_option(sorted(latest_banks-earlier_banks)[0])
        expect(page.locator("#driver-intro")).to_contain_text("No prior month")
        expect(page.locator("#chart-note")).to_contain_text("not reported")
        expect(page.locator("#scenario-count")).to_have_text("Not reported")
        page.locator("#min-volume").select_option("0")
        page.locator("#search").fill("")
        expect(page.locator("#scope-status")).to_contain_text("46 of 46")

        page.set_viewport_size({"width":390,"height":843})
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        assert page.locator(".scroll").first.evaluate("e => e.scrollWidth > e.clientWidth")
        assert not errors, errors
        browser.close()
    print("Offline Chromium check passed: default findings, sort, search, filters, bank selection, scenario, CSV, missing data, mobile.")


if __name__ == "__main__":
    check()
