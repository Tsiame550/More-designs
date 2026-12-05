globalThis.WebWeek17Records = {
  "runtime": {
    "runtime": "Node.js",
    "version": "v22.16.0",
    "document": "undefined",
    "process": "object",
    "Promise": "function",
    "fetch": "function"
  },
  "fixtures": [
    {
      "fixture": "valid",
      "trace": [
        "A: before reading",
        "B: read started",
        "C: read finished",
        "D: parsed and validated"
      ],
      "count": 2
    },
    {
      "fixture": "missing",
      "trace": [
        "A: before reading",
        "B: read started",
        "C: read rejected"
      ],
      "error": "FILE_MISSING"
    },
    {
      "fixture": "malformed",
      "trace": [
        "A: before reading",
        "B: read started",
        "C: read finished",
        "D: parse rejected"
      ],
      "error": "INVALID_JSON"
    },
    {
      "fixture": "shape",
      "trace": [
        "A: before reading",
        "B: read started",
        "C: read finished",
        "D: validation rejected"
      ],
      "error": "INVALID_RECORDS"
    },
    {
      "scratch": {
        "count": 2
      }
    }
  ]
};
