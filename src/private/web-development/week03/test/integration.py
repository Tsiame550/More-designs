"""Run against a local More Courses instance with the private Week 03 key configured."""
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

WEEK = Path(__file__).resolve().parents[1]
PACKAGE = Path(os.environ["WEEK03_PACKAGE"])
ORIGIN = os.environ.get("COURSES_ORIGIN", "http://localhost:3001")
ROUTE = ORIGIN + "/courses#course/web-development/"
API = ORIGIN + "/week03/api/"
KEYS = {r["id"]: r for r in json.loads((PACKAGE / "private/answer_key.json").read_text())["records"]}
ATTACHMENTS = json.loads((WEEK / "practical-files.json").read_text())
SCREENS = [
    *(f"l{lesson:02d}-s{screen:02d}" for lesson in range(1, 5) for screen in range(1, 3)),
    "practice", "quiz", "mastery",
]


def open_screen(page, screen):
    url = ROUTE + "webdev-w03-" + screen
    page.goto(url)
    expect(page.locator(".lesson-nav [aria-current=step]")).to_have_attribute("href", url.removeprefix(ORIGIN))


def practice_response(record, index):
    if record == "R01":
        return PACKAGE / "private/reference/repaired.html"
    return PACKAGE / "private/reference" / ["index.html", "portfolio.html", "information.html"][index]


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
    url = API + "webdev-w03-c01"
    assert other.request.get(url).json() == []
    assert page.request.get(url).json()[0]["status"] == "correct"
    first = other.locator("#webdev-w03-c01")
    key = KEYS["C01"]
    if key["kind"] == "choice":
        wrong = next(option for option in key["options"] if option != key["answer"])
        first.get_by_role("radio", name=wrong, exact=True).check()
    else:
        first.get_by_label("Your response").fill("Incorrect example")
    first.get_by_role("button", name="Submit response").click()
    expect(first.get_by_role("status")).to_contain_text("Incorrect")

    url = API + "webdev-w03-m01"
    attempt = page.request.get(url).json()[0]
    assert attempt["score"] is None
    assert len(attempt["files"]) == 3 and "Independent" in attempt["files"][0]["source"]
    review = API + "review"
    assert other.request.get(review, params={"id": attempt["id"]}).status == 403
    token = os.environ["WEB_WEEK03_REVIEW_TOKEN"]
    headers = {"Authorization": "Bearer " + token}
    criteria = page.request.get(review, params={"id": attempt["id"]}, headers=headers).json()["criteria"]
    results = [{"score": 0 if i == 0 else criterion["points"], "feedback": "Check the evidence for this criterion."}
               for i, criterion in enumerate(criteria)]
    response = page.request.post(review, data={"id": attempt["id"], "criteria": results}, headers=headers)
    assert response.status == 200 and response.json()["status"] == "partial"
    page.reload()
    milestone = page.locator("#webdev-w03-m01")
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
    open_screen(page, "l01-s02")
    landmarks = page.locator("#lab-I01")
    f = landmarks.frame_locator("iframe")
    expect(landmarks.locator("iframe")).to_have_attribute("sandbox", "allow-same-origin")
    expect(f.get_by_role("main")).to_have_count(1)
    expect(f.get_by_role("navigation", name="Primary")).to_have_count(1)
    landmarks.get_by_label("Markup version").select_option("generic")
    expect(f.get_by_role("main")).to_have_count(0)
    button = landmarks.get_by_role("button", name="Reset")
    button.focus()
    expect(button).to_be_focused()
    page.keyboard.press("Enter")
    expect(f.get_by_role("main")).to_have_count(1)
    landmarks.get_by_label("Select region").select_option("nav")
    expect(landmarks.get_by_role("status")).to_contain_text("navigation")

    open_screen(page, "l02-s01")
    images = page.locator("#lab-I02")
    img = images.frame_locator("iframe")
    expect(img.locator("img")).to_have_attribute("alt", "A bicycle beside the workshop repair bench")
    images.get_by_label("Image purpose").select_option("decorative")
    expect(img.locator("img")).to_have_attribute("alt", "")
    images.get_by_label("Image purpose").select_option("functional")
    expect(img.get_by_role("link", name="Home")).to_have_count(1)

    open_screen(page, "l02-s02")
    responsive = page.locator("#lab-I03")
    for width, name, natural in [(400, "small", 400), (500, "small", 400), (501, "wide", 800), (700, "wide", 800)]:
        responsive.get_by_label("Preview viewport width").select_option(str(width))
        expect(responsive.locator(".source-result")).to_contain_text(
            f"Actual viewport: {width}px; currentSrc: workshop-{name}.png; natural width: {natural}px."
        )
    page.set_viewport_size({"width": 390, "height": 900})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert responsive.locator("iframe").evaluate("frame => frame.contentWindow.innerWidth") == 700
    responsive.get_by_role("button", name="Reset").click()
    expect(responsive.locator(".source-result")).to_contain_text("Actual viewport: 400px")

    open_screen(page, "l04-s01")
    tables = page.locator("#lab-I04")
    expect(tables.get_by_role("rowheader", name="Saturday")).to_have_attribute("scope", "row")
    expect(tables.get_by_role("columnheader", name="Opens")).to_have_attribute("scope", "col")
    expect(tables.get_by_role("status")).to_contain_text("09:00 — row header: Saturday; column header: Opens.")
    tables.get_by_label("Table markup").select_option("ambiguous")
    open_screen(page, "l04-s02")
    expect(page.get_by_role("link", name="Download the local laboratory files")).to_be_visible()
    open_screen(page, "l04-s01")
    expect(tables.get_by_role("status")).to_contain_text("no explicit")
    tables.get_by_role("button", name="Reset").click()
    assert page.request.get(ORIGIN + "/week03/lab-files.zip").status == 200
    for private in ("private/answer_key.json", "private/reference/index.html", "lab/repair.html"):
        assert page.request.get(ORIGIN + "/week03/" + private).status == 404


def media(page):
    open_screen(page, "l03-s02")
    video = page.locator(".web-development-reading video")
    audio = page.locator(".web-development-reading audio")
    transcript = "Welcome to the workshop. Choose a service before booking."
    expect(page.get_by_role("heading", name="Transcript", exact=True)).to_be_visible()
    expect(page.get_by_text(transcript, exact=True)).to_be_visible()
    for player in (video, audio):
        assert player.evaluate("player => player.controls && !player.autoplay")
        player.evaluate("player => { player.muted = true; }")
        player.focus()
        expect(player).to_be_focused()
        page.keyboard.press("Space")
        page.wait_for_function("(player) => !player.paused && player.currentTime > 0.1", arg=player.element_handle())
        page.keyboard.press("Space")
        expect(player).to_have_js_property("paused", True)
    video.evaluate("player => { player.textTracks[0].mode = 'showing'; player.currentTime = 2.5; }")
    page.wait_for_function("() => document.querySelector('video').textTracks[0].cues?.length === 2")
    assert video.evaluate("player => [...player.textTracks[0].cues].map(cue => cue.text).join(' ')") == transcript
    page.wait_for_function("player => !player.seeking && player.currentTime >= 2.4", arg=video.element_handle())
    response = page.request.get(ORIGIN + "/week03/lab/assets/welcome.mp4", headers={"Range": "bytes=0-15"})
    assert response.status == 206 and len(response.body()) == 16
    for asset, mime in [
        ("workshop-small.png", "image/png"), ("workshop-wide.png", "image/png"), ("decoration.png", "image/png"),
        ("welcome.wav", "audio/wav"), ("welcome.mp4", "video/mp4"), ("welcome.vtt", "text/vtt"),
    ]:
        response = page.request.get(ORIGIN + "/week03/lab/assets/" + asset)
        assert response.status == 200 and response.headers["content-type"].split(";")[0] == mime


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"))
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    other = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ORIGIN + "/courses#course/web-development")
    expect(page.get_by_text("Week 3 · Semantic HTML, Images and Multimedia")).to_be_visible()
    labs(page)
    media(page)
    print("PASS four native labs, actual responsive selection at 400/500/501/700px, keyboard, media playback and captions", flush=True)
    assessments(page, other)
    print("PASS all 30 assessments, literal prompts, accepted alternatives, two session histories, rubric files and revision", flush=True)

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
            output = os.environ.get("WEEK03_SCREENSHOTS")
            if output and screen in ("l01-s02", "l02-s01", "l02-s02", "l03-s02", "l04-s01"):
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
    page.goto(ORIGIN + "/courses#course/java21")
    expect(page.locator(".course-intro h1")).to_have_text("Java 21")
    assert not errors, errors
    print("PASS Weeks 01–02 and Java course smoke checks", flush=True)
    browser.close()
