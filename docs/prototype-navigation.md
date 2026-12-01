# Screen navigation and overlays

More supports connected frontend designs without requiring hosting or a backend.

## Connect a screen

Select a button or other layer, open **Properties → Interact**, and choose **Go to screen**. Select the destination screen in the interaction card; change the trigger when needed. Preview follows the connection; full HTML export links to the corresponding standalone HTML file. Export all pages when the connection targets another page.

For a dialog or menu, design its contents inside a frame. On the opening button choose Open Overlay, select that frame, and choose a position and backdrop. The frame stays editable on the canvas and appears as an overlay in preview/export. On a button inside it choose Close Overlay. A backdrop click or Escape also closes it.

In browser preview and HTML export, dialogs stay within the viewport, scroll when needed, keep keyboard focus inside, and return focus to the opening control when closed. Nested buttons use their layer identity so their handlers survive export class-name changes. Cloned dialog controls retain accessible label connections without duplicating DOM IDs. Exported interaction styles remain in stylesheets.

The separate Prototype player also supports the Close Overlay action and Escape dismissal. This change does not add backend behavior or React component state interactions.

## Verification

`npm run test:prototype-navigation` runs a real browser workflow with nested opening/closing controls, a second page, saved/reloaded interaction data, inspector action selection, preview navigation, and an actual HTML ZIP. It checks the exported flow at 1440, 768, and 390 pixels, including keyboard opening, focus containment/restoration, explicit close, Escape, backdrop clicks, and zero inline style attributes after interaction.

## Guided interaction setup

The Interact tab keeps frontend behaviors separate from layout and appearance.
Quick actions add Click → Go to screen, Open overlay, Close overlay, or Scroll to
layer. Each card exposes the trigger, action, destination, and transition. Existing
saved links remain editable. New general interactions start with Click instead of
silently moving on to Hover when another click interaction exists.

Missing destinations show a setup message. A ready card summarizes the connection,
and **Preview interactions** opens the regular frontend preview once the selected
layer's links are configured. Preview does not apply changes to the design.

Interactions attached while editing native frame contents use saved child IDs.
Scroll destinations include nested layers and exclude disposable editor proxies.
Adding, changing, and removing a connection support Undo/Redo and save/reload.
Export all screens as HTML when a flow moves between screens; no hosting is needed.

The browser check creates screen navigation and opening/closing overlays through
the actual Interact controls, checks warnings, destination Undo/Redo and removal,
reloads the design, and exercises Preview and HTML export at all three widths.
