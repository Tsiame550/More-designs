import json
import os
from pathlib import Path
from subprocess import PIPE, Popen
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = Path(os.environ["WEEK01_PACKAGE"])
KEY = PACKAGE / "private" / "answer_key.json"
REVIEW_TOKEN = "week01-integration-fixture"
ORIGIN = "http://127.0.0.1:4182"
BASE = ORIGIN + "/week01/"
screenshots = os.environ.get("WEEK01_SCREENSHOTS")


def experiments(page, base):
    models = json.loads((PACKAGE / "private" / "experiment_scenarios.json").read_text())
    assert sum(len(model["scenarios"]) for model in models) == 12
    for model in models:
        lab = page.locator("#lab-" + model["id"])
        for index, scenario in enumerate(model["scenarios"]):
            lab.get_by_role("combobox").select_option(str(index))
            for step, state in enumerate(scenario["steps"]):
                expect(lab.locator(".trace-output")).to_have_text(state["detail"], use_inner_text=True)
                expect(lab.locator(".nodes li[aria-current=step]")).to_have_text(scenario["nodes"][state["active"]])
                if step + 1 < len(scenario["steps"]):
                    lab.get_by_role("button", name="Next step").click()
            expect(lab.get_by_role("button", name="Next step")).to_be_disabled()
            wrong = next(value for value in scenario["options"] if value != scenario["answer"])
            for answer, prefix in [(wrong, "Try again."), (scenario["answer"], "Correct.")]:
                lab.get_by_role("radio", name=answer, exact=True).check()
                lab.get_by_role("button", name="Check prediction").click()
                assert lab.get_by_role("status").inner_text().startswith(prefix)
            lab.get_by_role("button", name="Previous").click()
            expect(lab.locator(".trace-output")).to_have_text(scenario["steps"][-2]["detail"], use_inner_text=True)
            lab.get_by_role("button", name="Reset").click()
            expect(lab.get_by_role("button", name="Previous")).to_be_disabled()

    url = page.locator("#lab-I02")
    url.get_by_label("Fragment").select_option("details")
    assert url.locator("pre").first.inner_text().endswith("#details")
    expect(url.locator("pre").nth(1)).to_have_text("/books?topic=web")
    url.get_by_label("Path").select_option("/events")
    url.get_by_label("Query").select_option("day=mon")
    expect(url.locator("pre").nth(1)).to_have_text("/events?day=mon")
    url.get_by_role("button", name="Reset").click()
    assert url.locator("pre").first.inner_text().endswith("#hours")

    lab = page.locator("#lab-I06")
    frame = lab.frame_locator("iframe")
    expect(lab.locator("iframe")).to_have_attribute("sandbox", "allow-scripts")
    frame.get_by_role("button", name="Say hello").click()
    expect(frame.get_by_role("heading")).to_have_text("Hello, reader!")
    for asset in ("index.html", "style.css", "app.js", "assets/library.svg"):
        assert page.request.get(base + "lab/" + asset).status == 200
    lab.get_by_label("Local fixture").select_option("plain.html")
    expect(lab.locator("iframe")).to_have_attribute("src", base + "lab/plain.html")
    expect(frame.get_by_role("heading")).to_have_text("Welcome to the library")
    frame.get_by_role("button", name="Say hello").click()
    expect(frame.get_by_role("heading")).to_have_text("Welcome to the library")
    lab.get_by_label("Local fixture").select_option("broken.html")
    expect(lab.locator("iframe")).to_have_attribute("src", base + "lab/broken.html")
    expect(frame.locator("img")).to_have_attribute("src", "assets/missing.svg")
    assert frame.locator("img").evaluate("image => image.complete && image.naturalWidth === 0")
    assert page.request.get(base + "lab/assets/missing.svg").status == 404
    assert page.request.get(base + "lab/missing-page.html").status == 404
    assert page.request.get(base + "lab-files.zip").status == 200
    lab.get_by_role("button", name="Reset").click()
    expect(frame.locator("img")).to_have_attribute("src", "assets/library.svg")
    expect(frame.locator("img")).to_have_js_property("complete", True)
    assert frame.locator("img").evaluate("image => image.naturalWidth > 0")


def assessments(page, other):
    keys = json.loads(KEY.read_text())["records"]
    assert len(keys) == 30
    for record in keys:
        form = page.locator("#" + record["qualifiedId"])
        answer = record["answer"] if record["kind"] != "rubric" else "Local reviewer test evidence."
        if record["kind"] == "choice":
            form.get_by_role("radio", name=answer, exact=True).check()
        else:
            form.get_by_label("Your response").fill(answer)
        form.get_by_role("button", name="Submit response").click()
        expect(form.get_by_role("status")).to_contain_text("Pending review" if record["kind"] == "rubric" else "Correct")
    route = BASE + "api/webdev-w01-c01"
    assert len(page.request.get(route).json()) == 1
    assert other.request.get(route).json() == []
    c01 = other.locator("#webdev-w01-c01")
    c01.get_by_role("radio", name="A browser", exact=True).check()
    c01.get_by_role("button", name="Submit response").click()
    expect(c01.get_by_role("status")).to_contain_text("Incorrect")
    assert page.request.get(route).json()[0]["status"] == "correct"
    assert other.request.get(route).json()[0]["status"] == "incorrect"
    assert other.request.post(route, data={"answer": "A browser"}).status == 403
    assert other.request.get(BASE + "private/answer_key.json").status == 404
    assert other.request.get(BASE + "verify.mjs").status == 404

    milestone = BASE + "api/webdev-w01-m01"
    pending = page.request.get(milestone).json()[0]
    assert pending["score"] is None
    review = BASE + "api/review"
    payload = {"id": pending["id"], "criteria": [
        {"score": 1, "feedback": "Explain your intended audience."},
        {"score": 1, "feedback": "Give a concrete visitor need."},
        {"score": 1, "feedback": "Describe each page."},
        {"score": 1, "feedback": "Clarify the visitor action."}
    ]}
    assert other.request.post(review, data=payload).status == 403
    reviewed = page.request.post(review, data=payload, headers={"Authorization": "Bearer " + REVIEW_TOKEN})
    assert reviewed.status == 200 and reviewed.json()["status"] == "partial"
    page.reload()
    form = page.locator("#webdev-w01-m01")
    form.get_by_text("Attempt history").click()
    expect(form.get_by_text("Explain your intended audience.", exact=False)).to_be_visible()
    form.get_by_label("Your response").fill("A revised fictional project brief.")
    form.get_by_role("button", name="Submit response").click()
    expect(form.get_by_role("status")).to_contain_text("Pending review")
    assert [a["status"] for a in page.request.get(milestone).json()] == ["partial", "pending"]
    assert other.request.get(milestone).json() == []


with TemporaryDirectory() as database:
    server = Popen(
        ["node", ROOT.parent / "serve.mjs"], stdout=PIPE,
        env={**os.environ, "WEB_PREP_PORT": "4182", "WEB_WEEK01_ANSWER_KEY": str(KEY),
             "WEB_WEEK01_REVIEW_TOKEN": REVIEW_TOKEN, "WEB_WEEK01_DATABASE": str(Path(database) / "attempts.db")},
    )
    try:
        assert b"listening" in server.stdout.readline()
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path="/usr/bin/chromium")
            page = browser.new_page(viewport={"width": 1440, "height": 900})
            page.set_default_timeout(6000)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(BASE)
            expect(page.locator("main form")).to_have_count(30)
            expect(page.locator("main h3[id]")).to_have_count(8)
            expect(page.locator("main h2:not([id])")).to_have_count(4)
            expect(page.locator("main > p > img")).to_have_count(5)
            expect(page.locator(".wd-lab")).to_have_count(6)
            experiments(page, BASE)
            print("PASS 12 integrated trace scenarios, URL controls, sandboxed fixtures, local HTTP, reset", flush=True)
            other = browser.new_page()
            other.goto(BASE)
            assessments(page, other)
            print("PASS all 30 assessments, two learner sessions, private assets, instructor review and revision", flush=True)
            for width in (1440, 768, 390):
                page.set_viewport_size({"width": width, "height": 900})
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                assert page.locator("main img").evaluate_all("images => images.every(image => image.complete && image.naturalWidth > 0 && image.alt)")
                control = page.locator("#lab-I01").get_by_role("button", name="Next step")
                control.focus()
                expect(control).to_be_focused()
                page.keyboard.press("Enter")
                expect(page.locator("#lab-I01 [aria-live=polite]")).to_contain_text("Step 2")
                page.locator("#lab-I01").get_by_role("button", name="Reset").click()
                if screenshots:
                    out = Path(screenshots)
                    out.mkdir(parents=True, exist_ok=True)
                    page.evaluate("window.scrollTo(0, 0)")
                    page.screenshot(path=out / f"week01-{width}.png")
                    for activity in ("I01", "I02", "I03", "I04", "I05", "I06"):
                        page.locator("#lab-" + activity).screenshot(path=out / f"{activity}-{width}.png")
                print(f"PASS {width}px layout, all diagram alternatives, keyboard and live step feedback", flush=True)
            assert not errors, errors
            browser.close()
    finally:
        server.terminate()
        server.wait(timeout=10)
