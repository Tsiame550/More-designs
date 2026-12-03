export const java21Week08 = {
  "id": "java21-w08",
  "title": "Interfaces, Enums and Design Principles",
  "contentVersion": "1.0",
  "lessons": [
    {
      "id": "java21-w08-intro",
      "title": "Java 21 | Week 08 — Interfaces, Enums and Design Principles",
      "blocks": [
        {
          "id": "java21-w08-intro-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Serious Track · Volume II: Object-Oriented Programming · Student edition",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-intro-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Week 7 you learned to use a common superclass to represent related objects. This week we separate what an object promises to do from how it does it. We will use interfaces, restricted type families, named choices, composition and design patterns to build software that can change without forcing unrelated code to change. By the end you can design a small system, draw its class diagram, justify your design choices and implement them in Java 21.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-intro-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Prerequisites:** Weeks 1–7; especially constructors, encapsulation, arrays, methods, overriding, abstract classes and polymorphism. Plan 3 hours of lessons, 2 hours of lab, 2 hours of practice, 30 minutes for the weekly quiz and 1–2 hours of assignment work. Allow additional time for the mid-course examination. Examples are independent snippets unless labelled as part of a preceding example. Complete programs are supplied in examples/. Experiments are deterministic simulations, not a Java compiler.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-intro-b4",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "ChoicesDemo.java",
          "href": "/img/courses/java21/week08/examples/ChoicesDemo.java"
        },
        {
          "id": "java21-w08-intro-b5",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "ContractsDemo.java",
          "href": "/img/courses/java21/week08/examples/ContractsDemo.java"
        },
        {
          "id": "java21-w08-intro-b6",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "ObserverDemo.java",
          "href": "/img/courses/java21/week08/examples/ObserverDemo.java"
        },
        {
          "id": "java21-w08-intro-b7",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "StrategyDemo.java",
          "href": "/img/courses/java21/week08/examples/StrategyDemo.java"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Java 21 | Week 08 — Interfaces, Enums and Design Principles"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w08-l01-s01",
      "title": "Interfaces: promise before implementation",
      "blocks": [
        {
          "id": "java21-w08-l01-s01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a checkout that can accept a fictional voucher or classroom credit. Both must answer the same question: can this payment be accepted? The checkout should not have to know the private details of each method. A **contract** is a promise about what an operation accepts, returns and guarantees. An **interface** is a Java type that can declare a common set of operations without requiring the implementing classes to share a superclass. The keyword `implements` declares that a class fulfills an interface. A concrete class must implement its abstract methods (unless it inherits a suitable implementation).",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "interface Printable {\n    String print();\n}\ninterface Identified {\n    int id();\n}\nclass Ticket implements Printable, Identified {\n    public String print() { return \"Ticket\"; }\n    public int id() { return 42; }\n}\n// Inside main:\nTicket ticket = new Ticket();\nPrintable p = ticket;\nIdentified i = ticket;\nSystem.out.println(p.print());\nSystem.out.println(i.id());",
          "language": "Java"
        },
        {
          "id": "java21-w08-l01-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: Ticket, then 42 on the next line. Interface abstract methods are implicitly public and abstract; the implementations must be public. The two references point to the same object, but the declared type limits the accessible operations: `p.id()` does not compile because Printable does not declare id. Java permits a class to implement multiple interfaces, although it may extend only one class. An interface can extend more than one interface. You cannot directly instantiate an interface. A class can implement the same contract in a different way; clients can use the interface type rather than a concrete implementation. This is polymorphism without needing a common application superclass.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week08/i01.svg",
          "alt": "One object fulfills two interfaces.",
          "caption": "One object fulfills two interfaces.",
          "equivalent": "One object fulfills two interfaces."
        },
        {
          "id": "java21-w08-i01",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I01",
          "componentType": "week08-lab",
          "simulation": "i01",
          "evidence": true,
          "instructions": "Submit a prediction and step through the experiment.",
          "goal": "Explain the observed result.",
          "accessibilityText": "Read the code, object state and console.",
          "actions": [
            "check",
            "next",
            "prev",
            "reset"
          ],
          "acceptanceTests": [
            "Previous restores the prior state."
          ]
        },
        {
          "id": "java21-w08-c01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C01",
          "prompt": "Can `p.id()` compile when p is declared Printable? Explain why.",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "No",
            "declared interface lacks id"
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w08-i01",
        "java21-w08-c01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Interfaces: promise before implementation"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w08-l01-s02",
      "title": "Default and static methods",
      "blocks": [
        {
          "id": "java21-w08-l01-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Adding a new abstract operation to a widely implemented interface can break existing implementations. A **default method** supplies a body that implementing classes may inherit or override. A static interface method belongs to the interface itself; call it through the interface name. Interfaces cannot hold per-object instance fields; fields declared there are public static final constants. They can declare private helper methods with bodies (including private static helpers), to share implementation within the interface.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "interface Labeled {\n    default String label() { return \"General\"; }\n    static String category() { return \"Learning\"; }\n}\nclass Basic implements Labeled {}\nclass Special implements Labeled {\n    public String label() { return \"Special\"; }\n}\n// Inside main:\nSystem.out.println(new Basic().label());\nSystem.out.println(new Special().label());\nSystem.out.println(Labeled.category());",
          "language": "Java"
        },
        {
          "id": "java21-w08-l01-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: General, Special, Learning. A static method is not inherited as an instance method. If two unrelated interfaces supply conflicting defaults with the same signature, the class must resolve the conflict explicitly. For example, if Left and Right both define default label(), a class implementing both can define `public String label() { return Left.super.label(); }`. A suitable superclass instance method takes priority over a default; among related interfaces the more specific default generally wins. Do not use defaults to conceal complicated state management. Their purpose is to provide sensible shared behavior.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-i02",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I02",
          "componentType": "week08-lab",
          "simulation": "i02",
          "evidence": true,
          "instructions": "Submit a prediction and step through the experiment.",
          "goal": "Explain the observed result.",
          "accessibilityText": "Read the code, object state and console.",
          "actions": [
            "check",
            "next",
            "prev",
            "reset"
          ],
          "acceptanceTests": [
            "Previous restores the prior state."
          ]
        },
        {
          "id": "java21-w08-c02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C02",
          "prompt": "How should a client call the static category method on Labeled?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Matches the expected result."
          ],
          "evidence": true,
          "reviewRequired": false
        }
      ],
      "requiredActivityIds": [
        "java21-w08-i02",
        "java21-w08-c02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Default and static methods"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w08-l01-s03",
      "title": "Sealed classes and interfaces",
      "blocks": [
        {
          "id": "java21-w08-l01-s03-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sometimes you want a family of types to be deliberately closed to arbitrary additions. A **sealed type** restricts its direct subtypes to a known set. Use `sealed` and `permits`. A permitted direct subtype must declare itself `final` (no further subclasses), `sealed` (further controlled subtypes) or `non-sealed` (opens the branch again), unless it is implicitly final, such as a record. For a named module, direct permitted subtypes must be in the same module; in the unnamed module, they must be in the same package. In this course, place the declarations in one file or package.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "sealed interface Result permits Success, Failure {}\nrecord Success(int score) implements Result {}\nrecord Failure(String reason) implements Result {}\n// Inside a method:\nstatic String describe(Result r) {\n    return switch (r) {\n        case Success s -> \"Score: \" + s.score();\n        case Failure f -> \"Error: \" + f.reason();\n    };\n}",
          "language": "Java"
        },
        {
          "id": "java21-w08-l01-s03-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The compiler knows the two possible direct implementations, so this switch expression covers all non-null Result values. An unhandled null selector still throws NullPointerException; add `case null` if null is an allowed input. A new `class Pending implements Result` is rejected unless the permitted list is deliberately changed. A non-sealed branch permits further types beneath that branch; sealing does not automatically mean every descendant is known. Use a sealed type when the domain is genuinely closed, not merely because you want to prevent other developers from extending your code.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-i03",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I03",
          "componentType": "week08-lab",
          "simulation": "i03",
          "evidence": true,
          "instructions": "Submit a prediction and step through the experiment.",
          "goal": "Explain the observed result.",
          "accessibilityText": "Read the code, object state and console.",
          "actions": [
            "check",
            "next",
            "prev",
            "reset"
          ],
          "acceptanceTests": [
            "Previous restores the prior state."
          ]
        },
        {
          "id": "java21-w08-c03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C03",
          "prompt": "May an unlisted class directly implement Result? State the reason.",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "No",
            "permits restriction"
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w08-i03",
        "java21-w08-c03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Sealed classes and interfaces"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w08-l02-s01",
      "title": "Enums with fields and behavior",
      "blocks": [
        {
          "id": "java21-w08-l02-s01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A parking lot has a small fixed set of vehicle categories. Raw strings such as \"CAR\" and \"car\" may represent the same intention but are different values. An **enum** (enumeration) is a Java type containing a fixed set of named instances. Use it for categories that have a defined set of alternatives. Each enum constant is an object of that enum type. It can have fields, a constructor and methods. Enum constructors cannot be public or protected and are invoked only for the declared constants.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "enum VehicleKind {\n    CAR(20), MOTORCYCLE(10), VAN(30);\n    private final int hourlyUnits;\n    VehicleKind(int hourlyUnits) {\n        this.hourlyUnits = hourlyUnits;\n    }\n    int hourlyUnits() { return hourlyUnits; }\n}\n// Inside main:\nVehicleKind kind = VehicleKind.VAN;\nSystem.out.println(kind.hourlyUnits() * 2);\nString zone = switch (kind) {\n    case CAR, VAN -> \"Large\";\n    case MOTORCYCLE -> \"Small\";\n};\nSystem.out.println(zone);",
          "language": "Java"
        },
        {
          "id": "java21-w08-l02-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: 60, then Large. Values here are fictional classroom units, not real pricing. `VehicleKind.values()` returns an array of all constants in declaration order. `VehicleKind.valueOf(\"CAR\")` returns CAR; unknown names throw IllegalArgumentException. Match external text deliberately, and do not rely on the declaration order (ordinal) as a persistent database identifier. `==` works for enum constants because each constant has a unique instance. A switch expression over every enum constant can omit default. If a new category is added, update the switch deliberately.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week08/i04.svg",
          "alt": "Enum constants carry their own rate.",
          "caption": "Enum constants carry their own rate.",
          "equivalent": "Enum constants carry their own rate."
        },
        {
          "id": "java21-w08-i04",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I04",
          "componentType": "week08-lab",
          "simulation": "i04",
          "evidence": true,
          "instructions": "Submit a prediction and step through the experiment.",
          "goal": "Explain the observed result.",
          "accessibilityText": "Read the code, object state and console.",
          "actions": [
            "check",
            "next",
            "prev",
            "reset"
          ],
          "acceptanceTests": [
            "Previous restores the prior state."
          ]
        },
        {
          "id": "java21-w08-c04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C04",
          "prompt": "What charge is calculated for MOTORCYCLE for three hours using these rates?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Matches the expected result."
          ],
          "evidence": true,
          "reviewRequired": false
        }
      ],
      "requiredActivityIds": [
        "java21-w08-i04",
        "java21-w08-c04"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Enums with fields and behavior"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w08-l02-s02",
      "title": "Composition over inheritance",
      "blocks": [
        {
          "id": "java21-w08-l02-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An object can hold a reference to another object and ask it to do work. This is **composition** in the broad programming sense: combining objects to obtain behavior, rather than inheriting that behavior. **Delegation** is forwarding a responsibility to another object. A Report has a formatter; a Report is not a formatter. A formatter can be replaced without changing the Report class if both implement the same contract.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "interface Formatter { String format(String text); }\nclass Brackets implements Formatter {\n    public String format(String text) { return \"[\" + text + \"]\"; }\n}\nclass Plain implements Formatter {\n    public String format(String text) { return text; }\n}\nclass Report {\n    private final Formatter formatter;\n    Report(Formatter formatter) {\n        this.formatter = java.util.Objects.requireNonNull(formatter);\n    }\n    String render(String title) { return formatter.format(title); }\n}\n// In main:\nReport report = new Report(new Brackets());\nSystem.out.println(report.render(\"Java\"));",
          "language": "Java"
        },
        {
          "id": "java21-w08-l02-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: [Java]. `requireNonNull` rejects a null reference immediately; this protects the contract. The Report constructor receives its collaborator rather than choosing the class itself. Providing a needed object from outside is called dependency injection; here it is ordinary constructor code, no framework required. Composition is not a rule against inheritance: if a Student really can be used wherever a Person is expected, inheritance may be appropriate. Prefer composition when the relationship is has-a, when behavior must vary independently, or when inheritance would expose inappropriate operations. In formal UML, composition has a stricter ownership meaning than this broad programming use; we distinguish that later.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-i05",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I05",
          "componentType": "week08-lab",
          "simulation": "i05",
          "evidence": true,
          "instructions": "Submit a prediction and step through the experiment.",
          "goal": "Explain the observed result.",
          "accessibilityText": "Read the code, object state and console.",
          "actions": [
            "check",
            "next",
            "prev",
            "reset"
          ],
          "acceptanceTests": [
            "Previous restores the prior state."
          ]
        },
        {
          "id": "java21-w08-c05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C05",
          "prompt": "Is Report-to-Formatter an is-a or has-a relationship? Which object performs formatting?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "has-a",
            "formatter performs formatting"
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w08-i05",
        "java21-w08-c05"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Composition over inheritance"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w08-l02-s03",
      "title": "Nested, inner, local and anonymous classes",
      "blocks": [
        {
          "id": "java21-w08-l02-s03-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **nested class** is a class declared within another class. A static nested class does not require an enclosing object. A non-static member class is an **inner class** and has an enclosing instance whose members it may access. A **local class** is a named class declared inside a block, such as a method body; its name is available only within its scope. An **anonymous class** is a class with no declared name, created in an expression that extends a class or implements an interface. It is useful for a small, one-off implementation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Outer {\n    private int number = 7;\n    static class Helper { int twice(int n) { return n * 2; } }\n    class Inner { int read() { return number; } }\n    int localExample() {\n        int base = 3;\n        class Local { int value() { return base + 1; } }\n        return new Local().value();\n    }\n    Printable anonymousExample() {\n        return new Printable() {\n            public String print() { return \"One-off\"; }\n        };\n    }\n}\n// With the Printable interface from lesson 8.1, in main:\nOuter o = new Outer();\nSystem.out.println(new Outer.Helper().twice(4));\nSystem.out.println(o.new Inner().read());\nSystem.out.println(o.localExample());\nSystem.out.println(o.anonymousExample().print());",
          "language": "Java"
        },
        {
          "id": "java21-w08-l02-s03-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: 8, 7, 4, One-off. The static Helper is constructed with the outer class name; Inner is constructed using an outer object. Local and anonymous classes can capture local variables only if final or effectively final (assigned once and never reassigned). That restriction applies to local variables, not to mutable fields of referenced objects. Avoid nesting many levels: a top-level class is often clearer. In Week 11 we will learn lambdas, a concise alternative for some one-method interface implementations.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-i06",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I06",
          "componentType": "week08-lab",
          "simulation": "i06",
          "evidence": true,
          "instructions": "Submit a prediction and step through the experiment.",
          "goal": "Explain the observed result.",
          "accessibilityText": "Read the code, object state and console.",
          "actions": [
            "check",
            "next",
            "prev",
            "reset"
          ],
          "acceptanceTests": [
            "Previous restores the prior state."
          ]
        },
        {
          "id": "java21-w08-c06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C06",
          "prompt": "Which of Outer.Helper and Outer.Inner requires an enclosing Outer object?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Matches the expected result."
          ],
          "evidence": true,
          "reviewRequired": false
        }
      ],
      "requiredActivityIds": [
        "java21-w08-i06",
        "java21-w08-c06"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Nested, inner, local and anonymous classes"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w08-l03-s01",
      "title": "SOLID, DRY and KISS",
      "blocks": [
        {
          "id": "java21-w08-l03-s01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **design principle** is a guideline for deciding how to organize responsibilities. SOLID is an acronym for five related principles, not a checklist that guarantees good code. Use them when they solve an actual change or testing problem.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- **Single Responsibility (SRP):** a module should have one reason to change, meaning a coherent responsibility to its stakeholders. A parking fee calculator should calculate fees; a separate receipt formatter can control presentation. Merely counting methods does not measure responsibility.\n- **Open/Closed (OCP):** design stable code so that likely variations can be added without repeatedly editing that stable code. A checkout accepting a PaymentStrategy can support another implementation without rewriting checkout logic. Existing code may still need to change when requirements change.\n- **Liskov Substitution (LSP):** an implementation of a type should honor the type's behavioral promises. If the contract says a valid payment returns an acceptance result, a subtype must not unexpectedly reject every valid request by throwing an unsupported-operation error. Inheritance alone does not guarantee substitutability.\n- **Interface Segregation (ISP):** clients should not depend on operations they do not need. Separate Printable from Identified if some classes need only one operation. Avoid forcing unrelated types to implement meaningless methods.\n- **Dependency Inversion (DIP):** high-level rules and low-level details should depend on suitable abstractions, not on each other's concrete classes. Report depends on Formatter, and concrete formatters implement that abstraction. Constructor injection is one technique, not the definition of the principle.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**DRY (Don't Repeat Yourself)** means represent important knowledge or rules once rather than maintain independent copies. For example, keep the fee formula in one method instead of duplicating it across menu options. Similar-looking code that expresses different business rules may not be duplication. **KISS (Keep It Simple)** means choose the simplest design that meets the requirements. Avoid inventing a hierarchy of five interfaces for a single stable calculation. A good refactoring changes structure while preserving observable behavior; tests help verify that behavior. Start with a simple design, identify a real source of change, and apply a principle to that source.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-c07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C07",
          "prompt": "Which SOLID principle is most directly illustrated by separating printing from identification into two interfaces? Explain the problem it solves.",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "ISP",
            "avoid unused operations"
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w08-c07"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "SOLID, DRY and KISS"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w08-l03-s02",
      "title": "UML class diagrams",
      "blocks": [
        {
          "id": "java21-w08-l03-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**UML (Unified Modeling Language)** is a standard visual notation for describing software designs. A class diagram shows types, their fields, methods and relationships. A rectangle may have three compartments: name, attributes and operations. A plus sign means public, minus means private, hash means protected, tilde means package access. `-rate: int` means a private integer field; `+fee(hours: int): int` describes a public operation returning int. UML is not Java syntax. Interfaces can be marked «interface».",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A solid line with a hollow triangle toward a superclass means generalization (inheritance). A dashed line with a hollow triangle toward an interface means realization (implementation). A plain association line expresses a connection between instances; an arrow may show navigation direction. A filled diamond at the whole end expresses strong ownership (composition); a hollow diamond denotes shared aggregation, whose exact semantics depend on the model. Do not label every field with a filled diamond: a shared or independently owned collaborator is usually an association. **Multiplicity** states how many instances may be linked: `1`, `0..1`, `0..*`, or `1..*`. For example, a ParkingLot owns several slots in our simplified design; a slot holds zero or one vehicle. Vehicles can exist independently of slots, so that latter link is an association, not strong ownership.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-b3",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week08/uml.svg",
          "alt": "Parking lot class diagram with multiplicities and interface realization.",
          "caption": "Parking lot class diagram with multiplicities and interface realization.",
          "equivalent": "Parking lot class diagram with multiplicities and interface realization."
        },
        {
          "id": "java21-w08-c08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C08",
          "prompt": "In UML, what does 0..1 beside Vehicle mean on the association from a Slot?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "zero",
            "one vehicle"
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w08-c08"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "UML class diagrams"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w08-l04-s01",
      "title": "Strategy and Factory",
      "blocks": [
        {
          "id": "java21-w08-l04-s01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **design pattern** is a named, reusable approach to a recurring design problem, not a library you must install. A **Strategy** encapsulates a replaceable behavior behind an interface. The client delegates to the selected strategy. This is the basis of our payment lab; all payments are simulated, with no real credentials, network or money.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "interface PaymentStrategy { boolean pay(int units); }\nclass Voucher implements PaymentStrategy {\n    public boolean pay(int units) { return units > 0 && units <= 50; }\n}\nclass ClassroomCredit implements PaymentStrategy {\n    public boolean pay(int units) { return units > 0 && units <= 100; }\n}\nclass Checkout {\n    boolean checkout(PaymentStrategy strategy, int units) {\n        return java.util.Objects.requireNonNull(strategy).pay(units);\n    }\n}\n// In main:\nCheckout c = new Checkout();\nSystem.out.println(c.checkout(new Voucher(), 60));\nSystem.out.println(c.checkout(new ClassroomCredit(), 60));",
          "language": "Java"
        },
        {
          "id": "java21-w08-l04-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: false, true. The checkout knows the contract, not the limits of each strategy. Test the same client with both strategies and with zero, negative and boundary amounts. The examples are stateless simulations of acceptance, not real payment processing.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **factory** centralizes creation of objects. The simple factory below translates a named choice into a strategy. This is a common construction idiom; it is distinct from the formal Factory Method pattern, where subclasses override a creation operation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "enum PaymentKind { VOUCHER, CREDIT }\nclass PaymentFactory {\n    static PaymentStrategy create(PaymentKind kind) {\n        return switch (kind) {\n            case VOUCHER -> new Voucher();\n            case CREDIT -> new ClassroomCredit();\n        };\n    }\n}",
          "language": "Java"
        },
        {
          "id": "java21-w08-l04-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A caller can now choose `PaymentFactory.create(PaymentKind.CREDIT)` and pass the returned interface reference to checkout. The factory owns the mapping; the client owns the use of the result. A new choice requires updating the simple factory; it does not magically eliminate all edits. When the creation is trivial and no client needs to choose among types, a direct constructor is often simpler.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-b7",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week08/i07.svg",
          "alt": "Strategy and factory delegation.",
          "caption": "Strategy and factory delegation.",
          "equivalent": "Strategy and factory delegation."
        },
        {
          "id": "java21-w08-i07",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I07",
          "componentType": "week08-lab",
          "simulation": "i07",
          "evidence": true,
          "instructions": "Submit a prediction and step through the experiment.",
          "goal": "Explain the observed result.",
          "accessibilityText": "Read the code, object state and console.",
          "actions": [
            "check",
            "next",
            "prev",
            "reset"
          ],
          "acceptanceTests": [
            "Previous restores the prior state."
          ]
        },
        {
          "id": "java21-w08-c09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C09",
          "prompt": "For 60 fictional units, why does Voucher return false while ClassroomCredit returns true, although Checkout calls the same method?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "both limits",
            "delegation"
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w08-i07",
        "java21-w08-c09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Strategy and Factory"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w08-l04-s02",
      "title": "Singleton and Observer",
      "blocks": [
        {
          "id": "java21-w08-l04-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **Singleton** is a design that provides one instance within its intended scope and a way to obtain it. An enum with one constant is a simple Java implementation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "enum Configuration {\n    INSTANCE;\n    String theme() { return \"light\"; }\n}\n// In main:\nSystem.out.println(Configuration.INSTANCE == Configuration.INSTANCE);",
          "language": "Java"
        },
        {
          "id": "java21-w08-l04-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: true. This represents one enum constant per defining class loader (a mechanism that loads classes); it is not a guarantee of one object across different JVMs or servers. Shared mutable singleton state can make tests interfere with one another and create concurrency problems. Prefer ordinary objects passed to clients when you do not need a single shared instance.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **Observer** is an object that subscribes to notifications from another object (the subject). The subject stores observers behind a common interface and calls them when an event occurs. This decouples a change from the different reactions to it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "interface Listener { void changed(String message); }\nclass NoticeBoard {\n    private final java.util.ArrayList<Listener> listeners = new java.util.ArrayList<>();\n    void subscribe(Listener l) { listeners.add(java.util.Objects.requireNonNull(l)); }\n    void unsubscribe(Listener l) { listeners.remove(l); }\n    void publish(String message) {\n        for (Listener l : new java.util.ArrayList<>(listeners)) {\n            l.changed(message);\n        }\n    }\n}",
          "language": "Java"
        },
        {
          "id": "java21-w08-l04-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For the experiment, create two anonymous Listener implementations named a and b: their changed methods print \"A: \" or \"B: \" followed by the message. See ObserverDemo.java for the complete program. The copied list makes this simple synchronous example tolerate a listener subscribing or unsubscribing during notification; those changes affect future publications. Each registration receives one callback; decide whether duplicates should be disallowed in a real design. If a listener throws an exception, this example stops notifying subsequent listeners; production code needs an explicit failure policy. This is not a thread-safe event system. Week 12 will address concurrency. Use explicit subscribe/unsubscribe to control who receives future events. A direct method call is simpler when only one fixed client needs notification.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-i08",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I08",
          "componentType": "week08-lab",
          "simulation": "i08",
          "evidence": true,
          "instructions": "Submit a prediction and step through the experiment.",
          "goal": "Explain the observed result.",
          "accessibilityText": "Read the code, object state and console.",
          "actions": [
            "check",
            "next",
            "prev",
            "reset"
          ],
          "acceptanceTests": [
            "Previous restores the prior state."
          ]
        },
        {
          "id": "java21-w08-c10",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C10",
          "prompt": "After a listener unsubscribes, should it receive the next publication if no duplicate registration remains? Why?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "no",
            "removed registration"
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w08-i08",
        "java21-w08-c10"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Singleton and Observer"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w08-lab",
      "title": "Guided laboratory — Strategy payment system (LAB01)",
      "blocks": [
        {
          "id": "java21-w08-lab-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Build a console-only simulation. No real payment details or external services. Create PaymentStrategy with boolean pay(int units), Voucher (1–50 inclusive), ClassroomCredit (1–100 inclusive), PaymentKind and PaymentFactory, and Checkout with checkout(PaymentStrategy, int). Use the code in lesson 8.4 as a starting point; create a separate main to exercise both strategies. Step 1: implement each strategy; test 0 and its maximum. Step 2: add the factory switch and verify it creates the chosen class. Step 3: delegate through Checkout without branching on the concrete type. Step 4: run the following cases: voucher 50 true, voucher 51 false, credit 100 true, credit 101 false, both zero and negative false. Step 5: explain where a third strategy would be added and which existing code would remain unchanged. Submit the Java files and a short explanation. Marking: behavior 50%, interface and delegation 25%, boundary tests 15%, clarity 10%.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-lab01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Implement and test the Strategy payment laboratory.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "behavior 50%",
            "interface and delegation 25%",
            "boundary tests 15%",
            "clarity 10%"
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "PaymentLab.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit the source and your test evidence for instructor review."
        }
      ],
      "requiredActivityIds": [
        "java21-w08-lab01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Guided laboratory — Strategy payment system (LAB01)"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w08-assignment",
      "title": "Weekly assignment — Parking lot system (A01)",
      "blocks": [
        {
          "id": "java21-w08-assignment-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Draw a UML diagram first, then implement your design. Use only Weeks 1–8. Model VehicleKind (CAR 20, MOTORCYCLE 10, VAN 30 fictional units per hour), Vehicle with unique nonblank identifier and kind, Slot with id and at most one Vehicle, and ParkingLot with a fixed number of slots. Include a FeePolicy interface with `int fee(VehicleKind kind, int hours)` and StandardFee implementing it; accept hours 1–24. ParkingLot receives a FeePolicy in its constructor. Use an array or ArrayList. A vehicle may occupy at most one slot; reject duplicate identifiers and full capacity without changing state. `park(Vehicle)` returns boolean; `leave(String id, int hours)` returns fee or -1 for not found/invalid hours; on failure leave state unchanged. `available()` returns free spaces. Null/blank identifiers and null kind are invalid; reject them at construction. Use a fictional identifier, never actual plate numbers. No database or GUI required. Diagram must show fields, methods, multiplicities and interface realization. Describe the broad has-a relationships and distinguish association from strong ownership.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example for capacity 2: park CAR A → true; park MOTORCYCLE B → true; park VAN C → false; available → 0; leave A after 2 hours → 40; available → 1; leave A again → -1. Test duplicates, empty lot, full lot, invalid hours and all enum rates. Submission: UML diagram, runnable source, sample output, tests and README. Rubric: functional behavior 40%, abstraction and encapsulation 25%, UML correctness 20%, tests and clarity 15%. Use case-sensitive identifiers after trimming whitespace; reject duplicates within this normalized set. The reference implementation is private until reviewed; equivalent designs are acceptable if they meet the stated behavior.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-a01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Design UML and implement ParkingLot system as specified.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "functional behavior 40%",
            "abstraction and encapsulation 25%",
            "UML 20%",
            "tests and clarity 15%"
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "ParkingAssignment.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit the source and your test evidence for instructor review."
        }
      ],
      "requiredActivityIds": [
        "java21-w08-a01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Weekly assignment — Parking lot system (A01)"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w08-review",
      "title": "Review and assessment",
      "blocks": [
        {
          "id": "java21-w08-review-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Complete the nine practice tasks, ten-question quiz, teach-back and mid-course examination supplied in questions.json. Every submitted answer receives a correct result or rubric-based feedback. For the graded quiz and exam, answers are revealed only after the whole assessment is submitted. The mid-course exam is worth 10% of the course grade as specified in the syllabus. The weekly mastery target remains 80%; the overall course passing grade remains 70% with capstone submission. Revisit failed concepts and try again using the existing platform rules.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-t01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Teach-back",
          "prompt": "Explain how a checkout can use a new payment strategy without knowing its concrete class, and contrast that with a factory's responsibility. Include one reason not to introduce an unnecessary pattern.",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "interface dispatch",
            "factory creation",
            "simplicity"
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w08-t01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Review and assessment"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w08-practice",
      "title": "Practice set",
      "blocks": [
        {
          "id": "java21-w08-p01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P01",
          "prompt": "Write a concrete class Label implementing Printable whose print() returns \"Label\".",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "public print",
            "returns Label"
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Practice.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit the source and your test evidence for instructor review."
        },
        {
          "id": "java21-w08-p02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P02",
          "prompt": "Declare an interface Sized with int size() and a default boolean empty() returning whether size is zero.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "abstract size",
            "default empty"
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Practice.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit the source and your test evidence for instructor review."
        },
        {
          "id": "java21-w08-p03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P03",
          "prompt": "Declare sealed interface Signal with permitted records On and Off, both with no components.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "sealed permits",
            "two records"
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Practice.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit the source and your test evidence for instructor review."
        },
        {
          "id": "java21-w08-p04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P04",
          "prompt": "Write a method returning VehicleKind hourly charge for hours 1–24; return -1 outside this range or for null.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "null and hours",
            "correct product"
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Practice.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit the source and your test evidence for instructor review."
        },
        {
          "id": "java21-w08-p05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P05",
          "prompt": "Implement Uppercase Formatter using Locale.ROOT.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "implements",
            "public",
            "locale"
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Practice.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit the source and your test evidence for instructor review."
        },
        {
          "id": "java21-w08-p06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P06",
          "prompt": "Write a static nested class Counter with method twice(int n) returning n*2; instantiate it inside main of an enclosing class.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "static nested",
            "instantiation"
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Practice.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit the source and your test evidence for instructor review."
        },
        {
          "id": "java21-w08-p07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P07",
          "prompt": "Identify and refactor two copies of the same fee formula in menu and receipt methods; describe principle.",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "DRY",
            "shared method"
          ],
          "evidence": true,
          "reviewRequired": true
        },
        {
          "id": "java21-w08-p08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P08",
          "prompt": "Implement a factory method that returns a new Brackets or Plain formatter based on a boolean.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "correct branches",
            "return type"
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Practice.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit the source and your test evidence for instructor review."
        },
        {
          "id": "java21-w08-p09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P09",
          "prompt": "Create a Listener anonymous class that prints the message with prefix \"Notice: \".",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "anonymous",
            "public callback",
            "prefix"
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Practice.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit the source and your test evidence for instructor review."
        }
      ],
      "requiredActivityIds": [
        "java21-w08-p01",
        "java21-w08-p02",
        "java21-w08-p03",
        "java21-w08-p04",
        "java21-w08-p05",
        "java21-w08-p06",
        "java21-w08-p07",
        "java21-w08-p08",
        "java21-w08-p09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Practice set"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w08-quiz",
      "title": "Weekly quiz",
      "blocks": [
        {
          "id": "java21-w08-weekly-quiz",
          "type": "checkpoint",
          "contentVersion": "1.0",
          "title": "Weekly quiz",
          "grading": "server",
          "threshold": 0.8,
          "questions": [
            {
              "id": "q01",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which keyword makes a class fulfill an interface?",
              "options": [
                {
                  "id": "a",
                  "text": "extends"
                },
                {
                  "id": "b",
                  "text": "implements"
                },
                {
                  "id": "c",
                  "text": "permits"
                },
                {
                  "id": "d",
                  "text": "new"
                }
              ]
            },
            {
              "id": "q02",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Interface abstract methods are implicitly what?",
              "options": [
                {
                  "id": "a",
                  "text": "private final"
                },
                {
                  "id": "b",
                  "text": "static"
                },
                {
                  "id": "c",
                  "text": "public abstract"
                },
                {
                  "id": "d",
                  "text": "protected"
                }
              ]
            },
            {
              "id": "q03",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What resolves conflicting unrelated default methods?",
              "options": [
                {
                  "id": "a",
                  "text": "Ignore one"
                },
                {
                  "id": "b",
                  "text": "Override in class"
                },
                {
                  "id": "c",
                  "text": "Add final to interface"
                },
                {
                  "id": "d",
                  "text": "Use private constructor"
                }
              ]
            },
            {
              "id": "q04",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which can be a permitted direct subtype of a sealed interface?",
              "options": [
                {
                  "id": "a",
                  "text": "Any unlisted class"
                },
                {
                  "id": "b",
                  "text": "Only enum"
                },
                {
                  "id": "c",
                  "text": "A listed final class"
                },
                {
                  "id": "d",
                  "text": "Only abstract class"
                }
              ]
            },
            {
              "id": "q05",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What is VehicleKind.VAN.hourlyUnits()*2?",
              "options": [
                {
                  "id": "a",
                  "text": "20"
                },
                {
                  "id": "b",
                  "text": "30"
                },
                {
                  "id": "c",
                  "text": "40"
                },
                {
                  "id": "d",
                  "text": "60"
                }
              ]
            },
            {
              "id": "q06",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which requires an enclosing instance?",
              "options": [
                {
                  "id": "a",
                  "text": "Static nested class"
                },
                {
                  "id": "b",
                  "text": "Non-static member inner class"
                },
                {
                  "id": "c",
                  "text": "Top-level class"
                },
                {
                  "id": "d",
                  "text": "Enum constant"
                }
              ]
            },
            {
              "id": "q07",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Report depending on Formatter abstraction illustrates which principle?",
              "options": [
                {
                  "id": "a",
                  "text": "DIP"
                },
                {
                  "id": "b",
                  "text": "DRY only"
                },
                {
                  "id": "c",
                  "text": "KISS only"
                },
                {
                  "id": "d",
                  "text": "None"
                }
              ]
            },
            {
              "id": "q08",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "A dashed line with hollow triangle to an interface represents?",
              "options": [
                {
                  "id": "a",
                  "text": "Composition"
                },
                {
                  "id": "b",
                  "text": "Realization"
                },
                {
                  "id": "c",
                  "text": "Multiplicity"
                },
                {
                  "id": "d",
                  "text": "Aggregation"
                }
              ]
            },
            {
              "id": "q09",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which pattern selects replaceable behavior behind a common contract?",
              "options": [
                {
                  "id": "a",
                  "text": "Singleton"
                },
                {
                  "id": "b",
                  "text": "Observer"
                },
                {
                  "id": "c",
                  "text": "Strategy"
                },
                {
                  "id": "d",
                  "text": "Factory only"
                }
              ]
            },
            {
              "id": "q10",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What does unsubscribe do in NoticeBoard?",
              "options": [
                {
                  "id": "a",
                  "text": "Deletes class"
                },
                {
                  "id": "b",
                  "text": "Removes one registration"
                },
                {
                  "id": "c",
                  "text": "Disables JVM"
                },
                {
                  "id": "d",
                  "text": "Notifies every listener"
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w08-weekly-quiz"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Weekly quiz"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w08-exam",
      "title": "Mid-course examination — 30 questions",
      "blocks": [
        {
          "id": "java21-w08-exam-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Proposed duration: 90 minutes. 30 one-point items; submit the entire exam before viewing results. Covers Weeks 1–8. This exam contributes 10% to the overall course grade.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-exam-assessment",
          "type": "checkpoint",
          "contentVersion": "1.0",
          "title": "Timed examination",
          "grading": "server",
          "componentType": "timed-exam"
        }
      ],
      "requiredActivityIds": [
        "java21-w08-exam-assessment"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Mid-course examination — 30 questions"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    }
  ],
  "groups": [
    {
      "id": "java21-w08-group-1",
      "title": "Week introduction",
      "screenIds": [
        "java21-w08-intro"
      ]
    },
    {
      "id": "java21-w08-group-2",
      "title": "Lesson 8.1 — Contracts and controlled type families",
      "screenIds": [
        "java21-w08-l01-s01",
        "java21-w08-l01-s02",
        "java21-w08-l01-s03"
      ]
    },
    {
      "id": "java21-w08-group-3",
      "title": "Lesson 8.2 — Representing choices and relationships",
      "screenIds": [
        "java21-w08-l02-s01",
        "java21-w08-l02-s02",
        "java21-w08-l02-s03"
      ]
    },
    {
      "id": "java21-w08-group-4",
      "title": "Lesson 8.3 — Design that survives change",
      "screenIds": [
        "java21-w08-l03-s01",
        "java21-w08-l03-s02"
      ]
    },
    {
      "id": "java21-w08-group-5",
      "title": "Lesson 8.4 — Reusable solutions to recurring design problems",
      "screenIds": [
        "java21-w08-l04-s01",
        "java21-w08-l04-s02"
      ]
    },
    {
      "id": "java21-w08-group-6",
      "title": "Guided laboratory — Strategy payment system (LAB01)",
      "screenIds": [
        "java21-w08-lab"
      ]
    },
    {
      "id": "java21-w08-group-7",
      "title": "Weekly assignment — Parking lot system (A01)",
      "screenIds": [
        "java21-w08-assignment"
      ]
    },
    {
      "id": "java21-w08-group-8",
      "title": "Review and assessment",
      "screenIds": [
        "java21-w08-review"
      ]
    },
    {
      "id": "java21-w08-group-9",
      "title": "Practice set",
      "screenIds": [
        "java21-w08-practice"
      ]
    },
    {
      "id": "java21-w08-group-10",
      "title": "Weekly quiz",
      "screenIds": [
        "java21-w08-quiz"
      ]
    },
    {
      "id": "java21-w08-group-11",
      "title": "Mid-course examination — 30 questions",
      "screenIds": [
        "java21-w08-exam"
      ]
    }
  ]
};
