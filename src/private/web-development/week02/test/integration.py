"""Run against a local More Courses instance with the private Week 02 key configured."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

WEEK = Path(__file__).resolve().parents[1]
PACKAGE = Path(os.environ["WEEK02_PACKAGE"])
ORIGIN = os.environ.get("COURSES_ORIGIN", "http://localhost:3001")
ROUTE = ORIGIN + "/courses#course/web-development/"
API = ORIGIN + "/week02/api/"
KEYS = {r["id"]: r for r in json.loads((PACKAGE / "private/answer_key.json").read_text())["records"]}
ATTACHMENTS = json.loads((WEEK / "practical-files.json").read_text())
SCREENS = [
    *(f"l{lesson:02d}-s{screen:02d}" for lesson in range(1, 5) for screen in range(1, 3)),
    "practice", "quiz", "mastery",
]


def open_screen(page, screen):
    url = ROUTE + "webdev-w02-" + screen
    page.goto(url)
    expect(page.locator(".lesson-nav [aria-current=step]")).to_have_attribute("href", url.removeprefix(ORIGIN))


def practice_response(record, index):
    if record == "R01":
        return PACKAGE / "private/reference/repair/repaired.html"
    return PACKAGE / ("private/reference/index.html" if index == 0 else "private/reference/services/index.html")


def assessments(page, other):
    observed = set()
    for screen in SCREENS:
        open_screen(page, screen)
        for form in page.locator(".week-assessment").all():
            activity = form.get_attribute("id").split("-")[-1].upper()
            observed.add(activity)
            key = KEYS[activity]
            expect(form.locator("legend")).to_have_text(key["question"])
            if key["kind"] == "choice":
                form.get_by_role("radio", name=key["answer"], exact=True).check()
            elif key["kind"] == "exact":
                variants = key.get("acceptedAlternatives") or [key["answer"]]
                form.get_by_label("Your response").fill(" " + variants[0] + " ")
            else:
                form.get_by_label("Your response").fill("My browser check and explanation for this review.")
                for index, label in enumerate(ATTACHMENTS[activity]):
                    sample = practice_response(activity, index)
                    source = sample.read_text().replace("Metsi", "Independent")
                    form.get_by_label(label, exact=True).set_input_files(
                        {"name": sample.name, "mimeType": "text/html", "buffer": source.encode()}
                    )
            form.get_by_role("button", name="Submit response").click()
            expect(form.get_by_role("status")).to_contain_text(
                "Pending review" if key["kind"] == "rubric" else "Correct"
            )
    assert observed == set(KEYS)
    open_screen(other, "l01-s01")
    url = API + "webdev-w02-c01"
    assert other.request.get(url).json() == []
    assert page.request.get(url).json()[0]["status"] == "correct"
    other.locator("#webdev-w02-c01").get_by_label("Your response").fill("<p>")
    other.locator("#webdev-w02-c01").get_by_role("button", name="Submit response").click()
    expect(other.locator("#webdev-w02-c01 [role=status]")).to_contain_text("Incorrect")

    open_screen(other, "practice")
    exact_path = other.locator("#webdev-w02-p06")
    exact_path.get_by_label("Your response").fill("Services/index.html")
    exact_path.get_by_role("button", name="Submit response").click()
    expect(exact_path.get_by_role("status")).to_contain_text("Incorrect")
    assert page.request.get(API + "webdev-w02-p06").json()[0]["status"] == "correct"

    url = API + "webdev-w02-m01"
    attempt = page.request.get(url).json()[0]
    assert attempt["score"] is None
    assert len(attempt["files"]) == 2 and "Independent" in attempt["files"][0]["source"]
    review = API + "review"
    assert other.request.get(review, params={"id": attempt["id"]}).status == 403
    token = os.environ["WEB_WEEK02_REVIEW_TOKEN"]
    headers = {"Authorization": "Bearer " + token}
    criteria = page.request.get(review, params={"id": attempt["id"]}, headers=headers).json()["criteria"]
    results = [{"score": 0 if i == 0 else criterion["points"], "feedback": "Check the evidence for this criterion."}
               for i, criterion in enumerate(criteria)]
    response = page.request.post(review, data={"id": attempt["id"], "criteria": results}, headers=headers)
    assert response.status == 200 and response.json()["status"] == "partial"
    page.reload()
    milestone = page.locator("#webdev-w02-m01")
    milestone.get_by_text("Attempt history").click()
    expect(milestone.get_by_text("Check the evidence for this criterion.", exact=False).first).to_be_visible()
    milestone.get_by_label("Your response").fill("Revised browser evidence and a description of my changes.")
    for index, label in enumerate(ATTACHMENTS["M01"]):
        milestone.get_by_label(label, exact=True).set_input_files(practice_response("M01", index))
    milestone.get_by_role("button", name="Submit response").click()
    expect(milestone.get_by_role("status")).to_contain_text("Pending review")
    assert [record["status"] for record in page.request.get(url).json()] == ["partial", "pending"]
    assert other.request.get(url).json() == []


def labs(page):
    external_attempts = []
    page.route("https://example.invalid/**", lambda route: (external_attempts.append(route.request.url), route.abort()))
    open_screen(page, "l01-s02")
    editor = page.locator("#lab-I01")
    label = editor.get_by_label("HTML source")
    frame = editor.frame_locator("iframe")
    expect(editor.locator("iframe")).to_have_attribute("sandbox", "")
    label.fill('<p>Safe words</p><img src="https://example.invalid/blocked">')
    editor.get_by_role("button", name="Render").click()
    expect(editor.get_by_role("status")).to_contain_text("Use only")
    expect(frame.locator("img")).to_have_count(0)
    label.fill("<ul>" * 28 + "<li>Too deep</li>" + "</ul>" * 28)
    editor.get_by_role("button", name="Render").click()
    expect(editor.get_by_role("status")).to_contain_text("deeply nested")
    label.fill("<h1>Rendered draft</h1><p>Example</p>")
    editor.get_by_role("button", name="Render").focus()
    page.keyboard.press("Enter")
    expect(frame.get_by_role("heading")).to_have_text("Rendered draft")
    label.fill("<h1>Unsaved draft</h1>")
    open_screen(page, "l02-s01")
    open_screen(page, "l01-s02")
    expect(frame.get_by_role("heading")).to_have_text("Rendered draft")
    assert not external_attempts
    editor.get_by_role("button", name="Reset").click()

    open_screen(page, "l02-s02")
    mapping = page.locator("#lab-I02")
    mapping.get_by_label("Tab title").fill("Saved title")
    mapping.get_by_label("Visible heading").fill("Visible text")
    expect(mapping.frame_locator("iframe").get_by_role("heading")).to_have_text("Visible text")
    assert mapping.frame_locator("iframe").locator("title").text_content() == "Saved title"
    tree = page.locator("#lab-I03")
    tree.get_by_role("button", name="<strong>", exact=True).click()
    expect(tree.get_by_role("status")).to_contain_text("child of <p>")

    open_screen(page, "l03-s02")
    paths = page.locator("#lab-I04")
    real = paths.frame_locator("iframe")
    expect(paths.locator("iframe")).to_have_attribute("sandbox", "")
    expected = urlsplit(ORIGIN).hostname
    assert paths.locator("iframe").get_attribute("src").startswith(f"http://{expected}:4179/week02/")
    real.get_by_role("link", name="View our services").focus()
    page.keyboard.press("Enter")
    expect(real.get_by_role("heading", name="Our services")).to_be_visible()
    real.get_by_role("link", name="Return home").click()
    expect(real.get_by_role("heading", name="Metsi Bicycle Workshop")).to_be_visible()
    real.get_by_role("link", name="Opening hours").click()
    expect(real.locator("#hours")).to_be_visible()
    assert page.request.get(ORIGIN + "/week02/interactive/fixtures/index.html").status == 404
    assert page.request.get(ORIGIN + "/week02/private/answer_key.json").status == 404
    assert page.request.get(ORIGIN + "/week02/private/reference/index.html").status == 404
    assert page.request.get(ORIGIN + "/week02/lab-files.zip").status == 200


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"))
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    other = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ORIGIN + "/courses#course/web-development")
    expect(page.get_by_text("Week 2 · HTML from First Principles")).to_be_visible()
    labs(page)
    print("PASS restricted HTML, source mapping, parsed tree, keyboard and actual sandboxed relative navigation", flush=True)
    assessments(page, other)
    print("PASS all 30 assessments, HTML literals, accepted alternatives, two session histories, rubric files and revision", flush=True)

    for width in (1440, 768, 390):
        page.set_viewport_size({"width": width, "height": 900})
        diagrams = 0
        for screen in SCREENS:
            open_screen(page, screen)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            for image in page.locator(".web-development-reading img").all():
                expect(image).to_have_js_property("complete", True)
                assert image.evaluate("image => image.naturalWidth > 0 && image.alt")
                diagrams += 1
            output = os.environ.get("WEEK02_SCREENSHOTS")
            if output and screen in ("l01-s02", "l02-s02", "l03-s02"):
                Path(output).mkdir(parents=True, exist_ok=True)
                page.evaluate("window.scrollTo(0, 0)")
                page.screenshot(path=Path(output) / f"{screen}-{width}.png", full_page=True)
        assert diagrams == 5
        print(f"PASS all screens and five diagrams at {width}px", flush=True)

    page.goto(ORIGIN + "/courses#course/web-development/webdev-w01-l01-s01")
    expect(page.locator(".lesson-content h1")).to_have_text("When two computers need to communicate")
    expect(page.locator("#webdev-w01-c01")).to_be_visible()
    page.goto(ORIGIN + "/courses#course/java21")
    expect(page.locator(".course-intro h1")).to_have_text("Java 21")
    assert not errors, errors
    print("PASS Week 01 and Java course smoke checks", flush=True)
    browser.close()
