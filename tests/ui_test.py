"""Playwright browser automation. Run with Python + Playwright installed.
Tests run against a temporary database and do not change the real library.
"""
import os, subprocess, tempfile, time, socket, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]

# ══════════ 01. Test server / isolated SQLite ══════════
with socket.socket() as s:
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
base = f"http://127.0.0.1:{port}"
with tempfile.TemporaryDirectory() as temp:
    env = {**os.environ, "PORT": str(port), "BOOKLY_HOST": "127.0.0.1",
           "BOOKLY_DB": str(Path(temp) / "test.sqlite")}
    proc = subprocess.Popen(["node", "backend/server.mjs"], cwd=ROOT, env=env)
    try:
        for _ in range(60):
            try:
                urllib.request.urlopen(base + "/api/health", timeout=1).close()
                break
            except Exception:
                time.sleep(0.2)
        else:
            raise RuntimeError("Bookly test server did not start.")
        with sync_playwright() as p:
            # Set BOOKLY_BROWSER_CHANNEL=chrome or msedge to use installed browser.
            options = {"headless": True}
            if os.getenv("BOOKLY_BROWSER_CHANNEL"):
                options["channel"] = os.environ["BOOKLY_BROWSER_CHANNEL"]
            if os.getenv("BOOKLY_BROWSER_EXECUTABLE"):
                options["executable_path"] = os.environ["BOOKLY_BROWSER_EXECUTABLE"]
            browser = p.chromium.launch(**options)
            page = browser.new_page(viewport={"width": 1440, "height": 960}, accept_downloads=True)
            errors = []
            page.on("pageerror", lambda err: errors.append(str(err)))
            page.goto(base)
            # ══════════ 02. Auth and sample data ══════════
            page.get_by_role("button", name="Create account", exact=True).click()
            page.get_by_label("Your name").fill("Browser tester")
            page.get_by_label("Email address").fill("browser@example.test")
            page.get_by_label("Password", exact=True).fill("BrowserTest123")
            page.get_by_role("button", name="Create account", exact=True).click()
            expect(page.get_by_role("heading", name="Hello, Browser!")).to_be_visible()
            page.get_by_role("button", name="Load demo data").click()
            expect(page.get_by_text("Sample data loaded.")).to_be_visible()
            # ══════════ 03. Library and input validation ══════════
            def nav(name):
                page.locator(".nav").get_by_role("button", name=name, exact=True).click()
                expect(page.get_by_role("heading", name=name, exact=True)).to_be_visible()
            nav("Library")
            page.get_by_label("Search library").fill("Atomic Habits")
            expect(page.locator(".book-card")).to_have_count(1)
            page.get_by_label("Search library").fill("")
            page.locator(".topbar").get_by_role("button", name="＋ Add book").click()
            page.get_by_label("Book title").fill("Browser Test Book")
            page.get_by_label("Author", exact=True).fill("QA Reader")
            page.get_by_label("Total pages").fill("120")
            page.get_by_label("Current page").fill("130")
            page.locator("dialog").get_by_role("button", name="Add book", exact=True).click()
            expect(page.locator("dialog .error")).to_contain_text("Current page")
            page.get_by_label("Current page").fill("0")
            page.locator("dialog").get_by_role("button", name="Add book", exact=True).click()
            expect(page.locator("dialog")).not_to_be_visible()
            expect(page.locator(".book-card").filter(has_text="Browser Test Book")).to_be_visible()
            # ══════════ 04. Reading, journal, calendar ══════════
            nav("Reading")
            page.get_by_role("button", name="Log manually").click()
            page.locator("dialog").get_by_label("Book", exact=True).select_option(label="Browser Test Book")
            page.get_by_label("Minutes", exact=True).fill("25")
            page.get_by_label("Current page").fill("30")
            page.locator("dialog").get_by_role("button", name="Save session").click()
            expect(page.locator("dialog")).not_to_be_visible()
            expect(page.get_by_text("Browser Test Book", exact=True).last).to_be_visible()
            nav("Journal")
            page.get_by_role("button", name="＋ New entry").click()
            page.get_by_label("Title", exact=True).fill("Test reflection")
            page.get_by_label("Your words").fill("Reading is peaceful.")
            page.locator("dialog").get_by_role("button", name="Save", exact=True).click()
            expect(page.get_by_text("Test reflection")).to_be_visible()
            nav("Calendar")
            expect(page.locator(".calendar")).to_be_visible()
            # ══════════ 05. Study, goals, reports, theme ══════════
            nav("Study")
            page.get_by_role("button", name="＋ Task").click()
            page.get_by_label("Task title").fill("Revise QA")
            page.locator("dialog").get_by_label("Subject", exact=True).fill("Testing")
            page.locator("dialog").get_by_role("button", name="Save", exact=True).click()
            expect(page.get_by_text("Revise QA")).to_be_visible()
            nav("Goals")
            page.get_by_role("button", name="＋ Challenge").click()
            page.get_by_label("Challenge name").fill("January challenge")
            page.locator("dialog").get_by_role("button", name="Save", exact=True).click()
            expect(page.get_by_text("January challenge")).to_be_visible()
            nav("Analytics")
            with page.expect_download() as downloaded:
                page.locator(".report-card").filter(has_text="Book collection").get_by_role("button", name="CSV").click()
            assert downloaded.value.suggested_filename.endswith(".csv")
            nav("Settings")
            page.get_by_role("button", name="Sage", exact=True).click()
            expect(page.locator("html")).to_have_attribute("data-theme", "sage")
            page.reload()
            expect(page.locator("html")).to_have_attribute("data-theme", "sage")
            # ══════════ 06. Mobile layout and navigation ══════════
            page.set_viewport_size({"width": 390, "height": 844})
            page.get_by_role("button", name="Open navigation").click()
            nav("Library")
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
            assert not errors, errors
            page.screenshot(path=str(ROOT / "docs" / "mobile_test.png"), full_page=True)
            print("PASS: auth, demo, book validation, reading, journal, calendar, study, goals, CSV, theme, mobile navigation.")
            browser.close()
    finally:
        proc.terminate()
        proc.wait(timeout=10)
