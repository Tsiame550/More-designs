"""Test Week 09 on a local Courses server with the instructor bundle configured."""
from io import BytesIO
import json
import os
from pathlib import Path
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

origin = os.environ.get("COURSES_ORIGIN", "http://localhost:3001")
package = Path(os.environ["WEEK09_PACKAGE"])
week = Path(__file__).resolve().parents[1]
prefix = "/courses#course/web-development/webdev-w09-"
api = origin + "/week09/api/"
records = {item["qualifiedId"]: item for item in json.loads(
    (package / "private/answer_key.json").read_text())["records"]}
placements = json.loads((week / "placement.json").read_text())
teaching = [f"l{lesson:02d}-s{screen:02d}" for lesson in range(1, 5) for screen in range(1, 3)]
screens = [*teaching, "guided", "repair", "mastery", "milestone", "review"]
token = os.environ["WEB_WEEK09_REVIEW_TOKEN"]


def open_screen(page, screen):
    page.goto(origin + prefix + screen)
    expect(page.locator(".lesson-nav [aria-current=step]")).to_have_attribute("href", prefix + screen)


def data(lab):
    return json.loads(lab.locator(".wd9-data").inner_text())


def exercises(page):
    open_screen(page, "l01-s01")
    expression = page.locator("#lab-I01")
    expect(expression.locator(".wd9-lab")).to_be_visible()
    select = expression.get_by_label("Expression", exact=True)
    assert select.locator("option").count() == 13
    for label, value, kind in [
        ("2 + 3 * 4", "14", "number"), ("(2 + 3) * 4", "20", "number"),
        ('"7" + 2', '"72"', "string"), ('Number("7") + 2', "9", "number"),
        ('7 === "7"', "false", "boolean"), ('7 == "7"', "true", "boolean"),
        ('Number("bicycle")', "NaN", "number"), ('Number("")', "0", "number"),
        ("8 / 0", "Infinity", "number"), ("0.1 + 0.2", "0.30000000000000004", "number"),
        ("typeof null", '"object"', "string"), ("NaN === NaN", "false", "boolean"),
        ("Number.isNaN(NaN)", "true", "boolean"),
    ]:
        select.select_option(label)
        assert data(expression) == {"value": value, "type": kind}
    handle = expression.element_handle()
    open_screen(page, "l01-s02")
    assert handle.evaluate("node => !node.isConnected && node.childElementCount === 0")
    variable = page.locator("#lab-I02")
    variable.get_by_label("Starting stock").select_option("10")
    variable.get_by_label("Used quantity").select_option("2")
    for expected in ("let stock", "const used", "stock = stock", "console.log"):
        variable.get_by_role("button", name="Next step").click()
        assert expected in data(variable)["line"]
    assert data(variable)["output"] == ["8"]
    open_screen(page, "l01-s01")
    assert data(expression)["value"] == "true"
    open_screen(page, "l01-s02")
    assert data(variable)["output"] == ["8"]
    variable.get_by_role("button", name="Reset").click()
    assert data(variable)["stock"] == "not initialized"

    open_screen(page, "l03-s01")
    decision = page.locator("#lab-I03")
    for stock, request, outcome in [(2, 2, "Unavailable"), (7, 2, "Available"), (0, 1, "Request rejected"),
                                    (5, -1, "Invalid request"), (5, 1.5, "Invalid request")]:
        decision.get_by_label("Stock", exact=True).select_option(str(stock))
        decision.get_by_label("Requested", exact=True).select_option(str(request))
        assert data(decision)["result"] == outcome

    open_screen(page, "l04-s01")
    loop = page.locator("#lab-I04")
    button = loop.get_by_role("button", name="Next step")
    for limit, inclusive, iterations, total in [(0, False, 0, 0), (4, False, 4, 6), (4, True, 5, 10), (10, True, 11, 55)]:
        loop.get_by_label("Limit", exact=True).select_option(str(limit))
        loop.get_by_label("Include limit").select_option(str(inclusive).lower())
        phases = {data(loop)["phase"]}
        for _ in range(38):
            if button.is_disabled():
                break
            button.click()
            phases.add(data(loop)["phase"])
        assert data(loop)["phase"] == "Done"
        assert (data(loop)["iterations"], data(loop)["total"]) == (iterations, total)
        if iterations:
            assert phases == {"Initialize", "Test", "Body", "Update", "Done"}
    loop.get_by_role("button", name="Reset").click()
    button.focus()
    expect(button).to_be_focused()
    page.keyboard.press("Enter")
    assert data(loop)["phase"] == "Test"


def source_zip(name, path="dashboard.js"):
    buffer = BytesIO()
    with ZipFile(buffer, "w") as bundle:
        bundle.writestr(path, "console.log('INTEGRATION_ARCHIVE_MUST_STAY_INERT');")
        bundle.writestr("notes.txt", "Fictional boundary-case evidence and explanation.")
    return {"name": name, "mimeType": "application/zip", "buffer": buffer.getvalue()}


def assessments(page, other):
    observed = set()
    for screen in screens:
        open_screen(page, screen)
        for form in page.locator(".week-assessment").all():
            activity = form.get_attribute("id")
            observed.add(activity)
            item = records[activity]
            expect(form.locator("legend")).to_have_text(item["question"])
            if item["kind"] == "choice":
                form.get_by_role("radio", name=item["answer"], exact=True).check()
            elif item["kind"] == "exact":
                form.get_by_label("Your response").fill(item["answer"])
            else:
                form.get_by_label("Your response").fill("Reviewed locally: evidence for normal, zero and invalid cases.")
                form.locator('input[type=file]').set_input_files(source_zip("week09-source.zip"))
            form.get_by_role("button", name="Submit response").click()
            expect(form.get_by_role("status")).to_contain_text("Pending review" if item["kind"] == "rubric" else "Correct")
    assert observed == set(records)
    open_screen(other, "l01-s01")
    activity = api + "webdev-w09-c01"
    assert other.request.get(activity).json() == []
    assert page.request.get(activity).json()[0]["status"] == "correct"
    item = records["webdev-w09-c01"]
    form = other.locator("#webdev-w09-c01")
    incorrect = next(option for option in item["options"] if option != item["answer"])
    form.get_by_role("radio", name=incorrect, exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Incorrect")

    endpoint = api + "webdev-w09-m01"
    attempt = page.request.get(endpoint).json()[0]
    review = api + "review"
    params = {"id": attempt["id"]}
    headers = {"Authorization": "Bearer " + token}
    assert other.request.get(review, params=params).status == 403
    criteria = page.request.get(review, params=params, headers=headers).json()["criteria"]
    download = page.request.get(review, params={**params, "download": "project"}, headers=headers)
    with ZipFile(BytesIO(download.body())) as bundle:
        assert "dashboard.js" in bundle.namelist()
    results = [{"score": 0 if index == 0 else criterion["points"], "feedback": "Review the boundary-case evidence."}
               for index, criterion in enumerate(criteria)]
    assert page.request.post(review, headers=headers, data={"id": attempt["id"], "criteria": results}).json()["status"] == "partial"
    open_screen(page, "milestone")
    milestone = page.locator("#webdev-w09-m01")
    milestone.get_by_text("Attempt history").click()
    expect(milestone.get_by_text("Review the boundary-case evidence.", exact=False).first).to_be_visible()
    milestone.get_by_label("Your response").fill("Revised evidence and explanation.")
    milestone.locator('input[type=file]').set_input_files(source_zip("revised-source.zip", "src/tasks.js"))
    milestone.get_by_role("button", name="Submit response").click()
    expect(milestone.get_by_role("status")).to_contain_text("Pending review")
    assert [attempt["status"] for attempt in page.request.get(endpoint).json()] == ["partial", "pending"]
    assert other.request.get(endpoint).json() == []


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"))
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    other = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if "INTEGRATION_ARCHIVE_MUST_STAY_INERT" in message.text else None)
    page.goto(origin + "/courses#course/web-development")
    expect(page.get_by_text("Volume III · JavaScript and Browser Programming")).to_be_visible()
    exercises(page)
    print("PASS thirteen expression values/types, variable states, decision branches, bounded phases, keyboard, reset, restoration and cleanup", flush=True)
    assessments(page, other)
    print("PASS all 30 assessment records, independent histories, protected project archive, rubric feedback and revision", flush=True)
    for width in (1440, 768, 390):
        page.set_viewport_size({"width": width, "height": 900})
        count = 0
        for screen in screens:
            open_screen(page, screen)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (screen, width)
            for diagram in page.locator(".web-development-reading img").all():
                expect(diagram).to_have_js_property("complete", True)
                assert diagram.evaluate("image => Boolean(image.alt && image.naturalWidth > 0)")
                count += 1
            output = os.environ.get("WEEK09_SHOTS")
            if output and any(item["screen"].endswith(screen) for item in placements):
                Path(output).mkdir(parents=True, exist_ok=True)
                page.locator(".wd9-lab").screenshot(path=Path(output) / f"{screen}-{width}.png")
        assert count == 7
        print(f"PASS all Week 09 screens and seven diagrams at {width}px", flush=True)
    open_screen(page, "guided")
    expect(page.get_by_role("link", name="Download the local laboratory files")).to_be_visible()
    for path in ("private/answer_key.json", "private/reference/inventory.js", "lab/inventory.js"):
        assert page.request.get(origin + "/week09/" + path).status == 404
    for number in range(1, 9):
        tag = f"{number:02d}"
        page.goto(origin + f"/courses#course/web-development/webdev-w{tag}-l01-s01")
        expect(page.locator(".lesson-nav [aria-current=step]")).to_have_attribute(
            "href", f"/courses#course/web-development/webdev-w{tag}-l01-s01")
    page.goto(origin + "/courses#course/java21")
    expect(page.locator(".course-intro h1")).to_have_text("Java 21")
    assert not errors, errors
    print("PASS Weeks 01–08 and Java 21 route smoke, starter download and private file denial", flush=True)
    browser.close()
