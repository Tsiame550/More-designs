# Week 08 — Animations, Transitions, SVG and Design Systems
MORE Education · Volume II · CSS and Professional Web Design

**Prerequisites:** Weeks 05–07. **Suggested effort:** 8–12 hours. Continue your existing five-page website. You will learn to explain motion, draw with coordinates, reuse design decisions and evaluate the finished experience. All classroom examples work locally; do not enter real personal information.

## Lesson 01 — Communicate through motion
### L01-S01 — From one state to another
Imagine a service card that changes when you move the pointer over it. Without movement, the change is immediate. With a short movement, you can see that the same card has changed state. Motion should explain a change, not distract from the information.

A **transform** changes the visual geometry of an element: its position, rotation, scale or skew. The element normally keeps its original space in document flow. Moving it with a transform does not make its neighbors move out of the way. Compare this with Week 06, where changing layout can affect neighboring boxes.

```css
.card { transform: translateX(12px); }
```

`translateX(12px)` moves the element twelve CSS pixels along the horizontal axis. Positive X normally points right. `translateY(12px)` moves down. `rotate(15deg)` rotates by fifteen degrees, and `scale(1.1)` makes its visual dimensions 110% of their original size. Transforms are applied in the specified order, so changing the order of rotation and translation can change the result. The default transform origin is normally the center of the element. Try a small rotation rather than a full spin. Ask whether the movement helps communicate anything.

A **transition** describes how a CSS property changes between two states. The browser needs a change of property value before a transition can run. A **duration** is how long the change takes; a **delay** is how long it waits before starting. The timing function, often called **easing**, controls how progress changes with time.

```css
.card {
  transition: transform 250ms ease-out;
}
.card:hover { transform: translateY(-4px); }
```

The first rule sets a transition for transform, lasting 250 milliseconds (a quarter of a second). The second rule provides a new value when the pointer is over the card. When the pointer leaves, the value changes back and the transition can run in reverse. Do not put essential information only in a hover state: touch and keyboard users may never trigger it. A button or link should still function when motion is absent.

![Time and progress are separate quantities.](diagrams/easing.png)

A linear timing function advances at a constant rate. An ease-in curve starts slowly, then accelerates. An ease-out curve starts faster and slows toward the end. Ease-in-out changes slowly near both ends. CSS cubic-bezier timing functions describe a curve from (0,0) to (1,1), with two control points. Horizontal position means elapsed fraction of time; vertical position means progress through the change. Half the time does not necessarily mean half the distance. For a 200px journey lasting 1000ms, linear easing gives 100px of movement at 500ms. Ease-out gives more than 100px at that time. Predict the movement before using the laboratory.

[INTERACTION:I01]

Use the time slider to compare equal elapsed fractions. Then press Play. The laboratory samples actual browser animation progress, so the dot on the graph and the moving block represent the same timing function. Compare 25%, 50% and 75%. Explain why changing duration does not change the normalized curve, but changes how fast the movement feels.

[ASSESSMENT:C01]
[ASSESSMENT:C02]

### L01-S02 — Describe a sequence of states
A **keyframe** describes a property value at a particular point in an animation. A transition normally responds to a changed value. A CSS animation can describe a sequence of values and run when an animation is applied, even without a hover event.

```css
@keyframes lift {
  0% { transform: translateY(0); }
  50% { transform: translateY(-12px); }
  100% { transform: translateY(0); }
}
.notice {
  animation: lift 600ms ease-in-out 1;
}
```

The name `lift` identifies the sequence. At the beginning and end, the vertical displacement is zero. At half the animation duration, the element has moved up 12px. The browser interpolates (calculates intermediate values) between these keyframes. `1` is the iteration count; the animation plays once. Timing functions apply between keyframes. A delay may precede the first movement. `animation-fill-mode` determines whether keyframe styles apply outside the active interval; it does not permanently rewrite the underlying CSS. `forwards` can retain the final animation value while the animation remains applied. Removing the animation may reveal the underlying value again.

![A three-keyframe motion sequence.](diagrams/keyframes.png)

An animation is not a requirement for usability. Some visitors request less motion through their operating system. CSS exposes this preference through the `prefers-reduced-motion` media feature. It is a preference, not a diagnosis. Respect it by removing nonessential movement and preserving useful feedback.

```css
@media (prefers-reduced-motion: reduce) {
  .card { transition: none; }
  .notice { animation: none; }
}
```

The original content and interaction must still work. Do not hide a success message until an animation finishes. Avoid flashing and endless decorative movement. Provide a pause or stop option where appropriate. Keep visible keyboard focus; do not replace it with movement alone.

[INTERACTION:I02]

Compare the transition, which changes a target value, and the keyframe sequence, which travels through three positions. Change duration and delay. Activate the reduced-motion option and repeat. Predict the final position and inspect the reported transform. The laboratory also respects the actual browser preference.

[ASSESSMENT:C03]
[ASSESSMENT:C04]

## Lesson 02 — Draw with code
### L02-S01 — Understand the drawing surface
A photograph is normally stored as a grid of colored pixels. A vector drawing instead describes shapes mathematically. **SVG**, Scalable Vector Graphics, is a markup language for describing vector graphics. It can be embedded in HTML. The browser draws the shapes at the required display size without needing a separate bitmap for every size.

```html
<svg viewBox="0 0 300 180" xmlns="http://www.w3.org/2000/svg"
     role="img" aria-label="A blue circle beside a green rectangle">
  <rect x="20" y="30" width="100" height="80" fill="seagreen" />
  <circle cx="210" cy="90" r="40" fill="steelblue" />
</svg>
```

A coordinate system assigns a position using numbers. The origin is (0,0), normally at the top left. X increases toward the right and Y increases downward in the default SVG coordinate system. The `viewBox` defines the internal drawing rectangle: minimum X, minimum Y, width and height. Here it is 300 units wide and 180 units tall. These internal units are not necessarily physical pixels. CSS controls the rendered size of the SVG. If the display width becomes 150px and the aspect ratio is preserved, one drawing unit becomes half a CSS pixel. A point at (210,90) appears at (105,45) relative to the scaled drawing rectangle in this simple example.

![SVG axes and a circle's center.](diagrams/coordinates.png)

A rectangle uses x and y for its upper-left position, then width and height for its size. A circle uses cx and cy for its center and r for radius (distance from center to edge). A circle with center (210,90) and radius 40 extends from x=170 to 250 and y=50 to 130. It is not positioned by its upper-left corner. A line uses x1, y1, x2 and y2 for its endpoints. `fill` paints the interior, while `stroke` paints the outline. A stroke normally extends half its width to either side of its path, so a thick outline at the drawing boundary may be clipped.

```html
<line x1="20" y1="150" x2="280" y2="150"
      stroke="#164e48" stroke-width="4" />
```

Before drawing, plan a coordinate system. Sketch a rectangle representing the viewBox and mark its center. Use arithmetic to place shapes. To center a 100-unit rectangle horizontally in a 300-unit drawing, subtract 100 from 300 and divide by two: x=100. To center a circle horizontally, use cx=150 regardless of its radius. These two calculations answer different questions.

[ASSESSMENT:C05]
[INTERACTION:I03]

Move the rectangle and circle, vary their sizes and change the preview width. Observe the generated SVG and actual measurements. Place a circle at the center of the viewBox, then resize the preview. The center remains the same internal coordinate even though its screen position changes. Try a large radius and identify clipping. Reset before proceeding.

### L02-S02 — Connect points and build illustrations
A **path** describes a sequence of drawing commands. The `d` attribute contains the commands and coordinates. Start with straight lines before learning curves.

```html
<path d="M 30 130 L 150 30 L 270 130 Z"
      fill="#d7eae2" stroke="#164e48" stroke-width="3" />
```

`M` moves the drawing position without drawing. `L` draws a straight line to the specified coordinate. `Z` closes the current subpath by returning to its start. These uppercase commands use absolute coordinates. Lowercase commands use relative coordinates, with the current point as reference. A quadratic curve uses `Q` followed by a control point and an endpoint. The control point influences the curve; it is not generally a point the curve passes through.

```html
<path d="M 20 90 Q 150 10 280 90" fill="none"
      stroke="teal" stroke-width="5" />
```

![Move, line and close commands.](diagrams/path.png)

Elements painted later normally appear on top of earlier elements in SVG. Draw the background first and the details last. Group related elements with `g` to transform them together. Keep the drawing inside the intended viewBox, allowing space for strokes. Preserve aspect ratio using a suitable viewBox and fluid CSS such as `width:100%; height:auto`. An incorrect viewBox may crop or scale the artwork unexpectedly. Do not solve clipping by hiding every overflowing part; inspect the drawing coordinates and choose an appropriate viewBox.

An informative SVG needs an accessible name that communicates its purpose, for example `role="img" aria-label="A bicycle beside a repair stand"`. A decorative SVG may use `aria-hidden="true"` and must not contain focusable interactive content. When using an external SVG in an img element, use the img's alt attribute. A complex diagram may need a text explanation in addition to a short name. Use trusted local SVG assets; do not inject untrusted SVG markup into the course page.

[ASSESSMENT:C06]

## Lesson 03 — Make design reusable
### L03-S01 — Give design decisions names
Suppose every page uses a different green because you typed each value separately. Changing the brand color now requires searching many files. A **design token** is a named design decision, such as a text color, spacing value or corner radius. A CSS **custom property** is a named property beginning with two hyphens; its value can be reused with `var()`. Custom properties are one way of implementing design tokens.

```css
:root {
  --color-brand: #164e48;
  --color-surface: #ffffff;
  --space-2: 0.5rem;
  --space-4: 1rem;
  --radius: 0.5rem;
}
.card {
  background: var(--color-surface);
  padding: var(--space-4);
  border-radius: var(--radius);
}
```

`:root` selects the root element of the document. These custom properties normally inherit, so descendants can reuse them. `var(--space-4)` substitutes the value of the property. A fallback such as `var(--space-4, 1rem)` is used when the custom property is missing or invalid at the custom-property substitution stage. It does not automatically rescue every value that is invalid for the destination property. A local declaration on a component can override an inherited token without changing the entire website.

![Tokens feed several components from one source.](diagrams/tokens.png)

A token should have a purpose. A name such as `--color-action` tells us why the color exists, whereas `--green-3` merely describes a palette entry. Both kinds can be useful: a palette supplies raw values and semantic tokens describe roles. If a design changes from green to blue, the action role remains the same. Maintain a small documented palette, spacing scale, type scale and motion durations. Do not make a new token for every isolated measurement.

[INTERACTION:I04]

Switch the palette and spacing tokens. Inspect the actual computed background, padding and radius of the sample components. Change a local token on the card and observe that the button outside it is not affected. Predict which elements inherit which values. Verify that the colors remain readable.

[ASSESSMENT:C07]

### L03-S02 — Components, variants and states
A **component** is a reusable interface part with a defined responsibility. A button performs an action; a card groups related information. At this stage, a reusable HTML pattern and CSS class can form a component without React or JavaScript. A **variant** changes a component's appearance for a different purpose, such as a primary action versus a secondary action. A **state** represents a condition, such as focus, disabled or active.

```css
.button {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--color-brand);
  border-radius: var(--radius);
  font: inherit;
}
.button--primary {
  background: var(--color-brand);
  color: white;
}
.button--secondary {
  background: var(--color-surface);
  color: var(--color-brand);
}
.button:focus-visible {
  outline: 3px solid var(--color-brand);
  outline-offset: 3px;
}
```

Use the primary variant for the most important action. The secondary variant should still be readable and identifiable. Use an actual button for a local action and an anchor with href for navigation. A visual class does not change semantics. A disabled button may not be focusable and does not activate normally; explain why an action is unavailable if needed. An anchor does not support the native disabled attribute like a button. Avoid making a link look disabled while leaving its behavior ambiguous.

A design system is more than a palette. It documents components, states, rules for using them, and examples. Include the default, focus, hover and disabled states in your component sheet. Check the narrow layout and keyboard order. Keep content readable even if CSS is unavailable. When changing a token, test all components affected by that change, not just the component you are editing.

[ASSESSMENT:C08]

## Lesson 04 — Integrate and evaluate
### L04-S01 — Build and inspect a micro-interaction
A **micro-interaction** is a small response to a user action or a change in interface state. A button that changes color when focused, or a confirmation message that appears after a local form preview, are examples. The response should tell the user what happened. Movement may support that message, but should not replace it.

A browser must calculate style, arrange element boxes (layout), paint pixels and compose visual layers. Changing width can require layout; changing transform or opacity often avoids layout and can be composited efficiently. This is not a guarantee of smoothness: large painted areas, complex graphics, device constraints and many animated elements may still be expensive. Do not add `will-change` everywhere. It may increase memory use. Measure before optimizing. Open browser developer tools, record a short Performance trace while replaying your component, and inspect layout and paint activity. Compare two versions under the same conditions. Record observations, not invented frames-per-second numbers.

![A useful interaction preserves feedback without motion.](diagrams/motion.png)

#### Guided laboratory — component sheet and original artwork
Open your Week 07 site. Keep the semantic structure, existing navigation, media and no-send contact behavior. Create a shared token stylesheet (or a documented token section inside the existing stylesheet). Build primary and secondary link/button variants and a service card. Use a visible focus outline and a small optional hover transition. Add a component sheet with examples of variants and disabled states. Draw a responsive SVG illustration using at least a rectangle, two circles, a line and a path. Use an original composition; the supplied workshop illustration is a reference, not the only valid result. Give meaningful artwork an appropriate accessible name. Add the illustration to a page with fluid dimensions. Test at 320, 600 and 1000 CSS pixels. Use developer tools to emulate reduced motion and verify that the content and controls still work. Record a performance observation and explain what you changed.

[ASSESSMENT:L01]

#### Break and repair
Open `lab/repair.html`. It contains three deliberate defects. First, keyboard focus has been removed and the control depends on motion for emphasis. Restore a visible focus indicator and an equivalent reduced-motion experience. Second, the illustration uses a viewBox too small for its coordinates. Correct the drawing rectangle rather than distorting the shapes. Third, a card uses inconsistent local color and spacing values instead of the shared tokens. Replace those literals with the documented roles. For each defect, record the symptom, cause, correction and a test. Compare before and after using computed styles and visual inspection. Do not delete the useful content to make a test pass.

[ASSESSMENT:R01]

### L04-S02 — Project 02: professional responsive business website
#### Independent mastery demonstration
Create an original animated component for a fictional reading club. It must have a useful purpose, such as a link showing a focus state or a status indicator with text. Include an original SVG icon, shared tokens, at least two component variants, and a meaningful static reduced-motion alternative. Demonstrate with keyboard and pointer, test at narrow and wide widths, and explain why the motion is useful. Show the relevant code and one measured observation. Do not use the workshop component unchanged.

[ASSESSMENT:T01]

#### Major project brief
Complete the five connected workshop pages from Volume I. Preserve meaningful headings, landmarks, descriptive links, responsive images, accessible media, table headers and the local-only form. Give the site an original visual identity with a documented design system. Apply mobile-first layout, responsive spacing and typography. Include one original responsive SVG illustration, a transition and a finite keyframe animation with a reduced-motion alternative. Ensure movement is not essential to navigation, information or feedback. Test widths 320, 390, 599, 600, 999, 1000 and 1440 pixels. Check keyboard focus, zoom and contrast. Keep the project local; do not collect or send personal data. Submit source files, component sheet, screenshots, a short performance observation, reduced-motion evidence and meaningful Git history. Explain one trade-off and one correction you made. A reference design is supplied privately for instructors; learners can create alternative valid designs.

The project is graded out of 100 using a rubric: responsive layout 20; design consistency 20; original SVG 15; purposeful motion and reduced-motion behavior 15; semantic accessibility 15; testing and documentation 10; independent explanation 5. The course-wide weighting remains a proposal. Missing evidence requires review or revision, not automatic certification.

[ASSESSMENT:M01]

## Practice and review
Predict, observe, explain. Repeat an experiment without looking at its previous result. Review how transforms differ from layout, and how SVG units differ from CSS pixels.

[ASSESSMENT:P01]
[ASSESSMENT:P02]
[ASSESSMENT:P03]
[ASSESSMENT:P04]
[ASSESSMENT:P05]
[ASSESSMENT:P06]
[ASSESSMENT:P07]
[ASSESSMENT:P08]

## Weekly mastery quiz
Attempt independently. Proposed mastery is 8/10 plus required practical evidence. Final policy is configurable and unapproved.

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
