# Codebridge pages, files and project terminal

## Create and edit a website

Open **Files**. Enter a relative path, then choose **New page**, **New file**, or **Folder**. Examples:

- `about.html` — another page
- `pages/contact.html` — a page in a folder
- `assets/theme.css` — an additional stylesheet
- `assets/interactions.js` — another script
- `data/products.json` — text data

New pages get an HTML document with relative links to the shared stylesheet, script and home page. Additional files start empty. Click a file to edit it; core HTML/CSS/JS tabs remain available for existing projects. The index tab continues editing the entry page's body; its Head tab edits the entry document's head.

Select a file or folder, enter its destination in the path field and choose **Rename** to rename or move it. HTML href/src/action references, CSS imports/URLs and static JavaScript imports are updated when their targets move. Runtime-generated URLs and document-relative `fetch()` expressions require review; the editor does not guess at arbitrary JavaScript string intent. Delete asks for confirmation and removes a selected folder's contents too.

The managed entry files `index.html`, `style.css` and `script.js` keep their names and cannot be removed. Their contents remain editable. This preserves compatibility with existing snippets and the shared head/runtime settings.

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

This is a real project-file command interface, **not a server or operating-system shell**. It cannot run Node, npm, Python, Git, package installation or arbitrary processes. Unsupported commands say so explicitly. There is no host filesystem access. GUI deletion asks for confirmation; an explicit `rm` command deletes immediately. File operations are saved and backed up but do not provide editor-wide filesystem undo.

A full execution terminal remains a separate backend capability. It needs authenticated per-project isolated runners, resource limits, lifecycle cleanup, network/package policies and an output/input transport. No app-server process execution or fake package-install output has been added.

## Verification

`npm run test:codebridge-project` checks path rules, filesystem commands, manual page/file creation, relative CSS/JS/SVG/JSON loading, local module imports, page navigation, reference-aware moves, saving/reopening and a ZIP served as a separate working website. Recovery tests also cover an additional project file.
