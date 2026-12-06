"""Run against the local More server with the Week 20 instructor key configured."""
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = os.environ.get("COURSES_ORIGIN", "http://localhost:3001")
week = Path(__file__).resolve().parents[1]
prefix = origin + "/courses#course/web-development/webdev-w20-"
api = origin + "/week20/api/"
key = {row["qualifiedId"]: row for row in json.loads(
    Path(os.environ["WEB_WEEK20_ANSWER_KEY"]).read_text())["records"]}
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
            "href", "/courses#course/web-development/webdev-w20-" + screen)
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
                expect(page.locator(".wd20-lab")).to_be_visible()
                expect(page.locator(".wd20-lab")).to_have_count(1)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (screen, width)
            if os.environ.get("WEEK20_SHOTS"):
                directory = Path(os.environ["WEEK20_SHOTS"])
                directory.mkdir(exist_ok=True, parents=True)
                if width == 1440 or activity:
                    target = page.locator(".wd20-lab") if activity else page.locator(".web-development-reading")
                    target.screenshot(path=directory / f"{screen}-{width}.png")

    def data(lab):
        return json.loads(lab.locator('pre').inner_text())
    open_screen("l01-s01")
    activity_lab=page.locator(".wd20-lab")
    assert data(activity_lab)['status'] == 200
    activity_lab.locator('select').nth(0).select_option('2')
    activity_lab.locator('select').nth(2).select_option('update')
    assert data(activity_lab)['status'] == 403
    activity_lab.locator('select').nth(1).select_option('2')
    assert data(activity_lab)['status'] == 200
    activity_lab.locator('select').nth(0).select_option('0')
    assert data(activity_lab)['status'] == 401
    open_screen("l02-s02")
    activity_lab=page.locator(".wd20-lab")
    activity_lab.get_by_role('button', name='Sign in (model)', exact=True).click()
    assert data(activity_lab)['protectedRead'] == 200
    for _ in range(3):
        activity_lab.get_by_role('button', name='Advance one tick').click()
    assert data(activity_lab)['phase'] == 'expired' and data(activity_lab)['protectedRead'] == 401
    activity_lab.get_by_role('button', name='Log out (model)').click()
    activity_lab.get_by_role('button', name='Sign in (model)', exact=True).click()
    assert data(activity_lab)['generation'] == 2
    open_screen("l03-s01")
    activity_lab=page.locator(".wd20-lab")
    controls=activity_lab.locator('select')
    controls.nth(0).select_option('active')
    controls.nth(2).select_option('create')
    assert data(activity_lab)['result']['status'] == 201
    controls.nth(4).select_option('false')
    assert data(activity_lab)['result']['status'] == 403
    controls.nth(4).select_option('true')
    controls.nth(5).select_option('invalid')
    assert data(activity_lab)['result']['status'] == 400
    controls.nth(5).select_option('zero')
    assert data(activity_lab)['result']['status'] == 201
    controls.nth(1).select_option('viewer')
    assert data(activity_lab)['result']['status'] == 403
    open_screen("l04-s01")
    activity_lab=page.locator(".wd20-lab")
    activity_lab.get_by_role('button', name='Run access-rule tests').click()
    assert data(activity_lab)['passed'] == 7
    activity_lab.locator('select').select_option('false')
    activity_lab.get_by_role('button', name='Run access-rule tests').click()
    assert data(activity_lab)['passed'] == 4

    lab = page.locator(".wd20-lab")
    open_screen("l02-s02")
    lab.get_by_role("button", name="Sign in (model)", exact=True).press("Enter")
    assert data(lab)["phase"] == "active"
    page.reload()
    expect(lab).to_be_visible()
    assert data(lab)["phase"] == "active"
    lab.get_by_role("button", name="Reset", exact=True).press("Enter")
    assert data(lab)["phase"] == "anonymous"
    page.evaluate("""() => {
      window.oldLabHost = document.querySelector('.wd20-lab').parentElement;
      location.hash = 'course/web-development/webdev-w20-l04-s02';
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
    assert other.request.get(api + "webdev-w20-c01").json() == []
    form = other.locator("#webdev-w20-c01")
    first = key["webdev-w20-c01"]
    wrong = next(option for option in first["options"] if option != first["answer"])
    form.get_by_role("radio", name=wrong, exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Incorrect")
    form.get_by_role("radio", name=first["answer"], exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Correct")
    assert len(other.request.get(api + "webdev-w20-c01").json()) == 2

    headers = {"Authorization": "Bearer " + os.environ["WEB_WEEK20_REVIEW_TOKEN"], "Origin": origin}
    for activity in ("l01", "r01", "t01", "m01"):
        attempts = api + "webdev-w20-" + activity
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
    for path in ("/week20/private/answer_key.json", "/week20/lab/app.mjs",
                 "/src/private/web-development/week20/questions.json", "/week20/Web_Week20_Student.md", "/week20/rubrics.json"):
        assert page.request.get(origin + path).status == 404
    assert page.request.get(origin + "/week19/").ok
    assert not errors, errors
    print("PASS: actual course routes, six diagrams, four trusted labs, four viewport sizes, "
          "restoration after navigation and reload, 30 assessment attempts, retries, learner isolation, "
          "four protected archive reviews and private route denial.")
