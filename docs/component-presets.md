# Editable component examples

Components → Presets contains populated native layer examples: Button, Card,
Badge, Avatar, Navbar, Toggle, Table, Tabs, and Accordion. Preview thumbnails reflect
the inserted layers. Click visible content to select its native layer in Properties;
double-click text to type on the canvas. Alt-click selects the whole preset. Hidden
content does not intercept canvas clicks. Linked instances retain their protections.

Click selects content for editing; dragging moves the complete preset so its
background and label stay together. A small pointer threshold distinguishes the
two gestures. Nested buttons move as a unit inside their surrounding design. To
reposition an individual child deliberately, open **Edit content** first.
Dropping and clicking blank canvas commits the movement without losing layers.

Insertion keeps the current zoom and centers the new preset in view; oversized
content may zoom out to fit. This also applies to form controls and linked project
components. The explicit Zoom to selection command still enlarges a selection.

Button has a centered label and a native button in HTML export. Navbar has an
editable brand, links, and contact button, with a mobile menu that opens and closes
in Preview and HTML export using click, Enter, or Space. Its starting state is
available in Properties → Layout → Component. Links and buttons do not configure
a backend or a destination automatically. Toggle is an accessible switch in Preview and HTML export: clicking its track or
label, or pressing Space/Enter while focused, changes its color, thumb position,
and checked state. Choose On or Off in its Editing state selector to set the
starting value. Preview changes are disposable; duplicate switches act independently.

Table includes a title, invitation action, column headers, member rows, status
pills, dividers, count, and an empty state. Click a cell, header, or other visible
text to edit it directly. Choose **Edit table data** in Properties → Layout →
Component, including while a cell is selected, to edit row values, add rows, or
remove rows. Data changes update every device snapshot; canvas edits respect the
active breakpoint. Save and insertion each create one Undo step. Data edits retain
existing cell styles and customized headers. These are native
editable layers, not a connected database or a sortable application widget.

Components → Form elements offers a **Contact form** starter with a surface,
heading, name/email/message fields, consent checkbox, and submit button. Individual
fields include visible labels. Validation examples are visible when inserted;
link and validation settings survive insertion. Controls can be configured in the
ordinary Form inspector. The starter does not configure a submission service.

New visual examples include tablet/mobile geometry; exported HTML is checked at
1440, 768, and 390 pixels. No remote images or AI requests are required.

Run `npm run test:component-presets` for the focused browser checks.

`npm run test:direct-component-editing` also tests actual canvas clicks and inline
typing on Button, Table, and Navbar, including Mobile hidden-layer hit testing.
The preset browser checks cover an empty table, native HTML buttons, and the mobile
navbar menu in actual exported ZIPs at all three widths.

`npm run test:preset-drag` verifies real background/label drags followed by canvas
deselection, whole-preset geometry, one-step Undo/Redo and save/reload on all three
devices, plus nested button movement and explicit individual-child editing.
