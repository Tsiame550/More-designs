"""Test Week 10 on a local Courses server with the instructor bundle configured."""
from io import BytesIO
import json
import os
from pathlib import Path
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

origin = os.environ.get("COURSES_ORIGIN", "http://localhost:3001")
package = Path(os.environ["WEEK10_PACKAGE"])
week = Path(__file__).resolve().parents[1]
prefix = "/courses#course/web-development/webdev-w10-"
api = origin + "/week10/api/"
records = {item["qualifiedId"]: item for item in json.loads(
    (package / "private/answer_key.json").read_text())["records"]}
placements = json.loads((week / "placement.json").read_text())
teaching = [f"l{lesson:02d}-s{screen:02d}" for lesson in range(1, 5) for screen in range(1, 3)]
screens = [*teaching, "assessments"]
token = os.environ["WEB_WEEK10_REVIEW_TOKEN"]


def open_screen(page, screen):
    page.goto(origin + prefix + screen)
    expect(page.locator(".lesson-nav [aria-current=step]")).to_have_attribute("href", prefix + screen)


def data(lab):
    return json.loads(lab.locator(".wd10-data").inner_text())


def exercises(page):
    open_screen(page, "l01-s01")
    trace = page.locator("#lab-I01")
    expect(trace.locator(".wd10-lab")).to_be_visible()
    advance = trace.get_by_role("button", name="Next step")
    advance.focus()
    expect(advance).to_be_focused()
    page.keyboard.press("Enter")
    assert data(trace)["phase"] == "Enter remaining"
    while advance.is_enabled():
        advance.click()
    assert data(trace)["result"] == 10
    trace.get_by_role("button", name="Previous").click()
    assert data(trace)["stack"] == ["main", "double"]
    handle = trace.element_handle()
    open_screen(page, "l02-s02")
    assert handle.evaluate("node => !node.isConnected && node.childElementCount === 0")
    open_screen(page, "l01-s01")
    assert data(trace)["stack"] == ["main", "double"]
    trace.get_by_label("Total tasks").select_option("0")
    while advance.is_enabled():
        advance.click()
    assert data(trace)["result"] == 0
    trace.get_by_role("button", name="Reset").click()
    assert data(trace)["phase"] == "Before call"

    open_screen(page, "l02-s02")
    arrays = page.locator("#lab-I02")
    for method, result in [("map", [30, 60, 90]), ("filter", [30, 45]), ("find", 30), ("reduce", 90)]:
        arrays.get_by_label("Operation").select_option(method)
        button = arrays.get_by_role("button", name="Next step")
        while button.is_enabled():
            button.click()
        assert data(arrays)["result"] == result
    arrays.get_by_label("Dataset").select_option("ties")
    arrays.get_by_label("Operation").select_option("find")
    arrays.get_by_role("button", name="Next step").click()
    assert data(arrays)["result"] == 30
    assert len(data(arrays)["visits"]) == 1
    arrays.get_by_label("Dataset").select_option("empty")
    assert data(arrays)["result"] == "undefined"
    arrays.get_by_label("Operation").select_option("reduce")
    assert data(arrays)["result"] == 0

    open_screen(page, "l03-s02")
    copies = page.locator("#lab-I03")
    for mode, outer, nested, minutes in [("alias", True, True, 30), ("shallow", False, True, 30),
                                          ("nested", False, False, 15)]:
        copies.get_by_label("Copy method").select_option(mode)
        current = data(copies)
        assert (current["sameOuter"], current["sameNested"], current["original"]["details"]["minutes"]) == (outer, nested, minutes)

    responses = []
    page.on("response", lambda response: responses.append(response) if "/week10/interactive/modules/" in response.url else None)
    open_screen(page, "l04-s01")
    modules = page.locator("#lab-I04")
    expect(modules.locator(".wd10-data")).to_contain_text('"status": "success"')
    assert data(modules)["result"] == {"total": 3, "completed": 1}
    modules.get_by_label("Module graph").select_option("wrong-name")
    expect(modules.locator(".wd10-data")).to_contain_text('"error": "SyntaxError"')
    handle = modules.element_handle()
    modules.get_by_label("Module graph").select_option("missing-file")
    expect(modules.locator(".wd10-data")).to_contain_text('"status": "failed"')
    assert any(response.url.endswith("/absent-data.mjs") and response.status == 404 for response in responses)
    assert any(response.url.endswith("/valid.mjs") and response.headers["content-type"].startswith("text/javascript")
               for response in responses)
    open_screen(page, "l04-s02")
    assert handle.evaluate("node => !node.isConnected && node.childElementCount === 0")
    open_screen(page, "l04-s01")
    expect(modules.locator(".wd10-data")).to_contain_text('"status": "failed"')
    modules.get_by_role("button", name="Reset").click()
    expect(modules.locator(".wd10-data")).to_contain_text('"status": "success"')


def source_zip(name, path="logic.mjs"):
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
                form.locator('input[type=file]').set_input_files(source_zip("week10-source.zip"))
            form.get_by_role("button", name="Submit response").click()
            expect(form.get_by_role("status")).to_contain_text("Pending review" if item["kind"] == "rubric" else "Correct")
    assert observed == set(records)
    open_screen(other, "l01-s01")
    activity = api + "webdev-w10-c01"
    assert other.request.get(activity).json() == []
    assert page.request.get(activity).json()[0]["status"] == "correct"
    item = records["webdev-w10-c01"]
    form = other.locator("#webdev-w10-c01")
    incorrect = next(option for option in item["options"] if option != item["answer"])
    form.get_by_role("radio", name=incorrect, exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Incorrect")

    endpoint = api + "webdev-w10-m01"
    attempt = page.request.get(endpoint).json()[0]
    review = api + "review"
    params = {"id": attempt["id"]}
    headers = {"Authorization": "Bearer " + token}
    assert other.request.get(review, params=params).status == 403
    criteria = page.request.get(review, params=params, headers=headers).json()["criteria"]
    download = page.request.get(review, params={**params, "download": "project"}, headers=headers)
    with ZipFile(BytesIO(download.body())) as bundle:
        assert "logic.mjs" in bundle.namelist()
    results = [{"score": 0 if index == 0 else criterion["points"], "feedback": "Review the boundary-case evidence."}
               for index, criterion in enumerate(criteria)]
    assert page.request.post(review, headers=headers, data={"id": attempt["id"], "criteria": results}).json()["status"] == "partial"
    open_screen(page, "l04-s02")
    milestone = page.locator("#webdev-w10-m01")
    milestone.get_by_text("Attempt history").click()
    expect(milestone.get_by_text("Review the boundary-case evidence.", exact=False).first).to_be_visible()
    milestone.get_by_label("Your response").fill("Revised evidence and explanation.")
    milestone.locator('input[type=file]').set_input_files(source_zip("revised-source.zip", "src/tasks.mjs"))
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
    expect(page.get_by_text("Week 10 · Functions, Arrays, Objects and Modules")).to_be_visible()
    exercises(page)
    print("PASS function returns, native array callbacks, identity comparisons, native HTTP module success and failure, keyboard, reset, restoration and cleanup", flush=True)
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
            output = os.environ.get("WEEK10_SHOTS")
            if output and any(item["screen"].endswith(screen) for item in placements):
                Path(output).mkdir(parents=True, exist_ok=True)
                page.locator(".wd10-lab").screenshot(path=Path(output) / f"{screen}-{width}.png")
        assert count == 7
        print(f"PASS all Week 10 screens and seven diagrams at {width}px", flush=True)
    open_screen(page, "l04-s02")
    expect(page.get_by_role("link", name="Download the local laboratory files")).to_be_visible()
    for path in ("private/answer_key.json", "private/reference/logic.mjs", "lab/logic.mjs", "interactive/modules/absent-data.mjs"):
        assert page.request.get(origin + "/week10/" + path).status == 404
    for number in range(1, 10):
        tag = f"{number:02d}"
        page.goto(origin + f"/courses#course/web-development/webdev-w{tag}-l01-s01")
        expect(page.locator(".lesson-nav [aria-current=step]")).to_have_attribute(
            "href", f"/courses#course/web-development/webdev-w{tag}-l01-s01")
    page.goto(origin + "/courses#course/java21")
    expect(page.locator(".course-intro h1")).to_have_text("Java 21")
    assert not errors, errors
    print("PASS Weeks 01–09 and Java 21 route smoke, starter download and private file denial", flush=True)
    browser.close()
