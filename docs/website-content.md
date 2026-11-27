# Visual website content (CMS)

Open **Pages → Website tools → Manage content**. Collections belong to the project;
there is no separate CMS account or AI request. They are included in account saves,
local autosave and `.sv` project files.

## First collection

1. In **1 · Add content**, create a collection such as Projects, Courses or News.
   Add a title, short description, full content and an optional image. New items
   have **Include on website** checked; uncheck it to keep an item as a draft.
2. Click **Save item**, or **Next: Place on page** to save and continue. Items
   show **Ready to publish** or **Draft · hidden from website**. Ready means the
   next publish will include the item; it does not mean the live site changed.
3. In **2 · Place on page**, choose the canvas page that should show the cards,
   then click **Add to page**. More creates the cards and their linked item pages
   automatically. You do not need to create a detail design first. Existing page
   content is preserved. Repeating placement offers **View on canvas** instead
   of adding a duplicate list. **View on canvas** selects and focuses the cards.
4. Optionally choose **Customize item pages** to edit their shared design with
   the normal canvas controls. That design page is omitted from a full website
   export; its generated item pages are included.
5. In **3 · Publish**, review the count of ready items and drafts, then choose
   **Publish website** to open publishing. Only a successful publish updates the
   public site. A CMS edit changes the draft immediately.

The main content form shows the saved item you selected. Continuing to another
step saves unsaved valid item changes; required-field errors keep you in the form.
The Close button remains visible, with a discard prompt if the item is unsaved.

Custom fields, manual layer connections, refresh and collection deletion are under
**Advanced · custom fields and connections** in step 1. They are optional for the
normal add-content → place-on-page → publish workflow.

You can also select one native text/image layer and connect it to an item field.
On the item-page design, a field connection means the current item's value. On an
ordinary page, choose a particular included item. Disconnect keeps the current value
as manually editable content. Custom fields appear in the field selector.

## Editing and deletion

Item title changes keep existing page addresses stable. Changing an item back to
Draft removes its generated page and list cards from the next export. Deleting an
item does the same. Deleting a collection removes its detail design, generated pages
and list cards; independent connected layers keep their last value and are detached.
CMS changes use document Undo/Redo, restoring content and generated pages together.

Detail pages are generated from the reusable detail design. Make layout changes on
that design, as individual generated pages are refreshed from it on CMS updates.
Collection card positions are managed by their list; card appearance edits are
retained for existing items. An ordinary page can have several lists/collections.
**Refresh connected content** reapplies content and detail layouts when needed.

## Images and current scope

Use an image URL or upload PNG/JPEG/WebP/GIF. An account project uploads images to
the existing asset store (up to 4 MB in this panel). Local drafts can embed images
up to 512 KB. Asset storage permissions and account quota still apply. Empty image
fields render without a broken-image placeholder. Large collections and repeated
inline images increase project size; normal save/upload limits still apply.

The first version supports 20 collections per project, 20 fields per collection,
and 100 items per collection. Long text is plain text, including line breaks; it
is not executable HTML. It produces native canvas layers and static HTML pages;
it does not add a separate live database/API to a published website. Search,
categories, pagination, content-only collaborator roles, scheduling and rich text
are future work. Public hosting still requires the hosting setup described in
[website-publishing.md](website-publishing.md).

Run `npm run test:site-content` for the real editor/browser workflow and exported
site checks; `npm run test:site-pages` covers the existing website workflow.
