"""Run against the local More server with the Week 06 instructor key configured."""
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = os.environ.get("COURSES_ORIGIN", "http://localhost:3001")
week = Path(__file__).resolve().parents[1]
prefix = origin + "/courses#course/web-development/webdev-w06-"
api = origin + "/week06/api/"
key = {row["qualifiedId"]: row for row in json.loads(
    Path(os.environ["WEB_WEEK06_ANSWER_KEY"]).read_text())["records"]}
placements = json.loads((week / "placement.json").read_text())
screens = [f"l{lesson:02d}-s{screen:02d}" for lesson in range(1, 5) for screen in range(1, 3)]
archive = (week / "lab-files.zip").read_bytes()

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"),
                                         args=["--no-sandbox"])
    page = browser.new_page()
    other = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def open_screen(screen, tab=page):
        tab.goto(prefix + screen)
        expect(tab.locator(".lesson-nav [aria-current=step]")).to_have_attribute(
            "href", "/courses#course/web-development/webdev-w06-" + screen)
        expect(tab.locator(".web-development-reading h1")).to_be_visible()

    def values():
        expect(page.locator(".wd6-data")).not_to_be_empty()
        return json.loads(page.locator(".wd6-data").inner_text())

    for width in (1440, 768, 390):
        page.set_viewport_size({"width": width, "height": 900})
        for screen in screens:
            open_screen(screen)
            for diagram in page.locator(".web-development-reading figure img").all():
                expect(diagram).to_be_visible()
                assert diagram.evaluate("(image) => image.complete && image.naturalWidth > 0")
            activity = next((p["activity"] for p in placements if p["screen"].endswith(screen)), None)
            if activity:
                expect(page.locator(".wd6-data")).not_to_be_empty()
                expect(page.locator(".wd6-stage iframe")).to_have_attribute("sandbox", "allow-same-origin")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (screen, width)
            if os.environ.get("WEEK06_SHOTS"):
                directory = Path(os.environ["WEEK06_SHOTS"])
                directory.mkdir(exist_ok=True, parents=True)
                if width == 1440 or activity:
                    target = page.locator(".wd6-lab") if activity else page.locator(".web-development-reading")
                    target.screenshot(path=directory / f"{screen}-{width}.png")

    page.set_viewport_size({"width": 1440, "height": 900})
    def select(label, value):
        page.get_by_label(label, exact=True).select_option(value)

    def toggle(label, checked=True):
        page.get_by_label(label, exact=True).set_checked(checked)

    def set_range(label, value):
        page.get_by_label(label, exact=True).evaluate(
            '(e, v) => { e.value = String(v); e.dispatchEvent(new Event("input", {bubbles:true})); }', value)

    def reset():
        page.get_by_role("button", name="Reset", exact=True).click()

    open_screen("l01-s02")
    initial = values()
    select("Position", "relative")
    assert values()["third"] == initial["third"] and values()["middle"]["x"] > initial["middle"]["x"]
    select("Position", "absolute")
    assert values()["third"]["y"] < initial["third"]["y"] and values()["offsetParent"] == "parent"
    toggle("Position the parent", False)
    assert values()["offsetParent"] != "parent"
    select("Position", "fixed")
    fixed = values()["middleViewport"]
    set_range("Scroll preview", 100)
    assert values()["middleViewport"] == fixed
    select("Position", "sticky")
    assert values()["position"] == "sticky"
    toggle("Middle box above neighbors", False)
    assert values()["zIndex"] == "0"
    reset()
    assert values()["position"] == "static"
    page.evaluate("""() => {
      const lab = document.querySelector('.wd6-lab');
      window.previousLab = lab.parentElement;
      location.hash = 'course/web-development/webdev-w06-l02-s02';
    }""")
    expect(page.locator(".lesson-nav [aria-current=step]")).to_have_attribute(
        "href", "/courses#course/web-development/webdev-w06-l02-s02")
    assert page.evaluate("previousLab.childElementCount === 0")

    assert [item["width"] for item in values()["items"]] == [100, 100, 100]
    toggle("Grow with factors 1, 2, 1")
    assert [item["width"] for item in values()["items"]] == [125, 150, 125]
    toggle("Grow with factors 1, 2, 1", False)
    select("Justify content", "center")
    assert values()["items"][0]["x"] == 50
    select("Flex direction", "column")
    assert values()["items"][1]["y"] > values()["items"][0]["y"]
    reset()
    set_range("Requested width", 240)
    toggle("Allow wrapping")
    assert values()["items"][2]["y"] > values()["items"][0]["y"]
    toggle("Allow wrapping", False)
    toggle("Use long reference")
    assert values()["horizontalOverflow"]
    toggle("Allow minimum size and wrapping repair")
    assert not values()["horizontalOverflow"]

    open_screen("l03-s02")
    assert values()["columns"] == "210px 210px"
    select("Track pattern", "fixed-flex")
    assert values()["columns"] == "100px 320px"
    select("Track pattern", "three")
    toggle("Featured card spans explicit columns")
    assert values()["items"][0]["width"] == 432
    select("Track pattern", "auto-fit")
    set_range("Requested width", 200)
    assert values()["columns"] == "200px"
    toggle("Long title")
    assert not values()["horizontalOverflow"]
    set_range("Requested width", 432)
    select("Track pattern", "ratio")
    assert values()["columns"] == "140px 280px"
    page.set_viewport_size({"width": 390, "height": 900})
    expect(page.locator(".wd6-data")).not_to_contain_text("140px 280px")
    page.set_viewport_size({"width": 1440, "height": 900})
    expect(page.locator(".wd6-data")).to_contain_text("140px 280px")
    page.get_by_label("Grid gap", exact=True).focus()
    page.keyboard.press("ArrowRight")
    changed = values()["columns"]
    assert changed != "140px 280px"

    open_screen("l04-s01")
    for brief, layout in [("article", "flow"), ("toolbar", "flex"), ("matrix", "grid"), ("badge", "position")]:
        select("Design brief", brief)
        select("Layout choice", layout)
        assert values()["preferred"]
    select("Layout choice", "flow")
    assert not values()["preferred"]
    reset()
    open_screen("l03-s02")
    assert values()["columns"] == changed
    page.reload()
    assert values()["columns"] == changed

    seen = set()
    for screen in [*screens, "practice", "quiz"]:
        open_screen(screen)
        for form in page.locator(".week-assessment").all():
            record = key[form.get_attribute("id")]
            seen.add(record["id"])
            if record["kind"] == "choice":
                form.get_by_role("radio", name=record["answer"], exact=True).check()
            elif record["kind"] == "exact":
                form.get_by_label("Your response").fill((record.get("acceptedAlternatives") or [record["answer"]])[0])
            else:
                form.get_by_label("Your response").fill("Computed values and design reasoning for local instructor review.")
                form.get_by_label("Project ZIP").set_input_files({
                    "name": "fictional-sample.zip", "mimeType": "application/zip", "buffer": archive,
                })
            form.get_by_role("button", name="Submit response").click()
            expect(form.get_by_role("status")).to_contain_text(
                "Pending review" if record["kind"] == "rubric" else "Correct")
    assert len(seen) == 30
    open_screen("l01-s01", other)
    assert other.request.get(api + "webdev-w06-c01").json() == []
    form = other.locator("#webdev-w06-c01")
    wrong = next(option for option in key["webdev-w06-c01"]["options"] if option != key["webdev-w06-c01"]["answer"])
    form.get_by_role("radio", name=wrong, exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Incorrect")
    form.get_by_role("radio", name=key["webdev-w06-c01"]["answer"], exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Correct")
    assert len(other.request.get(api + "webdev-w06-c01").json()) == 2

    headers = {"Authorization": "Bearer " + os.environ["WEB_WEEK06_REVIEW_TOKEN"], "Origin": origin}
    for activity in ("l01", "r01", "t01", "m01"):
        attempts = api + "webdev-w06-" + activity
        attempt = page.request.get(attempts).json()[0]
        params = {"id": attempt["id"]}
        assert other.request.get(api + "review", params=params).status == 403
        review = page.request.get(api + "review", params=params, headers=headers).json()
        response = page.request.get(api + "review", params={**params, "download": "project"}, headers=headers)
        assert response.ok and response.body() == archive
        scored = [{"score": criterion["points"], "feedback": "Fixture rubric feedback."}
                  for criterion in review["criteria"]]
        response = page.request.post(api + "review", headers=headers, data={**params, "criteria": scored})
        assert response.ok and response.json()["status"] == "correct"
        assert page.request.get(attempts).json()[0]["criteria"] == scored
    for path in ("/week06/private/answer_key.json", "/week06/lab/contact.html",
                 "/src/private/web-development/week06/questions.json", "/week06/Web_Week06_Student.md"):
        assert page.request.get(origin + path).status == 404
    assert page.request.get(origin + "/week05/").ok
    assert not errors, errors
    print("PASS: actual course routes, six diagrams, four sandboxed labs, three viewport sizes, "
          "restoration after navigation and reload, 30 assessment attempts, retries, learner isolation, "
          "four protected archive reviews and private route denial.")
