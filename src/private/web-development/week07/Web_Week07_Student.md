# Week 07 — Responsive Design and UI Design Principles
MORE Education · Volume II · CSS and Professional Web Design

**Prerequisite:** Week 06 — positioning, Flexbox and Grid. **Suggested effort:** 8–12 hours. Use the existing workshop project, not a new project that discards your work. By the end, you should explain responsive decisions, measure a real layout, make visual hierarchy deliberate, and test a page with different content and keyboard input. The goal is not to memorize a particular design.

## Lesson 01 — Design for different screens
### L01-S01 — One document, many spaces
#### What changes when the screen changes?
Imagine a noticeboard with three service notices side by side. On a narrow board the notices become crowded. You could shrink the writing, but that makes it harder to read. A better solution is to arrange the same notices vertically and preserve their meaning. A website has a similar problem: the available space changes, while the information must remain usable.

A **viewport** is the area in which a browser lays out and displays a document. A **CSS pixel** is a unit used by CSS; it is not necessarily one physical screen pixel. A high-density screen can use several physical pixels for one CSS pixel. A 1080-pixel phone display does not necessarily provide a layout viewport of 1080 CSS pixels. Browser zoom and device scaling affect the relationship. When we write width conditions, we normally care about the viewport in CSS pixels, not the phone brand or its advertised hardware resolution.

A **responsive layout** adapts to available space, content and relevant user preferences. It does not require a separate HTML document for every phone. A **fluid layout** uses flexible measurements so that it can grow or shrink between sizes. A fixed measurement can still be useful, such as the thickness of a border; the problem is using fixed dimensions where the content needs freedom.

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

Put this in the document head. It tells mobile browsers to start with an appropriate layout width and initial scale. Do not add a restriction that prevents users zooming. The declaration alone does not make a layout responsive: CSS still needs to fit the content.

```css
main { width: 92%; max-width: 70rem; margin-inline: auto; }
img { max-width: 100%; height: auto; }
```

`width: 92%` uses a fraction of the containing block. At 360px, if the containing block is 360px, that is 331.2px. At 1440px, 92% is 1324.8px, but the maximum of 70rem (1120px with a 16px root font size) limits the width. `margin-inline: auto` centers the block when extra space is available. `height: auto` lets an image keep its natural aspect ratio when its width shrinks. The responsive `picture` element from Week 03 can choose an appropriate image source; CSS decides how much space the selected image occupies. Those are different responsibilities.

![The same content fits different available widths.](diagrams/viewport.png)

[ASSESSMENT:C01]

#### Predict before changing the width
Open the viewport lab. Start at 360px, then try 768px and 1440px. Measure the frame viewport, its document scroll width, the content width and the number of columns. The frame may scroll inside its own host when the requested preview is wider than your screen; that is not the same as overflow inside the sample page. Switch on the intentionally fixed-width layout. Predict which measurement proves the problem. Switch on the long reference and repair the layout. Explain why hiding overflow is not a genuine repair when it makes content inaccessible.

[INTERACTION:I01]
[ASSESSMENT:C02]

### L01-S02 — Change a layout when the content needs room
#### Breakpoints and mobile-first rules
A **media query** is a CSS condition that checks the browsing environment. A **breakpoint** is a value at which we deliberately change a layout rule. Start with a layout that works in limited space; then add enhancements when there is enough room. This is called **mobile-first design**. It does not mean that desktop users are less important.

```css
.services { display: grid; gap: 1rem;
  grid-template-columns: minmax(0, 1fr); }
@media (min-width: 600px) {
  .services { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (min-width: 1000px) {
  .services { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
```

At 599px only the base rule applies. At exactly 600px, the first media condition becomes true. At exactly 1000px both conditions are true; the later rule wins here because the selectors and other cascade priorities are equal. A width condition does not increase selector specificity. In a real project choose breakpoints by inspecting where content becomes cramped or where extra columns improve reading, not by matching a list of popular devices.

![The breakpoint changes layout rules, not the HTML.](diagrams/breakpoints.png)

A grid with `repeat(auto-fit, minmax(min(100%, 14rem), 1fr))` can also choose the number of columns automatically. Use explicit breakpoints when the whole composition needs a different arrangement, and intrinsic sizing when the content can adapt on its own. Intrinsic sizing means that the content and its available space help decide the result. Neither approach requires a JavaScript window resize handler merely to arrange cards.

In the breakpoint explorer, set the first threshold to 600px, the second to 1000px, and compare 599/600 and 999/1000. Read the browser's `matchMedia` result and computed grid tracks. Change the first threshold to 720px and predict the outcome at 700px. The examples intentionally use CSS pixels so the boundary is easy to inspect. In your own project, you can also choose relative units where useful.

[INTERACTION:I02]
[ASSESSMENT:C03]
[ASSESSMENT:C04]

## Lesson 02 — Make information easy to scan
### L02-S01 — Guide the reader's attention
#### Visual hierarchy and composition
A **user interface (UI)** is the visible and interactive part of a system through which a person uses it. A **visual hierarchy** is the order in which a design encourages people to notice information. If every sentence has the same size, weight and color, the visitor has to work harder to identify the most important thing. If everything is emphasized, nothing stands out.

Think about a visitor arriving at our fictional bicycle workshop. Their first question might be what the workshop offers. Their second might be how to book. The page should communicate those answers in a sensible reading order. A descriptive heading, short supporting paragraph and clearly named primary action establish a path. Additional services can appear below. Keep the actual HTML heading order meaningful; large text alone does not make a heading accessible.

**Alignment** means placing elements along shared edges or axes. **Proximity** means placing related items near each other. **Whitespace** is the unoccupied space around content; it need not be white. Use less space within a related group and more space between groups. A practical spacing scale is 4, 8, 16, 24 and 32px; use it as a starting point, not a rule that every design must follow. Avoid making every paragraph a separate bordered card.

![Same content, different hierarchy and grouping.](diagrams/hierarchy.png)

An **affordance** is a possibility for action that a person can perceive. A link should look like something that can be followed; a button should indicate an action. Clear labels such as "Explore repair services" are usually more informative than "Click here". Do not rely on appearance alone: choose the actual HTML element according to its behavior. A link navigates; a button performs an action.

Choose color roles deliberately: a surface color for backgrounds, a text color for reading, an accent for important actions, and status colors used alongside words or symbols. One calm accent color often works better than several competing accents. A consistent system makes related screens easier to recognize.

[ASSESSMENT:C05]

### L02-S02 — Make text readable
#### Typography and fluid type
**Typography** is the arrangement and styling of text. A **type scale** is a set of related font sizes used for roles such as body text, headings and captions. It is not a demand to use every available size. A body size of 1rem, a subheading of 1.5rem and a main heading of 2rem are useful starting points. A rem depends on the root element's font size. Avoid shrinking important text just to force a design into a small card.

**Line height** controls the height of a line box. A unitless value such as 1.6 scales with the element's font size. If the body font size is 16px, line-height 1.6 gives a line box of 25.6px. **Line length** is the amount of text that fits across a line. `ch` is a CSS unit based on the advance width of the zero glyph in the current font; it is only an approximate measure of characters. A maximum measure near 60ch can make long reading easier, though the correct width depends on the text and language.

```css
article { max-width: 60ch; line-height: 1.6; }
h1 { font-size: clamp(1.75rem, 1.2rem + 2vw, 3rem); }
```

`vw` is one hundredth of the viewport width. `clamp(minimum, preferred, maximum)` limits a preferred size to a range. At a 400px viewport and 16px root, the preferred size is 19.2 + 8 = 27.2px, so the 28px minimum wins. At 1200px the preferred size is 19.2 + 24 = 43.2px. At 1600px it is 51.2px, so the 48px maximum wins. A formula containing viewport units can behave unexpectedly when zooming; always test text resizing as well. Use real content, not only short placeholder labels.

![Text size, line height and line length are separate decisions.](diagrams/type.png)

In the type-scale laboratory, vary the body font size, heading ratio, line-height and measure. Read the actual browser's computed font size and line-height. Choose the smallest width and enable the longer heading. Does the heading wrap instead of disappearing? Compare a cramped and a readable version. Write a short explanation of your design rather than declaring that the largest heading is always best.

[INTERACTION:I03]
[ASSESSMENT:C06]

## Lesson 03 — Accessible visual decisions
### L03-S01 — Measure contrast rather than guess
#### Text and background
**Contrast** is the difference in relative luminance between colors. Relative luminance is a standardized measure of perceived brightness derived from the color channels. For two opaque sRGB colors, the contrast ratio is (lighter luminance + 0.05) divided by (darker luminance + 0.05). It ranges from 1:1 for identical luminance to 21:1 for black against white. Saturated colors can still have poor contrast. The formula uses linearized channels, not the simple average of red, green and blue.

WCAG 2.2 is a published set of web accessibility guidelines. Its Level AA text contrast criterion generally requires at least 4.5:1 for ordinary text and 3:1 for large text (at least 18pt, or 14pt bold, approximately 24 CSS px or 18.67 CSS px bold). There are exceptions such as logos and incidental content; these are not a reason to make normal text hard to read. Do not round 4.49 upward to claim a pass. The lab checks ordinary text against 4.5:1 only; it does not certify a page as accessible. Gradients, photographs, transparency and other backgrounds need additional evaluation. See source notes at the end.

```css
body { color: #243b39; background: #ffffff; }
.notice { color: #164e48; background: #e0f0ec; }
```

Do not use color as the only way to communicate a result. A red border might not tell a visitor what went wrong. Supply clear text: "Error: choose a service". Use a visible keyboard focus indicator that contrasts with surrounding surfaces. A focus indicator is the visual marker showing which control receives keyboard input. A mouse hover style does not replace it.

![Contrast and clear status labels support different ways of reading.](diagrams/contrast.png)

[ASSESSMENT:C07]

### L03-S02 — Design for more than a default screen
#### Focus, targets and reflow
**Reflow** means the content rearranges when the available space changes. Zooming, longer translated labels and larger text can reduce how much fits across a line. Test a narrow viewport at 320 CSS pixels as a useful reflow check; some essential two-dimensional content such as data tables has exceptions under WCAG. Do not simply remove content when space is limited. Keep a table inside its own horizontal scroll region when the data relationship requires it, while the surrounding page still fits.

Controls should be easy to reach. A 44px minimum height is a useful design target for this project, not a universal WCAG AA threshold. WCAG 2.2 AA target size criterion generally uses 24 by 24 CSS pixels or sufficient spacing, with exceptions. Use padding so link and button labels have breathing room. Preserve the natural keyboard order and visible focus. Make sure sticky headers do not cover a focused control. Long words or codes can overflow even when the grid is flexible; `min-width: 0` on appropriate items and `overflow-wrap: anywhere` can help.

In the contrast and hierarchy lab, select light or dark surface colors, change the foreground and compare the calculated ratio with the actual rendered text. Switch from crowded to structured hierarchy. Toggle the error label and focus outline to compare color-only and visible communication. Tab into the sample frame and observe the focus indicator. The contrast ratio is calculated from the selected opaque color pair; measurements of controls come from actual DOM rectangles. This is a limited educational check, not a screen-reader audit or a production accessibility certificate.

[INTERACTION:I04]
[ASSESSMENT:C08]

## Lesson 04 — Review a design systematically
### L04-S01 — From brief to wireframe
#### Plan before styling
A **wireframe** is a simple structural sketch of a screen. It describes the placement and priority of content without requiring final colors, illustrations or decorative details. A brief describes what the interface must help its user achieve. Begin with this fictional brief: a bicycle workshop needs a landing page that helps a new visitor understand its services, compare three repair types and find contact information. The page must work on a narrow phone and a large desktop.

![Wireframe: stack on narrow screens, group on wide screens.](diagrams/wireframe.png)

Sketch the content in reading order: brand, navigation, heading and description, main service link, service cards, footer. Decide which item is the primary action. On narrow screens keep the cards in one column. On wider screens use two or three columns if the text fits comfortably. Keep the same document order so keyboard navigation and reading order remain predictable. Do not move an important instruction to an inaccessible visual-only location.

Build the smallest layout first. Add spacing, type and color roles. Then add a breakpoint, inspect the resulting layout, and verify that the content is still usable at the boundary. Test with longer text. A design review is an evaluation of the result against its brief, not a contest about personal taste. A different palette or arrangement is valid when it meets the same requirements.

### L04-S02 — Test, repair and explain
#### Guided laboratory
Use the five-page project in `lab/`. Preserve the original files, navigation, accessible media and local-only form. On the homepage, add a hero heading and supporting text, a descriptive primary link, and a section of three service summaries. Use semantic elements and reuse the existing classes. Write a shared stylesheet: base single-column grid, fluid content width, a 600px two-column rule, and a 1000px three-column rule. Make headings readable, constrain long paragraphs, and give controls generous padding. Do not add external dependencies. The supplied `landing.html` is an incomplete standalone practice page; use it to rehearse the technique before applying it to your homepage.

Test 360, 768 and 1440 CSS pixels; also check 599, 600, 999 and 1000. Use developer tools to inspect computed grid tracks and document scroll width. At 320px, confirm that ordinary page content does not require sideways scrolling. Use your browser's real zoom controls at 200% and try a long heading and long button label. Check keyboard navigation using Tab and Shift+Tab; activate a link or button using the appropriate key. Record actual results, not just screenshots. Save a meaningful Git commit.

[ASSESSMENT:L01]

#### Break and repair
Open `repair.html`. At 360px, observe the fixed 800px panel, tiny action and almost identical heading/body styling. Use the inspector to identify the responsible rules. Fix the width using a fluid measurement and a maximum; provide adequate target size and visible focus; separate heading and body type roles, and wrap long content. Keep the information intact. Compare before and after widths, the action rectangle, computed font sizes and focus evidence. Do not solve the overflow by hiding the document's scrollbar. The private reference demonstrates one possible solution, not the only correct design.

[ASSESSMENT:R01]

#### Independent mastery and project milestone
Build a responsive reading-club landing page from the brief: a clear heading and introduction, a join link, and three reading-group cards. Use a different palette from the workshop. Draw narrow and wide wireframes. Demonstrate reflow, readable text, contrast evidence, and keyboard navigation. Explain one design trade-off, such as when two columns become too narrow. Then refine all five workshop pages, preserving their content and no-send form behavior. Submit screenshots, measured widths, long-text evidence and a commit summary. No real personal details or external submission is needed.

[ASSESSMENT:T01]
[ASSESSMENT:M01]

## Practice and review
Predict first, test in the browser, then explain your reasoning. Review the difference between a viewport and a physical screen, and between visual and semantic structure.

[ASSESSMENT:P01]

[ASSESSMENT:P02]

[ASSESSMENT:P03]

[ASSESSMENT:P04]

[ASSESSMENT:P05]

[ASSESSMENT:P06]

[ASSESSMENT:P07]

[ASSESSMENT:P08]

## Weekly mastery quiz
Attempt independently. The proposed mastery threshold is 8/10 plus required practical evidence; final policy remains configurable and unapproved.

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

## Further reading
- MDN, Responsive web design: https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design
- MDN, Media query fundamentals: https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Media_queries
- W3C, WCAG 2.2: https://www.w3.org/TR/WCAG22/ (criteria 1.4.3, 1.4.10, 2.4.7 and 2.5.8). These sources support the standards discussion; the teaching examples are original.
