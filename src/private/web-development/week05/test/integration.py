"""Run against the local More server with the Week 05 instructor key configured."""
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = os.environ.get("COURSES_ORIGIN", "http://localhost:3001")
week = Path(__file__).resolve().parents[1]
prefix = origin + "/courses#course/web-development/webdev-w05-"
api = origin + "/week05/api/"
key = {row["qualifiedId"]: row for row in json.loads(
    Path(os.environ["WEB_WEEK05_ANSWER_KEY"]).read_text())["records"]}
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
            "href", "/courses#course/web-development/webdev-w05-" + screen)
        expect(tab.locator(".web-development-reading h1")).to_be_visible()

    def values():
        return json.loads(page.locator(".wd5-data").inner_text())

    for width in (1440, 768, 390):
        page.set_viewport_size({"width": width, "height": 900})
        for screen in screens:
            open_screen(screen)
            for diagram in page.locator(".web-development-reading figure img").all():
                expect(diagram).to_be_visible()
                assert diagram.evaluate("(image) => image.complete && image.naturalWidth > 0")
            activity = next((p["activity"] for p in placements if p["screen"].endswith(screen)), None)
            if activity:
                expect(page.locator(".wd5-data")).not_to_be_empty()
                expect(page.locator(".wd5-stage iframe")).to_have_attribute("sandbox", "allow-same-origin")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (screen, width)
            if os.environ.get("WEEK05_SHOTS"):
                directory = Path(os.environ["WEEK05_SHOTS"])
                directory.mkdir(exist_ok=True, parents=True)
                if width == 1440 or activity:
                    target = page.locator(".wd5-lab") if activity else page.locator(".web-development-reading")
                    target.screenshot(path=directory / f"{screen}-{width}.png")

    open_screen("l01-s02")
    for selector, count in [("p", 4), (".notice", 3), ("#page-title", 1), (".notice.compact", 1),
                            ("p.notice", 2), (".notice p", 1), ("h1, h2", 2)]:
        page.get_by_label("Selector", exact=True).select_option(selector)
        assert values()["count"] == count

    open_screen("l02-s02")
    green, orange = "rgb(22, 78, 72)", "rgb(154, 52, 18)"
    for scenario, color in [("order", orange), ("specificity", green), ("inherit", green),
                            ("direct", orange), ("layer", green), ("important", orange)]:
        page.get_by_label("Conflict case").select_option(scenario)
        assert values()["color"] == color
    page.get_by_label("Conflict case").select_option("order")
    page.get_by_label("Reverse order of equal rules").check()
    assert values()["color"] == green
    open_screen("l03-s02")
    page.get_by_label("Sizing model").select_option("border-box")
    assert values()["contentWidth"] == 144
    page.get_by_label("Declared width").focus()
    page.keyboard.press("Home")
    page.get_by_label("Use a long booking reference").check()
    assert values()["horizontalOverflow"]
    page.get_by_label("Allow long words to wrap").check()
    assert not values()["horizontalOverflow"]
    page.get_by_role("button", name="Reset", exact=True).click()
    assert values()["borderBoxWidth"] == 216
    open_screen("l04-s01")
    page.get_by_label("Root font size").focus()
    page.keyboard.press("ArrowRight")
    assert values()["sampleB"]["fontSize"] == "17px"
    open_screen("l02-s02")
    expect(page.get_by_label("Reverse order of equal rules")).to_be_checked()
    page.reload()
    expect(page.get_by_label("Reverse order of equal rules")).to_be_checked()
    assert values()["color"] == green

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
    assert other.request.get(api + "webdev-w05-c01").json() == []
    form = other.locator("#webdev-w05-c01")
    form.get_by_role("radio", name="Selector", exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Incorrect")
    form.get_by_role("radio", name="Property", exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Correct")
    assert len(other.request.get(api + "webdev-w05-c01").json()) == 2

    headers = {"Authorization": "Bearer " + os.environ["WEB_WEEK05_REVIEW_TOKEN"], "Origin": origin}
    for activity in ("l01", "r01", "t01", "m01"):
        attempts = api + "webdev-w05-" + activity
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
    for path in ("/week05/private/answer_key.json", "/week05/lab/contact.html",
                 "/src/private/web-development/week05/questions.json", "/week05/Web_Week05_Student.md"):
        assert page.request.get(origin + path).status == 404
    assert page.request.get(origin + "/week04/").ok
    assert not errors, errors
    print("PASS: actual course routes, five diagrams, four sandboxed labs, three viewport sizes, "
          "restoration after navigation and reload, 30 assessment attempts, retries, learner isolation, "
          "four protected archive reviews and private route denial.")
