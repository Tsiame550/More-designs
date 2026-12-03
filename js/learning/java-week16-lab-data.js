export const labs = [
  {
    "id": "I01",
    "title": "Acceptance criteria explorer",
    "options": [
      {
        "id": "s1",
        "label": "Assigned tasks",
        "question": "How many tasks should Ada see?"
      },
      {
        "id": "s2",
        "label": "No assignments",
        "question": "How many tasks should Sam see?"
      },
      {
        "id": "s3",
        "label": "Blank title",
        "question": "Should a blank title be accepted?"
      }
    ]
  },
  {
    "id": "I02",
    "title": "Scope and milestone explorer",
    "options": [
      {
        "id": "s1",
        "label": "Project dependency",
        "question": "Which must exist first: project or task?"
      },
      {
        "id": "s2",
        "label": "Prioritize work",
        "question": "Which is essential: assign task or video call?"
      },
      {
        "id": "s3",
        "label": "Test dependency",
        "question": "Can persistence tests finish before a database exists?"
      }
    ]
  },
  {
    "id": "I03",
    "title": "Layered request trace",
    "options": [
      {
        "id": "s1",
        "label": "Valid task",
        "question": "Which layer enforces business rules?"
      },
      {
        "id": "s2",
        "label": "Missing project",
        "question": "What status represents a missing project?"
      },
      {
        "id": "s3",
        "label": "Permission denied",
        "question": "What status represents a signed-in user denied permission?"
      }
    ]
  },
  {
    "id": "I04",
    "title": "Build and JAR explorer",
    "options": [
      {
        "id": "s1",
        "label": "Build passes",
        "question": "Which tool runs an executable JAR?"
      },
      {
        "id": "s2",
        "label": "Build fails",
        "question": "Should this build be released?"
      },
      {
        "id": "s3",
        "label": "Wrong runtime",
        "question": "Can Java 21 class files normally run on Java 17?"
      }
    ]
  },
  {
    "id": "I05",
    "title": "Image and container explorer",
    "options": [
      {
        "id": "s1",
        "label": "Two runs",
        "question": "How many containers start if the same image is run twice?"
      },
      {
        "id": "s2",
        "label": "Disposable data",
        "question": "Does a file stored only in a removed container survive?"
      },
      {
        "id": "s3",
        "label": "Build image",
        "question": "Does docker build alone start a container?"
      }
    ]
  },
  {
    "id": "I06",
    "title": "Release readiness explorer",
    "options": [
      {
        "id": "s1",
        "label": "Missing setting",
        "question": "Is the release ready?"
      },
      {
        "id": "s2",
        "label": "Unsafe API",
        "question": "Is the public release ready?"
      },
      {
        "id": "s3",
        "label": "Local demo",
        "question": "Can this approved local demo proceed?"
      }
    ]
  },
  {
    "id": "I07",
    "title": "Coverage explorer",
    "options": [
      {
        "id": "s1",
        "label": "Threshold met",
        "question": "What is the line coverage percentage? Enter number only."
      },
      {
        "id": "s2",
        "label": "Below threshold",
        "question": "What is the line coverage percentage? Enter number only."
      },
      {
        "id": "s3",
        "label": "High coverage",
        "question": "Does 95% coverage prove there are no bugs?"
      }
    ]
  },
  {
    "id": "I08",
    "title": "Documentation and demo explorer",
    "options": [
      {
        "id": "s1",
        "label": "Demo duration",
        "question": "How many seconds are in this demo?"
      },
      {
        "id": "s2",
        "label": "Missing instructions",
        "question": "Which document should explain setup commands?"
      },
      {
        "id": "s3",
        "label": "Private information",
        "question": "Should a demo show database passwords?"
      }
    ]
  },
  {
    "id": "I09",
    "title": "Search reasoning explorer",
    "options": [
      {
        "id": "s1",
        "label": "Sorted search",
        "question": "How many comparisons find 12?"
      },
      {
        "id": "s2",
        "label": "Unsorted input",
        "question": "Which works directly: linear or binary?"
      },
      {
        "id": "s3",
        "label": "Empty input",
        "question": "What index should search return?"
      }
    ]
  }
];
