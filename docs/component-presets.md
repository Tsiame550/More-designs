# Editable component examples

Components → Presets contains populated native layer examples: Button, Card,
Badge, Avatar, Navbar, Toggle, and Table. Preview thumbnails reflect the inserted
layers. Double-click a frame to edit its contents using the ordinary inspector.
The switch and navigation examples are visual frontend designs.

Select a Table and choose **Edit table data** in Properties to change its three
columns (Name, Role, Status), add rows, or remove rows. Save and insertion each
create one Undo step. Data edits retain existing cell styling. These are native
editable layers, not a connected database or a sortable application widget.

Components → Form elements offers a **Contact form** starter with a surface,
heading, name/email/message fields, consent checkbox, and submit button. Individual
fields include visible labels. Validation examples are visible when inserted;
link and validation settings survive insertion. Controls can be configured in the
ordinary Form inspector. The starter does not configure a submission service.

New visual examples include tablet/mobile geometry; exported HTML is checked at
1440, 768, and 390 pixels. No remote images or AI requests are required.

Run `npm run test:component-presets` for the focused browser checks.
