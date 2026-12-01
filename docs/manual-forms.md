# Manual forms

Select a Form container and set its **Form name (id)**. Link each field and submit button using **Form ref (id)**. Fields can sit anywhere in the layout; this association determines which form receives them. Use the **Belongs to form** dropdown to connect a field or button, move it to another form, or disconnect it. Renaming a form automatically updates its linked controls in one undoable change. Duplicate or empty names are rejected; stale references are labeled as missing instead of silently reassigned.

In the Form properties, configure:

- **Submission URL**: your backend or form service endpoint. HTTP(S) and relative URLs are supported.
- **Method**: POST (multipart form data) or GET (query parameters).
- **After submit**: inline feedback, or browser navigation to the endpoint's response page.
- **Success / error message**: text shown for inline submissions.

Inline mode requires the endpoint to accept browser requests, including CORS when hosted on another origin. A successful HTTP response (2xx) shows the success message; it does not independently confirm email delivery. No submissions inbox or email service is provisioned by these settings. Leave room near the bottom of the Form frame for feedback.

Browser validation is enabled unless explicitly disabled. Fields support required, input type, regex pattern, minimum and maximum character counts. Required also works for selects, checkboxes and radio groups. Use an empty-value first option for a select that requires an explicit choice. Give fields meaningful names and labels.

The runtime is included in full-page HTML exports and therefore works without the editor. Inline requests time out after 15 seconds, prevent concurrent duplicate submissions, preserve entered values and re-enable submission after a failure. An unconnected form shows a connection message instead of pretending to submit. Explicit prototype submit actions keep their existing behavior.

Validation: `npm run test:manual-forms` uses Chromium and a local mock endpoint to exercise configuration, native validation, standalone HTML submission, error recovery and retry. It does not send email or contact an external service.
