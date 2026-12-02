const data = [
  {
    "id": "I01",
    "models": [
      {
        "code": [
          "Student p = new Student(\"Ada\", 42);",
          "System.out.println(p.getName());",
          "// Can p.getNumber() compile?"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Select the class.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Create one object with its inherited state.",
            "refs": [
              [
                "p",
                "P1"
              ]
            ],
            "objects": [
              {
                "id": "P1",
                "title": "Student",
                "fields": {
                  "Person.name": "Ada",
                  "Student.number": 42
                }
              }
            ],
            "out": "",
            "extra": "Student → Person → Object"
          },
          {
            "line": 1,
            "note": "getName is available on this type.",
            "refs": [
              [
                "p",
                "P1"
              ]
            ],
            "objects": [
              {
                "id": "P1",
                "title": "Student",
                "fields": {
                  "Person.name": "Ada",
                  "Student.number": 42
                }
              }
            ],
            "out": "Ada",
            "extra": ""
          },
          {
            "line": 2,
            "note": "The compiler checks the declared type for getNumber.",
            "refs": [
              [
                "p",
                "P1"
              ]
            ],
            "objects": [
              {
                "id": "P1",
                "title": "Student",
                "fields": {
                  "Person.name": "Ada",
                  "Student.number": 42
                }
              }
            ],
            "out": "Ada",
            "extra": "getNumber available: yes"
          }
        ]
      },
      {
        "code": [
          "Teacher p = new Teacher(\"Ada\");",
          "System.out.println(p.getName());",
          "// Can p.getNumber() compile?"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Select the class.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Create one object with its inherited state.",
            "refs": [
              [
                "p",
                "P1"
              ]
            ],
            "objects": [
              {
                "id": "P1",
                "title": "Teacher",
                "fields": {
                  "Person.name": "Ada"
                }
              }
            ],
            "out": "",
            "extra": "Teacher → Person → Object"
          },
          {
            "line": 1,
            "note": "getName is available on this type.",
            "refs": [
              [
                "p",
                "P1"
              ]
            ],
            "objects": [
              {
                "id": "P1",
                "title": "Teacher",
                "fields": {
                  "Person.name": "Ada"
                }
              }
            ],
            "out": "Ada",
            "extra": ""
          },
          {
            "line": 2,
            "note": "The compiler checks the declared type for getNumber.",
            "refs": [
              [
                "p",
                "P1"
              ]
            ],
            "objects": [
              {
                "id": "P1",
                "title": "Teacher",
                "fields": {
                  "Person.name": "Ada"
                }
              }
            ],
            "out": "Ada",
            "extra": "getNumber available: no"
          }
        ]
      },
      {
        "code": [
          "Person p = new Person(\"Ada\");",
          "System.out.println(p.getName());",
          "// Can p.getNumber() compile?"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Select the class.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Create one object with its inherited state.",
            "refs": [
              [
                "p",
                "P1"
              ]
            ],
            "objects": [
              {
                "id": "P1",
                "title": "Person",
                "fields": {
                  "Person.name": "Ada"
                }
              }
            ],
            "out": "",
            "extra": "Person → Object"
          },
          {
            "line": 1,
            "note": "getName is available on this type.",
            "refs": [
              [
                "p",
                "P1"
              ]
            ],
            "objects": [
              {
                "id": "P1",
                "title": "Person",
                "fields": {
                  "Person.name": "Ada"
                }
              }
            ],
            "out": "Ada",
            "extra": ""
          },
          {
            "line": 2,
            "note": "The compiler checks the declared type for getNumber.",
            "refs": [
              [
                "p",
                "P1"
              ]
            ],
            "objects": [
              {
                "id": "P1",
                "title": "Person",
                "fields": {
                  "Person.name": "Ada"
                }
              }
            ],
            "out": "Ada",
            "extra": "getNumber available: no"
          }
        ]
      }
    ]
  },
  {
    "id": "I02",
    "models": [
      {
        "code": [
          "Child child = new Child();",
          "Child() { this(\"Ada\"); }",
          "Child(String name) {",
          "    super(name);",
          "    System.out.println(\"Child: \" + name);",
          "}",
          "Parent(String name) {",
          "    System.out.println(\"Parent: \" + name);",
          "}"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Ready.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Allocate a single Child object.",
            "refs": [],
            "objects": [
              {
                "id": "C1",
                "title": "Child",
                "fields": {
                  "Runtime class": "Child",
                  "Allocation count": 1
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Delegate from Child() to Child(String).",
            "refs": [],
            "objects": [
              {
                "id": "C1",
                "title": "Child",
                "fields": {
                  "Runtime class": "Child",
                  "Allocation count": 1
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 2,
            "note": "Enter Child(String).",
            "refs": [],
            "objects": [
              {
                "id": "C1",
                "title": "Child",
                "fields": {
                  "Runtime class": "Child",
                  "Allocation count": 1
                }
              }
            ],
            "out": "",
            "extra": "name = Ada"
          },
          {
            "line": 3,
            "note": "Invoke Parent constructor on the same object.",
            "refs": [],
            "objects": [
              {
                "id": "C1",
                "title": "Child",
                "fields": {
                  "Runtime class": "Child",
                  "Allocation count": 1
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 7,
            "note": "Parent prints first.",
            "refs": [],
            "objects": [
              {
                "id": "C1",
                "title": "Child",
                "fields": {
                  "Runtime class": "Child",
                  "Allocation count": 1
                }
              }
            ],
            "out": "Parent: Ada",
            "extra": ""
          },
          {
            "line": 4,
            "note": "Resume Child after superclass initialization.",
            "refs": [],
            "objects": [
              {
                "id": "C1",
                "title": "Child",
                "fields": {
                  "Runtime class": "Child",
                  "Allocation count": 1
                }
              }
            ],
            "out": "Parent: Ada\nChild: Ada",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Construction completes; assign the reference.",
            "refs": [
              [
                "child",
                "C1"
              ]
            ],
            "objects": [
              {
                "id": "C1",
                "title": "Child",
                "fields": {
                  "Runtime class": "Child",
                  "Allocation count": 1
                }
              }
            ],
            "out": "Parent: Ada\nChild: Ada",
            "extra": ""
          }
        ]
      },
      {
        "code": [
          "Child child = new Child(\"Neo\");",
          "Child() { this(\"Ada\"); }",
          "Child(String name) {",
          "    super(name);",
          "    System.out.println(\"Child: \" + name);",
          "}",
          "Parent(String name) {",
          "    System.out.println(\"Parent: \" + name);",
          "}"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Ready.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Allocate a single Child object.",
            "refs": [],
            "objects": [
              {
                "id": "C1",
                "title": "Child",
                "fields": {
                  "Runtime class": "Child",
                  "Allocation count": 1
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 2,
            "note": "Enter Child(String).",
            "refs": [],
            "objects": [
              {
                "id": "C1",
                "title": "Child",
                "fields": {
                  "Runtime class": "Child",
                  "Allocation count": 1
                }
              }
            ],
            "out": "",
            "extra": "name = Neo"
          },
          {
            "line": 3,
            "note": "Invoke Parent constructor on the same object.",
            "refs": [],
            "objects": [
              {
                "id": "C1",
                "title": "Child",
                "fields": {
                  "Runtime class": "Child",
                  "Allocation count": 1
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 7,
            "note": "Parent prints first.",
            "refs": [],
            "objects": [
              {
                "id": "C1",
                "title": "Child",
                "fields": {
                  "Runtime class": "Child",
                  "Allocation count": 1
                }
              }
            ],
            "out": "Parent: Neo",
            "extra": ""
          },
          {
            "line": 4,
            "note": "Resume Child after superclass initialization.",
            "refs": [],
            "objects": [
              {
                "id": "C1",
                "title": "Child",
                "fields": {
                  "Runtime class": "Child",
                  "Allocation count": 1
                }
              }
            ],
            "out": "Parent: Neo\nChild: Neo",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Construction completes; assign the reference.",
            "refs": [
              [
                "child",
                "C1"
              ]
            ],
            "objects": [
              {
                "id": "C1",
                "title": "Child",
                "fields": {
                  "Runtime class": "Child",
                  "Allocation count": 1
                }
              }
            ],
            "out": "Parent: Neo\nChild: Neo",
            "extra": ""
          }
        ]
      }
    ]
  },
  {
    "id": "I03",
    "models": [
      {
        "code": [
          "Dog d = new Dog();",
          "System.out.println(d.speak());",
          "Dog.speak() → \"woof\"",
          "Dog.parentSound() → super.speak()",
          "Animal.speak() → \"sound\""
        ],
        "steps": [
          {
            "line": -1,
            "note": "Ready.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "One Dog object is created.",
            "refs": [
              [
                "d",
                "D1"
              ]
            ],
            "objects": [
              {
                "id": "D1",
                "title": "Dog",
                "fields": {
                  "Declared type": "Dog",
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Resolve the call.",
            "refs": [
              [
                "d",
                "D1"
              ]
            ],
            "objects": [
              {
                "id": "D1",
                "title": "Dog",
                "fields": {
                  "Declared type": "Dog",
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 2,
            "note": "Enter Dog method.",
            "refs": [
              [
                "d",
                "D1"
              ]
            ],
            "objects": [
              {
                "id": "D1",
                "title": "Dog",
                "fields": {
                  "Declared type": "Dog",
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Return and print.",
            "refs": [
              [
                "d",
                "D1"
              ]
            ],
            "objects": [
              {
                "id": "D1",
                "title": "Dog",
                "fields": {
                  "Declared type": "Dog",
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "woof",
            "extra": ""
          }
        ]
      },
      {
        "code": [
          "Dog d = new Dog();",
          "System.out.println(d.parentSound());",
          "Dog.speak() → \"woof\"",
          "Dog.parentSound() → super.speak()",
          "Animal.speak() → \"sound\""
        ],
        "steps": [
          {
            "line": -1,
            "note": "Ready.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "One Dog object is created.",
            "refs": [
              [
                "d",
                "D1"
              ]
            ],
            "objects": [
              {
                "id": "D1",
                "title": "Dog",
                "fields": {
                  "Declared type": "Dog",
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Resolve the call.",
            "refs": [
              [
                "d",
                "D1"
              ]
            ],
            "objects": [
              {
                "id": "D1",
                "title": "Dog",
                "fields": {
                  "Declared type": "Dog",
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 3,
            "note": "Enter Dog method.",
            "refs": [
              [
                "d",
                "D1"
              ]
            ],
            "objects": [
              {
                "id": "D1",
                "title": "Dog",
                "fields": {
                  "Declared type": "Dog",
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 4,
            "note": "Explicit super call executes Animal implementation on same object.",
            "refs": [
              [
                "d",
                "D1"
              ]
            ],
            "objects": [
              {
                "id": "D1",
                "title": "Dog",
                "fields": {
                  "Declared type": "Dog",
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Return and print.",
            "refs": [
              [
                "d",
                "D1"
              ]
            ],
            "objects": [
              {
                "id": "D1",
                "title": "Dog",
                "fields": {
                  "Declared type": "Dog",
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "sound",
            "extra": ""
          }
        ]
      }
    ]
  },
  {
    "id": "I04",
    "models": [
      {
        "code": [
          "Animal[] animals = {new Dog(), new Cat(), new Animal()};",
          "for (Animal a : animals) {",
          "    System.out.println(a.speak());",
          "}"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Ready.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Create array of Animal references.",
            "refs": [
              [
                "animals[0]",
                "A1"
              ],
              [
                "animals[1]",
                "A2"
              ],
              [
                "animals[2]",
                "A3"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              },
              {
                "id": "A2",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              },
              {
                "id": "A3",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Next array element.",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              },
              {
                "id": "A2",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              },
              {
                "id": "A3",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              }
            ],
            "out": "",
            "extra": "Declared: Animal; runtime: Dog"
          },
          {
            "line": 2,
            "note": "Dispatch to Dog.speak().",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              },
              {
                "id": "A2",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              },
              {
                "id": "A3",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              }
            ],
            "out": "woof",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Next array element.",
            "refs": [
              [
                "a",
                "A2"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              },
              {
                "id": "A2",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              },
              {
                "id": "A3",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              }
            ],
            "out": "woof",
            "extra": "Declared: Animal; runtime: Cat"
          },
          {
            "line": 2,
            "note": "Dispatch to Cat.speak().",
            "refs": [
              [
                "a",
                "A2"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              },
              {
                "id": "A2",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              },
              {
                "id": "A3",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              }
            ],
            "out": "woof\nmeow",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Next array element.",
            "refs": [
              [
                "a",
                "A3"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              },
              {
                "id": "A2",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              },
              {
                "id": "A3",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              }
            ],
            "out": "woof\nmeow",
            "extra": "Declared: Animal; runtime: Animal"
          },
          {
            "line": 2,
            "note": "Dispatch to Animal.speak().",
            "refs": [
              [
                "a",
                "A3"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              },
              {
                "id": "A2",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              },
              {
                "id": "A3",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              }
            ],
            "out": "woof\nmeow\nsound",
            "extra": ""
          },
          {
            "line": 3,
            "note": "Loop complete.",
            "refs": [],
            "objects": [
              {
                "id": "A1",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              },
              {
                "id": "A2",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              },
              {
                "id": "A3",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              }
            ],
            "out": "woof\nmeow\nsound",
            "extra": ""
          }
        ]
      },
      {
        "code": [
          "Animal[] animals = {new Cat(), new Dog(), new Dog()};",
          "for (Animal a : animals) {",
          "    System.out.println(a.speak());",
          "}"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Ready.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Create array of Animal references.",
            "refs": [
              [
                "animals[0]",
                "A1"
              ],
              [
                "animals[1]",
                "A2"
              ],
              [
                "animals[2]",
                "A3"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              },
              {
                "id": "A2",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              },
              {
                "id": "A3",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Next array element.",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              },
              {
                "id": "A2",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              },
              {
                "id": "A3",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "",
            "extra": "Declared: Animal; runtime: Cat"
          },
          {
            "line": 2,
            "note": "Dispatch to Cat.speak().",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              },
              {
                "id": "A2",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              },
              {
                "id": "A3",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "meow",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Next array element.",
            "refs": [
              [
                "a",
                "A2"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              },
              {
                "id": "A2",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              },
              {
                "id": "A3",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "meow",
            "extra": "Declared: Animal; runtime: Dog"
          },
          {
            "line": 2,
            "note": "Dispatch to Dog.speak().",
            "refs": [
              [
                "a",
                "A2"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              },
              {
                "id": "A2",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              },
              {
                "id": "A3",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "meow\nwoof",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Next array element.",
            "refs": [
              [
                "a",
                "A3"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              },
              {
                "id": "A2",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              },
              {
                "id": "A3",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "meow\nwoof",
            "extra": "Declared: Animal; runtime: Dog"
          },
          {
            "line": 2,
            "note": "Dispatch to Dog.speak().",
            "refs": [
              [
                "a",
                "A3"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              },
              {
                "id": "A2",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              },
              {
                "id": "A3",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "meow\nwoof\nwoof",
            "extra": ""
          },
          {
            "line": 3,
            "note": "Loop complete.",
            "refs": [],
            "objects": [
              {
                "id": "A1",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              },
              {
                "id": "A2",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              },
              {
                "id": "A3",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "meow\nwoof\nwoof",
            "extra": ""
          }
        ]
      },
      {
        "code": [
          "Animal[] animals = {new Animal(), new Animal(), new Cat()};",
          "for (Animal a : animals) {",
          "    System.out.println(a.speak());",
          "}"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Ready.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Create array of Animal references.",
            "refs": [
              [
                "animals[0]",
                "A1"
              ],
              [
                "animals[1]",
                "A2"
              ],
              [
                "animals[2]",
                "A3"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              },
              {
                "id": "A2",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              },
              {
                "id": "A3",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Next array element.",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              },
              {
                "id": "A2",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              },
              {
                "id": "A3",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              }
            ],
            "out": "",
            "extra": "Declared: Animal; runtime: Animal"
          },
          {
            "line": 2,
            "note": "Dispatch to Animal.speak().",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              },
              {
                "id": "A2",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              },
              {
                "id": "A3",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              }
            ],
            "out": "sound",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Next array element.",
            "refs": [
              [
                "a",
                "A2"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              },
              {
                "id": "A2",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              },
              {
                "id": "A3",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              }
            ],
            "out": "sound",
            "extra": "Declared: Animal; runtime: Animal"
          },
          {
            "line": 2,
            "note": "Dispatch to Animal.speak().",
            "refs": [
              [
                "a",
                "A2"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              },
              {
                "id": "A2",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              },
              {
                "id": "A3",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              }
            ],
            "out": "sound\nsound",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Next array element.",
            "refs": [
              [
                "a",
                "A3"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              },
              {
                "id": "A2",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              },
              {
                "id": "A3",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              }
            ],
            "out": "sound\nsound",
            "extra": "Declared: Animal; runtime: Cat"
          },
          {
            "line": 2,
            "note": "Dispatch to Cat.speak().",
            "refs": [
              [
                "a",
                "A3"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              },
              {
                "id": "A2",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              },
              {
                "id": "A3",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              }
            ],
            "out": "sound\nsound\nmeow",
            "extra": ""
          },
          {
            "line": 3,
            "note": "Loop complete.",
            "refs": [],
            "objects": [
              {
                "id": "A1",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              },
              {
                "id": "A2",
                "title": "Animal",
                "fields": {
                  "Runtime type": "Animal"
                }
              },
              {
                "id": "A3",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              }
            ],
            "out": "sound\nsound\nmeow",
            "extra": ""
          }
        ]
      }
    ]
  },
  {
    "id": "I05",
    "models": [
      {
        "code": [
          "Animal a = new Dog();",
          "Dog d = (Dog) a;",
          "System.out.println(d == null ? \"null\" : \"Dog\");"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Ready.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Assign superclass reference.",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Dog",
                "fields": {
                  "Declared type": "Animal",
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Check runtime compatibility.",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Dog",
                "fields": {
                  "Declared type": "Animal",
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "",
            "extra": "Actual type: Dog"
          },
          {
            "line": 1,
            "note": "Cast succeeds; no new object.",
            "refs": [
              [
                "a",
                "A1"
              ],
              [
                "d",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Dog",
                "fields": {
                  "Declared type": "Animal",
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 2,
            "note": "Print the result.",
            "refs": [
              [
                "a",
                "A1"
              ],
              [
                "d",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Dog",
                "fields": {
                  "Declared type": "Animal",
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "Dog",
            "extra": ""
          }
        ]
      },
      {
        "code": [
          "Animal a = new Cat();",
          "Dog d = (Dog) a;",
          "System.out.println(d == null ? \"null\" : \"Dog\");"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Ready.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Assign superclass reference.",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Cat",
                "fields": {
                  "Declared type": "Animal",
                  "Runtime type": "Cat"
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Check runtime compatibility.",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Cat",
                "fields": {
                  "Declared type": "Animal",
                  "Runtime type": "Cat"
                }
              }
            ],
            "out": "",
            "extra": "Actual type: Cat"
          },
          {
            "line": 1,
            "note": "Cast fails; next line never executes.",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Cat",
                "fields": {
                  "Declared type": "Animal",
                  "Runtime type": "Cat"
                }
              }
            ],
            "out": "ClassCastException",
            "extra": ""
          }
        ]
      },
      {
        "code": [
          "Animal a = null;",
          "Dog d = (Dog) a;",
          "System.out.println(d == null ? \"null\" : \"Dog\");"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Ready.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Assign superclass reference.",
            "refs": [
              [
                "a",
                "null"
              ]
            ],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Check runtime compatibility.",
            "refs": [
              [
                "a",
                "null"
              ]
            ],
            "objects": [],
            "out": "",
            "extra": "null is permitted"
          },
          {
            "line": 1,
            "note": "Cast succeeds; no new object.",
            "refs": [
              [
                "a",
                "null"
              ],
              [
                "d",
                "null"
              ]
            ],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 2,
            "note": "Print the result.",
            "refs": [
              [
                "a",
                "null"
              ],
              [
                "d",
                "null"
              ]
            ],
            "objects": [],
            "out": "null",
            "extra": ""
          }
        ]
      }
    ]
  },
  {
    "id": "I06",
    "models": [
      {
        "code": [
          "Animal a = new Dog();",
          "if (a instanceof Dog dog) {",
          "    System.out.println(dog.speak());",
          "} else {",
          "    System.out.println(\"Not a dog\");",
          "}"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Ready.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Assign reference.",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Test compatibility. Pattern matches.",
            "refs": [
              [
                "a",
                "A1"
              ],
              [
                "dog",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "",
            "extra": "instanceof result: true"
          },
          {
            "line": 2,
            "note": "Execute the matching branch.",
            "refs": [
              [
                "a",
                "A1"
              ],
              [
                "dog",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "woof",
            "extra": ""
          },
          {
            "line": 5,
            "note": "Leave the conditional; pattern variable is out of scope.",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Dog",
                "fields": {
                  "Runtime type": "Dog"
                }
              }
            ],
            "out": "woof",
            "extra": ""
          }
        ]
      },
      {
        "code": [
          "Animal a = new Cat();",
          "if (a instanceof Dog dog) {",
          "    System.out.println(dog.speak());",
          "} else {",
          "    System.out.println(\"Not a dog\");",
          "}"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Ready.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Assign reference.",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              }
            ],
            "out": "",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Test compatibility. Pattern does not match.",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              }
            ],
            "out": "",
            "extra": "instanceof result: false"
          },
          {
            "line": 4,
            "note": "Execute the matching branch.",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              }
            ],
            "out": "Not a dog",
            "extra": ""
          },
          {
            "line": 5,
            "note": "Leave the conditional; pattern variable is out of scope.",
            "refs": [
              [
                "a",
                "A1"
              ]
            ],
            "objects": [
              {
                "id": "A1",
                "title": "Cat",
                "fields": {
                  "Runtime type": "Cat"
                }
              }
            ],
            "out": "Not a dog",
            "extra": ""
          }
        ]
      },
      {
        "code": [
          "Animal a = null;",
          "if (a instanceof Dog dog) {",
          "    System.out.println(dog.speak());",
          "} else {",
          "    System.out.println(\"Not a dog\");",
          "}"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Ready.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Assign reference.",
            "refs": [
              [
                "a",
                "null"
              ]
            ],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 1,
            "note": "Test compatibility. Pattern does not match.",
            "refs": [
              [
                "a",
                "null"
              ]
            ],
            "objects": [],
            "out": "",
            "extra": "instanceof result: false"
          },
          {
            "line": 4,
            "note": "Execute the matching branch.",
            "refs": [
              [
                "a",
                "null"
              ]
            ],
            "objects": [],
            "out": "Not a dog",
            "extra": ""
          },
          {
            "line": 5,
            "note": "Leave the conditional; pattern variable is out of scope.",
            "refs": [
              [
                "a",
                "null"
              ]
            ],
            "objects": [],
            "out": "Not a dog",
            "extra": ""
          }
        ]
      }
    ]
  },
  {
    "id": "I07",
    "models": [
      {
        "code": [
          "Shape s = new Rectangle(3, 4);",
          "System.out.printf(Locale.ROOT, \"%.2f%n\", s.area());",
          "System.out.printf(Locale.ROOT, \"%.2f%n\", s.perimeter());"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Ready.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Instantiate concrete subtype; assign Shape reference.",
            "refs": [
              [
                "s",
                "S1"
              ]
            ],
            "objects": [
              {
                "id": "S1",
                "title": "Rectangle",
                "fields": {
                  "width": 3,
                  "height": 4
                }
              }
            ],
            "out": "",
            "extra": "Shape declares area() and perimeter()"
          },
          {
            "line": 1,
            "note": "Call Rectangle.area().",
            "refs": [
              [
                "s",
                "S1"
              ]
            ],
            "objects": [
              {
                "id": "S1",
                "title": "Rectangle",
                "fields": {
                  "width": 3,
                  "height": 4
                }
              }
            ],
            "out": "12.00",
            "extra": ""
          },
          {
            "line": 2,
            "note": "Call Rectangle.perimeter().",
            "refs": [
              [
                "s",
                "S1"
              ]
            ],
            "objects": [
              {
                "id": "S1",
                "title": "Rectangle",
                "fields": {
                  "width": 3,
                  "height": 4
                }
              }
            ],
            "out": "12.00\n14.00",
            "extra": ""
          }
        ]
      },
      {
        "code": [
          "Shape s = new Circle(2);",
          "System.out.printf(Locale.ROOT, \"%.2f%n\", s.area());",
          "System.out.printf(Locale.ROOT, \"%.2f%n\", s.perimeter());"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Ready.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Instantiate concrete subtype; assign Shape reference.",
            "refs": [
              [
                "s",
                "S1"
              ]
            ],
            "objects": [
              {
                "id": "S1",
                "title": "Circle",
                "fields": {
                  "radius": 2
                }
              }
            ],
            "out": "",
            "extra": "Shape declares area() and perimeter()"
          },
          {
            "line": 1,
            "note": "Call Circle.area().",
            "refs": [
              [
                "s",
                "S1"
              ]
            ],
            "objects": [
              {
                "id": "S1",
                "title": "Circle",
                "fields": {
                  "radius": 2
                }
              }
            ],
            "out": "12.57",
            "extra": ""
          },
          {
            "line": 2,
            "note": "Call Circle.perimeter().",
            "refs": [
              [
                "s",
                "S1"
              ]
            ],
            "objects": [
              {
                "id": "S1",
                "title": "Circle",
                "fields": {
                  "radius": 2
                }
              }
            ],
            "out": "12.57\n12.57",
            "extra": ""
          }
        ]
      },
      {
        "code": [
          "Shape s = new Triangle(3, 4, 5);",
          "System.out.printf(Locale.ROOT, \"%.2f%n\", s.area());",
          "System.out.printf(Locale.ROOT, \"%.2f%n\", s.perimeter());"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Ready.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Instantiate concrete subtype; assign Shape reference.",
            "refs": [
              [
                "s",
                "S1"
              ]
            ],
            "objects": [
              {
                "id": "S1",
                "title": "Triangle",
                "fields": {
                  "a": 3,
                  "b": 4,
                  "c": 5
                }
              }
            ],
            "out": "",
            "extra": "Shape declares area() and perimeter()"
          },
          {
            "line": 1,
            "note": "Call Triangle.area().",
            "refs": [
              [
                "s",
                "S1"
              ]
            ],
            "objects": [
              {
                "id": "S1",
                "title": "Triangle",
                "fields": {
                  "a": 3,
                  "b": 4,
                  "c": 5
                }
              }
            ],
            "out": "6.00",
            "extra": ""
          },
          {
            "line": 2,
            "note": "Call Triangle.perimeter().",
            "refs": [
              [
                "s",
                "S1"
              ]
            ],
            "objects": [
              {
                "id": "S1",
                "title": "Triangle",
                "fields": {
                  "a": 3,
                  "b": 4,
                  "c": 5
                }
              }
            ],
            "out": "6.00\n12.00",
            "extra": ""
          }
        ]
      }
    ]
  },
  {
    "id": "I08",
    "models": [
      {
        "code": [
          "class Student extends Person { /* ... */ }"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Examine the two responsibilities.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Student is a Person and can support the common getName contract.",
            "refs": [],
            "objects": [
              {
                "id": "T1",
                "title": "Student",
                "fields": {
                  "relationship": "is-a Person"
                }
              },
              {
                "id": "T2",
                "title": "Person",
                "fields": {
                  "contract": "getName()"
                }
              }
            ],
            "out": "",
            "extra": "Design choice: inheritance"
          }
        ]
      },
      {
        "code": [
          "class Library { List<Book> books; }"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Examine the two responsibilities.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "A Library has Books, not is a Book; use a collection field.",
            "refs": [],
            "objects": [
              {
                "id": "L1",
                "title": "Library",
                "fields": {
                  "books": "Book collection"
                }
              },
              {
                "id": "B1",
                "title": "Book",
                "fields": {
                  "role": "contained object"
                }
              }
            ],
            "out": "",
            "extra": "Design choice: composition"
          }
        ]
      },
      {
        "code": [
          "class Report { private final Printer printer; /* ... */ }"
        ],
        "steps": [
          {
            "line": -1,
            "note": "Examine the two responsibilities.",
            "refs": [],
            "objects": [],
            "out": "",
            "extra": ""
          },
          {
            "line": 0,
            "note": "Report has a Printer and delegates formatting.",
            "refs": [],
            "objects": [
              {
                "id": "R1",
                "title": "Report",
                "fields": {
                  "printer": "P1"
                }
              },
              {
                "id": "P1",
                "title": "Printer",
                "fields": {
                  "role": "formats text"
                }
              }
            ],
            "out": "",
            "extra": "Design choice: composition"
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
      const normalize = text => text.trim().toLowerCase().split(/\s*(?:,|\r?\n)\s*/);
      const actual = normalize(value);
      const wanted = normalize(expected);
      this.passed = actual.length === wanted.length && actual.every((entry, i) => this.key.shape
        ? /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(entry) && Number(entry) === Number(wanted[i])
        : entry === wanted[i]);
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
