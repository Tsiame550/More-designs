# Screen navigation and overlays

More supports connected frontend designs without requiring hosting or a backend.

## Connect a screen

Select a button or other layer, open its Interactions section, and add an interaction. Choose Click → Navigate to Page and select the page design to open. Preview follows the connection; full HTML export links to the corresponding standalone HTML file. Export all pages when the connection targets another page.

For a dialog or menu, design its contents inside a frame. On the opening button choose Open Overlay, select that frame, and choose a position and backdrop. The frame stays editable on the canvas and appears as an overlay in preview/export. On a button inside it choose Close Overlay. A backdrop click or Escape also closes it.

In browser preview and HTML export, dialogs stay within the viewport, scroll when needed, keep keyboard focus inside, and return focus to the opening control when closed. Nested buttons use their layer identity so their handlers survive export class-name changes. Cloned dialog controls retain accessible label connections without duplicating DOM IDs. Exported interaction styles remain in stylesheets.

The separate Prototype player also supports the Close Overlay action and Escape dismissal. This change does not add backend behavior or React component state interactions.

## Verification

`npm run test:prototype-navigation` runs a real browser workflow with nested opening/closing controls, a second page, saved/reloaded interaction data, inspector action selection, preview navigation, and an actual HTML ZIP. It checks the exported flow at 1440, 768, and 390 pixels, including keyboard opening, focus containment/restoration, explicit close, Escape, backdrop clicks, and zero inline style attributes after interaction.
