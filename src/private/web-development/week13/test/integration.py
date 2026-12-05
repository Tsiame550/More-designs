"""Run against the local More server with the Week 13 instructor key configured."""
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = os.environ.get("COURSES_ORIGIN", "http://localhost:3001")
week = Path(__file__).resolve().parents[1]
prefix = origin + "/courses#course/web-development/webdev-w13-"
api = origin + "/week13/api/"
key = {row["qualifiedId"]: row for row in json.loads(
    Path(os.environ["WEB_WEEK13_ANSWER_KEY"]).read_text())["records"]}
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
            "href", "/courses#course/web-development/webdev-w13-" + screen)
        expect(tab.locator(".web-development-reading h1")).to_be_visible()

    for width in (1440, 768, 390):
        page.set_viewport_size({"width": width, "height": 900})
        for screen in screens:
            open_screen(screen)
            for diagram in page.locator(".web-development-reading figure img").all():
                expect(diagram).to_be_visible()
                assert diagram.evaluate("(image) => image.complete && image.naturalWidth > 0")
            activity = next((p["activity"] for p in placements if p["screen"].endswith(screen)), None)
            if activity:
                expect(page.locator(".wd13")).to_be_visible()
                expect(page.locator(".wd13")).to_have_count(1)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (screen, width)
            if os.environ.get("WEEK13_SHOTS"):
                directory = Path(os.environ["WEEK13_SHOTS"])
                directory.mkdir(exist_ok=True, parents=True)
                if width == 1440 or activity:
                    target = page.locator(".wd13") if activity else page.locator(".web-development-reading")
                    target.screenshot(path=directory / f"{screen}-{width}.png")

    open_screen("l02-s02")
    lab = page.locator(".wd13")
    lab.get_by_role("button", name="Next step").click()
    lab.get_by_role("button", name="Next step").click()
    expect(lab).to_contain_text("15.0 minutes")
    lab.get_by_label("Input type").select_option("string")
    lab.get_by_role("button", name="Next step").click()
    lab.get_by_role("button", name="Next step").click()
    expect(lab).to_contain_text("READ")
    page.reload()
    expect(lab).to_contain_text("READ")
    lab.get_by_role("button", name="Reset").focus()
    page.keyboard.press("Enter")
    expect(lab).to_contain_text("Step 1 of 3")
    page.evaluate("""() => {
      window.oldLabHost = document.querySelector('.wd13').parentElement;
      location.hash = 'course/web-development/webdev-w13-l01-s02';
    }""")
    expect(page.locator(".lesson-nav [aria-current=step]")).to_have_attribute(
        "href", "/courses#course/web-development/webdev-w13-l01-s02")
    assert page.evaluate("oldLabHost.childElementCount === 0")
    for case in ("mismatch", "union", "optional"):
        for version in ("broken", "fixed"):
            lab.get_by_label("Compiler example").select_option(case)
            lab.get_by_label("Source version").select_option(version)
            lab.get_by_role("button", name="Reveal recorded compiler result").click()
            expect(lab).to_contain_text("FAIL — exit code" if version == "broken" else "PASS — exit code 0")

    open_screen("l03-s02")
    for scenario in ("healthy", "broken"):
        lab.get_by_label("Project scenario").select_option(scenario)
        for stage in ("typecheck", "lint", "build", "test"):
            lab.get_by_label("Pipeline stage").select_option(stage)
            result = "PASS" if scenario == "healthy" else "FAIL" if stage == "typecheck" else "SKIPPED"
            expect(lab).to_contain_text(stage + ": " + result)

    open_screen("l04-s01")
    for fixture in ("valid", "empty", "malformed", "missing", "wrong-type", "duplicate", "range", "optional", "extra"):
        lab.get_by_label("JSON fixture").select_option(fixture)
        expect(lab).to_contain_text("ACCEPTED" if fixture in ("valid", "empty", "extra") else "REJECTED")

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
    assert other.request.get(api + "webdev-w13-c01").json() == []
    form = other.locator("#webdev-w13-c01")
    first = key["webdev-w13-c01"]
    wrong = next(option for option in first["options"] if option != first["answer"])
    form.get_by_role("radio", name=wrong, exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Incorrect")
    form.get_by_role("radio", name=first["answer"], exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Correct")
    assert len(other.request.get(api + "webdev-w13-c01").json()) == 2

    headers = {"Authorization": "Bearer " + os.environ["WEB_WEEK13_REVIEW_TOKEN"], "Origin": origin}
    for activity in ("lab01", "r01", "t01", "m01"):
        attempts = api + "webdev-w13-" + activity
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
    for path in ("/week13/private/answer_key.json", "/week13/lab/contact.html",
                 "/src/private/web-development/week13/questions.json", "/week13/Web_Week13_Student.md", "/week13/rubrics.json"):
        assert page.request.get(origin + path).status == 404
    assert page.request.get(origin + "/week09/").ok
    assert not errors, errors
    print("PASS: actual course routes, seven diagrams, four trusted labs, three viewport sizes, "
          "restoration after navigation and reload, 30 assessment attempts, retries, learner isolation, "
          "four protected archive reviews and private route denial.")
