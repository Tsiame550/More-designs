# Manual button appearances

Select a form button, then expand **Interaction appearances** in its properties. Set background and text colors for Hover, Pressed, Keyboard focus, and Disabled. Colors accept three- or six-digit hex values. Clear a value to inherit the normal appearance.

These changes are undoable and are saved with the button. They also carry through full-page HTML export, including buttons nested in layout containers. Use Preview to test real pointer hover, mouse press, and keyboard Tab focus; the editor keeps ordinary selection behavior.

Buttons have a visible keyboard-focus ring by default. Disabled buttons show a muted appearance and cannot activate; hover and pressed colors do not apply while disabled. Color transitions honor the visitor's reduced-motion setting. The existing Disabled checkbox controls whether a button is disabled; the Disabled colors only configure its appearance.

Run `npm run test:manual-buttons` for browser checks of property editing, undo/redo, exported hover/pressed/focus/disabled styling, and reduced motion.
