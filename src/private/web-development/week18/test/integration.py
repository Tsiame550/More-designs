"""Run against the local More server with the Week 18 instructor key configured."""
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = os.environ.get("COURSES_ORIGIN", "http://localhost:3001")
week = Path(__file__).resolve().parents[1]
prefix = origin + "/courses#course/web-development/webdev-w18-"
api = origin + "/week18/api/"
key = {row["qualifiedId"]: row for row in json.loads(
    Path(os.environ["WEB_WEEK18_ANSWER_KEY"]).read_text())["records"]}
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
            "href", "/courses#course/web-development/webdev-w18-" + screen)
        expect(tab.locator(".web-development-reading h1")).to_be_visible()

    for width in (1440, 768, 390, 320):
        page.set_viewport_size({"width": width, "height": 900})
        for screen in screens:
            open_screen(screen)
            for diagram in page.locator(".web-development-reading figure img").all():
                expect(diagram).to_be_visible()
                assert diagram.evaluate("(image) => image.complete && image.naturalWidth > 0")
            activity = next((p["activity"] for p in placements if p["screen"].endswith(screen)), None)
            if activity:
                expect(page.locator(".wd18-lab")).to_be_visible()
                expect(page.locator(".wd18-lab")).to_have_count(1)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (screen, width)
            if os.environ.get("WEEK18_SHOTS"):
                directory = Path(os.environ["WEEK18_SHOTS"])
                directory.mkdir(exist_ok=True, parents=True)
                if width == 1440 or activity:
                    target = page.locator(".wd18-lab") if activity else page.locator(".web-development-reading")
                    target.screenshot(path=directory / f"{screen}-{width}.png")

    def run(expected):
        lab.locator("button").first.click()
        expect(lab.get_by_role("status")).to_contain_text(expected)

    open_screen("l01-s01")
    lab = page.locator(".wd18-lab")
    run("Route matches")
    lab.get_by_label("Method", exact=True).select_option("DELETE")
    run("405")
    page.reload()
    expect(lab.get_by_label("Method", exact=True)).to_have_value("DELETE")
    lab.get_by_label("Path", exact=True).select_option("/missing")
    lab.locator("button").first.press("Enter")
    expect(lab.get_by_role("status")).to_contain_text("404")
    page.evaluate("""() => {
      window.oldLabHost = document.querySelector('.wd18-lab').parentElement;
      location.hash = 'course/web-development/webdev-w18-l02-s01';
    }""")
    expect(lab.get_by_label("Scenario")).to_be_visible()
    assert page.evaluate("oldLabHost.childElementCount === 0")
    run("201")
    for scenario, code in (("malformed", "INVALID_JSON"), ("invalid", "INVALID_BODY"), ("failure", "INTERNAL_ERROR")):
        lab.get_by_label("Scenario").select_option(scenario)
        run(code)
    open_screen("l03-s01")
    lab.get_by_label("Body fixture").select_option("partial")
    lab.get_by_label("Validation mode").select_option("partial")
    run('"data"')
    open_screen("l04-s01")
    lab.get_by_label("Method", exact=True).select_option("POST")
    run("201")
    lab.get_by_label("Path", exact=True).select_option("/tasks/4")
    lab.get_by_label("Method", exact=True).select_option("GET")
    run("Practice API")
    lab.get_by_label("Method", exact=True).select_option("DELETE")
    run("(no body)")

    seen = set()
    for screen in screens:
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
    assert other.request.get(api + "webdev-w18-c01").json() == []
    form = other.locator("#webdev-w18-c01")
    first = key["webdev-w18-c01"]
    wrong = next(option for option in first["options"] if option != first["answer"])
    form.get_by_role("radio", name=wrong, exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Incorrect")
    form.get_by_role("radio", name=first["answer"], exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Correct")
    assert len(other.request.get(api + "webdev-w18-c01").json()) == 2

    headers = {"Authorization": "Bearer " + os.environ["WEB_WEEK18_REVIEW_TOKEN"], "Origin": origin}
    for activity in ("l01", "r01", "t01", "m01"):
        attempts = api + "webdev-w18-" + activity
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
    for path in ("/week18/private/answer_key.json", "/week18/lab/contact.html",
                 "/src/private/web-development/week18/questions.json", "/week18/Web_Week18_Student.md", "/week18/rubrics.json"):
        assert page.request.get(origin + path).status == 404
    assert page.request.get(origin + "/week17/").ok
    assert not errors, errors
    print("PASS: actual course routes, six diagrams, four trusted labs, four viewport sizes, "
          "restoration after navigation and reload, 30 assessment attempts, retries, learner isolation, "
          "four protected archive reviews and private route denial.")
