# Project component library

The Components panel includes a Project library shared by every page in the current design file.

1. Select a frame or grouped design. For several loose layers, group them first.
2. Click Save selected, give the component a name, and save. The original stays on the canvas as the main component.
3. Open any page and click Insert linked copy on its library card. New copies are placed below existing content, with independent device positions.
4. Click Edit main to return to the source page and select its main component. Click its visible content to edit the native layers; use Alt-click to select the whole component.

Shared main-component changes are resolved across the project's pages in the canvas, Preview, and HTML export. Saving a component is one Undo step. Main text edits can be undone on the source page without replacing another page's local copy overrides.

Copies can keep their own text. Ordinary component copies show Customize this copy fields in their Component properties. Tabs and accordions expose the same workflow in a collapsible Customize this copy section, including their nested labels and panel text. Custom text remains local; shared styling still follows the main. Reset a field to resume shared text. Existing saved components can expose nested text fields without a document migration.

Library records remain native main components in the document, so saving/reopening preserves the library, source-page locations, links, and content overrides. This is a project library, not a global library shared between separate files. Linked instances remain protected from structural edits; Edit main and Detach instance provide explicit alternatives.

`npm run test:project-components` covers real Save selected/Insert linked copy/Edit main UI, cross-page discovery and navigation, atomic save Undo/Redo, direct main-content selection, nested tab text customization, shared style propagation with local text overrides, save/reopen, and actual full HTML ZIPs at Desktop, Tablet, and Mobile widths.
