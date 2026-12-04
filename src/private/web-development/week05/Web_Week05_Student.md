# Week 05 — CSS Fundamentals, Cascade and Box Model

MORE Education · Volume II · CSS and Professional Web Design

**Prerequisite:** Week 04: valid semantic HTML. Keep your five-page website and make a copy before editing it. This week, make the same information more comfortable to read without changing its meaning. Use a single shared stylesheet; do not begin Flexbox or Grid yet.

**Learning outcomes:** Link a stylesheet, select elements, predict the winning declaration, measure boxes, explain inheritance, inspect computed styles and create a consistent visual identity. Study one concept at a time. Predict the result before using each laboratory, then explain the observed result in your own words.

## Lesson 01 — Give structure a visual identity

### L01-S01 — Separate appearance from meaning

#### Discover the problem

Imagine that the workshop has five pages. Each page has a heading, links and a description. You want all headings to use the same dark green color and all pages to use the same comfortable text size. If you write the same appearance instructions inside every heading, changing the design later becomes slow and error-prone. A better solution is to keep the instructions in one file and let all five documents refer to that file.

**CSS** stands for Cascading Style Sheets. It is a language for describing how a document is presented, including colors, sizes, spacing and layout. HTML describes meaning and structure. CSS changes presentation. A **stylesheet** is a collection of CSS instructions. It can be an external file, an internal `style` element or declarations on an element using its `style` attribute. We prefer an external stylesheet for this project because it is reusable.

Create `styles.css` beside `index.html`. Inside the `head` of each HTML document, add this line:

```html
<link rel="stylesheet" href="styles.css">
```

The `rel` describes the relationship between the HTML document and the linked resource. The `href` is the resource address. If a document is in a different directory, adjust its relative path as you learned in Week 02. In the local classroom project, allow the trusted stylesheet using `style-src 'self'` in the existing content security policy; preserve all other restrictions. If the file cannot load, the page can still display HTML using the browser's default appearance. Inspect the Network panel and check the exact filename and path instead of repeatedly changing CSS.

#### Read a rule

```css
h1 {
  color: #164e48;
  font-size: 2rem;
}
```

A **rule** in this example has a selector followed by a declaration block in braces. A **selector** describes which elements the rule matches. A **declaration** assigns a value to a property. A **property** is an aspect of presentation, such as color. The **value** tells the browser what to use for that property. The colon separates the property from its value, and a semicolon ends each declaration. Use the final semicolon even though the final declaration can often omit it. The braces enclose the block.

![Anatomy of a CSS rule.](diagrams/rule.png)

The value `#164e48` is a hexadecimal color: six digits representing red, green and blue components, two digits per component. Each pair ranges from `00` (none) to `ff` (maximum). `font-size` sets text size. A `rem` is a size relative to the root element's font size; we explore it in Lesson 04. If the root size is 16 CSS pixels, 2rem is 32 CSS pixels. A CSS pixel is a logical measurement used by the browser, not necessarily one physical screen pixel.

CSS does not change an `h1` into another kind of element. A heading remains a heading even if it becomes small. Do not choose HTML elements just because of their default appearance. Choose them for meaning, then style them.

[ASSESSMENT:C01]

### L01-S02 — Select exactly what you intend

#### Three kinds of selectors

A **type selector** matches an element by its HTML tag name. `p` matches paragraphs. A **class** is a reusable label assigned with the HTML class attribute. A class selector begins with a dot: `.notice` matches elements whose class list contains `notice`. An **ID selector** begins with `#` and matches an element with that id. IDs must be unique within a document; use classes for reusable styling instead of creating many IDs just to change appearance.

```html
<h1 id="page-title">Workshop services</h1>
<p class="notice">Bookings are fictional.</p>
<p>We repair bicycles.</p>
<p class="notice compact">Bring your booking code.</p>
```

```css
p { color: #334155; }
.notice { background-color: #e2f4ef; }
#page-title { color: #164e48; }
.compact { font-size: 0.875rem; }
```

The last paragraph has two classes separated by a space. It can match both `.notice` and `.compact`. The dot belongs to the CSS selector, not the HTML class name. You can also write `.notice.compact` to match elements that have both classes; there is no space between the two selectors. `p.notice` means a paragraph with that class. A space changes the meaning: `.notice p` means a paragraph inside an ancestor with class `notice`. A comma joins separate selectors, so `h1, h2` matches both types.

![The same document matched by type, class and ID selectors.](diagrams/selectors.png)

#### Predict, observe, explain

Before selecting each option, predict how many elements will match. Why does `.notice.compact` match fewer elements than `.notice`? Why can a class selector match a heading as well as a paragraph? Compare `p` and `#page-title`. The laboratory uses an actual browser's selector matching and computed color; it is not a drawing of an imagined result. The supplied sample is isolated from the surrounding course stylesheet.

[INTERACTION:I01]

Common mistakes: writing `class=".notice"`, forgetting the dot in CSS, matching the wrong tag or reusing an ID. Inspect the element in developer tools to see its actual attributes. Do not fix a selector mistake by adding `!important`. That does not make an unmatched selector match.

[ASSESSMENT:C02]

## Lesson 02 — Which rule wins?

### L02-S01 — Understand competing declarations

#### Start with a conflict

Suppose two rules match the same heading and both set its color. The browser cannot display a single ordinary heading in two different text colors at the same moment just because two declarations compete. It needs a reliable decision process. The **cascade** is the process used to select the winning value from applicable declarations for each property on each element.

```css
.notice { color: #164e48; }
.notice { color: #9a3412; }
```

These two declarations are in the same ordinary author stylesheet, have equal priority and match the same element. The second declaration wins because it comes later. **Source order** means their order in the stylesheet or the ordering of loaded stylesheets. But the last declaration does not always win. First, the browser considers relevance, origin and importance, cascade layers and other cascade rules. Only within the applicable equal-priority group does it compare specificity and, if still tied (and no scoping proximity difference), source order. This week focuses on ordinary unscoped author rules; it does not attempt to cover animations, transitions or every origin ordering.

**Specificity** is a comparison of how a selector is constructed. For the simple selectors we use, count IDs first, then classes (also attributes and many pseudo-classes), then types (also pseudo-elements). Compare the columns from left to right; the first unequal column decides. Do not treat them as digits in a base-ten number. A hundred classes do not beat one ID in this comparison.

| Selector | IDs | Classes | Types |
|---|---:|---:|---:|
| `p` | 0 | 0 | 1 |
| `.notice` | 0 | 1 | 0 |
| `p.notice` | 0 | 1 | 1 |
| `#message` | 1 | 0 | 0 |

```css
#message { color: #164e48; }
.notice { color: #9a3412; }
```

For `<p id="message" class="notice">Ready</p>`, the ID selector wins among these ordinary equal-priority rules even though it appears earlier. Rules decide separately for each property; the class could still set padding if the ID rule sets only color. A selector that does not match cannot win. A declaration with an invalid value is ignored.

![Comparison of simple selector specificity.](diagrams/specificity.png)

#### Origins and layers

An **origin** describes where CSS comes from: the browser's default rules, the user's styles, or the website author's styles. A **cascade layer** is a named group of styles with declared priority within an origin. For normal author declarations, later layers beat earlier layers, and normal unlayered rules beat layered ones; specificity is compared only after layer priority. Important declarations reverse layer precedence, and important origin ordering is different too. Do not assume specificity is the whole cascade.

```css
@layer base, components;
@layer base { #message { color: #9a3412; } }
@layer components { .notice { color: #164e48; } }
```

In this example, the components layer wins for a matching element, despite the base layer using an ID. Inline style attributes have special precedence among ordinary author declarations. An `!important` annotation changes cascade priority; it is not a selector specificity point. Avoid using it to fight your own stylesheet. Instead inspect the competing rules, simplify selectors and organize the rules deliberately. User important styles may be essential for accessibility.

[ASSESSMENT:C03]

### L02-S02 — Inheritance and the computed result

#### What travels from a parent?

When you set the text color on a parent container, its descendants often display that color without their own color declarations. **Inheritance** means a property receives the parent's computed value when inheritance applies. Some properties, including color and many font properties, inherit by default. Other properties, including margins, padding and borders, generally do not. A direct declaration on the child can replace inherited color; it is not a competition with the specificity of the parent's selector.

```css
article { color: #164e48; padding: 24px; }
article p { color: #9a3412; }
```

The paragraph inside the article uses orange-brown text. It does not automatically receive 24px of its own padding. The article's padding still affects where the paragraph sits. Remove the paragraph color and observe the inherited green. The keyword `inherit` explicitly requests the parent's computed value, even for a property that does not normally inherit. `initial` requests the property's defined initial value, not necessarily the browser's default rule for a particular HTML element.

A **computed value** is the result after the cascade and the relevant value processing steps. Browser developer tools expose a Computed panel; JavaScript's `getComputedStyle` provides resolved values, which can sometimes be used values rather than strict CSS computed values. For these simple examples it lets us observe the resulting color, font size and spacing. The Styles panel shows matched rules, often crossing out overridden declarations. Inspect the correct element first. A crossed-out rule may have lost the cascade; a warning may indicate an invalid declaration. Read the winning rule and explain the reason before editing.

[INTERACTION:I02]

Try the six cases in the conflict explorer: source order, specificity, inheritance, direct child color, layer priority and important annotation. Predict the winner before selecting each case. Compare the displayed CSS and actual resolved color. Change the order in the source-order case and check whether your prediction is correct. Why does the layer case differ from the specificity case? For practice, write a tiny sample in a local file, inspect it, and explain the winning declaration without using `!important` as a repair.

[ASSESSMENT:C04]

## Lesson 03 — Every element has a box

### L03-S01 — Understand the four regions

#### Discover the invisible space

Look at a service card containing the words "Brake check". You want breathing room between the words and the edge, a thin outline, and distance from the next card. Those spaces have different responsibilities. The **box model** describes an element's rectangular areas: content, padding, border and margin. **Content** is the inner area for text or other content. **Padding** is space inside the border. A **border** is the edge around the padding and content. **Margin** is space outside the border separating boxes. Backgrounds generally paint through padding and under borders by default, not through margin.

![The four box model regions.](diagrams/box.png)

```css
.card {
  width: 180px;
  padding: 16px;
  border: 2px solid #164e48;
  margin: 12px;
}
```

By default, most elements use `box-sizing: content-box`. The declared width in this example describes the content area. The horizontal border-box width is 180 + 16 + 16 + 2 + 2 = 216px. Including the two horizontal margins yields 240px of horizontal outer extent. The margin is not part of the measured border box. The browser's `getBoundingClientRect().width` reports the border-box width for this untransformed block, not the margin. A vertical margin between ordinary blocks can collapse with another margin, so do not add vertical margins blindly. We avoid collapsing margins in the controlled lab.

A **shorthand property** sets several related properties at once. `padding: 16px` sets all four sides. `padding: 8px 16px` sets top/bottom to 8px and left/right to 16px. Four values follow top, right, bottom, left. The same pattern applies to margin. Border shorthand includes width, style and color; border width alone may not create a visible border if its style is none.

[ASSESSMENT:C05]

### L03-S02 — Choose the sizing model and diagnose overflow

#### Measure before fixing

The `box-sizing` property controls how declared width and height are interpreted. With `border-box`, the declared width includes the content, padding and border. It does not include margin. For the same 180px declared width, two 16px paddings and two 2px borders, the content width becomes 144px. If the padding and border alone exceed a declared border-box width, content cannot become negative; the resulting border box can exceed the declaration. The supplied laboratory keeps the controls in ranges where that does not occur.

| Sizing mode | Declared width | Content width | Border box | With margins |
|---|---:|---:|---:|---:|
| content-box | 180px | 180px | 216px | 240px |
| border-box | 180px | 144px | 180px | 204px |

Many developers set a consistent sizing rule for elements and their generated pseudo-elements (generated styling boxes):

```css
*, *::before, *::after { box-sizing: border-box; }
```

The universal selector `*` matches all elements. The pseudo-elements `::before` and `::after` are included because they can also generate boxes. This does not remove padding or margin; it changes the interpretation of declared dimensions. Native form controls can have different default sizing rules, so inspect them when necessary.

**Overflow** occurs when content extends beyond the available box. A long unbroken label can extend beyond a narrow service card. `overflow: auto` provides scrolling where needed; `overflow: hidden` clips content and may hide information. Do not hide content simply to make a screenshot look clean. `overflow-wrap: anywhere` allows an otherwise unbreakable sequence to wrap if necessary. Avoid fixed heights for text that can grow. First decide whether content should wrap, grow, or scroll intentionally.

[INTERACTION:I03]

Set width to 180, padding to 16 and border to 2. Predict the measured border box before switching between content-box and border-box. Then set margin to 12 and compare the measured rectangle with the calculated horizontal outer extent. Try a narrower box and a long word. Switch wrapping on and off and observe the actual scroll width. Explain why padding makes content space smaller in border-box sizing. These are actual browser measurements in a trusted, untransformed example.

[ASSESSMENT:C06]

## Lesson 04 — Space and readability

### L04-S01 — Choose sizes with a reason

#### Start from the reader

A long line of text is difficult to follow. Text packed into a small area is also difficult. Instead of making every page a fixed size, let the text area adapt to the available space while limiting very long lines. A **unit** expresses a measurement. `px` is a CSS pixel; `rem` is relative to the root font size; a percentage width is relative to the relevant containing block's width in our ordinary block examples. A **containing block** is the reference area used for some sizes and positions. We study it in depth next week.

```css
body {
  font-family: system-ui, sans-serif;
  font-size: 1rem;
  line-height: 1.6;
  color: #243b39;
}
main {
  width: 92%;
  max-width: 46rem;
  margin: 1.5rem auto;
}
```

`font-family` lists preferred fonts followed by a fallback family. `line-height` determines the height of a line box; a unitless 1.6 scales with the element's own font size. `max-width` sets an upper limit. On a 400px containing block, 92% is 368px before other constraints. On a 1200px containing block, 92% is 1104px, but a 46rem maximum at a 16px root is 736px, so the used width is capped at 736px. Horizontal auto margins center an ordinary block with available spare space. The exact containing block may be smaller than the viewport, so inspect it rather than assuming the viewport always determines the percentage.

![Fluid width and a maximum width.](diagrams/measure.png)

**Typography** is the arrangement of text for communication and reading. A **spacing scale** is a small set of consistent spacing values, such as 0.5rem, 1rem, 1.5rem and 2rem. Choose a value according to the relationship between content. Keep related items close and separate unrelated groups. Do not force the visitor's root font size to a tiny value. Prefer default or user-adjustable text sizing. Later we will explore color contrast, hierarchy and responsive layouts in more depth.

[INTERACTION:I04]

Compare two typography samples. Change the root font size, line height and maximum width. Observe actual font size, line height and border-box width. Which version is easier to read, and why? The sample uses the same text twice so that you can compare presentation rather than content. Try narrowing the preview. Check that the content does not disappear. Explain the difference between the declared maximum and the actual measured width.

[ASSESSMENT:C07]

### L04-S02 — Guided lab: give the workshop a visual identity

#### Build together

Copy the Week 04 project into a new working folder. Keep all existing navigation, semantic markup, image alternatives, media and no-send form behavior. The supplied `lab/` folder is a trusted fallback copy. Add `styles.css` once and link it from all five pages. For the supplied local fixtures, the security policy already permits local stylesheets but does not permit form submission or arbitrary scripts. Use only fictional information. Do not add remote fonts, tracking or external libraries.

Start with a predictable sizing model and a readable body:

```css
*, *::before, *::after { box-sizing: border-box; }
body {
  margin: 0;
  color: #243b39;
  background: #f4f8f6;
  font-family: system-ui, sans-serif;
  line-height: 1.6;
}
main, header, footer {
  width: 92%;
  max-width: 46rem;
  margin: 1.5rem auto;
}
h1, h2 { color: #164e48; line-height: 1.2; }
a { color: #145e52; }
```

Next, apply a reusable `.service-card` class to the service descriptions. Do not use an ID for each identical visual style. Keep the layout in normal flow, meaning elements occupy their ordinary positions in the document. Add padding, border and margin. Apply `max-width: 100%` to images and video and use `height: auto` so they can shrink without distortion. Do not distort the audio control; limit its width separately. Give form controls a readable font and visible outlines. Keep labels and native button semantics. For a data table, preserve actual table semantics and allow its wrapper to scroll when needed. Do not turn rows into decorative divs. Test keyboard focus. Never remove the focus indicator without a suitable replacement.

```css
.service-card {
  padding: 1rem;
  margin: 1rem 0;
  border: 1px solid #b7d1c8;
  background: #fff;
  overflow-wrap: anywhere;
}
img, video { max-width: 100%; height: auto; }
a:focus-visible, button:focus-visible, input:focus-visible,
select:focus-visible, textarea:focus-visible {
  outline: 3px solid #145e52;
  outline-offset: 3px;
}
```

The `:focus-visible` pseudo-class matches a focused element when the browser determines a visible focus indicator is appropriate. A pseudo-class describes a state or condition of an element. The outline is drawn outside the border without changing box dimensions. Do not remove the native focus styling in other cases. Your exact colors and spacing may differ. Choose a consistent identity and explain why it suits the business.

Test the page at a narrow and a wide window. In developer tools inspect a service card, its winning color declaration and its measured width. Capture those observations and compare them with your predictions. Try a long label. Use the keyboard to navigate to the contact form and preview a valid fictional request; confirm that nothing is sent. Save your CSS and record a local Git commit or approved change log. No public hosting is required.

[ASSESSMENT:L01]

#### Break and repair

Open `lab/repair.html`. Its stylesheet contains three independent problems: an ID overrides a reusable class, the width plus padding and border makes a card too wide, and a long booking reference overflows. Predict each cause, inspect the actual computed style or box size, then repair it in `repair.css`. Preserve the required green text, a 240px maximum available width and the complete booking reference. Do not use `!important`, clip text or delete semantic content. Explain each fix and show before/after evidence.

[ASSESSMENT:R01]

#### Independent mastery demonstration

Design an unfamiliar component for a fictional reading club: a heading, paragraph and a link inside a reusable card. Use two cards with the same class, distinct meaningful headings and visible focus. At a 16px root, demonstrate a border-box width of 200px with 12px horizontal padding and a 2px border (content width 172px), where space permits. On a narrower screen it may shrink. Predict and inspect a competing color declaration, then simplify your stylesheet. Provide screenshots or recorded measurements and a short explanation. Do not copy the workshop reference.

[ASSESSMENT:T01]

#### Project milestone — Visual identity

Submit your styled five-page website with one shared stylesheet, a consistent color and spacing system, readable content widths, visible focus and retained accessible structure. Explain your color, typography and spacing decisions. Compare a screenshot before and after your changes, and include a short computed-style and box measurement report. This is the Week 05 milestone toward Project 2, not an additional major grade. Save your work for Week 06.

[ASSESSMENT:C08]

[ASSESSMENT:M01]

## Practice — Apply what you learned

Predict each result before checking in your own browser. Submit for feedback, not just a score.

[ASSESSMENT:P01]

[ASSESSMENT:P02]

[ASSESSMENT:P03]

[ASSESSMENT:P04]

[ASSESSMENT:P05]

[ASSESSMENT:P06]

[ASSESSMENT:P07]

[ASSESSMENT:P08]

## Weekly quiz — Mastery checkpoint

Ten one-point questions. Proposed mastery target: 8/10 plus required practical evidence. The approved platform policy controls progression. Retake after feedback and explain your mistakes.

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

**Teach back:** Explain why CSS belongs in a shared file, how a class differs from an ID, why the last rule does not always win, why color may inherit but padding does not, how to calculate a border-box width and why a maximum width improves reading. Next week we learn positioning, Flexbox and Grid.
