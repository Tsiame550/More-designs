"""Run against a local More Courses instance with the private Week 04 key configured."""
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

WEEK = Path(__file__).resolve().parents[1]
PACKAGE = Path(os.environ["WEEK04_PACKAGE"])
ORIGIN = os.environ.get("COURSES_ORIGIN", "http://localhost:3001")
ROUTE = ORIGIN + "/courses#course/web-development/"
API = ORIGIN + "/week04/api/"
KEYS = {r["id"]: r for r in json.loads((PACKAGE / "private/answer_key.json").read_text())["records"]}
ATTACHMENTS = json.loads((WEEK / "practical-files.json").read_text())
SCREENS = [
    *(f"l{lesson:02d}-s{screen:02d}" for lesson in range(1, 5) for screen in range(1, 3)),
    "practice", "quiz",
]


def open_screen(page, screen):
    url = ROUTE + "webdev-w04-" + screen
    page.goto(url)
    expect(page.locator(".lesson-nav [aria-current=step]")).to_have_attribute("href", url.removeprefix(ORIGIN))


def practice_response(record, index):
    if record == "R01":
        return PACKAGE / "private/reference/repaired.html"
    return PACKAGE / "private/reference/contact.html"


def project_file(name):
    return {"name": name, "mimeType": "application/zip", "buffer": (WEEK / "lab-files.zip").read_bytes()}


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
                for index, label in enumerate(ATTACHMENTS.get(activity, [])):
                    sample = practice_response(activity, index)
                    source = sample.read_text().replace("Metsi", "Independent")
                    form.get_by_label(label, exact=True).set_input_files(
                        {"name": sample.name, "mimeType": "text/html", "buffer": source.encode()}
                    )
                if activity == "M01":
                    expect(form.get_by_role("heading", name="Review criteria")).to_be_visible()
                    expect(form.get_by_text("Independent explanation and honest limitations (5 points)")).to_be_visible()
                    form.get_by_label("Project ZIP").set_input_files(project_file("original-site.zip"))
            form.get_by_role("button", name="Submit response").click()
            expect(form.get_by_role("status")).to_contain_text(
                "Pending review" if key["kind"] == "rubric" else "Correct"
            )
    assert observed == set(KEYS)
    open_screen(other, "l01-s01")
    url = API + "webdev-w04-c01"
    assert other.request.get(url).json() == []
    assert page.request.get(url).json()[0]["status"] == "correct"
    first = other.locator("#webdev-w04-c01")
    key = KEYS["C01"]
    if key["kind"] == "choice":
        wrong = next(option for option in key["options"] if option != key["answer"])
        first.get_by_role("radio", name=wrong, exact=True).check()
    else:
        first.get_by_label("Your response").fill("Incorrect example")
    first.get_by_role("button", name="Submit response").click()
    expect(first.get_by_role("status")).to_contain_text("Incorrect")

    url = API + "webdev-w04-m01"
    attempt = page.request.get(url).json()[0]
    assert attempt["score"] is None
    assert attempt["points"] == 100 and attempt["archive"]["name"] == "original-site.zip"
    assert "data" not in attempt["archive"]
    review = API + "review"
    assert other.request.get(review, params={"id": attempt["id"]}).status == 403
    token = os.environ["WEB_WEEK04_REVIEW_TOKEN"]
    headers = {"Authorization": "Bearer " + token}
    criteria = page.request.get(review, params={"id": attempt["id"]}, headers=headers).json()["criteria"]
    assert sum(item["points"] for item in criteria) == 100
    assert other.request.get(review, params={"id": attempt["id"], "download": "project"}).status == 403
    archive = page.request.get(review, params={"id": attempt["id"], "download": "project"}, headers=headers)
    assert archive.status == 200 and archive.body() == project_file("original-site.zip")["buffer"]
    assert page.request.get(API + "webdev-w04-lab01").json()[0]["files"][0]["source"]
    results = [{"score": 0 if i == 0 else criterion["points"], "feedback": "Check the evidence for this criterion."}
               for i, criterion in enumerate(criteria)]
    response = page.request.post(review, data={"id": attempt["id"], "criteria": results}, headers=headers)
    assert response.status == 200 and response.json()["status"] == "partial"
    page.reload()
    open_screen(page, "l04-s02")
    milestone = page.locator("#webdev-w04-m01")
    milestone.get_by_text("Attempt history").click()
    expect(milestone.get_by_text("Check the evidence for this criterion.", exact=False).first).to_be_visible()
    milestone.get_by_label("Your response").fill("Revised browser evidence and a description of my changes.")
    milestone.get_by_label("Project ZIP").set_input_files(project_file("revised-site.zip"))
    milestone.get_by_role("button", name="Submit response").click()
    expect(milestone.get_by_role("status")).to_contain_text("Pending review")
    history = page.request.get(url).json()
    assert [record["status"] for record in history] == ["partial", "pending"]
    assert [record["archive"]["name"] for record in history] == ["original-site.zip", "revised-site.zip"]
    assert other.request.get(url).json() == []


def labs(page):
    requests = []
    def record(request):
        if request.method == "POST" or "received.html" in request.url:
            requests.append(request.url)
    page.on("request", record)
    open_screen(page, "l01-s02")
    formdata = page.locator("#lab-I01")
    data = lambda: json.loads(formdata.locator(".data-output").inner_text())
    assert data() == [["service", "brakes"], ["note", ""]]
    formdata.get_by_label("Choose a service").select_option("tyres")
    formdata.get_by_label("Include extra check").check()
    formdata.get_by_label("Fictional note").fill("fictional demonstration")
    assert ["note", "fictional demonstration"] in data()
    formdata.get_by_label("Disable note field").check()
    assert not any(name == "note" for name, _ in data())
    formdata.get_by_label("Illustrative HTTP method").select_option("post")
    formdata.get_by_role("button", name="Inspect submission").click()
    assert ["intent", "preview"] in data()
    expect(formdata.get_by_role("status")).to_contain_text("No request sent")
    open_screen(page, "l02-s01")
    open_screen(page, "l01-s02")
    expect(formdata.get_by_label("Choose a service")).to_have_value("tyres")
    expect(formdata.get_by_label("Fictional note")).to_have_value("")

    open_screen(page, "l02-s02")
    validation = page.locator("#lab-I02")
    number = validation.get_by_label("Number of bicycles")
    email = validation.get_by_label("Example email")
    for value, flag in [("0", "rangeUnderflow"), ("4", "rangeOverflow"), ("1.5", "stepMismatch"), ("", "valueMissing")]:
        number.fill(value)
        expect(validation.locator("pre")).to_contain_text(flag)
        validation.get_by_role("button", name="Preview booking").click()
        expect(validation.locator(".receipt")).to_have_text("Native validation blocked submission.")
    number.fill("2")
    email.fill("fictional")
    expect(validation.locator("pre")).to_contain_text("typeMismatch")
    validation.get_by_label("Disable email field").check()
    validation.get_by_role("button", name="Preview booking").click()
    expect(validation.locator(".receipt")).to_contain_text("Nothing sent")

    open_screen(page, "l03-s01")
    focus = page.locator("#lab-I03")
    focus.get_by_role("link", name="Workshop information").focus()
    page.keyboard.press("Tab")
    code = focus.get_by_label("Booking code")
    expect(code).to_be_focused()
    assert code.evaluate("node => getComputedStyle(node).outlineStyle !== 'none'")
    page.keyboard.press("Tab")
    page.keyboard.press("Space")
    expect(focus.get_by_label("Extra check")).to_be_checked()
    page.keyboard.press("Tab")
    expect(focus.get_by_role("button", name="Preview")).to_be_focused()
    page.keyboard.press("Enter")
    expect(focus.get_by_role("status")).to_contain_text("activated locally")
    page.keyboard.press("Shift+Tab")
    expect(focus.get_by_label("Extra check")).to_be_focused()

    open_screen(page, "l03-s02")
    checker = page.locator("#lab-I04")
    expect(checker.get_by_role("status")).to_contain_text("0/5")
    checker.get_by_label("Markup version").select_option("improved")
    expect(checker.get_by_role("status")).to_contain_text("5/5")
    expect(checker.get_by_role("status")).to_contain_text("Manually check")
    assert checker.locator("iframe").get_attribute("sandbox") == "allow-same-origin"
    example = checker.frame_locator("iframe")
    expect(example.get_by_role("navigation", name="Primary")).to_have_count(1)
    expect(example.get_by_role("main")).to_have_count(1)
    expect(example.get_by_role("textbox", name="Booking code")).to_have_count(1)
    open_screen(page, "l04-s01")
    expect(page.get_by_role("link", name="Download the local laboratory files")).to_be_visible()
    open_screen(page, "l04-s02")
    expect(page.get_by_text("git diff --cached", exact=False).first).to_be_visible()
    assert page.request.get(ORIGIN + "/week04/lab-files.zip").status == 200
    for hidden in ("private/answer_key.json", "private/reference/index.html", "lab/contact.html"):
        assert page.request.get(ORIGIN + "/week04/" + hidden).status == 404
    assert requests == []
    page.remove_listener("request", record)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"))
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    other = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ORIGIN + "/courses#course/web-development")
    expect(page.get_by_text("Week 4 · Forms, Accessibility and Website Structure")).to_be_visible()
    labs(page)
    print("PASS actual FormData, native validation, keyboard and visible focus, DOM checker, no form requests", flush=True)
    assessments(page, other)
    print("PASS all 30 assessments, literal prompts, accepted alternatives, two session histories, 100-point rubric, protected ZIP download and revision", flush=True)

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
            output = os.environ.get("WEEK04_SCREENSHOTS")
            if output and screen in ("l01-s02", "l02-s02", "l03-s01", "l03-s02", "l04-s02"):
                Path(output).mkdir(parents=True, exist_ok=True)
                page.evaluate("window.scrollTo(0, 0)")
                page.screenshot(path=Path(output) / f"{screen}-{width}.png", full_page=True)
        assert diagrams == 5
        print(f"PASS all screens and five diagrams at {width}px", flush=True)

    page.goto(ORIGIN + "/courses#course/web-development/webdev-w01-l01-s01")
    expect(page.locator(".lesson-content h1")).to_have_text("When two computers need to communicate")
    expect(page.locator("#webdev-w01-c01")).to_be_visible()
    page.goto(ORIGIN + "/courses#course/web-development/webdev-w02-l01-s02")
    expect(page.get_by_label("HTML source")).to_be_visible()
    page.goto(ORIGIN + "/courses#course/web-development/webdev-w03-l03-s02")
    expect(page.get_by_role("heading", name="Transcript", exact=True)).to_be_visible()
    page.goto(ORIGIN + "/courses#course/java21")
    expect(page.locator(".course-intro h1")).to_have_text("Java 21")
    assert not errors, errors
    print("PASS Weeks 01–03 and Java course smoke checks", flush=True)
    browser.close()
