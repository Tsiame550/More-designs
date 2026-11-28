# Interactive tabs and accordions

Components → Presets includes Tabs and Accordion. Both contain native frames and text layers. Their behavior is attached to scoped part metadata, so labels, layer IDs, colors, and content can be edited without hardcoded text matching.

Click visible text or shapes on the canvas to select their native layers and edit their Properties. Double-click text to type directly on the canvas. Clicking a tab label or accordion question reveals that section and selects its label. Moving between visible parts automatically changes the editing scope; there is no need to open each surrounding frame first.

Alt-click selects the whole component, including while editing a child. The Layers panel also remains available for selecting the component. Locked layers and linked instances keep their existing protections.

The **Properties → Layout → Component → Editing state** selector remains available for choosing a starting state, including All collapsed for an accordion. **Edit content** opens that state's content directly. State changes are one Undo step. Starting state is shared; device content and layout overrides remain independent.

Preview and HTML export support:

- Tabs: click, Left/Right arrows, Home/End, Enter, and Space. One panel is shown at a time.
- Accordion: click or Enter/Space to expand/collapse, and Up/Down arrows or Home/End to move between headings. One section can be open, or all can be collapsed.
- Scoped state for duplicated components, accessible control/panel relationships, and layout flow when content is hidden or revealed.

Preview state is disposable. It does not change the canvas or save over the chosen starting state. HTML ZIPs separate markup, styles, and scripts; interaction styling uses the stylesheet runtime. Choose HTML export for these components. React state generation is not included in this milestone.

`npm run test:interactive-components` uses the real component cards and inspector to check insertion, state selection, Undo/Redo, manual nested text editing, device-specific text, duplication, save/reload, Preview, and actual exported ZIPs at 1440, 768, and 390 pixels. It exercises keyboard behavior, unique accessibility IDs, hidden-content flow, and stylesheet-only runtime styling.

Main components (the MAIN badge) also support double-click layer editing. Linked instances keep an explicit Edit main component action, plus Detach instance for an independent copy. A locked main remains protected. `npm run test:main-component-editing` checks real canvas double-clicks, the Edit content button, instance inheritance, Undo/Redo, save/reload, and locks for both presets at all three device breakpoints.

`npm run test:direct-component-editing` verifies actual canvas clicks and inline typing for both presets at Desktop, Tablet, and Mobile, automatic scope changes, header state selection, Alt-click, Undo/Redo, and save/reload. Its pure geometry checks cover paint order, rotated layers, clipping, invisible/locked layers, and linked-instance protection.

Toggle uses native editable track, thumb, and label layers for both On and Off
states. Properties → Layout → Component → Editing state sets the initial value
and supports Undo/Redo. Preview and HTML export expose `role="switch"` with a
name derived from its editable label and `aria-checked`. Click, Space, and Enter
change its state without resizing the component. Runtime changes do not edit the
design or submit a form. Export as HTML to retain the interaction.
