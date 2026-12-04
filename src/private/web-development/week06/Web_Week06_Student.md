# Week 06 — Positioning, Flexbox and Grid

MORE Education · Volume II · CSS and Professional Web Design

**Prerequisite:** Week 05: selectors, sizing and the box model. Keep your styled five-page workshop site. Make a local commit before changing its layout. This week we arrange the same meaningful content, not replace it. By the end you should be able to explain normal flow, position small elements deliberately, arrange items along an axis, build tracks in two dimensions and choose the simplest layout for a given problem.

**Learning routine:** Predict first, change a single setting, inspect the actual result, then explain it. Use the browser's developer tools to inspect the layout panel, computed styles and element dimensions. The labs use trusted finite examples, not a general learner-code runner.

## Lesson 01 — Understand layout flow

### L01-S01 — Where does a box go naturally?

#### Discover the problem

Imagine placing three sheets of paper on a desk. If each sheet fills the width of the desk, you place the next sheet below it. Small notes, however, can sit beside one another until you run out of space. A browser needs rules for arranging boxes too. Before asking CSS to move a box, understand where it would go without special instructions.

**Normal flow** is the ordinary layout of content when it is not taken out of flow or arranged by a special layout mechanism. A **block** box normally starts on a new line in the usual horizontal writing mode; a block with automatic width often fills the available width. An **inline** box participates in a line of text; it can wrap with the line. For example, headings and paragraphs normally generate block boxes, while a `strong` element normally generates an inline box. The HTML meaning does not change when CSS changes the display behavior.

```html
<p>Our <strong>brake checks</strong> are available.</p>
<p>Ask about tyre repairs.</p>
```

```css
p { display: block; }
strong { display: inline; }
```

The `display` property determines how a box participates in layout and, for some values, how its children are laid out. A non-replaced inline element such as `strong` does not accept an ordinary CSS width and height the way a block box does. `inline-block` participates in a line like an inline box but can be sized like a block. Images are an important exception: they are replaced elements (their content comes from a resource), and can have explicit dimensions even when inline. Do not assume that all inline boxes behave identically.

![Block boxes, inline text and inline-block boxes.](diagrams/flow.png)

Try changing a short `span` from `inline` to `block` in developer tools. Observe whether nearby text stays beside it. Then try `inline-block` with width: 100px. If text grows longer, it may need another line. Leave enough space for real content; avoid fixing every height.

[ASSESSMENT:C01]

#### The containing block

A **containing block** is a rectangle used as a reference for certain sizes and positions of an element. For a normal block, its width is commonly based on the content area of its block container. For absolutely positioned boxes, the reference is often a positioned ancestor's padding box. An ancestor is an element higher in the document tree. Different layout and positioning rules can establish different containing blocks. In the examples below, we deliberately set `position: relative` on the parent so it is the reference for its absolute child.

### L01-S02 — Move a box without guessing

#### Five positioning modes

The `position` property selects a positioning method. The offsets `top`, `right`, `bottom` and `left` specify how a positioned box is placed or shifted. The default, `static`, follows normal flow and ignores these offsets. `relative` keeps its original space and visually shifts the box. This can cause overlap because neighbors still use the original space. `absolute` removes the box from normal flow and places it relative to its containing block. It does not push later siblings down. These rules explain why absolute positioning is useful for a small badge or overlay but usually a poor choice for arranging a whole page.

```html
<article class="card">
  <h2>Brake checks</h2>
  <p>Inspect brake performance.</p>
  <span class="badge">Popular</span>
</article>
```

```css
.card { position: relative; padding: 1rem; padding-top: 3rem; }
.badge { position: absolute; top: .5rem; right: .5rem; }
```

We reserve room inside this example card so that the badge does not cover the heading. The badge uses the parent as its reference, not an arbitrary page coordinate. If you remove `position: relative`, the reference can change to another ancestor or the initial containing block. Some properties such as transforms can also establish a containing block; we will examine transforms in Week 08.

![Relative offsets preserve space; absolute positioning removes space.](diagrams/position.png)

`fixed` typically uses the viewport (the visible area of the document) as its containing block and stays in the same place during scrolling. It also leaves normal flow. Certain ancestors, including transformed ancestors, can change this reference. `sticky` keeps its normal flow space but can stick at an inset such as `top: 0` while scrolling, within its relevant containing block and scroll container. A scroll container is a box through which overflowing content can scroll. A sticky element needs a useful inset and enough space to move; overflow on an ancestor may change which container it sticks within. Do not confuse sticky and fixed.

**Stacking** describes which boxes appear in front when they overlap. `z-index` can set a stacking level for positioned elements and certain flex or grid items. Higher values can appear above lower ones within the same stacking context, a group of boxes that stack together. A child cannot necessarily escape its parent's stacking context with an enormous number. Use small meaningful values and avoid overlaps where possible. Fixed or sticky headers must not hide keyboard focus or important content.

#### Predict, observe, explain

The positioning lab has a fixed sample parent, three boxes and a scrollable preview. Predict the third box's position before changing the middle box from relative to absolute. Set top and left to zero; identify the origin. Scroll in fixed and sticky modes and observe the browser's measured coordinates. Turn off the positioned parent for absolute mode, then compare the reference. Try the stacking toggle when boxes overlap. No arbitrary code is evaluated.

[INTERACTION:I01]

[ASSESSMENT:C02]

## Lesson 02 — One-dimensional arrangement

### L02-S01 — Arrange a group of items

#### Why Flexbox exists

A workshop navigation bar has a brand name and several links. The brand may be long; a visitor may use a narrow window; adding another link should not require calculating every coordinate again. **Flexbox**, short for flexible box layout, is a CSS layout system for arranging a group of items along one main direction at a time. A **flex container** is an element with `display: flex`; its in-flow direct children become **flex items**. A paragraph deep inside a child does not become an item of the outer container just because an ancestor uses Flexbox.

```html
<nav class="nav-links" aria-label="Primary">
  <a href="index.html">Home</a>
  <a href="services.html">Services</a>
  <a href="contact.html">Contact</a>
</nav>
```

```css
.nav-links {
  display: flex;
  flex-direction: row;
  gap: 1rem;
  flex-wrap: wrap;
  align-items: center;
}
```

The **main axis** is the direction items are laid out. The **cross axis** is perpendicular to it. In the usual left-to-right horizontal writing mode, `row` makes the main axis horizontal, while `column` makes it vertical. `row-reverse` and `column-reverse` reverse the visual direction; they do not reverse document reading or keyboard order. Avoid using visual reordering to fix a confusing document structure. Keep the meaningful order in HTML.

![Main and cross axes in row and column directions.](diagrams/axes.png)

`justify-content` distributes available space along the main axis. `align-items` aligns items along the cross axis. `gap` creates space between items (and between lines when wrapping); it does not create outer padding. If the items already occupy the available main-axis space, there may be no extra space for `justify-content` to distribute. `space-between` puts remaining space between items, not at the outer edges. `center` places the group around the center. `align-items: stretch` can stretch items with automatic cross sizes, subject to their size constraints. Explicit cross sizes can prevent stretching.

[ASSESSMENT:C03]

### L02-S02 — Allow items to grow, shrink and wrap

#### Understand flexible sizes

A **flex basis** is the initial main-axis size used during flexible layout. `flex-grow` is a ratio for distributing positive free space; `flex-shrink` participates in distributing negative free space when items are too large. Shrink calculations also depend on the flex base sizes. `flex: 1 1 120px` combines growth, shrink and basis. A growth factor of 1 does not mean an item is 1 pixel wide.

Suppose the inner width of a row is 420px. Three items each have a basis of 100px, with no padding or borders, and two gaps of 10px. Their total initial extent is 320px. There is 100px left. If their grow factors are 1, 2 and 1, their extra widths are 25px, 50px and 25px. Final widths are 125px, 150px and 125px. Verify by adding the two gaps: 420px. This simplified calculation assumes no minimum or maximum constraints and no other competing sizes.

```css
.row { display: flex; gap: 10px; }
.item { flex: 1 1 100px; min-width: 0; }
.item:nth-child(2) { flex-grow: 2; }
```

Flex items often have an automatic minimum size that prevents them from shrinking below their content's minimum size. A long unbroken reference can force the row wider. `min-width: 0` allows a horizontal flex item to shrink; `overflow-wrap: anywhere` permits a long word to break when necessary. Both may be needed. In a vertical main axis, `min-height: 0` is sometimes relevant instead. Do not hide the problem with `overflow: hidden` if it would cut off important text.

`flex-wrap: nowrap` tries to keep items on one line. `wrap` allows items to form new lines when they cannot fit. Each line distributes free space independently. This is not the same as Grid, which establishes aligned rows and columns. If a wrapped container has spare cross-axis space, `align-content` can distribute its lines; `align-items` aligns items within their line.

#### Predict, observe, explain

Use the Flexbox panel to change direction, justification, alignment, gap, wrapping, container width and growth/shrink factors. First select no growth and compare `center` and `space-between`; then turn on growth and ask why the visible effect changes. Narrow the row and compare wrapping with shrinking. Test the long-reference toggle, then enable the text repair and compare overflow measurements. Inspect each actual item rectangle, not only the generated code. The panel uses a trusted sample rendered with real CSS.

[INTERACTION:I02]

[ASSESSMENT:C04]

## Lesson 03 — Two-dimensional arrangement

### L03-S01 — Build tracks, not coordinates

#### Discover the difference

A service portfolio needs three cards in the top row and three in the next. We want their columns to align. With wrapping Flexbox, each row distributes its remaining width independently. Grid lets us describe shared column and row structures. **CSS Grid** is a layout system that arranges items along two dimensions. A **grid track** is the space between two adjacent grid lines; a track is a row or a column. A **grid line** is a boundary of a track. A cell is the intersection of a row and a column. A grid item can occupy one or several cells.

```html
<ul class="services">
  <li>Brake checks</li><li>Tyre repairs</li>
  <li>Chain adjustments</li><li>Wheel alignment</li>
</ul>
```

```css
.services {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 12px;
}
```

`grid-template-columns` defines the column tracks. `fr` is a flexible fraction of the available space allocated to flexible tracks after other sizes and gaps are accounted for. For a 432px content box with one 12px gap, 420px remains. If no minimum constraints interfere, 1fr and 2fr yield 140px and 280px. It is not a percentage of the entire grid. `grid-template-rows` explicitly defines rows. Additional items can create implicit rows automatically. `grid-auto-rows: minmax(64px, auto)` gives such rows a minimum while allowing their content to grow.

![Grid lines, tracks, cells and a gap.](diagrams/tracks.png)

`repeat(3, 1fr)` is shorthand for three identical track definitions. Bare `1fr` has an automatic minimum that can be influenced by the content. `minmax(0, 1fr)` gives the flexible track an explicit zero minimum, but content may still overflow unless it can wrap. For flexible cards we often use `repeat(auto-fit, minmax(min(100%, 14rem), 1fr))`. `auto-fit` creates as many tracks as can fit and collapses unused tracks; the minimum uses the smaller of the available width and 14rem so a narrow screen does not force a card wider than its container. We will study full responsive design next week. Today, inspect how a track changes when available width changes.

[ASSESSMENT:C05]

### L03-S02 — Place items across the tracks

#### Grid placement

Grid auto-placement usually puts items in document order, filling rows in the default flow. We can also explicitly place an item by grid lines. In a two-column grid there are three vertical grid lines. `grid-column: 1 / 3` begins at line 1 and ends at line 3, covering two tracks and the gap. `grid-column: 1 / -1` covers the explicit grid from its first to last line. `span 2` occupies two tracks from the resolved start. Avoid visual placement that separates a keyboard sequence from the reading order.

```css
.services {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  grid-auto-rows: minmax(64px, auto);
}
.featured { grid-column: 1 / -1; }
```

A card with more text should be allowed to grow vertically. Fixed row heights may cause overflowing content. Use auto or minimum sizes for real text, and test a long title. `justify-items` aligns items in their grid areas on the inline axis, while `align-items` works on the block axis. In the normal horizontal writing mode those correspond to horizontal and vertical alignment. `justify-content` and `align-content` instead distribute the track group when spare space exists. A grid with fractions that already fill its container may have none.

#### Predict, observe, explain

Use the Grid builder to compare two equal tracks, 1fr/2fr, fixed-plus-flexible tracks, three tracks and automatic fit. Change width and gap, and compare measured track sizes with your prediction. Toggle a featured card spanning every explicit column. Inspect its width and the next item's row. Add a longer title and compare wrapping. Explain why two items in different rows can align to the same grid lines. The reported sizes come from computed styles and actual item rectangles.

[INTERACTION:I03]

[ASSESSMENT:C06]

## Lesson 04 — Compose layouts

### L04-S01 — Choose the tool by the problem

#### A page is a collection of smaller layout problems

The workshop site has a header, navigation, main content, service cards and footer. These regions do not all need the same layout. The header can use Flexbox so a brand and navigation group share one row when space permits. The navigation itself can wrap its links. A list of service cards can use Grid to align columns. A page of paragraphs can stay in normal flow. A small badge can use absolute positioning if we reserve enough space around it. The HTML remains a meaningful document: do not replace links with generic boxes or remove headings to make alignment easier.

![One page combines flow, Flexbox and Grid.](diagrams/composition.png)

```css
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}
header nav { display: flex; flex-wrap: wrap; gap: .75rem; }
.service-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: 1rem;
  list-style: none;
  padding: 0;
}
.service-card { min-width: 0; overflow-wrap: anywhere; }
```

The class is on the list containing the service cards, not on every individual card. Grid affects its direct children. A flex parent can contain a grid child; that child is a flex item and a grid container at the same time. The document's natural order still matters. A small screen may not have room for the brand and links side by side. Wrapping is a useful first response. Do not shrink the text until it becomes hard to read. We will use deliberate breakpoints and more responsive design decisions in Week 07.

#### Choose and justify

The layout choice challenge offers four briefs: an article, a toolbar, a card matrix and a badge. Predict the best starting layout and explain why. Apply each option to the trusted browser sample. Examine whether the requested alignment is achieved. More than one layout tool can sometimes work; the feedback explains a sensible starting choice, not a universal ban on alternatives. Read the brief before clicking the choice.

[INTERACTION:I04]

[ASSESSMENT:C07]

### L04-S02 — Build, break and repair

#### Guided laboratory: responsive-ready header and service grid

1. Open the five-page website from Week 05. If you do not have it, use `lab/`, which contains the Week 05 reference style as a fallback. Open the local server using `python serve.py` inside that folder. Use only fictional classroom data. Do not enable real form submission.
2. Examine the existing header and navigation. Check that the links have descriptive text, the active page still has `aria-current="page"`, and the skip link remains usable. Add the header and navigation Flexbox rules above to the shared `styles.css`. Keep the existing colors, focus rules and form safety policy.
3. Add `class="service-grid"` to the service list on `services.html`. Add a distinct heading or meaningful description for each service if needed. Keep it a list. Apply the Grid rules above. Do not absolutely position every card.
4. Open developer tools, select the header and service list and inspect the flex and grid overlays. At 1440, 768 and 390 CSS pixels, record the service list's content width, actual number of columns and the first two card widths. Grid gaps occupy real space, so compare the sum of widths plus gaps to the available width. If there is one column, record the second card on the next row instead.
5. Replace one service description with a longer fictional description and one reference with an unbroken string. Check whether every character is visible and whether the page has horizontal overflow. Fix the local content issue without clipping or deleting content. Confirm all links are reachable using Tab and visible focus. Restore a sensible description after testing.
6. Record screenshots and a short explanation of which region uses flow, flex and grid and why. Commit your changes locally. Do not publish the site yet. The fallback reference does not replace your own earlier project.

![Inspect actual rectangles and choose a layout by content.](diagrams/measure.png)

[ASSESSMENT:L01]

#### Break and repair

Open `lab/repair.html`. The first example uses absolute positioning for three cards, causing overlap and removing them from normal flow. The second has a horizontal flex item containing a long unbroken reference. Predict why it overflows. Repair the first with normal flow or Grid, ensuring the cards do not overlap and the next section begins below them. Repair the second by allowing the item to shrink and the full text to wrap. Do not merely cover the overlap with a larger z-index, hide content or rely on a single screen width. Record measured rectangles and horizontal overflow before and after.

[ASSESSMENT:R01]

#### Independent mastery demonstration

Build a new reading-club page from this brief, not by copying the workshop solution. It needs a heading and short introduction in normal flow, a navigation toolbar with four descriptive links that wraps when needed, and six book-category cards in an aligned grid. At a 720px available grid width, use three equal tracks with 12px gaps; predict each track's width before measuring. At a narrower width, allow fewer columns using a flexible layout. Add a small “New” label to one card without hiding its text. Use a meaningful HTML order, a long title, visible focus and no horizontal page overflow at 390px. Explain each layout choice and provide measurements. An accessible alternative implementation meeting the brief is welcome.

[ASSESSMENT:T01]

#### Project milestone — Arrange the business site

Submit the next version of your five-page website with a shared wrapping navigation layout, a service-card grid, retained semantic structure and tested long content. Provide before/after screenshots, measured widths at two or more screen sizes, a keyboard check and a brief reason for each layout choice. This is a milestone toward Project 2, not another major project grade. Preserve your earlier work and save this version for Week 07.

[ASSESSMENT:C08]

[ASSESSMENT:M01]

## Practice — Apply what you learned

Predict each result, then verify it in the browser. Explain mismatches rather than guessing.

[ASSESSMENT:P01]

[ASSESSMENT:P02]

[ASSESSMENT:P03]

[ASSESSMENT:P04]

[ASSESSMENT:P05]

[ASSESSMENT:P06]

[ASSESSMENT:P07]

[ASSESSMENT:P08]

## Weekly quiz — Mastery checkpoint

Ten one-point questions. Proposed mastery target: 8/10 plus required practical evidence. The approved platform policy controls progression; review feedback and retry where allowed.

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

**Teach back:** Explain the difference between relative and absolute positioning, identify the two Flexbox axes in row and column, calculate a simple fractional grid, and choose a layout method for a new page. Next week we make deliberate responsive and visual design decisions.
