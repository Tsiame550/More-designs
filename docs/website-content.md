# Frontend design content

Open **Pages → Design tools → Manage content**. This is a design feature for
reusing text and pictures across canvas cards and item-page designs. Webworks
creates frontend designs and exports code; it does not publish or host websites.

The content manager has two steps:

1. **Add content.** Create a collection such as Projects, Courses or News. Enter
   a title, short description, full content and an optional picture. **Include in
   design** controls whether an item appears in generated cards and page designs.
   Uncheck it to keep the item as a draft. Save explicitly, or continue to step 2
   to save valid item changes automatically.
2. **Place on page.** Choose a canvas page and click **Add to page**. Cards and
   linked item-page designs are created automatically. Existing content stays in
   place. **View on canvas** selects and focuses the cards; repeating placement
   offers this action instead of creating duplicates. **Done** closes the panel.

Use the editor's **Preview** to inspect the frontend, or **Export** for HTML,
React or images. Neither action deploys a website. Account saves, local autosave
and `.sv` project files preserve the collections together with the design.

## Reusable design and optional controls

**Customize item pages** opens the reusable canvas design shared by the generated
item pages. Change typography, colors, placement and device layouts with normal
editor controls. The reusable template is omitted from a full HTML export; its
item-page designs are included. Edit the shared template to keep future content
updates consistent. Card placement is managed by its list; appearance edits are
retained for existing items.

**Advanced · custom fields and connections** in step 1 contains optional text,
long-text and image fields, manual layer connections, refresh and deletion. A
selected native text/image layer can connect to an included item field. On the
reusable item-page design, the field uses each item's value. Disconnect keeps the
current value as manually editable content.

Item title changes keep stable internal page addresses. Switching an item to Draft
removes its generated page and cards; deleting an item does the same. Deleting a
collection removes its template, generated pages and cards. Independent connected
layers keep their last value and become detached. Document Undo/Redo restores the
content and generated pages together. Close asks before discarding unsaved edits.

## Images, storage and scope

Use an image URL or upload PNG/JPEG/WebP/GIF. Account projects upload to the asset
store (up to 4 MB in this panel); local drafts can embed images up to 512 KB. Normal
account storage and save limits still apply. Empty images do not show a broken
placeholder. Long text is plain text, including line breaks, rather than executable
HTML. The current limits are 20 collections per project, 20 fields per collection,
and 100 items per collection.

Existing projects remain compatible. The legacy stored `published` boolean is now
used as the item inclusion flag; it does not trigger deployment. Drafts and the
reusable template stay out of full frontend exports. There is no separate live CMS,
public publishing step, or website release panel in Webworks.

Run `npm run test:design-only` to check removed hosting APIs and the real content,
preview, settings and responsive code-export workflows. `npm run test:site-pages`
checks linked frontend pages, shared sections and document Undo/Redo.
