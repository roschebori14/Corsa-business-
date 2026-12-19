"""Optional browser regression check. With Playwright and Chromium installed,
start the local production build with npm start, then run python tests/tour_browser.py.
All API responses are fixtures. No business account or external services are used.
"""
import os
from datetime import date
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

ORIGIN = "http://127.0.0.1:" + os.getenv("PORT", "3000")


def exercise(browser, width, language):
    context = browser.new_context(viewport={"width": width, "height": 740}, service_workers="block")
    page = context.new_page()
    writes, errors = [], []
    alerts = [{"id": "first", "title": "Existing alert", "createdAt": 1000, "read": False}]
    business = dict(id="demo", name="Test salon", slug="salon", status="active", ai={})
    data = {
        "me": dict(user={"role": "owner"}, biz=business, billing={"active": True}, integrations={}),
        "stats": dict(today=date.today().isoformat(), agenda=[]),
        "calendar": dict(staff=[], bookings=[]),
        "analytics": dict(totals={}, sources=[], devices={}, series=[]),
        "services": [dict(id="cut", name="Haircut", price=3000, duration=30)],
        "bookings": [], "customers": [], "conversations": [], "products": [],
        "notifications": alerts,
    }

    def handle(route):
        request = route.request
        path = urlparse(request.url).path
        if not request.url.startswith(ORIGIN + "/"):
            route.abort()
        elif path.startswith("/api/"):
            if request.method != "GET":
                writes.append((request.method, path))
            route.fulfill(json=data.get(path[5:], {}))
        else:
            route.continue_()

    page.route("**/*", handle)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: (errors.append(dialog.type), dialog.dismiss()))
    page.add_init_script(f"localStorage.setItem('corsa-language', '{language}')")
    page.goto(ORIGIN + "/dashboard")
    tour = page.locator(".owner-tour")
    dock = page.locator(".tour-dock")
    expect(tour.locator("option")).to_have_count(13)
    for step in range(13):
        expect(tour.locator("select")).to_have_value(str(step))
        tour.locator(".tour-line:last-child button").first.click()
        target = page.locator("[data-tour-focus]")
        expect(target).to_be_focused()
        expect(target).to_be_in_viewport()
        assert 0 <= target.bounding_box()["y"] < 740
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        advance = tour.locator(".tour-next")
        if advance.bounding_box()["y"] < -42:
            expect(dock).to_be_in_viewport()
            advance = dock.locator("button").nth(1)
        advance.click()

    expect(tour).to_be_hidden()
    expect(page.locator("[data-tour-focus]")).to_have_count(0)
    assert not writes, writes
    page.locator(".tour-launch").click()
    tour.locator("select").select_option("2")
    delete = page.locator(".catalogue:visible article button").last
    delete.click()
    dialog = page.locator(".corsa-decision")
    expect(dialog).to_be_visible()
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    expect(tour).to_be_visible()
    assert not writes, writes
    delete.click()
    dialog.locator("button[type=submit]").click()
    expect(page.locator(".catalogue:visible article")).to_have_count(0)
    assert writes == [("DELETE", "/api/services/cut")], writes
    alerts.append(dict(id="new", title="Appointment", body="New booking", read=False))
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    update = page.locator(".corsa-toast.is-update")
    expect(update).to_have_count(1)
    update.locator(".toast-open").click()
    expect(page.locator(".workspace-content")).to_contain_text("New booking")
    assert not errors, errors
    print("Passed tour and feedback checks", width, language)
    context.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        for width, language in [(1440, "en"), (375, "fr"), (320, "en")]:
            exercise(browser, width, language)
        browser.close()
