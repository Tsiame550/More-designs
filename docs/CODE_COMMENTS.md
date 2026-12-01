# MORE code commenting conventions

For new MORE Flow code and any files edited as part of that work:

- Use a short file header documenting the module's responsibility.
- Use JSDoc for exported functions where inputs, outputs, security constraints
  or side effects are not obvious from the function signature.
- Explain **why** a non-obvious rule exists (OAuth state replay protection,
  account-scoped tokens, paused automations on edit, request restrictions).
- Keep comments immediately beside the behavior they explain and update them
  when behavior changes.
- Avoid mechanical comments that repeat function names, such as
  "Compute X" or "Handle GET route." Do not add line-by-line narration.
- Keep one comment style per context: `/** ... */` for public API/module docs,
  `// ...` for short implementation rationale, and HTML comments only when
  needed for document structure.
- Do not put real credentials, account identifiers or private content in
  examples, tests, or comments.
- Mark operational limitations explicitly; distinguish committed code from
  verified production behavior.

The legacy project contains generated and inconsistent comments. This
convention applies to new or modified code; legacy-wide cleanup should be
performed separately to avoid unrelated changes.
