export const labs = [
  {
    "id": "I01",
    "title": "Calendar and clock explorer",
    "options": [
      {
        "id": "d0",
        "label": "2026-12-03 + 14 days",
        "question": "Enter the new date (YYYY-MM-DD)."
      },
      {
        "id": "d1",
        "label": "2026-01-28 + 7 days",
        "question": "Enter the new date (YYYY-MM-DD)."
      },
      {
        "id": "zone",
        "label": "Same instant in Maseru",
        "question": "What local time is shown in Maseru? Use HH:mm."
      },
      {
        "id": "due",
        "label": "Return on the due date",
        "question": "Is the loan overdue? true or false."
      }
    ]
  },
  {
    "id": "I02",
    "title": "Assertion workbench",
    "options": [
      {
        "id": "pass",
        "label": "Expected 3; actual 3",
        "question": "Does the test pass or fail?"
      },
      {
        "id": "fail",
        "label": "Expected 3; actual 7",
        "question": "Does the test pass or fail?"
      },
      {
        "id": "throws",
        "label": "Invalid stock input",
        "question": "Does this test pass or fail?"
      }
    ]
  },
  {
    "id": "I03",
    "title": "Parameterized test trace",
    "options": [
      {
        "id": "good",
        "label": "All expectations correct",
        "question": "How many invocations fail? Enter a number."
      },
      {
        "id": "bad",
        "label": "One wrong expectation",
        "question": "How many invocations fail? Enter a number."
      }
    ]
  },
  {
    "id": "I04",
    "title": "Mock dependency explorer",
    "options": [
      {
        "id": "0",
        "label": "Mock returns 0 copies",
        "question": "What does canBorrow return? true or false."
      },
      {
        "id": "1",
        "label": "Mock returns 1 copies",
        "question": "What does canBorrow return? true or false."
      },
      {
        "id": "2",
        "label": "Mock returns 2 copies",
        "question": "What does canBorrow return? true or false."
      }
    ]
  },
  {
    "id": "I05",
    "title": "Coverage meter",
    "options": [
      {
        "id": "8",
        "label": "8 of 20 lines covered",
        "question": "What is the final line coverage percentage? Enter a number."
      },
      {
        "id": "16",
        "label": "16 of 20 lines covered",
        "question": "What is the final line coverage percentage? Enter a number."
      },
      {
        "id": "20",
        "label": "20 of 20 lines covered",
        "question": "What is the final line coverage percentage? Enter a number."
      }
    ]
  },
  {
    "id": "I06",
    "title": "Maven build pipeline",
    "options": [
      {
        "id": "testTrue",
        "label": "mvn test; tests pass",
        "question": "Does the package phase run? yes or no."
      },
      {
        "id": "packageTrue",
        "label": "mvn package; tests pass",
        "question": "Does the package phase run? yes or no."
      },
      {
        "id": "packageFalse",
        "label": "mvn package; tests fail",
        "question": "Does the package phase run? yes or no."
      },
      {
        "id": "verifyTrue",
        "label": "mvn verify; tests pass",
        "question": "Does the package phase run? yes or no."
      }
    ]
  },
  {
    "id": "I07",
    "title": "Log level filter",
    "options": [
      {
        "id": "debug",
        "label": "Minimum level DEBUG",
        "question": "How many messages are kept? Enter a number."
      },
      {
        "id": "info",
        "label": "Minimum level INFO",
        "question": "How many messages are kept? Enter a number."
      },
      {
        "id": "error",
        "label": "Minimum level ERROR",
        "question": "How many messages are kept? Enter a number."
      }
    ]
  },
  {
    "id": "I08",
    "title": "Git branch and conflict explorer",
    "options": [
      {
        "id": "different",
        "label": "Different files changed",
        "question": "Will this exercise merge automatically? yes or no."
      },
      {
        "id": "same",
        "label": "Same line changed differently",
        "question": "Will this exercise merge automatically? yes or no."
      }
    ]
  },
  {
    "id": "I09",
    "title": "Debugger and profiler explorer",
    "options": [
      {
        "id": "bug",
        "label": "Buggy comparison",
        "question": "What Boolean does the method return on the due date?"
      },
      {
        "id": "fixed",
        "label": "Correct comparison",
        "question": "What Boolean does the method return on the due date?"
      },
      {
        "id": "profile",
        "label": "Fictional CPU sample report",
        "question": "Which method has the most samples?"
      }
    ]
  }
];
