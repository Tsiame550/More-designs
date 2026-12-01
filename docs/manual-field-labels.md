# Field labels and helper text

Select an Input, Textarea, or Select. Enable **Visible label**, edit **Label text**, and optionally enter **Helper text**. These controls are separate from the field's submission name and placeholder.

A visible label sits above the control. Clicking it focuses the associated field. Required fields show an asterisk; the native required attribute also communicates the requirement to assistive technology. Helper text appears below the control and is associated through `aria-describedby`.

The editor expands short field frames when labels or helper text are enabled. Resize the frame further for longer copy or multiline labels. Removing copy keeps the chosen frame size. Changes, including automatic resizing, are undoable. Existing fields retain their layout until visible labels or helper text are enabled.

Canvas and exported full-page HTML use the same label/control/helper structure. All copy is treated as text, not HTML. Labels, helper text, input validation and custom field states remain editable independently.

Verify using `npm run test:manual-labels`.
