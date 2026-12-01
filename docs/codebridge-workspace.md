# A simpler Codebridge workspace

The default workspace emphasizes code and its live preview. Templates, Run and Export remain in the top bar, alongside the project name and truthful save status. The More brand button returns to the dashboard through the save-before-navigation flow.

**Tools** holds Find & replace, Format current file, Insert from library, optional Colors & fonts, Libraries & settings, focus views and the live-preview toggle. Existing Ctrl/Cmd+F, Ctrl/Cmd+S and Ctrl/Cmd+Enter shortcuts continue to work. Escape closes Tools or Export; clicking outside closes the open menu.

Focus code or Focus preview provides more working room without opening a new tab. **Back to split** returns to the two-column workspace. These are temporary editor views; they do not change exported code.

The diagnostics body starts collapsed when code is clean. Problem and console counts remain visible. New errors open Problems automatically; a new error while focused on preview returns to split view so its details are visible. Routine console logs and informational findings do not expand the panel. Clear appears only in the Console tab.

Preview sizes use Phone, Tablet and Desktop labels, with pixel widths in their tooltips. At narrow widths the panes stack, file tabs scroll horizontally within their row, and Tools opens within the screen.

`npm run test:codebridge-ui` checks contextual tools, optional palettes, focus views, diagnostics and error visibility, menu keyboard dismissal and phone-width overflow. Save and recovery behavior are covered by `test:codebridge-save` and `test:codebridge-drafts`.
