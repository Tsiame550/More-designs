"""Run against the local More server with the Week 07 instructor key configured."""
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = os.environ.get("COURSES_ORIGIN", "http://localhost:3001")
week = Path(__file__).resolve().parents[1]
prefix = origin + "/courses#course/web-development/webdev-w07-"
api = origin + "/week07/api/"
key = {row["qualifiedId"]: row for row in json.loads(
    Path(os.environ["WEB_WEEK07_ANSWER_KEY"]).read_text())["records"]}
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
            "href", "/courses#course/web-development/webdev-w07-" + screen)
        expect(tab.locator(".web-development-reading h1")).to_be_visible()

    def values():
        expect(page.locator(".wd7-data")).not_to_be_empty()
        return json.loads(page.locator(".wd7-data").inner_text())

    for width in (1440, 768, 390):
        page.set_viewport_size({"width": width, "height": 900})
        for screen in screens:
            open_screen(screen)
            for diagram in page.locator(".web-development-reading figure img").all():
                expect(diagram).to_be_visible()
                assert diagram.evaluate("(image) => image.complete && image.naturalWidth > 0")
            activity = next((p["activity"] for p in placements if p["screen"].endswith(screen)), None)
            if activity:
                expect(page.locator(".wd7-data")).not_to_be_empty()
                expect(page.locator(".wd7-stage iframe")).to_have_attribute("sandbox", "allow-same-origin")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (screen, width)
            if os.environ.get("WEEK07_SHOTS"):
                directory = Path(os.environ["WEEK07_SHOTS"])
                directory.mkdir(exist_ok=True, parents=True)
                if width == 1440 or activity:
                    target = page.locator(".wd7-lab") if activity else page.locator(".web-development-reading")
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

    open_screen("l01-s01")
    for width in (320, 360, 768, 1440):
        set_range("Viewport width", width)
        assert values()["viewport"] == width and not values()["overflow"]
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    toggle("Use broken fixed width")
    set_range("Viewport width", 320)
    assert values()["overflow"]
    toggle("Use long reference")
    toggle("Use broken fixed width", False)
    assert not values()["overflow"]
    reset()

    open_screen("l01-s02")
    for width, columns in ((599, 1), (600, 2), (999, 2), (1000, 3)):
        set_range("Viewport width", width)
        result = values()
        assert result["viewport"] == width and len(result["columns"].split()) == columns
        assert result["firstMatches"] == (width >= 600) and result["secondMatches"] == (width >= 1000)
    set_range("Viewport width", 599)
    slider = page.get_by_label("Viewport width", exact=True)
    slider.focus()
    page.keyboard.press("ArrowRight")
    assert values()["viewport"] == 600 and slider.evaluate("element => element.matches(':focus-visible')")
    page.evaluate("""() => {
      window.previousLab = document.querySelector('.wd7-lab').parentElement;
      location.hash = 'course/web-development/webdev-w07-l02-s02';
    }""")
    expect(page.locator(".lesson-nav [aria-current=step]")).to_have_attribute(
        "href", "/courses#course/web-development/webdev-w07-l02-s02")
    assert page.evaluate("previousLab.childElementCount === 0")

    set_range("Body font size", 20)
    select("Heading ratio", "2")
    select("Line-height multiplier", "1.6")
    assert (values()["bodySize"], values()["headingSize"], values()["lineHeight"]) == ("20px", "40px", "32px")
    toggle("Use long heading")
    assert not values()["overflow"]

    open_screen("l03-s02")
    select("Text color", "#000000")
    assert values()["contrastRatio"] == 21
    select("Text color", "#aaaaaa")
    assert not values()["ordinaryTextPass"]
    toggle("Use clear visual hierarchy", False)
    assert values()["headingSize"] == "16px"
    toggle("Use clear visual hierarchy")
    assert values()["button"]["height"] >= 44
    toggle("Use explicit error message", False)
    assert not values()["explicitError"]
    toggle("Show focus outline", False)
    assert not values()["focusOutlineEnabled"]
    reset()

    open_screen("l01-s02")
    assert values()["viewport"] == 600
    page.reload()
    assert values()["viewport"] == 600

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
    assert other.request.get(api + "webdev-w07-c01").json() == []
    form = other.locator("#webdev-w07-c01")
    wrong = next(option for option in key["webdev-w07-c01"]["options"] if option != key["webdev-w07-c01"]["answer"])
    form.get_by_role("radio", name=wrong, exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Incorrect")
    form.get_by_role("radio", name=key["webdev-w07-c01"]["answer"], exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Correct")
    assert len(other.request.get(api + "webdev-w07-c01").json()) == 2

    headers = {"Authorization": "Bearer " + os.environ["WEB_WEEK07_REVIEW_TOKEN"], "Origin": origin}
    for activity in ("l01", "r01", "t01", "m01"):
        attempts = api + "webdev-w07-" + activity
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
    for path in ("/week07/private/answer_key.json", "/week07/lab/contact.html",
                 "/src/private/web-development/week07/questions.json", "/week07/Web_Week07_Student.md", "/week07/rubrics.json"):
        assert page.request.get(origin + path).status == 404
    assert page.request.get(origin + "/week06/").ok
    assert not errors, errors
    print("PASS: actual course routes, six diagrams, four sandboxed labs, three viewport sizes, "
          "restoration after navigation and reload, 30 assessment attempts, retries, learner isolation, "
          "four protected archive reviews and private route denial.")
