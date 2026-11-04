# Reusable typography

Select text and open Text styles from the typography inspector or the panel menu. Apply a named style to the selection; multiple selected text elements update together. Non-text and locked selections are left unchanged. The + action starts a new style using the selected text’s current typography when available.

Editing a style updates linked text on the active page, including text nested in cards, stacks and components. Local values that differ from the style’s previous defaults are treated as overrides and retained. Reapplying the same style preserves local formatting. Push promotes the selected text’s formatting to the shared definition.

Detach removes the link without changing appearance. Deleting a style also detaches its usages while retaining their current typography. Create, duplicate, rename/update and delete mark the document dirty. Each operation is undoable; updates to a definition and its linked text use one history entry. Normal canvas history does not copy style definitions; only style operations capture them.

Propagation and usage counts currently cover the active page. Cross-page synchronization and a project-wide style history remain separate work.

Validation: `npm run test:manual-textstyles` covers saving, multi-selection apply, locked text, nested usages, local overrides, definition undo/redo, deletion, detaching and exported appearance.
