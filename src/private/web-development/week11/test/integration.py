"""Test Week 11 on a local Courses server with the instructor bundle configured."""
from io import BytesIO
import json
import os
from pathlib import Path
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

origin = os.environ.get("COURSES_ORIGIN", "http://localhost:3001")
package = Path(os.environ["WEEK11_PACKAGE"])
week = Path(__file__).resolve().parents[1]
prefix = "/courses#course/web-development/webdev-w11-"
api = origin + "/week11/api/"
records = {item["qualifiedId"]: item for item in json.loads(
    (package / "private/answer_key.json").read_text())["records"]}
placements = json.loads((week / "placement.json").read_text())
teaching = [f"l{lesson:02d}-s{screen:02d}" for lesson in range(1, 5) for screen in range(1, 3)]
screens = [*teaching, "assessments"]
token = os.environ["WEB_WEEK11_REVIEW_TOKEN"]


def open_screen(page, screen):
    page.goto(origin + prefix + screen)
    expect(page.locator(".lesson-nav [aria-current=step]")).to_have_attribute("href", prefix + screen)


def frame(page, number):
    return page.frame_locator(f"#lab-I0{number} iframe")


def data(lab):
    return json.loads(lab.locator(".wd11-data").inner_text())


def exercises(page):
    open_screen(page, "l01-s01")
    tree = frame(page, 1)
    expect(tree.get_by_role("heading", name="DOM tree and selection")).to_be_visible()
    assert page.locator("#lab-I01 iframe").get_attribute("sandbox") == "allow-scripts allow-forms"
    assert tree.locator("html").evaluate("() => { try { void parent.document.body; return false; } catch { return true; } }")
    assert data(tree)["matchCount"] == 2
    tree.get_by_role("button", name="Add item").click()
    assert data(tree)["snapshotCount"] == 2 and data(tree)["freshCount"] == 3
    tree.get_by_label("Selector").select_option(".missing")
    assert data(tree)["matchCount"] == 0
    tree.get_by_role("button", name="Remove extra").click()
    assert data(tree)["freshCount"] == 2
    tree.get_by_role("button", name="Add item").click()
    marker = page.locator("#lab-I01").element_handle()
    open_screen(page, "l02-s02")
    assert marker.evaluate("node => !node.isConnected && node.childElementCount === 0")
    events = frame(page, 2)
    dispatch = events.get_by_role("button", name="Dispatch click")
    dispatch.focus()
    expect(dispatch).to_be_focused()
    page.keyboard.press("Enter")
    assert [event["phase"] for event in data(events)] == [1, 1, 2, 3, 3]
    assert {event["target"] for event in data(events)} == {"target"}
    assert [event["currentTarget"] for event in data(events)] == ["outer", "inner", "target", "inner", "outer"]
    events.get_by_label("Stop propagation at").select_option("inner capture")
    dispatch.click()
    assert len(data(events)) == 2
    open_screen(page, "l01-s01")
    assert data(tree)["freshCount"] == 3
    tree.get_by_role("button", name="Reset").click()
    assert data(tree)["freshCount"] == 2

    open_screen(page, "l03-s01")
    state = frame(page, 3)
    title = state.get_by_label("Fictional task title")
    title.fill("Read <b>chapter</b>")
    state.get_by_role("button", name="Add task").click()
    expect(title).to_be_focused()
    assert data(state)["total"] == 3
    assert state.locator(".task-row b").count() == 0
    box = state.get_by_role("checkbox", name="Read <b>chapter</b>", exact=True)
    box.check()
    expect(box).to_be_focused()
    assert data(state)["completed"] == 2
    state.get_by_label("Filter").select_option("open")
    assert data(state)["visibleIds"] == [1]
    state.get_by_role("checkbox", name="Read lesson").click()
    expect(state.get_by_text("No open tasks")).to_be_visible()
    state.get_by_label("Filter").select_option("all")
    state.get_by_role("button", name="Delete Review notes").click()
    assert data(state)["total"] == 2

    open_screen(page, "l04-s01")
    repair = frame(page, 4)
    repair.get_by_role("button", name="Complete task").click()
    assert not data(repair)["consistent"]
    repair.get_by_label("Apply repair").check()
    repair.get_by_role("button", name="Complete task").click()
    assert data(repair)["consistent"]
    repair.get_by_label("Defect").select_option("duplicate listeners")
    repair.get_by_label("Apply repair").uncheck()
    repair.get_by_role("button", name="Perform action").click()
    assert data(repair)["calls"] == 2
    repair.get_by_label("Apply repair").check()
    repair.get_by_role("button", name="Perform action").click()
    assert data(repair)["calls"] == 1
    repair.get_by_label("Defect").select_option("markup parsing")
    repair.get_by_label("Apply repair").uncheck()
    repair.get_by_role("button", name="Render title").click()
    assert data(repair)["childElements"] == 1
    repair.get_by_label("Apply repair").check()
    repair.get_by_role("button", name="Render title").click()
    assert data(repair)["literal"] and data(repair)["childElements"] == 0
    open_screen(page, "l03-s01")
    expect(state.get_by_text("Read <b>chapter</b>", exact=True)).to_be_visible()
    page.reload()
    expect(state.get_by_text("Read <b>chapter</b>", exact=True)).to_have_count(0)
    expect(state.get_by_label("Fictional task title")).to_be_visible()
    assert data(state)["total"] == 2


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
                form.locator('input[type=file]').set_input_files(source_zip("week11-source.zip"))
            form.get_by_role("button", name="Submit response").click()
            expect(form.get_by_role("status")).to_contain_text("Pending review" if item["kind"] == "rubric" else "Correct")
    assert observed == set(records)
    open_screen(other, "l01-s01")
    activity = api + "webdev-w11-c01"
    assert other.request.get(activity).json() == []
    assert page.request.get(activity).json()[0]["status"] == "correct"
    item = records["webdev-w11-c01"]
    form = other.locator("#webdev-w11-c01")
    incorrect = next(option for option in item["options"] if option != item["answer"])
    form.get_by_role("radio", name=incorrect, exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Incorrect")

    endpoint = api + "webdev-w11-m01"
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
    milestone = page.locator("#webdev-w11-m01")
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
    expect(page.get_by_text("Week 11 · DOM, Events and Interactive Interfaces")).to_be_visible()
    exercises(page)
    print("PASS native DOM queries, propagation, task state and focus, all three repair cases, sandbox isolation, keyboard, reset, restoration and cleanup", flush=True)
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
            output = os.environ.get("WEEK11_SHOTS")
            if output and any(item["screen"].endswith(screen) for item in placements):
                Path(output).mkdir(parents=True, exist_ok=True)
                child = page.locator(".wd11-frame")
                expect(child.content_frame.get_by_role("heading", level=2).first).to_be_visible()
                assert child.content_frame.locator("html").evaluate("el => el.scrollWidth <= innerWidth")
                child.screenshot(path=Path(output) / f"{screen}-{width}.png")
        assert count == 6
        print(f"PASS all Week 11 screens and six diagrams at {width}px", flush=True)
    open_screen(page, "l04-s02")
    expect(page.get_by_role("link", name="Download the local laboratory files")).to_be_visible()
    for path in ("private/answer_key.json", "private/reference/main.mjs", "lab/logic.mjs", "interactive/frame.html"):
        assert page.request.get(origin + "/week11/" + path).status == 404
    for number in range(1, 11):
        tag = f"{number:02d}"
        page.goto(origin + f"/courses#course/web-development/webdev-w{tag}-l01-s01")
        expect(page.locator(".lesson-nav [aria-current=step]")).to_have_attribute(
            "href", f"/courses#course/web-development/webdev-w{tag}-l01-s01")
    page.goto(origin + "/courses#course/java21")
    expect(page.locator(".course-intro h1")).to_have_text("Java 21")
    assert not errors, errors
    print("PASS Weeks 01–10 and Java 21 route smoke, starter download and private file denial", flush=True)
    browser.close()
