"""Run against the local More server with the Week 21 instructor key configured."""
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = os.environ.get("COURSES_ORIGIN", "http://localhost:3001")
week = Path(__file__).resolve().parents[1]
prefix = origin + "/courses#course/web-development/webdev-w21-"
api = origin + "/week21/api/"
key = {row["qualifiedId"]: row for row in json.loads(
    Path(os.environ["WEB_WEEK21_ANSWER_KEY"]).read_text())["records"]}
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
            "href", "/courses#course/web-development/webdev-w21-" + screen)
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
                expect(page.locator(".wd21-lab")).to_be_visible()
                expect(page.locator(".wd21-lab")).to_have_count(1)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (screen, width)
            if os.environ.get("WEEK21_SHOTS"):
                directory = Path(os.environ["WEEK21_SHOTS"])
                directory.mkdir(exist_ok=True, parents=True)
                if width == 1440 or activity:
                    target = page.locator(".wd21-lab") if activity else page.locator(".web-development-reading")
                    target.screenshot(path=directory / f"{screen}-{width}.png")

    lab = page.locator(".wd21-lab")
    output = lab.locator("pre")
    open_screen("l01-s01")
    lab.get_by_role("button", name="Run request").click()
    expect(output).to_contain_text("HTTP 200")
    lab.locator("select").nth(0).select_option("viewer")
    lab.locator("select").nth(1).select_option("create")
    lab.get_by_role("button", name="Run request").click()
    expect(output).to_contain_text("HTTP 403")

    open_screen("l02-s01")
    lab.locator("select").first.select_option("signed-in")
    expect(output).to_contain_text("edit controls")
    page.reload()
    expect(lab.locator("select").first).to_have_value("signed-in")
    lab.get_by_role("button", name="Expire session").click()
    expect(output).to_contain_text("Clear protected data")

    open_screen("l03-s02")
    compare = lab.get_by_role("button", name="Run late response comparison")
    compare.click()
    expect(output).to_contain_text("Displayed: B")
    lab.locator("select").first.select_option("unguarded")
    compare.click()
    expect(output).to_contain_text("Displayed: A")
    lab.locator("select").nth(1).select_option("denied")
    lab.get_by_role("button", name="Run optimistic update").click()
    expect(output).to_contain_text("Save rejected")
    assert "done = true\ndone = false" in output.inner_text()

    open_screen("l04-s01")
    for name in ("Create task", "Edit created task", "Reload records"):
        lab.get_by_role("button", name=name).click()
    expect(output).to_contain_text("Integration edited")
    expect(output).to_contain_text("Create: 201")
    lab.get_by_role("button", name="Reset experiment").press("Enter")
    expect(output).not_to_contain_text("Integration edited")
    page.evaluate("""() => {
      window.oldLabHost = document.querySelector('.wd21-lab').parentElement;
      location.hash = 'course/web-development/webdev-w21-l04-s02';
    }""")
    expect(lab).to_have_count(0)
    assert page.evaluate("oldLabHost.childElementCount === 0")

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
    assert other.request.get(api + "webdev-w21-c01").json() == []
    form = other.locator("#webdev-w21-c01")
    first = key["webdev-w21-c01"]
    wrong = next(option for option in first["options"] if option != first["answer"])
    form.get_by_role("radio", name=wrong, exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Incorrect")
    form.get_by_role("radio", name=first["answer"], exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Correct")
    assert len(other.request.get(api + "webdev-w21-c01").json()) == 2

    headers = {"Authorization": "Bearer " + os.environ["WEB_WEEK21_REVIEW_TOKEN"], "Origin": origin}
    for activity in ("l01", "r01", "t01", "m01"):
        attempts = api + "webdev-w21-" + activity
        attempt = page.request.get(attempts).json()[0]
        params = {"id": attempt["id"]}
        assert other.request.get(api + "review", params=params).status == 403
        review = page.request.get(api + "review", params=params, headers=headers).json()
        if activity == "m01":
            assert sum(criterion["points"] for criterion in review["criteria"]) == 100
        response = page.request.get(api + "review", params={**params, "download": "project"}, headers=headers)
        assert response.ok and response.body() == archive
        scored = [{"score": criterion["points"], "feedback": "Fixture rubric feedback."}
                  for criterion in review["criteria"]]
        response = page.request.post(api + "review", headers=headers, data={**params, "criteria": scored})
        assert response.ok and response.json()["status"] == "correct"
        assert page.request.get(attempts).json()[0]["criteria"] == scored
    for path in ("/week21/private/answer_key.json", "/week21/lab/app.mjs",
                 "/src/private/web-development/week21/questions.json", "/week21/Web_Week21_Student.md", "/week21/rubrics.json"):
        assert page.request.get(origin + path).status == 404
    assert page.request.get(origin + "/week20/").ok
    assert not errors, errors
    print("PASS: actual course routes, six diagrams, four trusted labs, four viewport sizes, "
          "restoration after navigation and reload, 30 assessment attempts, retries, learner isolation, "
          "four protected archive reviews and private route denial.")
