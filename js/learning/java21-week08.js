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
          "id": "java21-w08-intro-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "MORE Education · Volume II: Object-Oriented Programming · Clarity-First Edition",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-intro-clarity-2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Welcome to Week 08",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-intro-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Last week we learned to build related classes and call different versions of a method. This week we ask a new question: how can different classes agree to provide the same operation, even when they do not share a special parent class?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-intro-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We will also learn how to give Java a fixed list of choices, draw a design before writing code and organize programs so that small changes do not break unrelated parts.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-intro-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "By the end of the week, you should be able to explain your design choices, draw a class diagram and build a small parking lot program using Java 21.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-intro-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Before you begin:** Review Weeks 1–7, especially constructors, encapsulation, arrays, methods, overriding, abstract classes and polymorphism. Plan 3 hours for lessons, 2 for the lab, 2 for practice, 30 minutes for the quiz and 1–2 hours for the assignment. Give yourself additional time for the mid-course examination. Take longer when you need to.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-intro-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**How to use the examples:** Code snippets are separate examples unless we say they continue an earlier one. Lines marked Inside main belong inside the main method of a class. Complete runnable programs are in `examples/`. The interactive experiments show a model of Java's behavior; they are not a live Java compiler.",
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
      "countsTowardMastery": false,
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w08-l01-s01",
      "title": "Interfaces: promise before implementation",
      "blocks": [
        {
          "id": "java21-w08-l01-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why should two different objects follow the same rules?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a school event. Each visitor receives a ticket. We need to print the ticket and read its number. Later we might want to print a receipt or a student card too.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A ticket, receipt and student card are different things. But each can provide a way to print information. We do not need to make all of them subclasses of Ticket just to share that ability.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "First, agree on what the operation should do. For example, a printing operation takes no arguments and returns text. A promise about what an operation accepts, returns and guarantees is called a **contract**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **interface** is a Java type that can describe a set of operations that different classes agree to provide. It lets us separate what an operation must do from how a class does it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Start with two small interfaces",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Study the following example. The first interface describes printing. The second describes reading an ID (an identifier, or value used to identify something).",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-8",
          "type": "code",
          "contentVersion": "1.0",
          "text": "interface Printable {\n    String print();\n}\ninterface Identified {\n    int id();\n}\nclass Ticket implements Printable, Identified {\n    public String print() { return \"Ticket\"; }\n    public int id() { return 42; }\n}\n// Inside main:\nTicket ticket = new Ticket();\nPrintable p = ticket;\nIdentified i = ticket;\nSystem.out.println(p.print());\nSystem.out.println(i.id());",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w08-l01-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Look at `String print();`. It gives Java the method's name, return type and parameter list. There are no instructions inside braces. A method declared without an implementation like this is an **abstract method**. The semicolon ends its declaration.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java treats these interface methods as `public abstract` even though those words are not written. A class that provides an implementation must make it public.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The word `implements` means the class agrees to follow the interface. Ticket agrees to follow both contracts. Its print method returns the text `Ticket`, while its id method returns the number 42. A concrete class (a class we can create objects from) must provide all the required abstract methods, unless it already inherits suitable implementations.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "One object, two ways to refer to it",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In `main`, the first instruction creates one Ticket object. The next two instructions copy its reference into `p` and `i`. Remember from Week 6: copying a reference does not create a second object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The expected output is:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-15",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Ticket\n42",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w08-l01-s01-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Why does `p.print()` work? Java sees that `p` is declared as Printable, which promises a print method. The actual Ticket object provides the instructions that run.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Why does `p.id()` fail to compile? Although the object is a Ticket, the declared type of `p` is Printable. Printable does not declare `id()`. The compiler checks which operations are allowed using the declared type. If the call is allowed, Java then uses the actual object to choose the overriding instance method, as we learned in Week 7.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-18",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week08-clarity/i01.svg",
          "fallbackSrc": "/img/courses/java21/week08-clarity/i01.png",
          "alt": "One object fulfills two interfaces.",
          "caption": "One object fulfills two interfaces.",
          "equivalent": "One object fulfills two interfaces.",
          "showEquivalent": false
        },
        {
          "id": "java21-w08-l01-s01-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The diagram shows that Ticket implements both interfaces. In our example, p and i refer to the same Ticket object, but their declared types offer different sets of allowed operations.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-20",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose each interface and predict the result. Try the call that the interface does not allow. Notice whether Java would reject it before running the program or display a result after running it.",
          "format": "lesson-markdown"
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
          "id": "java21-w08-l01-s01-clarity-23",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Go a little deeper",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-24",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A class can extend only one direct superclass, but it can implement several interfaces. An interface can also extend more than one interface. You cannot create an object using `new Printable()` by itself. You need a class that provides the promised behavior (later in this week you will see a short way to write a one-off class).",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Different classes can follow the same contract and provide different instructions. This gives us polymorphism without needing a common application superclass. The word **implementation** means the actual instructions that carry out a promised operation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s01-clarity-26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A part of the program that uses an interface is often called a **client** of that interface. Here the client is code, not necessarily a person or an internet application.",
          "format": "lesson-markdown"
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
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w08-l01-s02",
      "title": "Default and static methods",
      "blocks": [
        {
          "id": "java21-w08-l01-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if many classes need the same starting behavior?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine we have ten classes that all need a label. Most should return the word General. One special class needs to return Special.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We could require every class to write its own label method. But adding a new abstract method to an interface that many classes already implement may cause those classes to stop compiling until they provide the new method.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java gives us another option. A **default method** is an interface method that already has instructions. A class may use those instructions or replace them with its own version.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **static interface method** is different. Like the static members we studied in Week 6, it belongs to the type itself. We call it using the interface name, not an object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "See both kinds of method",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "interface Labeled {\n    default String label() { return \"General\"; }\n    static String category() { return \"Learning\"; }\n}\nclass Basic implements Labeled {}\nclass Special implements Labeled {\n    public String label() { return \"Special\"; }\n}\n// Inside main:\nSystem.out.println(new Basic().label());\nSystem.out.println(new Special().label());\nSystem.out.println(Labeled.category());",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w08-l01-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The word `default` comes before `String label()`. The braces contain the instructions that return General.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Basic does not write a label method. It uses the default one. Special writes a public label method of its own, so it overrides the default. The category method is static. We call it as `Labeled.category()`; it does not become an instance method in Basic or Special.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "General\nSpecial\nLearning",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w08-l01-s02-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the method selection",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try the inherited default, the overridden method and the static method. Before running each simulation, predict the text that will appear. Ask yourself whether the method belongs to a class object or the interface itself.",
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
          "id": "java21-w08-l01-s02-clarity-15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if two interfaces offer the same default?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose unrelated interfaces Left and Right both provide a default method named `label()` with the same signature (the method name and parameter types). A class implementing both would have two competing sets of instructions.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java does not choose one at random. The class must override the conflicting method. It may write its own instructions, or, when Left is a direct superinterface, choose its default explicitly with `public String label() { return Left.super.label(); }`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A suitable inherited instance method from a superclass takes priority over an interface default. If one interface extends another, its more specific default generally takes priority. These rules keep method selection predictable.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What can an interface store?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An interface does not have separate fields for each object. A field declared in an interface is a constant: Java treats it as `public static final`. It belongs to the type, and its reference or primitive value cannot be reassigned.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Interfaces can also contain private helper methods with bodies, including private static helpers. These help the interface share instructions internally. They are not public operations that implementing classes or clients can call directly.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s02-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use defaults when a shared behavior makes sense. They are not a way to hide complicated changes to object state. If different classes need different behavior, let them provide it.",
          "format": "lesson-markdown"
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
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w08-l01-s03",
      "title": "Sealed classes and interfaces",
      "blocks": [
        {
          "id": "java21-w08-l01-s03-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Sometimes the possible answers are known in advance",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Think of a program that checks a student's submission. For this example, it reports exactly one of two results: success with a score, or failure with a reason.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A normal interface lets other suitable classes implement it. That is useful when we expect new kinds of behavior. Here, however, we want to tell Java that our result family has only the direct types we list.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **sealed type** is a class or interface that restricts which types may directly extend or implement it. The word `sealed` turns on this restriction. The word `permits` lists the allowed direct subtypes (more specific types).",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Describe the possible results",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "sealed interface Result permits Success, Failure {}\nrecord Success(int score) implements Result {}\nrecord Failure(String reason) implements Result {}\n// Inside a class, outside other methods:\nstatic String describe(Result r) {\n    return switch (r) {\n        case Success s -> \"Score: \" + s.score();\n        case Failure f -> \"Error: \" + f.reason();\n    };\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w08-l01-s03-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first line says that Result allows Success and Failure as direct implementations. Success stores an integer score; Failure stores a String reason. These are records, which we learned about in Week 6. Records are implicitly final: Java does not allow another class to extend a record.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Place the `describe` method inside a class, not inside another method. The `describe` method takes a Result reference. The switch checks the actual type. When the object is a Success, `s` refers to that Success and we can read `s.score()`. When it is a Failure, `f` refers to that Failure and we can read `f.reason()`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For example, `describe(new Success(7))` returns `Score: 7`. The call `describe(new Failure(\"Missing\"))` returns `Error: Missing`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Notice that we did not write a default case. The compiler knows the two allowed direct types, and both are covered. A switch that covers all required possibilities is called **exhaustive**. This switch covers every non-null Result object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What about null?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The value `null` means a reference identifies no object. It is not a third Result implementation. With the switch written above, passing null causes a `NullPointerException`. This is a runtime failure, not a third output message. If null is a valid input in your design, add a `case null` branch and decide what it should return.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Predict a result",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use each of the three scenarios in the experiment. Follow the chosen switch branch and observe the difference between a returned String and an exception.",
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
          "id": "java21-w08-l01-s03-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How far does sealing reach?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose we try to declare `class Pending implements Result` without changing the permitted list. The compiler rejects it. To allow Pending, the design must deliberately include it and meet the sealing rules.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Every permitted direct subtype must say what happens next: `final` stops further subclasses; `sealed` restricts its own direct subtypes; `non-sealed` opens that branch to further extension. A record already counts as final, so it does not need to repeat that word. A non-sealed branch means we cannot assume that every future descendant of Result is known individually.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "There is also a location rule. A **module** is a named grouping of Java packages with rules about which other modules it needs or exposes. We are not creating modules in these exercises. If a sealed type belongs to a named module, its permitted direct subtypes must belong to that module. Without a named module they must be in the same package. Keep the examples in the same file or package for now.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l01-s03-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose a sealed family when the subject you are modeling genuinely has a controlled set of choices, not just to prevent someone from extending your code.",
          "format": "lesson-markdown"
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
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w08-l02-s01",
      "title": "Enums with fields and behavior",
      "blocks": [
        {
          "id": "java21-w08-l02-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How do we prevent invalid choices?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a parking lot that accepts cars, motorcycles and vans. We could store these categories as Strings. But `\"CAR\"` and `\"car\"` are different Strings. A typing mistake such as `\"CR\"` might become another value unless we check it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Instead, we can give Java a fixed list of allowed choices. An **enum** (short for enumeration) is a type with a fixed set of named instances. Each named choice is called an **enum constant**. It is an object of that enum type.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Give each choice its own information",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The parking lot uses fictional classroom units. A car costs 20 units per hour, a motorcycle costs 10, and a van costs 30. We want each choice to remember its rate, not repeat these numbers in every part of the program.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "enum VehicleKind {\n    CAR(20), MOTORCYCLE(10), VAN(30);\n    private final int hourlyUnits;\n    VehicleKind(int hourlyUnits) {\n        this.hourlyUnits = hourlyUnits;\n    }\n    int hourlyUnits() { return hourlyUnits; }\n}\n// Inside main:\nVehicleKind kind = VehicleKind.VAN;\nSystem.out.println(kind.hourlyUnits() * 2);\nString zone = switch (kind) {\n    case CAR, VAN -> \"Large\";\n    case MOTORCYCLE -> \"Small\";\n};\nSystem.out.println(zone);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w08-l02-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first line declares VehicleKind. The next line lists its three constants. The numbers in parentheses are arguments to the constructor. Java uses them to give each constant its starting value.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The field `hourlyUnits` is private and final. The constructor stores the supplied number in that field. The method `hourlyUnits()` returns it. Enum constructors cannot be public or protected. They are used to create the listed constants, not extra objects through `new` in our own code.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-clarity-9",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week08-clarity/i04.svg",
          "fallbackSrc": "/img/courses/java21/week08-clarity/i04.png",
          "alt": "Enum constants carry their own rate.",
          "caption": "Enum constants carry their own rate.",
          "equivalent": "Enum constants carry their own rate.",
          "showEquivalent": false
        },
        {
          "id": "java21-w08-l02-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read the diagram as three separate objects of the same type. Each carries a different number.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Work out a fee and choose a zone",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In main, `VehicleKind.VAN` selects the van constant. Calling its method returns 30. Two hours cost `30 * 2`, or 60 fictional units.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The switch uses the enum value, not its name as text. CAR and VAN share the Large zone. MOTORCYCLE uses Small.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-clarity-15",
          "type": "code",
          "contentVersion": "1.0",
          "text": "60\nLarge",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w08-l02-s01-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Experiment with the choices",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try the car, motorcycle and van scenarios. Predict the numeric charge first, then follow the steps that calculate it and select the zone.",
          "format": "lesson-markdown"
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
          "id": "java21-w08-l02-s01-clarity-19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Useful enum operations",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`VehicleKind.values()` gives us an array of all the constants in the order they are declared. `VehicleKind.valueOf(\"CAR\")` finds the constant named CAR. The spelling and capital letters must match; an unknown name throws `IllegalArgumentException` (Java reports an unacceptable argument). Check text from outside your program before using it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You may also compare enum constants using `==`, because each constant represents its unique instance. The method `ordinal()` gives the constant's position in the declaration, starting from zero. Do not use that position as a permanent identifier in stored data: moving or inserting a constant can change the numbers.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s01-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Our switch covers all three choices, so no default branch is needed. If we add another category, update the switch and its tests deliberately.",
          "format": "lesson-markdown"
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
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w08-l02-s02",
      "title": "Composition over inheritance",
      "blocks": [
        {
          "id": "java21-w08-l02-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Does a report need to be a formatter?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a school report that displays the word Java. One teacher wants it displayed as `[Java]`. Another wants plain text, `Java`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Week 7 we learned about inheritance. Before extending a class, we asked whether the new type really is a kind of the old type. A report is not a formatter. It uses a formatter to prepare its text.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When we combine objects by keeping references to other objects and using their behavior, we call this **composition** in the broad programming sense. Passing a task to another object is called **delegation**. A report delegates the formatting task to a formatter.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Separate the report from the formatting rule",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "interface Formatter { String format(String text); }\nclass Brackets implements Formatter {\n    public String format(String text) { return \"[\" + text + \"]\"; }\n}\nclass Plain implements Formatter {\n    public String format(String text) { return text; }\n}\nclass Report {\n    private final Formatter formatter;\n    Report(Formatter formatter) {\n        this.formatter = java.util.Objects.requireNonNull(formatter);\n    }\n    String render(String title) { return formatter.format(title); }\n}\n// In main:\nReport report = new Report(new Brackets());\nSystem.out.println(report.render(\"Java\"));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w08-l02-s02-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The interface Formatter promises a method called format. It receives text and returns text.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Brackets implements that contract by putting square brackets around the supplied text. Plain implements it by returning the original text.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Report stores a reference declared as Formatter. Its constructor receives an object that follows the interface. The call `Objects.requireNonNull` checks that the reference is not null. If it is null, Java reports a failure immediately instead of letting Report silently hold an unusable formatter.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The `render` method asks the stored formatter to do the work. It does not need an if statement to find out which formatter it has.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the request",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When we write `new Report(new Brackets())`, Java first creates the Brackets object. The constructor of Report receives its reference. Calling `render(\"Java\")` then calls `format(\"Java\")` on that object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-14",
          "type": "code",
          "contentVersion": "1.0",
          "text": "[Java]",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w08-l02-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If we supply a Plain object instead, the same render method returns `Java`. We have changed how the text looks without changing Report's instructions.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Providing an object that a class needs from outside the class is called **dependency injection**. The needed object is a dependency. In our example we provide it through the constructor, so this is constructor injection. No special software or framework is needed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try both formatters",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use the experiment to choose a formatter and predict the output. Watch the report pass its title to the chosen formatter. The report itself stays the same.",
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
          "id": "java21-w08-l02-s02-clarity-20",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "When should we prefer composition?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use inheritance when the relationship is genuinely is-a and the more specific class can be used where the general class is expected. A Student can be a Person. Use composition when the relationship is has-a or when a behavior needs to change separately. It also helps avoid inheriting operations that do not make sense for your class.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Do not treat this as a rule that inheritance is always wrong. Choose the relationship that accurately describes the problem.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s02-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Later in this lesson we will draw UML diagrams. The word composition in UML has a stricter meaning about ownership. A report that receives an independently created formatter is not necessarily the strong owner of that formatter.",
          "format": "lesson-markdown"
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
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w08-l02-s03",
      "title": "Nested, inner, local and anonymous classes",
      "blocks": [
        {
          "id": "java21-w08-l02-s03-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Can a class contain another class?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "So far we have usually written classes beside each other. Sometimes a small class is useful only inside another class. Java lets us declare it there instead of putting it at the top level of a file.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **nested class** is a class declared inside another class or interface. Here we study four ways to place a class inside a larger piece of code.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read the example in parts",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Outer {\n    private int number = 7;\n    static class Helper { int twice(int n) { return n * 2; } }\n    class Inner { int read() { return number; } }\n    int localExample() {\n        int base = 3;\n        class Local { int value() { return base + 1; } }\n        return new Local().value();\n    }\n    Printable anonymousExample() {\n        return new Printable() {\n            public String print() { return \"One-off\"; }\n        };\n    }\n}\n// With the Printable interface from lesson 8.1, in main:\nOuter o = new Outer();\nSystem.out.println(new Outer.Helper().twice(4));\nSystem.out.println(o.new Inner().read());\nSystem.out.println(o.localExample());\nSystem.out.println(o.anonymousExample().print());",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w08-l02-s03-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start with Outer. It has a private field called number, with the value 7. Inside Outer we have different kinds of class declarations.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "1. Static nested class",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Helper is declared with `static`. It belongs to the surrounding type, not to a particular Outer object. Its method takes a number and doubles it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`new Outer.Helper()` creates a Helper without creating an Outer object. Calling `twice(4)` returns 8. Helper cannot directly read a particular Outer's instance field unless it has a reference to that object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "2. Non-static member inner class",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Inner is not declared static. It is a **member inner class**, meaning each Inner object is associated with an enclosing Outer object. It can read the field number from that enclosing object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "First we create `Outer o = new Outer();`. Then `o.new Inner()` creates an Inner attached to o. Calling read returns 7. The unusual placement of `new` tells Java which outer object to use.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "3. Local class",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **local class** is a named class declared inside a block, for example inside a method. Local is declared inside `localExample`. Its name is available only in that part of the program (its scope).",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The method creates a local variable called base, with the value 3. Local's value method reads base and adds one. `new Local().value()` returns 4.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Notice that the method is reading a local variable from outside the Local class. This is called **capturing** a variable. Java allows local and anonymous classes to capture local variables that are final or effectively final. Effectively final means that after receiving its value, the variable is never reassigned. This rule applies to the local variable itself, not to every field of an object it may refer to.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "4. Anonymous class",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sometimes we need a class for just one small task. An **anonymous class** has no declared class name. We create it in an expression that extends a class or implements an interface.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The expression `new Printable() { ... }` creates an object of a new, unnamed class that implements Printable. We are not directly creating an interface object. The instructions in the braces provide its required print method. It returns `One-off`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-20",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Put the results together",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The four calls in main display:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-22",
          "type": "code",
          "contentVersion": "1.0",
          "text": "8\n7\n4\nOne-off",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w08-l02-s03-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try all four cases in the experiment. Watch which objects exist, which values they read and which method produces the result.",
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
          "id": "java21-w08-l02-s03-clarity-25",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Choose a readable design",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Nesting is helpful when a class belongs closely to a surrounding type or a small operation. It is not required just because Java allows it. Several layers of nesting can make a program harder to follow. An ordinary top-level class may be clearer.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l02-s03-clarity-27",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Week 11, we will learn lambdas, a shorter way to supply behavior for some interfaces with one abstract method. For now, focus on how the anonymous class provides the implementation.",
          "format": "lesson-markdown"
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
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w08-l03-s01",
      "title": "SOLID, DRY and KISS",
      "blocks": [
        {
          "id": "java21-w08-l03-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why do programs become difficult to change?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine you write a parking lot program. At first the program only calculates a fee. Later, you add receipts, vehicle categories and different ways to calculate fees. Each new requirement forces you to edit several unrelated methods. A small change starts breaking working features.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The goal of good design is to organize code so that we can understand it, test it and change the right part when requirements change.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **design principle** is a guideline for making decisions about how responsibilities are divided. It is not a Java keyword or a rule that the compiler automatically enforces.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "SOLID is a name made from the first letters of five design principles. Learn what problem each one solves before memorizing its name.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "S — Single Responsibility Principle (SRP)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine one class calculates a parking fee and also decides how the receipt should look. Changing the receipt layout should not affect the calculation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We can put the fee calculation in one place and the receipt formatting in another. Each has its own reason to change. This is the **Single Responsibility Principle**. A module (a piece of the design, such as a class) should have one coherent responsibility to the people or parts of the system it serves.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This does not mean each class must have just one method. Several methods may support the same responsibility.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "O — Open/Closed Principle (OCP)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Our checkout needs to accept different fictional payment strategies. If it depends on PaymentStrategy, we can add another implementation without rewriting the checkout method each time.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The **Open/Closed Principle** encourages us to make stable code open to likely extensions but closed to repeated changes for those extensions. It does not mean code can never be edited. New requirements can still require changes. Start with the parts that are likely to vary.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "L — Liskov Substitution Principle (LSP)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose a type promises that valid requests will produce a result. Another class implements the type but throws an unsupported-operation error for every valid request. Code using the promised behavior will no longer work as expected.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The **Liskov Substitution Principle** says that a more specific type must respect the behavior promised by the more general type. Code that expects the general type should still work when it receives a suitable subtype. Merely using `extends` or `implements` does not guarantee this. The instructions must respect the contract too.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "I — Interface Segregation Principle (ISP)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Remember Printable and Identified. Some objects only need to print, and other objects only need to provide an identifier. If we combine unrelated operations into a single large interface, classes might have to implement methods they do not need.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The **Interface Segregation Principle** says that clients should not depend on operations they do not need. Separate contracts when they represent genuinely different needs. Do not split every individual method into a separate interface without a reason.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "D — Dependency Inversion Principle (DIP)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Recall Report. It stores a Formatter, not a Brackets field. Brackets and Plain both implement Formatter. This means the report's main rules do not depend directly on a particular formatting implementation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The **Dependency Inversion Principle** says that high-level rules and low-level implementation details should depend on suitable abstractions instead of depending directly on each other's concrete classes. An abstraction describes the part of a type that the rest of the program needs to know. Formatter is the abstraction in this example.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Constructor injection is one way to supply the implementation. It is not the definition of DIP itself.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-23",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Two more useful guidelines",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-24",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**DRY** means Don't Repeat Yourself. Imagine the same fee formula is written in both the menu and the receipt. If the rate changes and we update only one copy, the two screens may disagree. Keep the important rule in one authoritative place and call it from both places. Similar-looking code that represents different rules is not necessarily duplication.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**KISS** means Keep It Simple. Use the simplest design that meets the actual needs. If a small stable calculation only needs one method, there is no reason to invent five new interfaces for it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-26",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Improve a design without changing what it does",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-27",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Changing the structure of code while keeping its visible behavior the same is called **refactoring**. For example, move a repeated fee calculation into one method. Run the same test inputs before and after the change. The answers should stay the same.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s01-clarity-28",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Good principles help solve a real problem. They are not a competition to see who can create the most classes. Identify a reason to change, select a useful principle and test that the program still behaves correctly.",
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
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w08-l03-s02",
      "title": "UML class diagrams",
      "blocks": [
        {
          "id": "java21-w08-l03-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why draw a design before writing the code?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine explaining the parking lot to another developer. You could read every class aloud, but it would be hard to remember how all the classes connect.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A drawing can show the main types and their relationships before we write their instructions. **UML** stands for Unified Modeling Language. It is a standard way to draw software designs. A UML **class diagram** shows classes, interfaces, fields, methods and the links between them.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read a class box",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A class box may contain three sections: the name at the top, its attributes (fields) in the middle and its operations (methods) at the bottom. For example, `-rate: int` means a private field named rate of type int. `+fee(hours: int): int` means a public method named fee that takes an int called hours and returns an int.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The symbols show access: `+` public, `-` private, `#` protected, and `~` package access. These are drawing symbols, not the way we write a field in Java. An interface may be marked «interface».",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read the lines between types",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Generalization is the UML name for an inheritance relationship. Draw a solid line with a hollow triangle pointing toward the superclass.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Realization is the UML name for implementing an interface. Draw a dashed line with a hollow triangle pointing toward the interface.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An association is a link between objects. A plain line can show this connection, and an arrow can show which direction a reference allows us to navigate.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A filled diamond at the whole end of a line represents strong ownership, called **composition** in UML. A hollow diamond shows shared aggregation, a weaker whole-part relationship whose exact meaning depends on the model. Do not use a filled diamond for every reference field. If an object can exist independently or be shared, a plain association is often a more accurate choice.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How many objects can be connected?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Multiplicity** describes how many objects may be linked at one end of a relationship. Read `1` as exactly one, `0..1` as zero or one, `0..*` as zero or more, and `1..*` as one or more.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Consider our parking lot: a lot owns its parking slots in this simplified model. Each slot may hold one vehicle or be empty. A vehicle can exist without a slot. The slot-to-vehicle link is therefore an association, not strong ownership.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-clarity-15",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week08-clarity/uml.svg",
          "fallbackSrc": "/img/courses/java21/week08-clarity/uml.png",
          "alt": "Parking lot class diagram with multiplicities and interface realization.",
          "caption": "Parking lot class diagram with multiplicities and interface realization.",
          "equivalent": "Parking lot class diagram with multiplicities and interface realization.",
          "showEquivalent": false
        },
        {
          "id": "java21-w08-l03-s02-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start reading from ParkingLot. Find Slot and follow the line to Vehicle. Look at the number beside Vehicle. Next, find FeePolicy and StandardFee. The dashed line and hollow triangle show that StandardFee implements the FeePolicy interface.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-clarity-17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Draw only what helps the reader",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l03-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "UML is a model, not an executable program. We use it to plan the system and communicate decisions. If the code changes, update the diagram to match. In your assignment, include meaningful fields, methods, links and multiplicities, not just boxes with names.",
          "format": "lesson-markdown"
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
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w08-l04-s01",
      "title": "Strategy and Factory",
      "blocks": [
        {
          "id": "java21-w08-l04-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A reusable way to solve a familiar problem",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Software developers often face similar design problems. For example, how can one piece of code use several different behaviors without knowing every class in advance?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **design pattern** is a named, reusable approach to a problem that appears repeatedly. It is not a package to install or a guarantee that the design is good. We choose a pattern when it helps solve the problem we actually have.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Strategy: choose a behavior",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a classroom checkout. It can accept a voucher of 1 to 50 fictional units or classroom credit of 1 to 100. No actual payment, account or network is involved.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We want Checkout to ask one question: can this amount be accepted? Each type of payment should decide for itself. A **Strategy** is a replaceable behavior provided behind a common contract.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "interface PaymentStrategy { boolean pay(int units); }\nclass Voucher implements PaymentStrategy {\n    public boolean pay(int units) { return units > 0 && units <= 50; }\n}\nclass ClassroomCredit implements PaymentStrategy {\n    public boolean pay(int units) { return units > 0 && units <= 100; }\n}\nclass Checkout {\n    boolean checkout(PaymentStrategy strategy, int units) {\n        return java.util.Objects.requireNonNull(strategy).pay(units);\n    }\n}\n// In main:\nCheckout c = new Checkout();\nSystem.out.println(c.checkout(new Voucher(), 60));\nSystem.out.println(c.checkout(new ClassroomCredit(), 60));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w08-l04-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "PaymentStrategy is the interface. Its pay method accepts an integer and returns a boolean. Voucher and ClassroomCredit implement the same method but use different limits.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Checkout receives a PaymentStrategy and an amount. It checks that the reference is not null, then delegates the decision to that strategy's pay method. Checkout does not compare the amount to 50 or 100 itself.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For an amount of 60, Voucher returns false because 60 exceeds its limit. ClassroomCredit returns true because 60 is between 1 and 100. The output is:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "false\ntrue",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w08-l04-s01-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We can use the same checkout method with different strategies. This is polymorphism applied to a design problem. The simulations are stateless: they only return acceptance or rejection and do not store or transfer money.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Factory: choose which object to create",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We now know how to use a strategy. But another part of our program must decide whether to create a Voucher or a ClassroomCredit object. If we repeat that creation decision in many places, changing it will be harder.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **factory** is a place in the design that takes responsibility for creating objects. The following simple factory receives a named choice and returns a PaymentStrategy.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-16",
          "type": "code",
          "contentVersion": "1.0",
          "text": "enum PaymentKind { VOUCHER, CREDIT }\nclass PaymentFactory {\n    static PaymentStrategy create(PaymentKind kind) {\n        return switch (kind) {\n            case VOUCHER -> new Voucher();\n            case CREDIT -> new ClassroomCredit();\n        };\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w08-l04-s01-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "PaymentKind is an enum, so callers choose VOUCHER or CREDIT. The create method checks the choice with a switch and creates the matching object. Its declared return type is PaymentStrategy. The caller does not need to know the detailed class to use its pay method.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A caller can write `PaymentFactory.create(PaymentKind.CREDIT)` and give the returned reference to Checkout. The factory chooses the object; Checkout uses the object. These are separate jobs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-19",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week08-clarity/i07.svg",
          "fallbackSrc": "/img/courses/java21/week08-clarity/i07.png",
          "alt": "Strategy and factory delegation.",
          "caption": "Strategy and factory delegation.",
          "equivalent": "Strategy and factory delegation.",
          "showEquivalent": false
        },
        {
          "id": "java21-w08-l04-s01-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Trace the request in the diagram. First an object is selected and created. Next Checkout calls the common interface and the chosen implementation makes the decision.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-21",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try the different limits",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use the four experiment configurations. Predict whether each amount will be accepted. Check a value exactly at a limit and one above it. Notice that both strategies reject zero and negative values.",
          "format": "lesson-markdown"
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
          "id": "java21-w08-l04-s01-clarity-24",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "When is the pattern useful?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A new payment choice may require adding a class, a new enum constant and a branch to the simple factory. The checkout can stay unchanged if the contract still fits. The pattern does not remove every future edit; it puts changes in a more appropriate place.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The example is a simple factory, a common way to organize creation. It is different from the formal Factory Method pattern, in which subclasses override a creation operation. We only need the simple factory here.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s01-clarity-27",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If a class is easy to create and there is no choice to make, calling its constructor directly may be clearer. Do not add a factory just to use the name of a pattern.",
          "format": "lesson-markdown"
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
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w08-l04-s02",
      "title": "Singleton and Observer",
      "blocks": [
        {
          "id": "java21-w08-l04-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Singleton: one shared instance within a scope",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a small classroom program that needs the same read-only configuration in several places. We may want one object that can be found from different parts of the program.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **Singleton** is a design that provides one instance within its intended scope and a way to obtain it. Java lets us use an enum containing one constant to demonstrate this idea.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "enum Configuration {\n    INSTANCE;\n    String theme() { return \"light\"; }\n}\n// In main:\nSystem.out.println(Configuration.INSTANCE == Configuration.INSTANCE);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w08-l04-s02-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The enum has one constant named INSTANCE. Both sides of the comparison refer to the same enum constant, so the program displays `true`. The theme method returns light.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This does not mean there is only one copy across every computer or server. Java uses software called a **class loader** to load classes. The constant is unique within its defining class loader. Different JVMs, or separate defining loaders, can have their own instances.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Shared objects that can change may cause trouble: one test can leave a value that affects another test, or two parts of a program may change it at the same time. Week 12 will study concurrency (work that can overlap). Use ordinary objects passed to clients unless a shared instance really is needed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Observer: tell interested objects when something happens",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a school notice board. Two classrooms want to receive a message whenever the board publishes a new notice. A third classroom may join later. The board should not need a new method for each classroom.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **event** is something that happens in the program, such as publishing a notice. An **observer** or listener is an object that asks to be told when an event happens. The object that sends the notifications is called the **subject**. Asking to receive notifications is called subscribing; removing that request is called unsubscribing.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "interface Listener { void changed(String message); }\nclass NoticeBoard {\n    private final java.util.ArrayList<Listener> listeners = new java.util.ArrayList<>();\n    void subscribe(Listener l) { listeners.add(java.util.Objects.requireNonNull(l)); }\n    void unsubscribe(Listener l) { listeners.remove(l); }\n    void publish(String message) {\n        for (Listener l : new java.util.ArrayList<>(listeners)) {\n            l.changed(message);\n        }\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w08-l04-s02-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Listener promises a method named changed, which receives a message. NoticeBoard holds an ArrayList of Listener references. When subscribe is called, the reference is added after a null check. When unsubscribe is called, the first matching registration is removed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The publish method makes a copy of the current list and goes through that copy one element at a time. It calls changed on each listener. A method called in response to an event is called a **callback**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Walk through two publications",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create two anonymous Listener implementations, a and b, as shown in the complete `examples/ObserverDemo.java` program. Each prints its own prefix followed by the received message. Subscribe both. Publish Ready, remove b, then publish Again.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The notice part of the output is:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-17",
          "type": "code",
          "contentVersion": "1.0",
          "text": "A: Ready\nB: Ready\nA: Again",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w08-l04-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first publication reaches both listeners. The second reaches only a, because b was removed. The board does not need to know what each listener does with its message; it only calls the common method.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try changing subscriptions",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose a scenario, predict the number of callbacks on the next publication and follow the notification steps. Try removing one listener and then removing both.",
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
          "id": "java21-w08-l04-s02-clarity-22",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Important design choices",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Why copy the list before publishing? A listener may add or remove a subscription while its callback is running. Going through a copied list means those changes affect later publications, rather than changing the list being visited now. The copy holds the same listener references; it does not create new listener objects.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-24",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This simple example is synchronous: publish calls the listeners directly and waits for each call to return. Each registration receives a callback, so if you add the same listener twice, it may be called twice. Decide whether duplicate registrations are allowed in a real design.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If a listener throws an exception (a failure reported while code is running), this example stops before notifying later listeners. Real applications need an explicit rule about handling such failures. We will study exceptions next week. This is also not a thread-safe event system: it does not guarantee correct behavior when several threads use the board at the same time. We will learn those ideas in Week 12.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-l04-s02-clarity-26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Observer is useful when the set of interested objects can change. If just one fixed object needs to be told, a direct method call may be simpler.",
          "format": "lesson-markdown"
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
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w08-lab",
      "title": "Guided laboratory — Strategy payment system (LAB01)",
      "blocks": [
        {
          "id": "java21-w08-lab-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What will you build?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-lab-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You will build a console-only classroom program that decides whether a fictional amount is accepted. It does not handle real money, account details or external services. The goal is to practise interfaces, delegation and choosing objects.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-lab-clarity-3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 1 — Create the shared contract",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-lab-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Declare PaymentStrategy with `boolean pay(int units)`. Create Voucher and ClassroomCredit. Voucher accepts amounts from 1 to 50, including both endpoints. ClassroomCredit accepts 1 to 100. Both reject zero and negative numbers.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-lab-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 2 — Choose an object",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-lab-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create the PaymentKind enum and PaymentFactory. Use a switch to return the appropriate strategy. Verify that each choice returns an object of the expected class.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-lab-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 3 — Use the selected object",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-lab-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create Checkout with `checkout(PaymentStrategy, int)`. Pass a strategy and an amount. The method must delegate to pay rather than check which concrete class it received. Write a separate main method that tries both strategies. Use Lesson 8.4 as a starting point.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-lab-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 4 — Test your rules",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-lab-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Strategy | Amount | Expected result |\n|---|---:|---|\n| Voucher | 50 | true |\n| Voucher | 51 | false |\n| ClassroomCredit | 100 | true |\n| ClassroomCredit | 101 | false |\n| Both | 0 | false |\n| Both | negative | false |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-lab-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 5 — Explain your design",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-lab-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Where would you add a third strategy? Which existing code can remain unchanged? Submit your Java files and a short explanation. The marks are: correct behavior 50%, interface and delegation 25%, boundary tests 15%, clarity 10%.",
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
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w08-assignment",
      "title": "Weekly assignment — Parking lot system (A01)",
      "blocks": [
        {
          "id": "java21-w08-assignment-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Understand the problem first",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A parking lot has a fixed number of parking spaces. Each space can hold at most one vehicle. When a vehicle leaves, the program calculates a fee and frees the space. We will use fictional units and identifiers such as A and B, not actual plate numbers. You do not need a database or graphical interface. Use only Weeks 1–8.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-clarity-3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 1 — Draw the class diagram",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Plan VehicleKind, Vehicle, Slot, ParkingLot and FeePolicy. Show their fields, methods and relationships. Include multiplicities and the interface realization arrow. Explain which links are ordinary has-a relationships and which represent strong ownership. A lot owns its slots; a vehicle can exist without a slot.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 2 — Create the types",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "VehicleKind has three choices: CAR (20 units per hour), MOTORCYCLE (10), VAN (30). Vehicle holds a nonblank, unique identifier and a kind. Reject null or blank identifiers and null kinds in the constructor. Trim whitespace around an identifier and compare the resulting text with case-sensitive comparisons. A Slot has an ID and either no Vehicle or one Vehicle. ParkingLot holds a fixed number of slots, using an array or ArrayList.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 3 — Keep the fee rule separate",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Write FeePolicy with `int fee(VehicleKind kind, int hours)`. Implement StandardFee. The allowed hours are 1 through 24. The standard fee is the rate multiplied by hours. Give ParkingLot its FeePolicy through its constructor.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 4 — Implement parking and leaving",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`park(Vehicle)` returns true when it parks the vehicle. If the identifier is already parked or no free slot remains, return false and leave the lot unchanged. A vehicle may occupy at most one slot.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`leave(String id, int hours)` returns the fee and frees the slot if the vehicle is found and the hours are valid. Return -1 for an unknown ID or invalid hours; leave the state unchanged when an operation fails. `available()` returns the number of free slots.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 5 — Check a complete example",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start with two empty spaces. Follow each operation in order, not as separate examples.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Operation | Expected result |\n|---|---|\n| Park CAR A | true |\n| Park MOTORCYCLE B | true |\n| Park VAN C | false |\n| Count available spaces | 0 |\n| Leave A after 2 hours | 40 |\n| Count available spaces | 1 |\n| Leave A again | -1 |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Why does the third park fail? Both slots are already full. Why does the second leave fail? A is no longer parked. Test duplicates, an empty lot, a full lot, invalid hours and all enum rates. Make sure failed operations do not accidentally change the number of free spaces.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 6 — Submit your work",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w08-assignment-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submit a UML diagram, runnable source files, sample output, tests and a README explaining how to run the program. The rubric is unchanged: functional behavior 40%, abstraction and encapsulation 25%, UML correctness 20%, tests and clarity 15%. Equivalent designs are accepted when they meet these requirements. The reference implementation is private until reviewed.",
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
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w08-review",
      "title": "Review and assessment",
      "blocks": [
        {
          "id": "java21-w08-review-clarity-1",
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
      "contentVersion": "1.0",
      "presentation": "guided-reading"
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
      "contentVersion": "1.0",
      "presentation": "guided-reading"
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
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w08-exam",
      "title": "Mid-course examination — 30 questions",
      "blocks": [
        {
          "id": "java21-w08-exam-clarity-1",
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
      "countsTowardMastery": false,
      "presentation": "guided-reading"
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
