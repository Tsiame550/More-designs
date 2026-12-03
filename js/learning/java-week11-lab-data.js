export const labs = [
  {
    "id": "I01",
    "title": "Generic box explorer",
    "options": [
      {
        "id": "string-string",
        "label": "String box / \"Ada\"",
        "question": "Will this compile? (yes or no)"
      },
      {
        "id": "integer-integer",
        "label": "Integer box / 85",
        "question": "Will this compile? (yes or no)"
      },
      {
        "id": "string-integer",
        "label": "String box / 42",
        "question": "Will this compile? (yes or no)"
      }
    ]
  },
  {
    "id": "I02",
    "title": "Bounded type explorer",
    "options": [
      {
        "id": "integer",
        "label": "Integer / 7",
        "question": "What is the result? Enter the number or Compilation error."
      },
      {
        "id": "double",
        "label": "Double / 2.5",
        "question": "What is the result? Enter the number or Compilation error."
      },
      {
        "id": "string",
        "label": "String / \"7\"",
        "question": "What is the result? Enter the number or Compilation error."
      }
    ]
  },
  {
    "id": "I03",
    "title": "Wildcard read and write gate",
    "options": [
      {
        "id": "extends-read",
        "label": "Upper bound / read",
        "question": "Will the operation compile through this declared type? (yes or no)"
      },
      {
        "id": "extends-add",
        "label": "Upper bound / add",
        "question": "Will the operation compile through this declared type? (yes or no)"
      },
      {
        "id": "super-add",
        "label": "Lower bound / add",
        "question": "Will the operation compile through this declared type? (yes or no)"
      },
      {
        "id": "super-read",
        "label": "Lower bound / read",
        "question": "Will the operation compile through this declared type? (yes or no)"
      }
    ]
  },
  {
    "id": "I04",
    "title": "Functional interface workbench",
    "options": [
      {
        "id": "predicate",
        "label": "Predicate",
        "question": "What value is returned by the call?"
      },
      {
        "id": "function",
        "label": "Function",
        "question": "What value is returned by the call?"
      },
      {
        "id": "consumer",
        "label": "Consumer",
        "question": "What text is printed by this Consumer?"
      },
      {
        "id": "supplier",
        "label": "Supplier",
        "question": "What value is returned by the call?"
      },
      {
        "id": "comparator",
        "label": "Comparator",
        "question": "What value is returned by the call?"
      }
    ]
  },
  {
    "id": "I05",
    "title": "Filter and map pipeline",
    "options": [
      {
        "id": "passing",
        "label": "Filter first / threshold 50 / bonus 5",
        "question": "What is the final list? Include brackets."
      },
      {
        "id": "distinction",
        "label": "Filter first / threshold 80 / bonus 2",
        "question": "What is the final list? Include brackets."
      },
      {
        "id": "bonus-first",
        "label": "Map first / threshold 50 / bonus 5",
        "question": "What is the final list? Include brackets."
      }
    ]
  },
  {
    "id": "I06",
    "title": "Flatten and rank explorer",
    "options": [
      {
        "id": "clubs",
        "label": "Flatten club lists",
        "question": "What is the final sorted list of unique names?"
      },
      {
        "id": "top",
        "label": "Sort before limit",
        "question": "What is the final list?"
      },
      {
        "id": "limit-first",
        "label": "Limit before sort",
        "question": "What is the final list?"
      }
    ]
  },
  {
    "id": "I07",
    "title": "Reduce and collect explorer",
    "options": [
      {
        "id": "sum",
        "label": "Reduce / addition",
        "question": "What is the final sum?"
      },
      {
        "id": "group",
        "label": "Group / count",
        "question": "How many Book entries are counted?"
      },
      {
        "id": "partition",
        "label": "Partition / pass",
        "question": "Which marks are in the true partition?"
      }
    ]
  },
  {
    "id": "I08",
    "title": "Optional result explorer",
    "options": [
      {
        "id": "present",
        "label": "Passing mark exists",
        "question": "What does orElse(-1) return?"
      },
      {
        "id": "empty",
        "label": "No passing mark",
        "question": "What does orElse(-1) return?"
      },
      {
        "id": "lazy-fallback",
        "label": "Present value / lazy fallback",
        "question": "How many times is the fallback supplier called?"
      }
    ]
  }
];
