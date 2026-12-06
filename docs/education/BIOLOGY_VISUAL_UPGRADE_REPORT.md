# Biology Grades 8 and 9 visual upgrade 1.1

The ten supplied panels appear in 41 placements across 20 discovery screens. Each placement was checked against the updated Markdown and placement manifest. The existing lessons, assessments, diagrams, labs and progress identifiers were preserved. Captions and observation questions are readable text. The drawings are labelled as generated scientific illustrations and are not to scale.

Chromium verified WebP loading, caption and question placement and no page overflow at 320, 390, 768 and 1440 px. In each grade, keyboard enlargement and Escape returned focus to the trigger, and print media selected the PNG. All 47 supplied model tests passed. Both supplied browser harnesses passed all 16 lab interaction and reset checks and all 64 viewport checks combined. The [screenshots](biology-specimens-screenshots/) show the updated lessons in MORE.

The printable specimen atlas is linked from quarter project screens. For authorized observation feedback, configure `BIO8_SPECIMEN_ANSWERS` and `BIO9_SPECIMEN_ANSWERS` with the original private files outside served roots. The local instructor endpoint accepts the existing grade-specific reviewer bearer token and a specimen ID at `/bio8/api/specimen-feedback?id=bean-seedling` or the equivalent Grade 9 route. Verified authorized feedback, denial without the token, private-file denial and production blocking. Observation questions carry no grade weight.

Qualified scientific review and a comprehensive accessibility audit remain open. Both courses remain unpublished.
