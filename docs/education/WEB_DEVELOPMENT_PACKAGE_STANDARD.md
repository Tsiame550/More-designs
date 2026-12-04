# Web Development weekly package standard

The [Master Curriculum](WEB_DEVELOPMENT_MASTER_CURRICULUM.md) defines the planned sequence and stable lesson IDs. An approved weekly package defines the actual ordered screens, activity IDs and placement within each lesson. Screen counts can differ by lesson.

The supplied weekly package is the source of truth. Preserve lesson and assessment IDs, approved wording and order, experiment identifiers, starter code and grading intent.

| Input | Integration check |
| --- | --- |
| Package version and week identifier | Week belongs to one of the six volumes. Record the approved package revision. |
| Ordered lesson IDs and student Markdown | Preserve variable lesson counts. Check completeness, heading order, code fences and rendered output. |
| Diagrams and illustrations | Check referenced files, alternatives, labels and responsive presentation. |
| Experiment manifest and source | Preserve the anchor and experiment ID. Validate tool registration, configuration, expected behavior and reset. |
| Starter project and public fixtures | Validate normalized paths, content type, size, and referenced assets. |
| Assessment map and feedback | Validate unique IDs, submission schema, retry and release rules, rubric version and review behavior. |
| Private keys, tests and model solutions | Provision in the private deployment bundle. Verify inventory and readiness. Keep authorized feedback releases separate from the private assets. |
| Test and implementation instructions | Run supplied cases, verify alternatives and record actual results with package and grader versions. |

Represent inline placement as an ordered experiment block after the approved anchor. Existing lesson blocks support prose, figures and activity rendering. Web extensions cover definitions, code samples, comparisons and registered experiments. Only register a week in the learner catalog after content and release approval.

The prototype validator checks week, package version, duplicate lesson/block IDs and experiment type registration. The eventual importer needs file inventory, anchor comparison, manifest cross-references, visibility checks and assessment readiness. Until that tooling exists, record these in a manual intake report. List missing items, invalid references, visibility problems, unverified functionality and the resulting integration decision.
