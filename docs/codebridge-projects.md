# Codebridge pages, files and project terminal

## Create and edit a website

Open **Files**. The panel prioritizes the file list and filter. Expand **File actions** for a single column of borderless text actions and a destination path; creation, organization, import and history controls stay tucked away until needed. Use **Filter files** to find paths by name; matching files keep their parent folders visible. Click a folder to collapse or expand it. Filtering temporarily reveals matches without changing the collapsed state or file contents. Enter a relative path, then choose **New page**, **New file**, or **Folder**. Examples:

- `about.html` — another page
- `pages/contact.html` — a page in a folder
- `assets/theme.css` — an additional stylesheet
- `assets/interactions.js` — another script
- `data/products.json` — text data

New pages get an HTML document with relative links to the shared stylesheet, script and home page. Additional files start empty. Click a file to edit it; core HTML/CSS/JS tabs remain available for existing projects. The index tab continues editing the entry page's body; its Head tab edits the entry document's head.

Select a file or folder, enter its destination in the path field and choose **Rename** to rename or move it. HTML href/src/action references, CSS imports/URLs and static JavaScript imports are updated when their targets move. Runtime-generated URLs and document-relative `fetch()` expressions require review; the editor does not guess at arbitrary JavaScript string intent. Delete asks for confirmation and removes a selected folder's contents too.

Select an additional page, file or folder, enter a new path and choose **Duplicate** to reuse it. Recognized local references are rebased for the new location, including references between files inside a copied folder. Existing source files stay unchanged. Occupied destinations are refused. A duplicate is one undoable creation action. Managed entry files cannot be duplicated through this action.

The managed entry files `index.html`, `style.css` and `script.js` keep their names and cannot be removed. Their contents remain editable. This preserves compatibility with existing snippets and the shared head/runtime settings.

## Import existing text files

In **Files → File actions**, enter a new destination folder such as `imported-site`, choose **Import files**, then select local HTML, CSS, JavaScript, JSON, SVG, TXT, Markdown, XML, CSV or YAML files. Up to 100 UTF-8 text files totaling 2 MB can be imported together. The entire selection is validated before any files are added. Conflicts or unsupported files leave the project unchanged. Import is one undoable file action and uses normal cloud saving and local draft backup.

Imported filenames are retained inside the new folder, so relative links between selected sibling files continue working. **Import folder** selects a text-only website directory and keeps nested paths inside your destination (the selected root folder name is replaced by the destination). Browser folder picking does not retain empty directories. ZIP archives, binary assets and replacement of existing files are not supported here. A folder containing unsupported files is rejected as a whole; select a clean text-only source folder. Include all referenced text files in your selection or adjust their paths afterward. Imported `index.html` is an additional complete page, preserving the existing managed entry page.

## Check local links

Choose **Tools → Check local links** to review unresolved local references. The Files panel shows up to 100 results; click one to open its source line. Checks read the current unsaved project, including the Head pane, without changing files or contacting external websites. Run the check again after fixes.

This is a lightweight static check for quoted HTML href/src/poster attributes, CSS URLs/imports and relative JavaScript module imports. Directory links can resolve to `index.html`. External URLs, standalone anchors and package imports are ignored. Runtime-generated URLs, anchor existence, backend routes, inline styles, full JavaScript parsing and remote availability are outside its scope. Results are references to review, not a guarantee that a site is error-free.

## Search project code

In **Files**, expand **Search code**, enter text and click **Search**. Searches include all text files and the entry page’s Head pane, ignore case and treat the query literally. Results show matching lines and open the matching file at its line and column. Search reads unsaved editor content without changing it. Up to 100 matching lines are shown; narrow the query for more precise results. Run the search again after editing or moving files to refresh results.

## Undo file actions

The explorer offers **Undo file action** and **Redo file action** for creation, rename/move and deletion. The project terminal accepts `undo` and `redo` for the same history. Ctrl/Cmd+Z in the code textarea keeps its normal text-editing behavior.

Undoing a rename performs the inverse move and rebases supported references against current content, preserving edits made after the rename. Deleting and restoring a file retains its latest captured text. Unrelated files are not replaced by a whole-project snapshot. A conflicting newer file prevents restoration instead of being overwritten.

New successful file actions clear the redo branch. Failed actions add no history entry. History is session-only and bounded to 40 actions with an approximate retained-text budget; loading a project or restoring a draft resets it. Saved and recovered project contents remain persistent, but the undo stack does not survive refresh. File actions restored through undo/redo queue normal cloud saves and local backups.

## Preview and export

Opening an HTML file previews that page. The preview page selector can change pages independently of the code pane. Links between existing HTML files stay inside the preview, and its back button returns to the previous preview page.

Preview supports relative local CSS, JavaScript, CSS imports, SVG images, local JSON/text GET fetches, and acyclic local ES-module imports. Missing runtime/build tools are not simulated. Cyclic module graphs, npm package resolution, arbitrary bundler transforms and binary file import are not provided by this change. Images can still be inserted through More Library, using its existing embedding support.

**Current page (.html)** bundles the current page's CSS, JavaScript and SVG references. It is a single-page export, not a substitute for all project files or JSON services. **Project folder (.zip)** exports the entry page and every additional file with their paths intact. Serve the extracted project with a static HTTP server to test modules and fetches under normal browser rules. Explicit empty folders do not need ZIP entries; creating files in them preserves the paths.

Files and folders are included in cloud saves and local draft recovery. Existing snippets migrate without discarding HTML, CSS, JavaScript, head content, libraries or settings.

## Project terminal

Open **Tools → Project terminal**. Commands operate on the same project files shown in the explorer:

```
help
pwd
ls
mkdir pages
touch pages/notes.txt
cat pages/notes.txt
mv pages/notes.txt pages/readme.txt
cd pages
ls
rm readme.txt
clear
```

This is a real project-file command interface, **not a server or operating-system shell**. It cannot run Node, npm, Python, Git, package installation or arbitrary processes. Unsupported commands say so explicitly. There is no host filesystem access. GUI deletion asks for confirmation; an explicit `rm` command deletes immediately. File operations are saved and backed up. **Undo file action / Redo file action** in the explorer, and `undo` / `redo` in this terminal, reverse session filesystem changes separately from native text undo.

A full execution terminal remains a separate backend capability. It needs authenticated per-project isolated runners, resource limits, lifecycle cleanup, network/package policies and an output/input transport. No app-server process execution or fake package-install output has been added.

## Verification

`npm run test:codebridge-project` checks path rules, filesystem commands, manual page/file creation, relative CSS/JS/SVG/JSON loading, local module imports, page navigation, reference-aware moves, saving/reopening and a ZIP served as a separate working website. Recovery tests also cover an additional project file.

## Workspace presentation

Toolbar actions, preview devices, file actions and menus use borderless text controls. Advanced tools stay in dropdowns, active devices use an underline, and keyboard focus remains visible through underlining. The preview has no rounded card or shadow. Keep new UI consistent with this plain text direction rather than adding outlined button boxes.

**Templates** opens a nonmodal dropdown with one column of borderless starter names and descriptions. Escape returns focus to the trigger; clicking outside closes it. Choosing a starter still asks before replacing substantial entry-page code and leaves additional files intact.
