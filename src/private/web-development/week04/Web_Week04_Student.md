# Week 04 — Forms, Accessibility and Website Structure

MORE Education | Web Development: From First Principles to Full Stack

**Volume I · Understanding the Web and HTML**

Your business website can now introduce its services, show images and present information. But a visitor may want to choose a service or ask a question. This week we make the website usable as an interface, not just a document. We finish the first major project before adding CSS in Week 05.

**Learning outcomes.** Build meaningful forms; explain name/value pairs and GET versus POST; investigate native validation; navigate using a keyboard; identify accessible names; inspect common accessibility problems; connect multiple pages; record a local Git commit.

**Before you begin.** Recall semantic elements, attributes, links, relative paths and headings from Weeks 02–03. Use only fictional information in all exercises. No form in this package sends a message or collects real contact details. The experiment interface uses CSS and JavaScript as teaching aids; you are not expected to write those languages yet.

## Lesson 01 — Collect information

### L01-S01 — From a question to a field

#### Discover the problem

Imagine arriving at Metsi Bicycle Workshop and seeing a paper booking sheet. It has a line for the service you want and another for the day you prefer. Without the printed questions, you would not know what to write on each line.

A website needs the same two pieces: a question and a place to answer it. A **form** is a group of controls through which a user provides information or makes choices. A **control** is an interactive element, such as a text field, checkbox or button. A **label** tells the user what information a control represents.

```html
<form>
  <label for="booking-code">Booking code</label>
  <input id="booking-code" name="code" type="text">
</form>
```

Read this slowly. `form` groups the controls. `label` provides the visible question. The `input` element creates a field; it is a void element, meaning it has no closing tag. The `id` identifies this particular element inside the document. The label's `for` value must match that id exactly. Clicking a properly associated label normally moves focus to its input (or activates the associated control). IDs must be unique within the page.

The `name` is different. It is the key used when the browser builds the data to submit. The current text inside the field becomes its **value**. The `value` attribute can set the initial text, but a visitor can change it.

![The label association and the independent data name.](diagrams/label.png)

A field with an id but no name can still have a usable label. However, it normally contributes no name/value pair during form submission. A field with a name but no accessible label can contribute data while remaining difficult for someone to use. We need both.

A **placeholder** is a short example displayed while an input is empty. It disappears when the visitor types. It is not a replacement for a label. Write a persistent question above or beside the control, with a separate hint if necessary.

#### Choose an appropriate control

| Need | Native HTML element or type |
|---|---|
| Short answer | `input type="text"` |
| Email-shaped answer | `input type="email"` |
| Number of bicycles | `input type="number"` |
| One choice among known options | `select` with `option`, or radio buttons |
| Independent yes/no choice | `input type="checkbox"` |
| Longer explanation | `textarea` |
| Perform an action | `button` |

Email inputs check a basic format, not whether a mailbox exists. Number inputs suit numerical quantities, not telephone numbers or identifiers where leading zeroes matter. A `textarea` has opening and closing tags; its initial text goes between them. A select contains options; their `value` attributes determine the submitted values.

[ASSESSMENT:C01]

### L01-S02 — Design the form data

#### Build together

Suppose the booking form needs one service, an optional extra check and a short message. Radio buttons with the same name in the same form allow one choice in their group. Give each radio its own id and label. Group related questions with `fieldset` and use `legend` to explain the group.

```html
<form action="received.html" method="get">
  <fieldset>
    <legend>Choose a service</legend>
    <input type="radio" id="brakes" name="service"
           value="brakes" checked>
    <label for="brakes">Brake check</label>
    <input type="radio" id="tyres" name="service"
           value="tyres">
    <label for="tyres">Tyre repair</label>
  </fieldset>
  <label for="extra">Include an extra check</label>
  <input type="checkbox" id="extra" name="extra"
         value="yes">
  <label for="note">Fictional note</label>
  <textarea id="note" name="note" rows="3"></textarea>
  <button type="submit">Preview booking</button>
</form>
```

`checked` sets the initial selected state. It is a Boolean attribute: its presence means true. Writing `checked="false"` still sets it. Remove the attribute to change the initial default. A submit button asks the browser to submit the form; `type="button"` makes an ordinary button that has no submission behavior by itself.

A **name/value pair** consists of the field's data key and its current value. The browser constructs a list of entries from eligible controls. A checked checkbox contributes `extra=yes`; an unchecked one contributes nothing. A disabled control does not contribute. An empty named text input normally contributes an empty value. A submit button contributes its own name and value only when it is the submitter and has a name. Multiple controls may have the same name, so entries are not necessarily a simple object with unique keys.

#### Predict and investigate

Before opening the tool, predict which entries appear when the extra check is unchecked and the note is empty. Then change the service and disable the note. Compare the actual browser-generated data, not just what you see on screen.

[INTERACTION:I01]

This experiment uses the browser's `FormData` API to inspect entries. An API is a defined interface that software can use to perform operations. You will write JavaScript yourself in Volume III. For now the experiment reveals what the browser does.

[ASSESSMENT:C02]

## Lesson 02 — Form submission and constraints

### L02-S01 — Where does information go?

#### Follow the request

Recall HTTP from Week 01. A browser sends a request to a server, and the server returns a response. A form submission can create such a request. The `action` attribute identifies its destination; the `method` attribute selects the method.

**GET** is intended to retrieve information. For ordinary GET form submissions, the browser encodes the form entries into the URL query. Search and filter forms often use GET because the resulting URL can identify the requested view.

```html
<form action="results.html" method="get">
  <label for="topic">Search topic</label>
  <input id="topic" name="topic" value="brake check">
  <button type="submit">Search</button>
</form>
```

An illustrative request target is `results.html?topic=brake+check`. The space is encoded. Other reserved characters are encoded too. URL encoding represents characters in a form suitable for transport; it is not encryption. A query can appear in browser history, logs and links, so never put passwords or sensitive information into a GET query.

**POST** sends data in the request body and is often used when asking a server to process a submission or create a record. A plain HTML form commonly sends URL-encoded entries with POST unless configured otherwise. POST is not automatically secure. HTTPS protects the connection, while application security and careful handling of data are still necessary.

![GET places ordinary form data in the URL query; POST commonly carries it in the body.](diagrams/request.png)

Neither method creates a working backend by itself. A server must understand the destination and implement the intended operation. Our contact page will use a local no-send fixture that stops submission and shows a fictional receipt. It does not actually send messages or persist bookings. Do not point the form at a real business address or external service.

[ASSESSMENT:C03]

### L02-S02 — Help visitors correct mistakes

#### Understand validation

Imagine a booking that asks for the number of bicycles. Someone enters zero, or leaves the service field blank. The workshop cannot use those answers as intended. **Validation** means checking whether information satisfies stated rules.

HTML provides **native constraints**: built-in rules that a browser can check. `required` means a value must be supplied according to the rules of that control. `min` and `max` define numeric limits for appropriate input types. `step` defines permitted increments. `minlength` and `maxlength` constrain text length for supported controls. A `pattern` can require a text value to match a specific pattern; we will study such patterns later.

```html
<label for="quantity">Number of bicycles (1–3)</label>
<input id="quantity" name="quantity" type="number"
       min="1" max="3" step="1" required>
<label for="email">Example email</label>
<input id="email" name="email" type="email" required>
```

The label explains the rule in plain language. The attributes allow the browser to check it. Native constraint validation normally prevents a user-initiated submission if a relevant control is invalid. The browser may display its own error message; wording differs between browsers and languages. A disabled field is excluded from constraint validation. Some controls and submission methods have different rules, so we inspect the browser instead of assuming every attribute applies everywhere.

![A validity gate checks required values and ranges before a local receipt.](diagrams/validation.png)

#### Experiment before reading the answer

Set quantity to 0, 1, 1.5 and 4. Keep the email example fictional, such as `reader@example.test`. Try leaving it blank and entering `reader`. Observe the actual `ValidityState` flags, which report why the browser considers a control invalid. A form can have more than one invalid field at once.

[INTERACTION:I02]

**Client-side validation** happens in the browser. **Server-side validation** happens in the receiving server. Browser checks improve feedback, but cannot guarantee what a server receives. A client may be modified or a request may come from another program. A real server must check types, limits, authorization and business rules independently. Do not turn off server checks because a page has `required` attributes.

[ASSESSMENT:C04]

## Lesson 03 — Make a page usable

### L03-S01 — A website without a mouse

#### Discover focus

Imagine a visitor who cannot easily use a mouse. Can they reach every link, choose a service, read the field labels and activate a button? A site that looks attractive but blocks these actions is not usable.

**Focus** identifies the element that currently receives keyboard input. Press Tab to move forward among focusable controls and Shift+Tab to move backward. Enter commonly activates links and buttons; Space commonly activates buttons or toggles a checkbox. Radio groups often use arrow keys. Native controls supply much of this behavior automatically. Browser settings and platform conventions may differ.

The **tab order** is the sequence in which keyboard navigation reaches controls. Keep the HTML order logical. Avoid positive `tabindex` values that force surprising orders. `tabindex="0"` adds a suitable element to the normal tab sequence, and `tabindex="-1"` allows focus through script without placing it in the normal sequential order. Do not use tabindex to disguise generic elements as controls. Prefer native buttons and links.

![A logical keyboard route connects a link, a field, a checkbox and a button.](diagrams/focus.png)

A **focus indicator** is a visible marker showing which control has focus. Never remove it without an equally clear replacement. Custom visual styles begin next week; browser default focus is sufficient for this project.

#### Try a real keyboard sequence

Enter the experiment with the keyboard, then use Tab and Shift+Tab. Do not simply click each element. Compare the displayed focus trace with where the browser actually places focus. Use the link to move to the workshop information within the example, then use the button. The tool records focus events; it is not a screen-reader recording.

[INTERACTION:I03]

If you tab beyond the example, you should be able to leave it normally. A **keyboard trap** occurs when the user cannot move focus away from a component using ordinary keyboard interaction. Never build a trap for the sake of keeping someone inside a lesson.

[ASSESSMENT:C05]

### L03-S02 — Names and meaning

#### What would an assistive tool announce?

An **accessible name** is the text that identifies an element to assistive technologies. A button usually obtains its name from its text. A text field usually obtains its name from an associated label. An image link may use the image's alternative text. A browser builds an accessibility representation from the document and exposes it to assistive tools.

```html
<a href="portfolio.html">View repair portfolio</a>
<label for="message">Booking question</label>
<textarea id="message" name="message"></textarea>
<button type="submit">Preview booking</button>
```

The text "click here" tells a reader little about the destination, especially if they navigate a list of links out of context. A descriptive link tells them what to expect. A document language such as `<html lang="en">` helps tools interpret text correctly. A meaningful page title helps identify the page. Use ordered headings and a main landmark. Offer a skip link at the beginning of repeated navigation, targeting an id on the main content.

**ARIA** (Accessible Rich Internet Applications) communicates accessibility information when needed. Native HTML is the starting point. A native button has built-in behavior; `role="button"` on a div does not automatically give it keyboard behavior. A visible associated label is better than an invisible name alone for most form controls. Do not add `aria-label` just to repeat every visible text.

A checker can identify some definite problems, such as missing labels or missing document language in a simple form. It cannot decide whether all names are meaningful, whether the experience makes sense or whether a screen-reader user can complete every task. The next experiment reports selected actual DOM checks plus manual questions. DOM stands for Document Object Model: the browser's tree of document elements.

[INTERACTION:I04]

Inspect the broken version and predict which five issues the tool will report. Switch to the improved version. Then verify descriptive link text and keyboard order yourself. If your browser offers an accessibility inspector, inspect the name and role of a button and input. If a screen reader is available, try navigating the form; if unavailable, state that honestly rather than claiming a test you did not perform.

[ASSESSMENT:C06]

## Lesson 04 — Complete a multi-page website

### L04-S01 — Organize the whole site

#### Plan before writing

A website becomes difficult to maintain when every page has different navigation and visitors cannot predict where to find information. Begin with a small **site map**, a diagram of the pages and the relationships between them. It is not the same as a visual page design.

![The home, services, portfolio, information and contact pages share navigation.](diagrams/sitemap.png)

Continue the fictional business from Weeks 01–03. Create a home page, services page, portfolio page, information page and contact page. Use one consistent navigation order, unique page titles, meaningful page headings, relative links and a footer. The contact page will contain only a local demonstration form. Store images and media in a reusable `assets/` folder. If your services page already lives in a subfolder, preserve it and calculate paths from that page; do not break existing links merely to match a reference folder tree.

```text
workshop/
  index.html
  services.html
  portfolio.html
  information.html
  contact.html
  assets/
```

You may use a different organization if all links work. Each page should have a doctype, document language, character encoding, title, viewport metadata, navigation, main content and relevant footer. A skip link can target `<main id="main">`. A relative link connects nearby documents. A meaningful title differentiates tabs. Check all links by actually following them from every page. Open the browser's developer tools and investigate missing resources rather than guessing their paths.

#### Guided laboratory — contact page

Copy your previous project to a working folder, or use `lab/` if you need a fresh starter. Open `contact.html`. Complete the form with a visible label for each field, a named service selector, a required quantity from 1 to 3, a fictional email field, an optional note and explicit button types. The provided `no-send.js` is a trusted teaching fixture; it intercepts the submit event and displays a local receipt using text, without storing or sending information. Keep this fixture unchanged. If JavaScript is unavailable, the supplied form destination is `#receipt`, and the restrictive content security policy blocks submission; no external endpoint is required. Use fictional inputs even when testing locally.

Use these tests: empty required field; number below minimum; invalid email shape; valid fictional inputs; optional note blank; ordinary help button; keyboard-only submission. Record expected and observed outcomes. The help button must not submit the form. Repair `repair.html` separately: connect labels, improve an ambiguous link, set explicit button types and keep the page content. No CSS design marks yet.

[ASSESSMENT:C07]

[ASSESSMENT:LAB01]

[ASSESSMENT:R01]

### L04-S02 — Save your work and demonstrate mastery

#### Why version history matters

Suppose you change a form and suddenly the old navigation no longer works. You want to know what changed. **Version control** records changes to files so you can inspect their history. **Git** is a version control tool. A **repository** is a project with Git history. A **commit** is a recorded snapshot of staged changes with a message explaining the change.

This week uses Git locally; no account, remote repository or publication is required. Work inside your own fictional project folder, not your home directory or the MORE repository. If Git is not installed, ask an instructor to help and submit a written change log until it is available. Git may need a name and email for commits; use instructor-approved fictional local identity for this classroom project.

```bash
 git init
 git status
 git add index.html services.html portfolio.html information.html contact.html no-send.js assets
 git status
 git diff --cached
 git commit -m "Build accessible workshop website"
 git log --oneline
```

Adapt the file list to your actual folder, including the trusted no-send fixture if you use it. `git add` stages selected files for the next commit; `git diff --cached` displays staged changes so you can review them. Never stage personal information, credentials or private instructor files. A local commit does not upload anything. Later we will learn branches, collaboration and deployment in depth.

#### Independent mastery demonstration

Build a small form for a fictional community reading club without copying the workshop form. It needs a book-category choice, a quantity from 1 to 2 and an optional question. Demonstrate keyboard access and explain what data is included. No real email, names or other personal information. Explain why both browser and server validation matter, even though the example does not send data.

[ASSESSMENT:C08]

[ASSESSMENT:T01]

#### Project 1 — Accessible multi-page business website

Submit your original fictional business website, not a completed instructor reference. Preserve previous work and make improvements. Provide at least the five page roles from the site map; include semantic structure, descriptive navigation, informative image alternatives, an accessible data table, captioned media or an audio transcript, and a no-send contact form with meaningful labels and constraints. Submit a folder with all necessary local assets, a short test report and a meaningful local Git commit (or instructor-approved change log if unavailable). Show the form operating with a keyboard. Document any limitations. No paid services or public hosting required.

The instructor assesses actual behavior and structure rather than exact source identity. Form data must remain local and fictional. Project 1 is the first of the proposed five intermediate projects; grading weights are not active until approved. The rubric in the course engine explains the criteria and provides revision feedback.

| Project 1 criterion | Points |
|---|---:|
| Five connected page roles, descriptive navigation and unique titles | 20 |
| Semantic structure, language, headings and skip link | 15 |
| Meaningful images, data table and accessible media | 15 |
| Usable local-only form, correct controls and validation | 20 |
| Keyboard navigation, focus and test evidence | 15 |
| Organized files and local commit or approved change log | 10 |
| Independent explanation and honest limitations | 5 |
| **Total** | **100** |

[ASSESSMENT:M01]

## Practice — Apply what you learned

Attempt each question independently. Submit for feedback before reading model answers. Use your own project to test explanations where useful.

[ASSESSMENT:P01]

[ASSESSMENT:P02]

[ASSESSMENT:P03]

[ASSESSMENT:P04]

[ASSESSMENT:P05]

[ASSESSMENT:P06]

[ASSESSMENT:P07]

[ASSESSMENT:P08]

## Weekly quiz — Mastery checkpoint

Ten questions, one point each. Proposed mastery target: 8/10, plus required practical evidence. The platform's approved policy controls progression. You can retry after feedback. Do not confuse quiz completion with Project 1 completion.

[ASSESSMENT:Q01]

[ASSESSMENT:Q02]

[ASSESSMENT:Q03]

[ASSESSMENT:Q04]

[ASSESSMENT:Q05]

[ASSESSMENT:Q06]

[ASSESSMENT:Q07]

[ASSESSMENT:Q08]

[ASSESSMENT:Q09]

[ASSESSMENT:Q10]

**Teach back.** Without looking at the lesson, explain a label's relationship to an input, the difference between id and name, why an unchecked checkbox is absent from submitted entries, how GET differs from POST, why a real server must validate, and how to test a page without a mouse. Keep your project folder for Week 05, when we begin giving it a visual identity with CSS.
