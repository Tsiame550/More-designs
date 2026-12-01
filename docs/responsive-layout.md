# Responsive layout controls

Select a frame or a stack, then open **Properties → Layout → Auto layout**.
Choose **Grid** and set **Columns → Auto columns**. The grid uses the minimum
card width and its available inner width to choose its column count. Empty tracks
collapse. Below the minimum width, a single track fits the available width.

Use **Fill all cards** to make unlocked children fill their tracks in one Undo
step. This is an explicit change to shared child sizing. Fixed-size children are
otherwise left alone. Auto columns use one track per child; switch back to Fixed
count for column spans. Existing spans are preserved when switching modes.

**Row gap** and **Column gap** independently control spacing in grids and wrapped
stacks. The existing Gap control resets both to a common value. On Tablet or
Mobile, layout settings override that device; Desktop remains the base. Changing
the grid mode on one device does not change the others.

Grid images offer **Lock image ratio**. This stores the current width/height
ratio and lets their height follow the arranged width. Unlock it to return to a
fixed height. This is independent of image crop/fit settings and does not fetch
new images. Child sizing, image ratio, and order are shared settings.

The canvas solver, DOM layout, and HTML/CSS export support the same automatic
tracks and split gaps. Exported adaptive grid children stay in normal CSS grid
flow. The tool still uses its artboard and breakpoint model for page layout;
these controls do not turn unrelated free-positioned layers into flowing sections.

## Browser check

1. Add three or more cards, select them and press Shift+A to create a stack.
2. Choose Grid → Auto columns, set a minimum width (for example 240), then Fill all cards.
3. Give the container different widths on Desktop, Tablet, and Mobile. Use Hug
   when the container height should follow the arranged rows.
4. Set different row/column gaps on Mobile and verify Desktop stays unchanged.
5. Try Undo/Redo, save/reopen, and compare the HTML export at all three widths.

Run `npm run test:responsive-layout` for the browser and geometry checks. The
suite checks automatic tracks, split spacing, image proportions, device overrides,
Undo/Redo, persistence, and exported browser geometry.
