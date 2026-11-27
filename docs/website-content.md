# Visual website content (CMS)

Open **Pages → Website tools → Manage content**. Collections belong to the project;
there is no separate CMS account or AI request. They are included in account saves,
local autosave and `.sv` project files.

## First collection

1. Create a collection, for example Projects, Courses or News. Every collection has
   Title, Summary, Body and Image fields. Add your own text, long-text or image fields.
2. Add items. Check **Include this item when publishing the website** for the items
   you want in the site. Unchecked items remain draft content.
3. Choose **Design detail page**. This opens an editable native canvas template.
   Change its typography, colors, positions and device layouts using normal controls.
   Each included item gets a page using this design. The template itself is omitted
   from a full website export.
4. Return to an ordinary page, open Manage content, and choose **Add cards to this
   page**. Cards are added below existing content in three desktop columns, two
   tablet columns and one mobile column. Each links to its item's detail page.
5. Use **Publish website** to save and publish the full site. A CMS edit changes the
   draft immediately; it changes the public website only after a successful publish.

You can also select one native text/image layer and connect it to an item field.
On the detail design, a field connection means the current item's value. On an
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
