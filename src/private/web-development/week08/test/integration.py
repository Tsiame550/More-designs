"""Run against the local More server with the Week 08 instructor key configured."""
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = os.environ.get("COURSES_ORIGIN", "http://localhost:3001")
week = Path(__file__).resolve().parents[1]
prefix = origin + "/courses#course/web-development/webdev-w08-"
api = origin + "/week08/api/"
key = {row["qualifiedId"]: row for row in json.loads(
    Path(os.environ["WEB_WEEK08_ANSWER_KEY"]).read_text())["records"]}
placements = json.loads((week / "placement.json").read_text())
screens = [f"l{lesson:02d}-s{screen:02d}" for lesson in range(1, 5) for screen in range(1, 3)]
archive = (week / "lab-files.zip").read_bytes()

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"),
                                         args=["--no-sandbox"])
    page = browser.new_page(reduced_motion="no-preference")
    other = browser.new_page(reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def open_screen(screen, tab=page):
        tab.goto(prefix + screen)
        expect(tab.locator(".lesson-nav [aria-current=step]")).to_have_attribute(
            "href", "/courses#course/web-development/webdev-w08-" + screen)
        expect(tab.locator(".web-development-reading h1")).to_be_visible()

    def values():
        expect(page.locator(".wd8-data")).not_to_be_empty()
        return json.loads(page.locator(".wd8-data").inner_text())

    for width in (1440, 768, 390):
        page.set_viewport_size({"width": width, "height": 900})
        for screen in screens:
            open_screen(screen)
            for diagram in page.locator(".web-development-reading figure img").all():
                expect(diagram).to_be_visible()
                assert diagram.evaluate("(image) => image.complete && image.naturalWidth > 0")
            activity = next((p["activity"] for p in placements if p["screen"].endswith(screen)), None)
            if activity:
                expect(page.locator(".wd8-data")).not_to_be_empty()
                expect(page.locator(".wd8-lab")).to_have_count(1)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (screen, width)
            if os.environ.get("WEEK08_SHOTS"):
                directory = Path(os.environ["WEEK08_SHOTS"])
                directory.mkdir(exist_ok=True, parents=True)
                if width == 1440 or activity:
                    target = page.locator(".wd8-lab") if activity else page.locator(".web-development-reading")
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

    def action(name):
        page.locator(".wd8-lab").get_by_role("button", name=name, exact=True).click()

    open_screen("l01-s01")
    select("Timing function", "linear")
    assert values()["progress"] == .5
    select("Timing function", "ease-in")
    assert values()["progress"] < .5
    select("Timing function", "ease-out")
    assert values()["progress"] > .5
    set_range("Duration (ms)", 2000)
    action("Play")
    page.wait_for_function("""() => {const value = JSON.parse(document.querySelector('.wd8-data').textContent);
        return value.progress > 0 && value.progress < .9}""")
    action("Pause")
    paused = values()
    page.wait_for_timeout(120)
    assert values() == paused
    page.emulate_media(reduced_motion="reduce")
    action("Play")
    assert values()["progress"] == 1
    page.evaluate("""() => {
      window.previousLab = document.querySelector('.wd8-lab').parentElement;
      location.hash = 'course/web-development/webdev-w08-l01-s02';
    }""")
    expect(page.locator(".lesson-nav [aria-current=step]")).to_have_attribute(
        "href", "/courses#course/web-development/webdev-w08-l01-s02")
    assert page.evaluate("previousLab.childElementCount === 0")
    assert values()["reduced"]
    action("Run motion")
    assert values()["animationName"] == "none"
    page.emulate_media(reduced_motion="no-preference")
    set_range("Duration (ms)", 200)
    action("Run motion")
    expect(page.locator(".wd8-data")).to_contain_text("matrix(1, 0, 0, 1, 100, 0)")
    select("Motion type", "keyframes")
    action("Run motion")
    expect(page.locator(".wd8-data")).to_contain_text("wd8-lift")
    action("Stop motion")
    reset()

    open_screen("l02-s01")
    assert values()["circleBox"] == dict(x=170, y=50, width=80, height=80)
    set_range("Preview width", 150)
    assert values()["scale"] == .5
    set_range("Circle center x", 0)
    assert values()["circleClipped"]
    select("Path shape", "curve")
    expect(page.locator(".wd8-code")).to_contain_text("Q 150 10")
    reset()
    slider = page.get_by_label("Circle center x", exact=True)
    slider.focus()
    page.keyboard.press("ArrowRight")
    assert values()["circleBox"]["x"] == 171 and slider.evaluate("element => element.matches(':focus-visible')")

    open_screen("l03-s01")
    select("Palette", "ocean")
    assert values()["buttonColor"] == "rgb(23, 75, 130)"
    set_range("Spacing token", 20)
    toggle("Override card spacing")
    assert values()["cardPadding"] == "32px" and values()["buttonPadding"] == "20px"
    page.reload()
    assert values()["cardPadding"] == "32px" and values()["buttonPadding"] == "20px"
    reset()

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
    assert other.request.get(api + "webdev-w08-c01").json() == []
    form = other.locator("#webdev-w08-c01")
    first = key["webdev-w08-c01"]
    wrong = next(option for option in first["options"] if option != first["answer"])
    form.get_by_role("radio", name=wrong, exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Incorrect")
    form.get_by_role("radio", name=key["webdev-w08-c01"]["answer"], exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Correct")
    assert len(other.request.get(api + "webdev-w08-c01").json()) == 2

    headers = {"Authorization": "Bearer " + os.environ["WEB_WEEK08_REVIEW_TOKEN"], "Origin": origin}
    for activity in ("l01", "r01", "t01", "m01"):
        attempts = api + "webdev-w08-" + activity
        attempt = page.request.get(attempts).json()[0]
        params = {"id": attempt["id"]}
        assert other.request.get(api + "review", params=params).status == 403
        review = page.request.get(api + "review", params=params, headers=headers).json()
        response = page.request.get(api + "review", params={**params, "download": "project"}, headers=headers)
        assert response.ok and response.body() == archive
        if activity == "m01":
            assert attempt["points"] == sum(item["points"] for item in review["criteria"]) == 100
        scored = [{"score": criterion["points"], "feedback": "Fixture rubric feedback."}
                  for criterion in review["criteria"]]
        response = page.request.post(api + "review", headers=headers, data={**params, "criteria": scored})
        assert response.ok and response.json()["status"] == "correct"
        assert page.request.get(attempts).json()[0]["criteria"] == scored
    for path in ("/week08/private/answer_key.json", "/week08/lab/contact.html",
                 "/src/private/web-development/week08/questions.json", "/week08/Web_Week08_Student.md", "/week08/rubrics.json"):
        assert page.request.get(origin + path).status == 404
    assert page.request.get(origin + "/week07/").ok
    assert not errors, errors
    print("PASS: actual course routes, six diagrams, four trusted labs, three viewport sizes, "
          "restoration after navigation and reload, 30 assessment attempts, retries, learner isolation, "
          "four protected archive reviews and private route denial.")
