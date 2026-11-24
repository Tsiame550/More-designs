# Native template and section library

Open **Templates** in Webworks and choose Moss Studio, Form / Practice, or Orbit Workspace. The preview offers Desktop, Tablet and Mobile views. Insert the entire layout or only its header, hero, features or footer. The same section choices are available from **Components → Designed sections**.

Insertion appends below existing content on each device; it never replaces the page. One Undo removes the insertion. Every text block, shape and image is a native layer, selectable on the canvas and editable in Properties. Tablet and mobile have explicit geometry and font sizes. The collection works without an AI provider, media search, or a template database. It requires a native canvas page; imported live HTML pages retain their existing template workflow.

Moss includes a bundled original AI-generated botanical interior image (`images/templates/botanical.jpg`). Insertion embeds its bytes in the document so saving and exporting do not depend on a remote image host. Form's artwork and Orbit's product illustration are editable shapes and text. Preview illustrations come from the same layout builder as insertion. Navigation and call-to-action layers are visual design elements; wire interactions separately.

Implementation: `js/native-library.js`, registered in the canonical editor boot list. `NativeLibrary.build(id, section, width)` produces native layers; `insert` applies fresh IDs, per-device positions and a single history transaction. To add a pack, keep layer labels unique across devices so responsive variants match correctly.

Run `npm run test:native-library`. The real-browser suite checks gallery search/category filtering, preview devices, actual embedded image decoding, all three styles at 1440/768/390px, manual property editing and Undo, HTML export text bounds, insertion on mobile, safe appending, and reusable section access. Set `WEBWORKS_SCREENSHOTS` to a local directory to capture editor and exported page screenshots.
