const data = [
  {
    "models": [
      {
        "code": [
          "Printable ref = new Ticket();",
          "System.out.println(ref.print());"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the printed value or compilation error.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Ticket",
                "implements both"
              ],
              [
                "Printable",
                "print()"
              ],
              [
                "Identified",
                "id()"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Create Ticket and assign the interface reference.",
            "objects": [
              {
                "id": "T1",
                "title": "Ticket",
                "fields": {
                  "print": "Ticket",
                  "id_value": 42
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [
              [
                "ref",
                "T1"
              ]
            ],
            "graph": [
              [
                "Ticket",
                "implements both"
              ],
              [
                "Printable",
                "print()"
              ],
              [
                "Identified",
                "id()"
              ]
            ]
          },
          {
            "line": 1,
            "note": "The declared interface controls method availability; the same Ticket implementation supplies the method.",
            "objects": [
              {
                "id": "T1",
                "title": "Ticket",
                "fields": {
                  "print": "Ticket",
                  "id_value": 42
                }
              }
            ],
            "out": "Ticket",
            "extra": "",
            "refs": [
              [
                "ref",
                "T1"
              ]
            ],
            "graph": [
              [
                "Ticket",
                "implements both"
              ],
              [
                "Printable",
                "print()"
              ],
              [
                "Identified",
                "id()"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "Identified ref = new Ticket();",
          "System.out.println(ref.id());"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the printed value or compilation error.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Ticket",
                "implements both"
              ],
              [
                "Printable",
                "print()"
              ],
              [
                "Identified",
                "id()"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Create Ticket and assign the interface reference.",
            "objects": [
              {
                "id": "T1",
                "title": "Ticket",
                "fields": {
                  "print": "Ticket",
                  "id_value": 42
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [
              [
                "ref",
                "T1"
              ]
            ],
            "graph": [
              [
                "Ticket",
                "implements both"
              ],
              [
                "Printable",
                "print()"
              ],
              [
                "Identified",
                "id()"
              ]
            ]
          },
          {
            "line": 1,
            "note": "The declared interface controls method availability; the same Ticket implementation supplies the method.",
            "objects": [
              {
                "id": "T1",
                "title": "Ticket",
                "fields": {
                  "print": "Ticket",
                  "id_value": 42
                }
              }
            ],
            "out": "42",
            "extra": "",
            "refs": [
              [
                "ref",
                "T1"
              ]
            ],
            "graph": [
              [
                "Ticket",
                "implements both"
              ],
              [
                "Printable",
                "print()"
              ],
              [
                "Identified",
                "id()"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "Printable ref = new Ticket();",
          "System.out.println(ref.id());"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the printed value or compilation error.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Ticket",
                "implements both"
              ],
              [
                "Printable",
                "print()"
              ],
              [
                "Identified",
                "id()"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Compile the snippet.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Ticket",
                "implements both"
              ],
              [
                "Printable",
                "print()"
              ],
              [
                "Identified",
                "id()"
              ]
            ]
          },
          {
            "line": 1,
            "note": "Printable does not declare id(); the whole snippet fails compilation and no object is created.",
            "objects": [],
            "out": "",
            "extra": "Compilation error; nothing executes.",
            "refs": [],
            "graph": [
              [
                "Ticket",
                "implements both"
              ],
              [
                "Printable",
                "print()"
              ],
              [
                "Identified",
                "id()"
              ]
            ]
          }
        ]
      }
    ]
  },
  {
    "models": [
      {
        "code": [
          "System.out.println(new Basic().label());"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the result before stepping.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Labeled",
                "default label()"
              ],
              [
                "Basic",
                "selected caller"
              ],
              [
                "Result",
                "selected body"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Resolve the method call.",
            "objects": [
              {
                "id": "L1",
                "title": "Basic",
                "fields": {
                  "method": "label()"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Labeled",
                "default label()"
              ],
              [
                "Basic",
                "selected caller"
              ],
              [
                "Result",
                "selected body"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Basic inherits the default label body.",
            "objects": [
              {
                "id": "L1",
                "title": "Basic",
                "fields": {
                  "method": "label()"
                }
              }
            ],
            "out": "General",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Labeled",
                "default label()"
              ],
              [
                "Basic",
                "selected caller"
              ],
              [
                "Result",
                "selected body"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "System.out.println(new Special().label());"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the result before stepping.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Labeled",
                "default label()"
              ],
              [
                "Special",
                "selected caller"
              ],
              [
                "Result",
                "selected body"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Resolve the method call.",
            "objects": [
              {
                "id": "L1",
                "title": "Special",
                "fields": {
                  "method": "label()"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Labeled",
                "default label()"
              ],
              [
                "Special",
                "selected caller"
              ],
              [
                "Result",
                "selected body"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Special overrides the default body.",
            "objects": [
              {
                "id": "L1",
                "title": "Special",
                "fields": {
                  "method": "label()"
                }
              }
            ],
            "out": "Special",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Labeled",
                "default label()"
              ],
              [
                "Special",
                "selected caller"
              ],
              [
                "Result",
                "selected body"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "System.out.println(Labeled.category());"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the result before stepping.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Labeled",
                "default label()"
              ],
              [
                "Labeled",
                "selected caller"
              ],
              [
                "Result",
                "selected body"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Resolve the method call.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Labeled",
                "default label()"
              ],
              [
                "Labeled",
                "selected caller"
              ],
              [
                "Result",
                "selected body"
              ]
            ]
          },
          {
            "line": 0,
            "note": "The static method is called on the interface itself, not an object.",
            "objects": [],
            "out": "Learning",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Labeled",
                "default label()"
              ],
              [
                "Labeled",
                "selected caller"
              ],
              [
                "Result",
                "selected body"
              ]
            ]
          }
        ]
      }
    ]
  },
  {
    "models": [
      {
        "code": [
          "Result r = new Success(7);",
          "System.out.println(describe(r));"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the result before stepping.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Result",
                "sealed interface"
              ],
              [
                "Success",
                "permitted record"
              ],
              [
                "Failure",
                "permitted record"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Evaluate the selector.",
            "objects": [
              {
                "id": "R1",
                "title": "Success",
                "fields": {
                  "value": "new Success(7)"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [
              [
                "r",
                "R1"
              ]
            ],
            "graph": [
              [
                "Result",
                "sealed interface"
              ],
              [
                "Success",
                "permitted record"
              ],
              [
                "Failure",
                "permitted record"
              ]
            ]
          },
          {
            "line": 1,
            "note": "Switch selects the matching permitted record and reads its component.",
            "objects": [
              {
                "id": "R1",
                "title": "Success",
                "fields": {
                  "value": "new Success(7)"
                }
              }
            ],
            "out": "Score: 7",
            "extra": "",
            "refs": [
              [
                "r",
                "R1"
              ]
            ],
            "graph": [
              [
                "Result",
                "sealed interface"
              ],
              [
                "Success",
                "permitted record"
              ],
              [
                "Failure",
                "permitted record"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "Result r = new Failure(\"Missing\");",
          "System.out.println(describe(r));"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the result before stepping.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Result",
                "sealed interface"
              ],
              [
                "Success",
                "permitted record"
              ],
              [
                "Failure",
                "permitted record"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Evaluate the selector.",
            "objects": [
              {
                "id": "R1",
                "title": "Failure",
                "fields": {
                  "value": "new Failure(\"Missing\")"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [
              [
                "r",
                "R1"
              ]
            ],
            "graph": [
              [
                "Result",
                "sealed interface"
              ],
              [
                "Success",
                "permitted record"
              ],
              [
                "Failure",
                "permitted record"
              ]
            ]
          },
          {
            "line": 1,
            "note": "Switch selects the matching permitted record and reads its component.",
            "objects": [
              {
                "id": "R1",
                "title": "Failure",
                "fields": {
                  "value": "new Failure(\"Missing\")"
                }
              }
            ],
            "out": "Error: Missing",
            "extra": "",
            "refs": [
              [
                "r",
                "R1"
              ]
            ],
            "graph": [
              [
                "Result",
                "sealed interface"
              ],
              [
                "Success",
                "permitted record"
              ],
              [
                "Failure",
                "permitted record"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "Result r = null;",
          "System.out.println(describe(r));"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the result before stepping.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Result",
                "sealed interface"
              ],
              [
                "Success",
                "permitted record"
              ],
              [
                "Failure",
                "permitted record"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Evaluate the selector.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [
              [
                "r",
                "null"
              ]
            ],
            "graph": [
              [
                "Result",
                "sealed interface"
              ],
              [
                "Success",
                "permitted record"
              ],
              [
                "Failure",
                "permitted record"
              ]
            ]
          },
          {
            "line": 1,
            "note": "The switch has no case null; the selector triggers NullPointerException.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [
              [
                "r",
                "null"
              ]
            ],
            "graph": [
              [
                "Result",
                "sealed interface"
              ],
              [
                "Success",
                "permitted record"
              ],
              [
                "Failure",
                "permitted record"
              ]
            ]
          }
        ]
      }
    ]
  },
  {
    "models": [
      {
        "code": [
          "VehicleKind kind = VehicleKind.CAR;",
          "System.out.println(kind.hourlyUnits() * 2);"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the result before stepping.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "VehicleKind",
                "enum"
              ],
              [
                "CAR",
                "20 units/hour"
              ],
              [
                "Switch",
                "Large"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Select one existing enum constant.",
            "objects": [
              {
                "id": "E1",
                "title": "CAR",
                "fields": {
                  "hourlyUnits": 20,
                  "hours": 2
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "VehicleKind",
                "enum"
              ],
              [
                "CAR",
                "20 units/hour"
              ],
              [
                "Switch",
                "Large"
              ]
            ]
          },
          {
            "line": 1,
            "note": "CAR stores 20; multiply by 2 and select Large.",
            "objects": [
              {
                "id": "E1",
                "title": "CAR",
                "fields": {
                  "hourlyUnits": 20,
                  "hours": 2
                }
              }
            ],
            "out": "40",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "VehicleKind",
                "enum"
              ],
              [
                "CAR",
                "20 units/hour"
              ],
              [
                "Switch",
                "Large"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "VehicleKind kind = VehicleKind.MOTORCYCLE;",
          "System.out.println(kind.hourlyUnits() * 3);"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the result before stepping.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "VehicleKind",
                "enum"
              ],
              [
                "MOTORCYCLE",
                "10 units/hour"
              ],
              [
                "Switch",
                "Small"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Select one existing enum constant.",
            "objects": [
              {
                "id": "E1",
                "title": "MOTORCYCLE",
                "fields": {
                  "hourlyUnits": 10,
                  "hours": 3
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "VehicleKind",
                "enum"
              ],
              [
                "MOTORCYCLE",
                "10 units/hour"
              ],
              [
                "Switch",
                "Small"
              ]
            ]
          },
          {
            "line": 1,
            "note": "MOTORCYCLE stores 10; multiply by 3 and select Small.",
            "objects": [
              {
                "id": "E1",
                "title": "MOTORCYCLE",
                "fields": {
                  "hourlyUnits": 10,
                  "hours": 3
                }
              }
            ],
            "out": "30",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "VehicleKind",
                "enum"
              ],
              [
                "MOTORCYCLE",
                "10 units/hour"
              ],
              [
                "Switch",
                "Small"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "VehicleKind kind = VehicleKind.VAN;",
          "System.out.println(kind.hourlyUnits() * 2);"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the result before stepping.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "VehicleKind",
                "enum"
              ],
              [
                "VAN",
                "30 units/hour"
              ],
              [
                "Switch",
                "Large"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Select one existing enum constant.",
            "objects": [
              {
                "id": "E1",
                "title": "VAN",
                "fields": {
                  "hourlyUnits": 30,
                  "hours": 2
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "VehicleKind",
                "enum"
              ],
              [
                "VAN",
                "30 units/hour"
              ],
              [
                "Switch",
                "Large"
              ]
            ]
          },
          {
            "line": 1,
            "note": "VAN stores 30; multiply by 2 and select Large.",
            "objects": [
              {
                "id": "E1",
                "title": "VAN",
                "fields": {
                  "hourlyUnits": 30,
                  "hours": 2
                }
              }
            ],
            "out": "60",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "VehicleKind",
                "enum"
              ],
              [
                "VAN",
                "30 units/hour"
              ],
              [
                "Switch",
                "Large"
              ]
            ]
          }
        ]
      }
    ]
  },
  {
    "models": [
      {
        "code": [
          "Report r = new Report(new Brackets());",
          "System.out.println(r.render(\"Java\"));"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the result before stepping.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Report",
                "render()"
              ],
              [
                "Formatter",
                "format()"
              ],
              [
                "Brackets",
                "concrete object"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Inject a collaborator into Report.",
            "objects": [
              {
                "id": "R1",
                "title": "Report",
                "fields": {
                  "formatter": "F1"
                }
              },
              {
                "id": "F1",
                "title": "Brackets",
                "fields": {
                  "contract": "Formatter"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [
              [
                "r",
                "R1"
              ]
            ],
            "graph": [
              [
                "Report",
                "render()"
              ],
              [
                "Formatter",
                "format()"
              ],
              [
                "Brackets",
                "concrete object"
              ]
            ]
          },
          {
            "line": 1,
            "note": "Report delegates render to its Brackets collaborator through Formatter.",
            "objects": [
              {
                "id": "R1",
                "title": "Report",
                "fields": {
                  "formatter": "F1"
                }
              },
              {
                "id": "F1",
                "title": "Brackets",
                "fields": {
                  "contract": "Formatter"
                }
              }
            ],
            "out": "[Java]",
            "extra": "",
            "refs": [
              [
                "r",
                "R1"
              ]
            ],
            "graph": [
              [
                "Report",
                "render()"
              ],
              [
                "Formatter",
                "format()"
              ],
              [
                "Brackets",
                "concrete object"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "Report r = new Report(new Plain());",
          "System.out.println(r.render(\"Java\"));"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the result before stepping.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Report",
                "render()"
              ],
              [
                "Formatter",
                "format()"
              ],
              [
                "Plain",
                "concrete object"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Inject a collaborator into Report.",
            "objects": [
              {
                "id": "R1",
                "title": "Report",
                "fields": {
                  "formatter": "F1"
                }
              },
              {
                "id": "F1",
                "title": "Plain",
                "fields": {
                  "contract": "Formatter"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [
              [
                "r",
                "R1"
              ]
            ],
            "graph": [
              [
                "Report",
                "render()"
              ],
              [
                "Formatter",
                "format()"
              ],
              [
                "Plain",
                "concrete object"
              ]
            ]
          },
          {
            "line": 1,
            "note": "Report delegates render to its Plain collaborator through Formatter.",
            "objects": [
              {
                "id": "R1",
                "title": "Report",
                "fields": {
                  "formatter": "F1"
                }
              },
              {
                "id": "F1",
                "title": "Plain",
                "fields": {
                  "contract": "Formatter"
                }
              }
            ],
            "out": "Java",
            "extra": "",
            "refs": [
              [
                "r",
                "R1"
              ]
            ],
            "graph": [
              [
                "Report",
                "render()"
              ],
              [
                "Formatter",
                "format()"
              ],
              [
                "Plain",
                "concrete object"
              ]
            ]
          }
        ]
      }
    ]
  },
  {
    "models": [
      {
        "code": [
          "Outer o = new Outer();",
          "System.out.println(new Outer.Helper().twice(4));"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the result before stepping.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Outer",
                "declaring class"
              ],
              [
                "Static nested",
                "No"
              ],
              [
                "Call",
                "new Outer.Helper"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Prepare the enclosing example.",
            "objects": [
              {
                "id": "O1",
                "title": "Outer",
                "fields": {
                  "number": 7
                }
              },
              {
                "id": "N1",
                "title": "Static nested",
                "fields": {
                  "relationship": "No"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Outer",
                "declaring class"
              ],
              [
                "Static nested",
                "No"
              ],
              [
                "Call",
                "new Outer.Helper"
              ]
            ]
          },
          {
            "line": 1,
            "note": "Static nested class requires no enclosing instance.",
            "objects": [
              {
                "id": "O1",
                "title": "Outer",
                "fields": {
                  "number": 7
                }
              },
              {
                "id": "N1",
                "title": "Static nested",
                "fields": {
                  "relationship": "No"
                }
              }
            ],
            "out": "8",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Outer",
                "declaring class"
              ],
              [
                "Static nested",
                "No"
              ],
              [
                "Call",
                "new Outer.Helper"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "Outer o = new Outer();",
          "System.out.println(o.new Inner().read());"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the result before stepping.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Outer",
                "declaring class"
              ],
              [
                "Inner",
                "Yes"
              ],
              [
                "Call",
                "o.new Inner"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Prepare the enclosing example.",
            "objects": [
              {
                "id": "O1",
                "title": "Outer",
                "fields": {
                  "number": 7
                }
              },
              {
                "id": "N1",
                "title": "Inner",
                "fields": {
                  "relationship": "Yes"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Outer",
                "declaring class"
              ],
              [
                "Inner",
                "Yes"
              ],
              [
                "Call",
                "o.new Inner"
              ]
            ]
          },
          {
            "line": 1,
            "note": "Inner reads number from the enclosing Outer object.",
            "objects": [
              {
                "id": "O1",
                "title": "Outer",
                "fields": {
                  "number": 7
                }
              },
              {
                "id": "N1",
                "title": "Inner",
                "fields": {
                  "relationship": "Yes"
                }
              }
            ],
            "out": "7",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Outer",
                "declaring class"
              ],
              [
                "Inner",
                "Yes"
              ],
              [
                "Call",
                "o.new Inner"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "Outer o = new Outer();",
          "System.out.println(o.localExample());"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the result before stepping.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Outer",
                "declaring class"
              ],
              [
                "Local",
                "Method scope"
              ],
              [
                "Call",
                "o.localExample"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Prepare the enclosing example.",
            "objects": [
              {
                "id": "O1",
                "title": "Outer",
                "fields": {
                  "number": 7
                }
              },
              {
                "id": "N1",
                "title": "Local",
                "fields": {
                  "relationship": "Method scope"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Outer",
                "declaring class"
              ],
              [
                "Local",
                "Method scope"
              ],
              [
                "Call",
                "o.localExample"
              ]
            ]
          },
          {
            "line": 1,
            "note": "Local reads the effectively final base value 3 and adds 1.",
            "objects": [
              {
                "id": "O1",
                "title": "Outer",
                "fields": {
                  "number": 7
                }
              },
              {
                "id": "N1",
                "title": "Local",
                "fields": {
                  "relationship": "Method scope"
                }
              }
            ],
            "out": "4",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Outer",
                "declaring class"
              ],
              [
                "Local",
                "Method scope"
              ],
              [
                "Call",
                "o.localExample"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "Outer o = new Outer();",
          "System.out.println(o.anonymousExample().print());"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict the result before stepping.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Outer",
                "declaring class"
              ],
              [
                "Anonymous",
                "One-off implementation"
              ],
              [
                "Call",
                "o.anonymousExample"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Prepare the enclosing example.",
            "objects": [
              {
                "id": "O1",
                "title": "Outer",
                "fields": {
                  "number": 7
                }
              },
              {
                "id": "N1",
                "title": "Anonymous",
                "fields": {
                  "relationship": "One-off implementation"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Outer",
                "declaring class"
              ],
              [
                "Anonymous",
                "One-off implementation"
              ],
              [
                "Call",
                "o.anonymousExample"
              ]
            ]
          },
          {
            "line": 1,
            "note": "The one-off Printable implementation returns One-off.",
            "objects": [
              {
                "id": "O1",
                "title": "Outer",
                "fields": {
                  "number": 7
                }
              },
              {
                "id": "N1",
                "title": "Anonymous",
                "fields": {
                  "relationship": "One-off implementation"
                }
              }
            ],
            "out": "One-off",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "Outer",
                "declaring class"
              ],
              [
                "Anonymous",
                "One-off implementation"
              ],
              [
                "Call",
                "o.anonymousExample"
              ]
            ]
          }
        ]
      }
    ]
  },
  {
    "models": [
      {
        "code": [
          "PaymentStrategy p = PaymentFactory.create(PaymentKind.VOUCHER);",
          "Checkout c = new Checkout();",
          "System.out.println(c.checkout(p, 50));"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict acceptance.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "PaymentFactory",
                "create(kind)"
              ],
              [
                "Checkout",
                "checkout(strategy, units)"
              ],
              [
                "Voucher",
                "pay(units)"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Factory creates selected strategy.",
            "objects": [
              {
                "id": "P1",
                "title": "Voucher",
                "fields": {
                  "limit": 50
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [
              [
                "p",
                "P1"
              ]
            ],
            "graph": [
              [
                "PaymentFactory",
                "create(kind)"
              ],
              [
                "Checkout",
                "checkout(strategy, units)"
              ],
              [
                "Voucher",
                "pay(units)"
              ]
            ]
          },
          {
            "line": 1,
            "note": "Create checkout client; it does not choose a limit.",
            "objects": [
              {
                "id": "P1",
                "title": "Voucher",
                "fields": {
                  "limit": 50
                }
              },
              {
                "id": "C1",
                "title": "Checkout",
                "fields": {
                  "strategy": "argument"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "PaymentFactory",
                "create(kind)"
              ],
              [
                "Checkout",
                "checkout(strategy, units)"
              ],
              [
                "Voucher",
                "pay(units)"
              ]
            ]
          },
          {
            "line": 2,
            "note": "Voucher accepts only 1 to 50 inclusive; 50 gives true.",
            "objects": [
              {
                "id": "P1",
                "title": "Voucher",
                "fields": {
                  "units": 50,
                  "limit": 50
                }
              },
              {
                "id": "C1",
                "title": "Checkout",
                "fields": {
                  "result": "true"
                }
              }
            ],
            "out": "true",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "PaymentFactory",
                "create(kind)"
              ],
              [
                "Checkout",
                "checkout(strategy, units)"
              ],
              [
                "Voucher",
                "pay(units)"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "PaymentStrategy p = PaymentFactory.create(PaymentKind.VOUCHER);",
          "Checkout c = new Checkout();",
          "System.out.println(c.checkout(p, 60));"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict acceptance.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "PaymentFactory",
                "create(kind)"
              ],
              [
                "Checkout",
                "checkout(strategy, units)"
              ],
              [
                "Voucher",
                "pay(units)"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Factory creates selected strategy.",
            "objects": [
              {
                "id": "P1",
                "title": "Voucher",
                "fields": {
                  "limit": 50
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [
              [
                "p",
                "P1"
              ]
            ],
            "graph": [
              [
                "PaymentFactory",
                "create(kind)"
              ],
              [
                "Checkout",
                "checkout(strategy, units)"
              ],
              [
                "Voucher",
                "pay(units)"
              ]
            ]
          },
          {
            "line": 1,
            "note": "Create checkout client; it does not choose a limit.",
            "objects": [
              {
                "id": "P1",
                "title": "Voucher",
                "fields": {
                  "limit": 50
                }
              },
              {
                "id": "C1",
                "title": "Checkout",
                "fields": {
                  "strategy": "argument"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "PaymentFactory",
                "create(kind)"
              ],
              [
                "Checkout",
                "checkout(strategy, units)"
              ],
              [
                "Voucher",
                "pay(units)"
              ]
            ]
          },
          {
            "line": 2,
            "note": "Voucher accepts only 1 to 50 inclusive; 60 gives false.",
            "objects": [
              {
                "id": "P1",
                "title": "Voucher",
                "fields": {
                  "units": 60,
                  "limit": 50
                }
              },
              {
                "id": "C1",
                "title": "Checkout",
                "fields": {
                  "result": "false"
                }
              }
            ],
            "out": "false",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "PaymentFactory",
                "create(kind)"
              ],
              [
                "Checkout",
                "checkout(strategy, units)"
              ],
              [
                "Voucher",
                "pay(units)"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "PaymentStrategy p = PaymentFactory.create(PaymentKind.CREDIT);",
          "Checkout c = new Checkout();",
          "System.out.println(c.checkout(p, 60));"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict acceptance.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "PaymentFactory",
                "create(kind)"
              ],
              [
                "Checkout",
                "checkout(strategy, units)"
              ],
              [
                "ClassroomCredit",
                "pay(units)"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Factory creates selected strategy.",
            "objects": [
              {
                "id": "P1",
                "title": "ClassroomCredit",
                "fields": {
                  "limit": 100
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [
              [
                "p",
                "P1"
              ]
            ],
            "graph": [
              [
                "PaymentFactory",
                "create(kind)"
              ],
              [
                "Checkout",
                "checkout(strategy, units)"
              ],
              [
                "ClassroomCredit",
                "pay(units)"
              ]
            ]
          },
          {
            "line": 1,
            "note": "Create checkout client; it does not choose a limit.",
            "objects": [
              {
                "id": "P1",
                "title": "ClassroomCredit",
                "fields": {
                  "limit": 100
                }
              },
              {
                "id": "C1",
                "title": "Checkout",
                "fields": {
                  "strategy": "argument"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "PaymentFactory",
                "create(kind)"
              ],
              [
                "Checkout",
                "checkout(strategy, units)"
              ],
              [
                "ClassroomCredit",
                "pay(units)"
              ]
            ]
          },
          {
            "line": 2,
            "note": "ClassroomCredit accepts only 1 to 100 inclusive; 60 gives true.",
            "objects": [
              {
                "id": "P1",
                "title": "ClassroomCredit",
                "fields": {
                  "units": 60,
                  "limit": 100
                }
              },
              {
                "id": "C1",
                "title": "Checkout",
                "fields": {
                  "result": "true"
                }
              }
            ],
            "out": "true",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "PaymentFactory",
                "create(kind)"
              ],
              [
                "Checkout",
                "checkout(strategy, units)"
              ],
              [
                "ClassroomCredit",
                "pay(units)"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "PaymentStrategy p = PaymentFactory.create(PaymentKind.CREDIT);",
          "Checkout c = new Checkout();",
          "System.out.println(c.checkout(p, 0));"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict acceptance.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "PaymentFactory",
                "create(kind)"
              ],
              [
                "Checkout",
                "checkout(strategy, units)"
              ],
              [
                "ClassroomCredit",
                "pay(units)"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Factory creates selected strategy.",
            "objects": [
              {
                "id": "P1",
                "title": "ClassroomCredit",
                "fields": {
                  "limit": 100
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [
              [
                "p",
                "P1"
              ]
            ],
            "graph": [
              [
                "PaymentFactory",
                "create(kind)"
              ],
              [
                "Checkout",
                "checkout(strategy, units)"
              ],
              [
                "ClassroomCredit",
                "pay(units)"
              ]
            ]
          },
          {
            "line": 1,
            "note": "Create checkout client; it does not choose a limit.",
            "objects": [
              {
                "id": "P1",
                "title": "ClassroomCredit",
                "fields": {
                  "limit": 100
                }
              },
              {
                "id": "C1",
                "title": "Checkout",
                "fields": {
                  "strategy": "argument"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "PaymentFactory",
                "create(kind)"
              ],
              [
                "Checkout",
                "checkout(strategy, units)"
              ],
              [
                "ClassroomCredit",
                "pay(units)"
              ]
            ]
          },
          {
            "line": 2,
            "note": "ClassroomCredit accepts only 1 to 100 inclusive; 0 gives false.",
            "objects": [
              {
                "id": "P1",
                "title": "ClassroomCredit",
                "fields": {
                  "units": 0,
                  "limit": 100
                }
              },
              {
                "id": "C1",
                "title": "Checkout",
                "fields": {
                  "result": "false"
                }
              }
            ],
            "out": "false",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "PaymentFactory",
                "create(kind)"
              ],
              [
                "Checkout",
                "checkout(strategy, units)"
              ],
              [
                "ClassroomCredit",
                "pay(units)"
              ]
            ]
          }
        ]
      }
    ]
  },
  {
    "models": [
      {
        "code": [
          "NoticeBoard board = new NoticeBoard();",
          "board.subscribe(a);",
          "board.subscribe(b);",
          "board.publish(\"Ready\");"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict number of callbacks.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Create empty board.",
            "objects": [
              {
                "id": "N1",
                "title": "NoticeBoard",
                "fields": {
                  "listeners": "[]"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          },
          {
            "line": 1,
            "note": "Update subscription list.",
            "objects": [
              {
                "id": "N1",
                "title": "NoticeBoard",
                "fields": {
                  "listeners": "A"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          },
          {
            "line": 2,
            "note": "Update subscription list.",
            "objects": [
              {
                "id": "N1",
                "title": "NoticeBoard",
                "fields": {
                  "listeners": "A, B"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          },
          {
            "line": 3,
            "note": "Only listeners registered at publication receive one callback each.",
            "objects": [
              {
                "id": "N1",
                "title": "NoticeBoard",
                "fields": {
                  "listeners": "A, B",
                  "callbacks": 2
                }
              }
            ],
            "out": "A: Ready\nB: Ready",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "NoticeBoard board = new NoticeBoard();",
          "board.subscribe(a);",
          "board.subscribe(b);",
          "board.unsubscribe(b);",
          "board.publish(\"Ready\");"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict number of callbacks.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Create empty board.",
            "objects": [
              {
                "id": "N1",
                "title": "NoticeBoard",
                "fields": {
                  "listeners": "[]"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          },
          {
            "line": 1,
            "note": "Update subscription list.",
            "objects": [
              {
                "id": "N1",
                "title": "NoticeBoard",
                "fields": {
                  "listeners": "A"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          },
          {
            "line": 2,
            "note": "Update subscription list.",
            "objects": [
              {
                "id": "N1",
                "title": "NoticeBoard",
                "fields": {
                  "listeners": "A, B"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          },
          {
            "line": 3,
            "note": "Update subscription list.",
            "objects": [
              {
                "id": "N1",
                "title": "NoticeBoard",
                "fields": {
                  "listeners": "A"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          },
          {
            "line": 4,
            "note": "Only listeners registered at publication receive one callback each.",
            "objects": [
              {
                "id": "N1",
                "title": "NoticeBoard",
                "fields": {
                  "listeners": "A",
                  "callbacks": 1
                }
              }
            ],
            "out": "A: Ready",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          }
        ]
      },
      {
        "code": [
          "NoticeBoard board = new NoticeBoard();",
          "board.subscribe(a);",
          "board.subscribe(b);",
          "board.unsubscribe(b);",
          "board.unsubscribe(a);",
          "board.publish(\"Ready\");"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Predict number of callbacks.",
            "objects": [],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          },
          {
            "line": 0,
            "note": "Create empty board.",
            "objects": [
              {
                "id": "N1",
                "title": "NoticeBoard",
                "fields": {
                  "listeners": "[]"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          },
          {
            "line": 1,
            "note": "Update subscription list.",
            "objects": [
              {
                "id": "N1",
                "title": "NoticeBoard",
                "fields": {
                  "listeners": "A"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          },
          {
            "line": 2,
            "note": "Update subscription list.",
            "objects": [
              {
                "id": "N1",
                "title": "NoticeBoard",
                "fields": {
                  "listeners": "A, B"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          },
          {
            "line": 3,
            "note": "Update subscription list.",
            "objects": [
              {
                "id": "N1",
                "title": "NoticeBoard",
                "fields": {
                  "listeners": "A"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          },
          {
            "line": 4,
            "note": "Update subscription list.",
            "objects": [
              {
                "id": "N1",
                "title": "NoticeBoard",
                "fields": {
                  "listeners": "[]"
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          },
          {
            "line": 5,
            "note": "Only listeners registered at publication receive one callback each.",
            "objects": [
              {
                "id": "N1",
                "title": "NoticeBoard",
                "fields": {
                  "listeners": "[]",
                  "callbacks": 0
                }
              }
            ],
            "out": "",
            "extra": "",
            "refs": [],
            "graph": [
              [
                "NoticeBoard",
                "publish()"
              ],
              [
                "Listener A",
                "callback"
              ],
              [
                "Listener B",
                "callback"
              ]
            ]
          }
        ]
      }
    ]
  }
];
export const labs = data.map(lab => ({ build: scenario => lab.models[scenario] }));

export class Experiment {
  constructor(index, key, snapshot) {
    this.lab = labs[index];
    this.key = key;
    this.s = snapshot?.state || { scenario: 0, step: 0 };
    this.passed = Boolean(snapshot?.passed);
    this.feedback = snapshot?.feedback || null;
  }

  complete() { return this.passed; }

  apply(action, value) {
    const state = this.s;
    if (action === 'field:scenario') {
      const scenario = this.key.scenarios.findIndex((_, index) => String(index) === value);
      if (scenario < 0 || !this.lab.build(scenario)) return false;
      state.scenario = scenario;
    } else if (action === 'check') {
      if (!value.trim() || this.feedback) return false;
      const { answer: expected, explanation: why } = this.key.scenarios[state.scenario];

      const actual = value.trim();
      const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
      this.passed = this.key.numeric && numeric.test(actual)
        ? Number(actual) === Number(expected)
        : (this.key.insensitive || expected === 'compilation error')
          ? actual.toLowerCase() === expected.toLowerCase()
          : actual === expected;
      this.feedback = { ok: this.passed, earned: Number(this.passed), possible: 1, submitted: value, expected, why };
      return true;
    } else if (value) return false;
    else if (action === 'next' && this.feedback && state.step < this.lab.build(state.scenario).steps.length - 1) {
      state.step++;
      return true;
    } else if (action === 'prev' && state.step > 0) {
      state.step--;
      return true;
    } else if (action === 'reset') state.scenario = 0;
    else if (action !== 'retry') return false;
    state.step = 0;
    this.passed = false;
    this.feedback = null;
    return true;
  }
}
