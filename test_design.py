#!/usr/bin/env python3
"""Visual upgrade regression: all modes at 390x844, no console errors."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent
SHOTS = ROOT / "shots" / "design"
SHOTS.mkdir(parents=True, exist_ok=True)
URL = "http://127.0.0.1:8768/"
VIEW = dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)

SEVERE = []

def attach(page, bucket):
    page.on("pageerror", lambda e: bucket.append(f"pageerror: {e}"))
    page.on("console", lambda m: bucket.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
    def on_fail(res):
        if res.status >= 400 and "/favicon" not in res.url:
            bucket.append(f"http {res.status}: {res.url}")
    page.on("response", on_fail)

def go_home(page):
    if page.locator("button.icon-btn[aria-label=חזרה]").count():
        # keep clicking back until home
        for _ in range(6):
            btn = page.locator("button.icon-btn[aria-label=חזרה]")
            if not btn.count():
                break
            btn.first.click()
            page.wait_for_timeout(250)
    if page.locator("h1", has_text="אוצר המילים של אבנר").count() == 0:
        page.goto(URL, wait_until="networkidle")
        page.wait_for_timeout(300)

def main():
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, channel="chrome")
        ctx = browser.new_context(**VIEW)
        page = ctx.new_page()
        attach(page, errors)
        page.goto(URL, wait_until="networkidle", timeout=20000)
        page.wait_for_timeout(700)

        # HOME
        expect(page.locator("h1")).to_contain_text("אוצר המילים של אבנר")
        expect(page.locator(".otzari")).to_have_count(1)
        expect(page.locator(".mascot-name")).to_contain_text("אוצרי")
        expect(page.locator(".speech .guide-text")).to_contain_text("היי אבנר")
        for name in ["ללמוד", "חידון", "האזנה", "זיכרון", "איות", "מבחן"]:
            expect(page.get_by_role("button", name=name)).to_be_visible()
        expect(page.locator("button.blog-entry")).to_be_visible()
        # fonts loaded
        fonts = page.evaluate("""() => document.fonts.check("700 24px Rubik") && document.fonts.check("700 24px Fredoka")""")
        assert fonts, "Rubik/Fredoka not loaded"
        # cache bust
        hrefs = page.evaluate("""() => [...document.querySelectorAll('link,script')].map(e => e.href || e.src)""")
        assert any("app.css?v=5" in h for h in hrefs), hrefs
        assert any("mascot.js?v=5" in h for h in hrefs), hrefs
        page.screenshot(path=str(SHOTS / "after-home.png"), full_page=True)

        # FLASHCARD
        page.get_by_role("button", name="ללמוד").click()
        page.wait_for_timeout(500)
        expect(page.locator(".word-en")).to_be_visible()
        expect(page.locator(".guide-text")).to_be_visible()
        expect(page.locator(".flip-wrap")).to_be_visible()
        page.locator("#flashcard").click()
        page.wait_for_timeout(600)
        expect(page.locator(".flip-wrap")).to_have_class("flip-wrap flipped")
        expect(page.locator(".word-he")).to_be_visible()
        page.screenshot(path=str(SHOTS / "after-flashcard.png"), full_page=True)
        page.get_by_role("button", name="חזרה").click()
        page.wait_for_timeout(350)

        # QUIZ
        page.get_by_role("button", name="חידון").click()
        page.wait_for_timeout(500)
        expect(page.locator(".option")).to_have_count(4)
        expect(page.locator(".guide")).to_be_visible()
        page.screenshot(path=str(SHOTS / "after-quiz.png"), full_page=True)
        # answer first option — visual feedback only, logic unchanged
        page.locator(".option").first.click()
        page.wait_for_timeout(400)
        assert page.locator(".option.correct").count() == 1
        assert page.locator(".feedback").count() == 1
        # either shake or pop-ok on prompt
        pc = page.locator(".prompt-card")
        cls = pc.get_attribute("class")
        assert "shake" in cls or "pop-ok" in cls, cls
        page.get_by_role("button", name="חזרה").click()
        page.wait_for_timeout(350)

        # LISTEN
        page.get_by_role("button", name="האזנה").click()
        page.wait_for_timeout(500)
        expect(page.locator(".option.pic-only")).to_have_count(4)
        page.get_by_role("button", name="חזרה").click()
        page.wait_for_timeout(350)

        # MEMORY
        page.get_by_role("button", name="זיכרון").click()
        page.wait_for_timeout(400)
        expect(page.locator(".mcard")).to_have_count(12, timeout=5000)
        page.locator(".mcard").first.click()
        page.wait_for_timeout(400)
        page.get_by_role("button", name="חזרה").click()
        page.wait_for_timeout(350)

        # SPELL
        page.get_by_role("button", name="איות").click()
        page.wait_for_timeout(400)
        expect(page.locator("#spellBox")).to_be_visible()
        page.locator("#spellBox").fill("zzz")
        page.get_by_role("button", name="בדיקה").click()
        page.wait_for_timeout(350)
        expect(page.locator(".prompt-card.shake")).to_be_visible()
        page.get_by_role("button", name="חזרה").click()
        page.wait_for_timeout(350)

        # TEST (opens first of 44 or resume dialog)
        page.get_by_role("button", name="מבחן").click()
        page.wait_for_timeout(500)
        # may show confirm modal if leftover state — handle both
        if page.locator(".modal").count():
            # if there's a resume/new modal, start new if possible
            for label in ["מבחן חדש", "התחל מחדש", "כן", "המשך"]:
                btn = page.get_by_role("button", name=label)
                if btn.count():
                    # prefer start over if both
                    pass
            if page.get_by_role("button", name="מבחן חדש").count():
                page.get_by_role("button", name="מבחן חדש").click()
            elif page.get_by_role("button", name="המשך").count():
                page.get_by_role("button", name="המשך").click()
            page.wait_for_timeout(400)
        expect(page.locator(".learn-meta")).to_contain_text("מתוך")
        page.get_by_role("button", name="חזרה").click()
        page.wait_for_timeout(350)

        # LIST
        page.get_by_role("button", name="כל המילים").click()
        page.wait_for_timeout(400)
        expect(page.locator(".wrow").first).to_be_visible()
        page.get_by_role("button", name="חזרה").click()
        page.wait_for_timeout(350)

        # BLOG HUB
        page.locator("button.blog-entry").click()
        page.wait_for_timeout(500)
        expect(page.locator("h1")).to_contain_text("כותבים בלוג")
        expect(page.locator(".guide-text")).to_be_visible()
        expect(page.locator(".bstep")).to_have_count(8)
        page.screenshot(path=str(SHOTS / "after-blog-hub.png"), full_page=True)

        # READING
        page.get_by_text("תרגול קריאה").click()
        page.wait_for_timeout(600)
        expect(page.locator(".guide-text")).to_contain_text("מילה")
        expect(page.locator(".tk").first).to_be_visible()
        page.screenshot(path=str(SHOTS / "after-reading.png"), full_page=True)

        # mascot audio request (optional)
        page.locator(".guide-bubble").click()
        page.wait_for_timeout(400)

        # reduced motion does not explode
        page.emulate_media(reduced_motion="reduce")
        page.get_by_role("button", name="חזרה").click()
        page.wait_for_timeout(300)
        page.get_by_role("button", name="חזרה").click()
        page.wait_for_timeout(300)
        expect(page.locator("h1")).to_contain_text("אוצר המילים של אבנר")

        ctx.close()
        browser.close()

    real = [e for e in errors if "favicon" not in e.lower()]
    print("ERRORS:", len(real))
    for e in real:
        print(" -", e)
    assert not real, real
    print("ALL OK")

if __name__ == "__main__":
    main()
