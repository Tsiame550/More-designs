export const labs = [
  {
    "id": "I01",
    "title": "Exception propagation",
    "prompt": "What is the final outcome?",
    "options": [
      "42",
      "oops",
      "2147483648"
    ]
  },
  {
    "id": "I02",
    "title": "Try / catch / finally",
    "prompt": "What does the caller print after Finished?",
    "options": [
      "42",
      "oops",
      "2147483648"
    ]
  },
  {
    "id": "I03",
    "title": "Resource closing order",
    "prompt": "How many suppressed exceptions are reported?",
    "options": [
      "Body fails: False; B.close fails: False",
      "Body fails: False; B.close fails: True",
      "Body fails: True; B.close fails: False",
      "Body fails: True; B.close fails: True"
    ]
  },
  {
    "id": "I04",
    "title": "Checked custom exception",
    "prompt": "What is returned or thrown?",
    "options": [
      "-1",
      "0",
      "1",
      "2"
    ]
  },
  {
    "id": "I05",
    "title": "Virtual file operations",
    "prompt": "What is the final result?",
    "options": [
      "Replace existing",
      "Append existing",
      "Replace missing",
      "Read missing",
      "Append missing without CREATE"
    ]
  },
  {
    "id": "I06",
    "title": "BufferedReader cursor",
    "prompt": "What is the final line count?",
    "options": [
      "first / blank / third",
      "Empty file",
      "One blank line",
      "Two lines"
    ]
  },
  {
    "id": "I07",
    "title": "Restricted CSV parser",
    "prompt": "Will the restricted row be accepted?",
    "options": [
      "B1,Java,3",
      "B2,Math,0",
      "B1,Java,",
      "B1,\"Java, volume 1\",3",
      "B1,Java,-1"
    ]
  },
  {
    "id": "I08",
    "title": "Strict JSON validation",
    "prompt": "Will the strict classroom schema accept this?",
    "options": [
      "{\"id\":\"B1\",\"title\":\"Java\",\"copies\":3}",
      "{\"id\":\"B1\",\"copies\":3}",
      "{\"id\":\"B1\",\"title\":\"Java\",\"copies\":-1}",
      "{\"id\":\"B1\",\"title\":\"Java\",\"copies\":\"3\"}"
    ]
  }
];
