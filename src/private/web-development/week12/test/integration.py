"""Test Week 12 on a local Courses server with the instructor bundle configured."""
from io import BytesIO
import json
import os
from pathlib import Path
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

origin = os.environ.get("COURSES_ORIGIN", "http://localhost:3001")
package = Path(os.environ["WEEK12_PACKAGE"])
week = Path(__file__).resolve().parents[1]
prefix = "/courses#course/web-development/webdev-w12-"
api = origin + "/week12/api/"
records = {item["qualifiedId"]: item for item in json.loads(
    (package / "private/answer_key.json").read_text())["records"]}
placements = json.loads((week / "placement.json").read_text())
teaching = [f"l{lesson:02d}-s{screen:02d}" for lesson in range(1, 5) for screen in range(1, 3)]
screens = [*teaching, "practice", "guided", "repair", "mastery", "quiz", "project"]
token = os.environ["WEB_WEEK12_REVIEW_TOKEN"]


def open_screen(page, screen):
    page.goto(origin + prefix + screen)
    expect(page.locator(".lesson-nav [aria-current=step]")).to_have_attribute("href", prefix + screen)


def frame(page, number):
    return page.frame_locator(f"#lab-I0{number} iframe")


def data(lab):
    return json.loads(lab.locator(".wd12-data").inner_text())


def exercises(page):
    requests = []
    def record(request):
        if request.frame.parent_frame:
            requests.append(request.url)
    page.on("request", record)

    open_screen(page, "l01-s01")
    timeline = frame(page, 1)
    expect(timeline.get_by_role("heading", name="Promise timeline")).to_be_visible()
    assert page.locator("#lab-I01 iframe").get_attribute("sandbox") == "allow-scripts"
    assert timeline.locator("html").evaluate("() => { try { void parent.document.body; return false; } catch { return true; } }")
    timeline.get_by_label("Delay").select_option("0")
    timeline.get_by_role("button", name="Run").press("Enter")
    expect(timeline.locator("pre")).to_contain_text("D: timer")
    assert data(timeline)["order"] == ["A: start", "B: end", "C: promise", "D: timer"]
    timeline.get_by_label("Delay").select_option("600")
    timeline.get_by_role("button", name="Run").click()
    timeline.get_by_role("button", name="Probe").click()
    expect(timeline.locator("pre")).to_contain_text("Probe: interface responsive")
    marker = page.locator("#lab-I01").element_handle()

    open_screen(page, "l02-s02")
    assert marker.evaluate("node => !node.isConnected && node.childElementCount === 0")
    fixture = frame(page, 2)
    for name, phase, category, status in [
        ("success", "success", None, 200), ("empty", "empty", None, 200),
        ("404", "error", "http", 404), ("500", "error", "http", 500),
        ("network", "error", "network", None), ("invalid-json", "error", "json", 200),
        ("invalid-shape", "error", "shape", 200),
    ]:
        fixture.get_by_label("Fixture").select_option(name)
        fixture.get_by_role("button", name="Request", exact=True).click()
        expect(fixture.locator("pre")).to_contain_text(f'"phase": "{phase}"')
        observed = data(fixture)
        assert (observed["category"], observed["status"]) == (category, status)

    open_screen(page, "l03-s01")
    loader = frame(page, 3)
    loader.get_by_label("Fixture").select_option("500")
    loader.get_by_role("button", name="Load", exact=True).click()
    expect(loader.locator("pre")).to_contain_text('"phase": "loading"')
    expect(loader.locator("pre")).to_contain_text('"phase": "error"')
    loader.get_by_label("Fixture").select_option("success")
    loader.get_by_role("button", name="Retry", exact=True).click()
    expect(loader.locator("pre")).to_contain_text('"phase": "success"')
    loader.get_by_role("button", name="Load", exact=True).click()
    loader.get_by_role("button", name="Cancel", exact=True).click()
    expect(loader.locator("pre")).to_contain_text('"category": "cancelled"')
    for guard in ("on", "off"):
        loader.get_by_label("Race guard").select_option(guard)
        loader.get_by_role("button", name="Race: late success").click()
        expect(loader.locator("pre")).to_contain_text("A finished")
        assert data(loader)["first"].startswith("B:" if guard == "on" else "A:")
        loader.get_by_role("button", name="Race: late error").click()
        expect(loader.locator("pre")).to_contain_text("A finished")
        assert data(loader)["phase"] == ("success" if guard == "on" else "error")

    open_screen(page, "l04-s01")
    storage = frame(page, 4)
    storage.get_by_label("Filter").select_option("open")
    storage.get_by_role("button", name="Save", exact=True).click()
    assert data(storage)["loaded"]["filter"] == "open"
    storage.get_by_role("button", name="Inject corrupt JSON").click()
    assert data(storage)["reason"] == "corrupt"
    storage.get_by_role("button", name="Toggle denied storage").click()
    assert data(storage)["reason"] == "unavailable"
    storage.get_by_role("button", name="Native storage probe").click()
    assert data(storage)["native"] == "SecurityError"
    open_screen(page, "l01-s01")
    expect(timeline.get_by_label("Delay")).to_have_value("600")
    assert data(timeline)["order"] == []
    timeline.get_by_role("button", name="Reset").click()
    expect(timeline.get_by_label("Delay")).to_have_value("150")
    open_screen(page, "l04-s01")
    expect(storage.get_by_label("Filter")).to_have_value("open")
    page.remove_listener("request", record)
    assert not requests, requests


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
                form.locator('input[type=file]').set_input_files(source_zip("week12-source.zip"))
            form.get_by_role("button", name="Submit response").click()
            expect(form.get_by_role("status")).to_contain_text("Pending review" if item["kind"] == "rubric" else "Correct")
    assert observed == set(records)
    open_screen(other, "l01-s01")
    activity = api + "webdev-w12-c01"
    assert other.request.get(activity).json() == []
    assert page.request.get(activity).json()[0]["status"] == "correct"
    item = records["webdev-w12-c01"]
    form = other.locator("#webdev-w12-c01")
    incorrect = next(option for option in item["options"] if option != item["answer"])
    form.get_by_role("radio", name=incorrect, exact=True).check()
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Incorrect")

    endpoint = api + "webdev-w12-m01"
    attempt = page.request.get(endpoint).json()[0]
    review = api + "review"
    params = {"id": attempt["id"]}
    headers = {"Authorization": "Bearer " + token}
    assert other.request.get(review, params=params).status == 403
    criteria = page.request.get(review, params=params, headers=headers).json()["criteria"]
    assert sum(item["points"] for item in criteria) == 100
    download = page.request.get(review, params={**params, "download": "project"}, headers=headers)
    with ZipFile(BytesIO(download.body())) as bundle:
        assert "logic.mjs" in bundle.namelist()
    results = [{"score": 0 if index == 0 else criterion["points"], "feedback": "Review the boundary-case evidence."}
               for index, criterion in enumerate(criteria)]
    assert page.request.post(review, headers=headers, data={"id": attempt["id"], "criteria": results}).json()["status"] == "partial"
    open_screen(page, "project")
    page.reload()
    milestone = page.locator("#webdev-w12-m01")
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
    expect(page.locator("details[data-week-id=webdev-w12] summary").get_by_text("Asynchronous JavaScript, Fetch, APIs and Browser Storage")).to_be_visible()
    exercises(page)
    print("PASS actual callback order, 7 Response scenarios, both guarded races, native storage denial and cleanup, keyboard, reset, restoration and cleanup", flush=True)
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
            output = os.environ.get("WEEK12_SHOTS")
            if output and any(item["screen"].endswith(screen) for item in placements):
                Path(output).mkdir(parents=True, exist_ok=True)
                child = page.locator(".wd12-frame")
                expect(child.content_frame.get_by_role("heading", level=2).first).to_be_visible()
                assert child.content_frame.locator("html").evaluate("el => el.scrollWidth <= innerWidth")
                child.screenshot(path=Path(output) / f"{screen}-{width}.png")
        assert count == 6
        print(f"PASS all Week 12 screens and six diagrams at {width}px", flush=True)
    open_screen(page, "guided")
    expect(page.get_by_role("link", name="Download the local laboratory files")).to_be_visible()
    for path in ("private/answer_key.json", "private/reference/main.mjs", "lab/logic.mjs", "interactive/frame.html"):
        assert page.request.get(origin + "/week12/" + path).status == 404
    for number in range(1, 12):
        tag = f"{number:02d}"
        page.goto(origin + f"/courses#course/web-development/webdev-w{tag}-l01-s01")
        expect(page.locator(".lesson-nav [aria-current=step]")).to_have_attribute(
            "href", f"/courses#course/web-development/webdev-w{tag}-l01-s01")
    page.goto(origin + "/courses#course/java21")
    expect(page.locator(".course-intro h1")).to_have_text("Java 21")
    assert not errors, errors
    print("PASS Weeks 01–11 and Java 21 route smoke, starter download and private file denial", flush=True)
    browser.close()
