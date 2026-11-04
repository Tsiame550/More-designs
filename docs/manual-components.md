# Manual reusable components

Use a frame, stack or group as the source of a reusable button, card or header. Select it and press **K** to make a main component. Select the main and press **K** again to create a linked instance. The Components sidebar and the Advanced → Component inspector expose the existing creation, variant, content-slot, reset and detach controls. Ctrl/Cmd+K is reserved for other editor commands and does not make components.

Edit the main to update shared styling. Each instance keeps its own page position, rotation, visibility and lock state. Styling overrides on an instance remain independent. Text/image content slots and variants resolve before rendering, responsive layout and HTML/CSS export, so exported content matches the current instance appearance.

Reset all overrides restores shared content and styling without failing on optional properties. Detach instance retains the resolved appearance and nested content as a standalone frame. Reset and detach each use one history entry. Creating the main marks the document dirty so autosave picks it up. Single/batch element construction retains nested children and component metadata.

Component lookup and propagation currently operate on the active page. Cross-page component libraries are separate work; this update does not claim site-wide synchronization.

Run `npm run test:manual-components` for browser checks covering independent placement, propagation, variants/content slots in export and mobile geometry, reset, detach, saving state, shortcuts and undo.
