# Manual field appearances

Select a text input, textarea, select, or variable-bound field and expand **Field appearances**. Configure background, text and border colors independently for Focus, Invalid, and Disabled. Enter three- or six-digit hex colors; clear an override to use the default appearance. Changes save with the control and support undo/redo.

Use Preview to test actual keyboard focus, typing, validation and disabled behavior. The same styling is included in full-page HTML exports and applies to fields inside layout containers.

Defaults include a visible focus ring, a red invalid border, and a muted disabled appearance. Invalid styling uses the browser's `:user-invalid` state: untouched required fields do not start with errors, and corrected fields return to their normal appearance. Native validation remains available in browsers without that selector. Custom colors do not change validation rules; configure Required, Input type, Pattern or character limits separately. The Disabled checkbox controls availability, while disabled colors only change appearance.

Transitions honor reduced-motion preferences. Test with `npm run test:manual-fields`; this checks property edits, undo/redo, untouched fields, focus, invalid-to-valid correction, textarea/select styling, disabled styling and reduced motion in Chromium.
