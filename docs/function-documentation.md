# Function documentation

The documentation pass covers repository-owned JavaScript functions, methods and callbacks, including executable scripts embedded in HTML pages, plus the Python utility functions. Third-party code under `js/vendor`, dependencies, generated output and code stored as example/template strings are excluded.

## Reading the comments

Named functions explain their operation and significant state changes. More detailed contracts describe the Codebridge project/editor APIs, persistence and recovery, canvas history, authentication, token handling and credential encryption. Important public interfaces include parameter and return descriptions. Small callbacks carry brief notes about their event, lookup, transformation or state update.

Existing useful JSDoc is retained. Comments describe the current implementation; they do not grant new security guarantees or add application capabilities.

## Maintaining the documentation

When changing a function, update its comment if its inputs, result, side effects or failure behavior changes. Explain the reason for non-obvious choices, particularly history transactions, deferred saving, access checks, sandbox boundaries and fallback paths. Use one based versus zero based coordinate descriptions explicitly when both appear in a module.

Keep callback notes short. Avoid documenting line numbers or duplicating long implementation expressions. Write a fuller contract where another module depends on a function, and preserve warnings about mutations, thrown errors or browser-only dependencies.

## Verification of this pass

All 17,442 JavaScript functions were checked for documentation coverage. Parsing the original and annotated sources produced identical executable syntax trees after comment/location metadata was removed. For inline page scripts, markup outside executable script bodies and non-JavaScript script data was also compared. The five Python utility functions gained docstrings; their executable syntax trees were compared with docstring metadata omitted.

The production build and the targeted Codebridge/Webworks browser workflows passed. The broad CI run reaches an existing Writer assertion about `moreLoad.pane`, which also fails against the original source. Continuing the remaining suites reaches an external Openverse DNS failure in the media tests. The optional legacy E2E script skips when its expected Chromium installation is absent; the targeted browser workflows use the available system Chromium explicitly.
