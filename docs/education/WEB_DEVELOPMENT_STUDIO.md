# Web Development Studio

Run `node src/private/web-development/serve.mjs` from the repository root. Open `http://127.0.0.1:4179/` in a browser on the same machine. The harness binds to loopback and serves a small set of prototype files and the shared Java course renderer dependencies.

The Studio embeds through the lesson block registry. Set the enabled languages, starter source, instructions, expected behavior, optional hint and practice validator for each activity. HTML-only instances hide JavaScript controls and console. The prototype uses the shared CodeMirror bundle for syntax highlighting, line numbers and keyboard editing. Run refreshes the HTML/CSS preview and starts a fresh JavaScript console session. Auto-update refreshes HTML/CSS only. The viewport sets the actual frame width to 1024, 768 or 375 CSS pixels. Narrow host screens can scroll the preview independently.

Drafts survive reload in the same harness origin. Reset restores the configured starter. Production drafts require authenticated, course-scoped persistence and revision checks. The current local draft key is suitable for disposable prototype content.

The HTML/CSS frame and JavaScript worker are separate. The worker has no preview DOM. DOM-connected exercises and trusted correctness grading require the separate runner described in the security model.

## Experiment registration

Register a type with a mode and a mount function. Pass lesson-specific options through the block. Keep per-instance state in the mount function. Use native selectors, buttons, ranges and inputs, and announce results through a status region. Supply a text description for visual states. Expose keyboard controls and honor reduced motion. Treat future persisted state as optional formative draft data and use authenticated course-scoped storage when available.

The harness exercises step navigation, prediction feedback, editable object selection, measured dimensions and CSS layout. Later lessons can use the same registry for specialized tools listed in the preparation brief. Add each when its approved lesson defines the behavior and fixtures.
