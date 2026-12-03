export const java21Week07 = {
  "id": "java21-w07",
  "title": "Inheritance and Polymorphism",
  "contentVersion": "1.0",
  "lessons": [
    {
      "id": "java21-w07-intro",
      "title": "Java 21 | Week 07 — Inheritance and Polymorphism",
      "blocks": [
        {
          "id": "java21-w07-intro-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "MORE Education • Volume II: Object-Oriented Programming • Clarity-First Edition",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-intro-clarity-2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Welcome to Week 07",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-intro-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Last week you learned how to describe an object using a class. You created objects, gave them starting values and protected their information.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-intro-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Now imagine writing a school program. A student and a teacher are different, but both have names. Do we need to write the same code for each one? And how can we write one set of instructions that works with different kinds of objects?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-intro-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This week we will answer those questions. We will build related classes, learn which methods Java runs, and discover when it is better to keep classes separate.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-intro-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Before you start, review methods, references, constructors, encapsulation, arrays and `equals()` from Weeks 01–06. Use Java 21. Some code is a class definition and some belongs inside `main`. Complete programs are in `examples/`. Our interactive tools are models of what Java does, not a real Java compiler.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-intro-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Plan about three hours for lessons, two hours for the guided lab, two hours for practice, 30 minutes for the quiz and one to two hours for the assignment. Repeat experiments when you need to.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-intro-b4",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "ConstructorDemo.java",
          "href": "/img/courses/java21/week07/examples/ConstructorDemo.java"
        },
        {
          "id": "java21-w07-intro-b5",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "DesignDemo.java",
          "href": "/img/courses/java21/week07/examples/DesignDemo.java"
        },
        {
          "id": "java21-w07-intro-b6",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "DispatchDemo.java",
          "href": "/img/courses/java21/week07/examples/DispatchDemo.java"
        },
        {
          "id": "java21-w07-intro-b7",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "InheritanceDemo.java",
          "href": "/img/courses/java21/week07/examples/InheritanceDemo.java"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Java 21 | Week 07 — Inheritance and Polymorphism"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false,
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w07-l01-s01",
      "title": "Inheritance and the is-a relationship",
      "blocks": [
        {
          "id": "java21-w07-l01-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why write the same code twice?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine that we are building a school directory. We want to store the name of each person at the school. A student also has a student number. A teacher may have a subject that they teach.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We could write a separate class for each kind of person. Both classes would need code to store a name, check that the name is valid and return it when asked.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "What happens if we later change the rule for a valid name? We would have to change the code in both places. We might forget one.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Instead, we can put the shared information and methods in a class named `Person`. Then we can describe `Student` and `Teacher` as more specific kinds of people.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Give this relationship a name",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A class can build on another class. In Java this is called **inheritance**. The class that we build on is the **superclass**, also called the parent class. The class that extends it is the **subclass**, also called the child class.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The keyword `extends` tells Java which class is the parent. A student is a person, so `Student extends Person` expresses an **is-a relationship**. The student is still a student; it can also be used where a Person is expected.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A type that can be used in place of another type, while keeping that type's promised behavior, is called a **subtype**. Java lets a class have at most one direct superclass, but that superclass can itself extend another class.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build our three classes",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Person {\n    private final String name;\n    Person(String name) {\n        if (name == null || name.isBlank()) {\n            throw new IllegalArgumentException(\"Name required\");\n        }\n        this.name = name;\n    }\n    public String getName() { return name; }\n}\nclass Student extends Person {\n    private final int number;\n    Student(String name, int number) {\n        super(name);\n        this.number = number;\n    }\n    public int getNumber() { return number; }\n}\nclass Teacher extends Person {\n    Teacher(String name) { super(name); }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w07-l01-s01-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start with `Person`. Its private field `name` holds the name. `final` means we cannot assign a new value to that field after it has been initialized.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The constructor checks whether the name is `null` or blank. If either is true, `throw new IllegalArgumentException(...)` signals that a supplied argument is invalid. An **exception** is a signal that something went wrong. We will study how to handle exceptions in Week 09. For now, notice that a bad name cannot be used to finish creating the object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The public method `getName()` returns the saved name.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Next, look at `Student extends Person`. The student class adds its own private field `number` and the method `getNumber()`. The line `super(name)` asks the Person constructor to prepare the shared part of the object. We will follow that process on the next screen.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The Teacher class also extends Person. It has no `getNumber()` method. We have kept this example small; a real Teacher class could add a subject later.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Create and use a student",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Place these statements inside `main`:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-19",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Student s = new Student(\"Ada\", 42);\nSystem.out.println(s.getName());\nSystem.out.println(s.getNumber());",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w07-l01-s01-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-21",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Ada\n42",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w07-l01-s01-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java creates **one** Student object. That object contains the state defined by Person and the state defined by Student. It is not a Student object with a separate Person object hidden inside it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Can Student read the `name` field directly? No. The field is private to Person. Student can still use Person's public `getName()` method. Inheritance does not remove access rules.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-24",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read the family tree",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-25",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week07-clarity/hierarchy.svg",
          "fallbackSrc": "/img/courses/java21/week07-clarity/hierarchy.png",
          "alt": "Class hierarchy: Student and Teacher extend Person.",
          "caption": "Class hierarchy: Student and Teacher extend Person.",
          "equivalent": "Class hierarchy: Student and Teacher extend Person.",
          "showEquivalent": false
        },
        {
          "id": "java21-w07-l01-s01-clarity-26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Look at the arrows from Student and Teacher to Person. They tell us which type each class extends. Student and Teacher are **sibling classes**: they share a parent, but neither extends the other. A method added only to Student is not automatically available in Teacher.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-27",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try thinking about a library and a book. A library is not a book. It has books. We should not use inheritance simply because two classes have similar fields. We will return to this in Lesson 7.4.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-28",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s01-clarity-29",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose a class in the experiment. Predict which method it can call. Submit your prediction, then follow the steps to see Java's result.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-i01",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I01",
          "componentType": "week07-lab",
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
          "id": "java21-w07-l01-s01-clarity-31",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C01:** Can Teacher use getName(), and can it use getNumber() from Student? Explain both answers.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-c01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C01",
          "prompt": "Can Teacher use getName(), and can it use getNumber() from Student? Explain both answers.",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w07-i01",
        "java21-w07-c01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Inheritance and the is-a relationship"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w07-l01-s02",
      "title": "Superclass constructors and initialization order",
      "blocks": [
        {
          "id": "java21-w07-l01-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Who prepares the shared information?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When we create a Student, we need to give it a name and a student number. Person already knows how to check and store a name. We do not want to write that same check again inside Student.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **constructor** prepares an object when it is created. Constructors belong to their own class; a child class does not inherit the constructors of its parent. The child must arrange for a parent constructor to run.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The keyword `super` followed by parentheses calls a superclass constructor. The word `this` followed by parentheses calls another constructor in the same class. Linking these constructor calls is called **constructor chaining**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow a small example",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Parent {\n    Parent(String name) { System.out.println(\"Parent: \" + name); }\n}\nclass Child extends Parent {\n    Child() { this(\"Ada\"); }\n    Child(String name) {\n        super(name);\n        System.out.println(\"Child: \" + name);\n    }\n}\n// In main:\nChild child = new Child();",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w07-l01-s02-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read the last line first. `new Child()` asks Java to create a Child without passing any arguments. Java begins with `Child()` because it matches that call.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Inside `Child()`, the statement `this(\"Ada\")` sends the name Ada to `Child(String name)`. Java has not created a second object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Inside `Child(String name)`, `super(name)` calls Parent's constructor with Ada. Parent prints its message and finishes. Only then can Child continue with its own print instruction.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Parent: Ada\nChild: Ada",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w07-l01-s02-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "See the order of construction",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-13",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week07-clarity/construct.svg",
          "fallbackSrc": "/img/courses/java21/week07-clarity/construct.png",
          "alt": "One object, constructor chain and return order.",
          "caption": "One object, constructor chain and return order.",
          "equivalent": "One object, constructor chain and return order.",
          "showEquivalent": false
        },
        {
          "id": "java21-w07-l01-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "There is one object and a chain of constructor calls. The shared part is prepared first. After the child constructor finishes, the original `new` expression gives back a reference, which is stored in `child`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if I forget super(name)?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Java 21, if you explicitly use `super(...)` or `this(...)` in a constructor, it must be the first statement. If you write neither, the compiler adds `super()` for you. **Implicit** means Java does it without you writing the instruction yourself.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This only works if the parent has an accessible constructor that needs no arguments. Our Parent has only a constructor that needs a String. Java will not guess that the child's `name` should be passed to it. Write `super(name)`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-18",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What happens before the constructor finishes?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java first sets the object's fields to default values, such as `0` for an int and `null` for a reference. The parent constructor chain runs first. For each class, its instance field starting-value expressions and initializer blocks run in the order they appear, before the rest of that class's constructor body. An **initializer block** is a block of instructions in a class that helps prepare its objects.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This explains a useful rule: avoid calling a method that a child class can replace from a constructor. Java might run the child's version while the child's own fields still have their default values. A constructor should finish preparing a valid object before other code uses its behavior.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-21",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l01-s02-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use the constructor visualizer. Predict the order of the two messages and move through each constructor call. Watch the object ID: it stays the same even though different constructors run. Then reset and trace it again.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-i02",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I02",
          "componentType": "week07-lab",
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
          "id": "java21-w07-l01-s02-clarity-24",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C02:** Parent has only Parent(String name). What must the first statement of Child(String name) be if it directly calls Parent?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-c02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C02",
          "prompt": "Parent has only Parent(String name). What must the first statement of Child(String name) be if it directly calls Parent?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w07-i02",
        "java21-w07-c02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Superclass constructors and initialization order"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w07-l02-s01",
      "title": "Method overriding and super.method()",
      "blocks": [
        {
          "id": "java21-w07-l02-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if a child needs different behavior?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine that our program represents animals. We want every animal to have a method called `speak()`. A general animal might return the word `sound`, but a dog should return `woof`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We can give Dog its own version of the method that it gets from Animal. This is called **method overriding**. The child provides a new implementation of an inherited instance method. An **implementation** is the actual code that performs a task.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For now, think of a **method signature** as the method name and its parameter types, in order. The return type is not part of this signature. To override a method, the signature must match and the return type must be compatible. The child must not make the method less accessible than it was in the parent.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s01-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Write the parent's method and the child's version",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s01-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Animal {\n    public String speak() { return \"sound\"; }\n}\nclass Dog extends Animal {\n    @Override\n    public String speak() { return \"woof\"; }\n    public String parentSound() { return super.speak(); }\n}\n// In main:\nDog d = new Dog();\nSystem.out.println(d.speak());\nSystem.out.println(d.parentSound());",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w07-l02-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Animal has a public method named `speak()` that takes no arguments and returns a String. Dog declares a method with the same name and parameter list, but returns a different String.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Notice `@Override`. An **annotation** is information attached to a declaration. This annotation tells the compiler to check that the method really overrides another method. If we spell the name wrongly or change its parameter types, the compiler can warn us through an error rather than silently treating it as a different method.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read the two instructions in `main`. The first calls Dog's own version of `speak()`. The second calls `parentSound()`, which deliberately asks for Animal's version using `super.speak()`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s01-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "woof\nsound",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w07-l02-s01-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Does super create another object?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s01-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "No. `super.speak()` runs the parent's method body on the same Dog object. It does not create an Animal object. You can use it to build on a parent's behavior, for instance by returning `super.speak() + \"!\"`. Do not use it to bypass a rule the parent promises to enforce.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s01-clarity-14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Which methods can be overridden?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A private method in the parent is not inherited as an overridable method. A method marked `final` cannot be overridden. A `static` method belongs to the class, not to an individual object. If a child declares a static method with the same signature, the method is **hidden**, not overridden. Fields are also selected differently from overridden instance methods. We will see why later.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s01-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "There is one more detail about return types. If an inherited method returns a Person, its override may return Student instead because Student is a more specific reference type. This is called a **covariant return type**. If a method returns a primitive type such as int, the overriding return type must match exactly. Keep `@Override` on methods that are meant to override.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s01-clarity-17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s01-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Predict the result of each call in the experiment. Follow the selected method and watch how `super` changes which body runs while the object remains the same.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-i03",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I03",
          "componentType": "week07-lab",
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
          "id": "java21-w07-l02-s01-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C03:** What will Dog.speak() return when called on d, and what will d.parentSound() return? Give the two strings in order.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-c03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C03",
          "prompt": "What will Dog.speak() return when called on d, and what will d.parentSound() return? Give the two strings in order.",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w07-i03",
        "java21-w07-c03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Method overriding and super.method()"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w07-l02-s02",
      "title": "Overriding versus overloading",
      "blocks": [
        {
          "id": "java21-w07-l02-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Two similar words that mean different things",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Week 04, we wrote methods that share a name but accept different information. This is **overloading**. For example, a method that accepts a String and a method with the same name that accepts an Object can both exist.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Overriding is different. We keep the same signature and change the implementation in a child class.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A variable has a type written in its declaration. This is its **declared type**, sometimes called its static type. The object it points to has an actual class, called its **runtime type**. Runtime means the period while the program is running. The compiler checks the declared types before the program starts running; this period is called **compile time**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s02-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The key is that Java makes two decisions, not one. It first selects a method signature at compile time. For an ordinary instance method, it then selects the overriding implementation at runtime.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s02-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read this example slowly",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s02-clarity-7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class ParentPrinter {\n    public String show(Object value) { return \"parent object\"; }\n}\nclass ChildPrinter extends ParentPrinter {\n    @Override\n    public String show(Object value) { return \"child object\"; }\n    public String show(String value) { return \"child string\"; }\n}\n// In main:\nParentPrinter p = new ChildPrinter();\nSystem.out.println(p.show(\"Java\"));\nChildPrinter c = new ChildPrinter();\nSystem.out.println(c.show(\"Java\"));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w07-l02-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Look at ParentPrinter. It only declares `show(Object value)`. ChildPrinter overrides that method. It also adds an overload, `show(String value)`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`p` is declared as ParentPrinter, even though it points to a ChildPrinter object. The compiler looks at ParentPrinter and sees only `show(Object)`. It selects that signature. At runtime Java runs ChildPrinter's override of `show(Object)`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s02-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`c` is declared as ChildPrinter. Now the compiler can see both signatures. A String is more specific than Object for the String argument, so it selects `show(String)`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s02-clarity-12",
          "type": "code",
          "contentVersion": "1.0",
          "text": "child object\nchild string",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w07-l02-s02-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if the argument's declared type changes?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose `Object x = \"Java\";` and we call `c.show(x)`. Although x points to a String, it is declared as Object. The compiler chooses `show(Object)`, and the output is `child object` if we print the result.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Do not expect the runtime class of an argument to select a new overload. Overload selection uses the declared types and Java's other method selection rules.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s02-clarity-16",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week07-clarity/dispatch.svg",
          "fallbackSrc": "/img/courses/java21/week07-clarity/dispatch.png",
          "alt": "Two stages of a method call: select signature, then choose implementation.",
          "caption": "Two stages of a method call: select signature, then choose implementation.",
          "equivalent": "Two stages of a method call: select signature, then choose implementation.",
          "showEquivalent": false
        },
        {
          "id": "java21-w07-l02-s02-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Follow the two stages in the diagram. First the compiler selects a signature. Then the runtime class determines which overriding implementation runs for that signature.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Changing only a return type does not create an overload. If we accidentally write `show(String)` when we mean to replace `show(Object)`, we have added a different signature. `@Override` helps us catch this mistake.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s02-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C04:** In the example, what does p.show(\"Java\") return? Why does the String overload not run?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-c04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C04",
          "prompt": "In the example, what does p.show(\"Java\") return? Why does the String overload not run?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w07-c04"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Overriding versus overloading"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w07-l02-s03",
      "title": "Polymorphism and dynamic dispatch",
      "blocks": [
        {
          "id": "java21-w07-l02-s03-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Can one loop work with many kinds of objects?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s03-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine our animal program grows. It now has dogs, cats and general animals. We want to print each animal's sound. We could write separate instructions for each kind, or a large set of conditions.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s03-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "But all of these animals already have a method called `speak()`. We can ask each object to perform the same operation and let it provide its own behavior.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s03-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Using a common type to work with different kinds of objects is called **polymorphism**. In this example, Animal is the common type and Dog and Cat are more specific types. Each can provide its own sound.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s03-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Create an array of Animal references",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s03-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Cat extends Animal {\n    @Override public String speak() { return \"meow\"; }\n}\n// In main:\nAnimal[] animals = {new Dog(), new Cat(), new Animal()};\nfor (Animal a : animals) {\n    System.out.println(a.speak());\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w07-l02-s03-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first part adds the Cat class, with a version of `speak()` that returns `meow`. The array then contains references to three objects: a Dog, a Cat and an Animal.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s03-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "During the first loop iteration, `a` identifies the Dog. During the second, it identifies the Cat. During the third, it identifies the Animal. The type written in the loop declaration stays Animal each time.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s03-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s03-clarity-10",
          "type": "code",
          "contentVersion": "1.0",
          "text": "woof\nmeow\nsound",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w07-l02-s03-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How does Java know which method to run?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s03-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Remember the two decisions from the previous screen. The compiler first checks that Animal has a `speak()` method. At runtime, Java checks the actual object's class and runs the corresponding overriding method. Choosing the instance method implementation using the actual object is called **dynamic dispatch**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s03-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The loop needs no extra conditions for Dog and Cat. If we later create `Bird extends Animal` with its own `speak()`, we can place a Bird in the array without changing the loop.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s03-clarity-14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What the reference can and cannot do",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s03-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read `Animal a = new Dog();` from right to left. Java creates a Dog object. The variable a stores a reference to it, but the declared type of a is Animal. The object has not changed into a different object or been placed inside an Animal wrapper.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s03-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The compiler permits methods available on Animal. It does not permit a method that is only declared by Dog through this Animal variable, even though the actual object is a Dog. This is why declared type and runtime type both matter. We will learn how to safely ask for a more specific type on the next screen.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s03-clarity-17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l02-s03-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Predict the three output lines. Move through the array one object at a time. Notice that the call stays `a.speak()` while the selected implementation changes. Change the experiment configuration and repeat.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-i04",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I04",
          "componentType": "week07-lab",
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
          "id": "java21-w07-l02-s03-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C05:** What are the three output lines of the Animal array example, in order?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-c05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C05",
          "prompt": "What are the three output lines of the Animal array example, in order?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w07-i04",
        "java21-w07-c05"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Polymorphism and dynamic dispatch"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w07-l03-s01",
      "title": "Upcasting, downcasting and failed casts",
      "blocks": [
        {
          "id": "java21-w07-l03-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A different label for the same object",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A Dog is an Animal, so `Animal a = new Dog();` works. The variable has a general type, but it still points to a Dog object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sometimes we want to use a method that only Dog provides. The compiler needs to know that the reference can be used as a Dog. We can request a different reference type using a **cast**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Moving from a more specific type to a parent type is called **upcasting**. Java performs this conversion automatically. Asking to treat a general reference as a more specific subtype is called **downcasting**. Java must check that the object really matches the type we request.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s01-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Compare a safe cast and an unsafe cast",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s01-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Animal a = new Dog();   // implicit upcast\nDog d = (Dog) a;        // safe: actual object is Dog\nAnimal b = new Cat();\nDog bad = (Dog) b;      // compiles, fails at runtime",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w07-l03-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first statement creates a Dog and stores its reference as an Animal. The second statement uses `(Dog)` to request a Dog reference. This works because the actual object is a Dog. Both a and d now identify the same object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The third statement creates a Cat. The final statement asks Java to treat that Cat as a Dog. The compiler allows the request because an Animal reference could hold a Dog. But when the instruction runs, Java discovers the actual object is a Cat.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The instruction fails with `ClassCastException`. This exception means the object cannot be treated as the requested type. Run that deliberately failing line separately, not in the middle of the other examples.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s01-clarity-10",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week07-clarity/casts.svg",
          "fallbackSrc": "/img/courses/java21/week07-clarity/casts.png",
          "alt": "Declared type, runtime type and cast outcomes.",
          "caption": "Declared type, runtime type and cast outcomes.",
          "equivalent": "Declared type, runtime type and cast outcomes.",
          "showEquivalent": false
        },
        {
          "id": "java21-w07-l03-s01-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Notice that a cast never creates a new object and never changes the class of an existing object. It only changes the type through which we try to use the reference. If the types are unrelated in a way the compiler can prove impossible, it may reject the cast even before running the program.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s01-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What happens with null?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s01-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`null` means a reference identifies no object. Casting null to a compatible reference type succeeds, but the result is still null. Trying to call an instance method through that reference causes a `NullPointerException`, meaning there is no object for the method call.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A downcast is not the best answer to every problem. If a method is needed by all animals, put the operation in the common Animal type. If it really belongs only to Dog, check the actual object first. The next screen teaches that check.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s01-clarity-15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s01-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose a Dog, Cat or null reference. Predict the outcome. Follow the cast and compare the object ID before and after it. When Java rejects a cast, read the reason rather than treating it as a new object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-i05",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I05",
          "componentType": "week07-lab",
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
          "id": "java21-w07-l03-s01-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C06:** Animal a = new Cat(); what happens when Dog d = (Dog) a; executes?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-c06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C06",
          "prompt": "Animal a = new Cat(); what happens when Dog d = (Dog) a; executes?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w07-i05",
        "java21-w07-c06"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Upcasting, downcasting and failed casts"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w07-l03-s02",
      "title": "instanceof and pattern matching",
      "blocks": [
        {
          "id": "java21-w07-l03-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Ask Java before making a cast",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Last time we learned that a Cat cannot be treated as a Dog. Would it not be useful to check the actual object first?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java has an operator called `instanceof`. It asks whether a non-null reference identifies an object that can be used as the given type. The result is a boolean: either `true` or `false`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For example, if a identifies a Dog, `a instanceof Dog` is true. If a identifies a Cat, it is false. If a is null, it is also false because there is no object to match.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s02-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Check and get a more specific reference together",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s02-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Animal a = new Dog();\nif (a instanceof Dog dog) {\n    System.out.println(dog.speak());\n} else {\n    System.out.println(\"Not a dog\");\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w07-l03-s02-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Look at the condition `a instanceof Dog dog`. Java first checks whether a points to a Dog. If the test succeeds, Java declares a new variable named `dog` with type Dog. It contains a reference to the same object, not a new Dog.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Combining a type check with a declaration is called **pattern matching for instanceof**. It saves us from writing an explicit cast after a successful test.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For the code above, the output is:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s02-clarity-10",
          "type": "code",
          "contentVersion": "1.0",
          "text": "woof",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w07-l03-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If we change the first line to `Animal a = new Cat();` or `Animal a = null;`, the test is false and the output becomes `Not a dog`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s02-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Where can we use the new variable?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s02-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The **scope** of a variable is the part of the program where it can be used. In pattern matching, Java permits `dog` only where it can prove the match succeeded. In the example, that includes the body of the if statement. After an ordinary if statement where the match might have failed, dog is not available.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Look at `if (a instanceof Dog dog && dog.speak().equals(\"woof\"))`. The operator `&&` checks its right side only when the left side is true. If the match fails, Java never tries to call dog.speak(). That is why this example is valid.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Do not replace `&&` with `||` when the right side requires a successful match. With `||`, Java checks the right side when the left side is false, which does not guarantee that dog exists.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s02-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Do we need a check every time?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s02-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If all we need is an animal's sound, `a.speak()` is enough when a is not null. Dynamic dispatch handles the different types. Type checks are useful when we truly need an operation that only a particular type offers. Always decide how your code should handle null.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s02-clarity-18",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s02-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose each available object type. Predict the output, then follow the condition and see whether the pattern variable is available. Notice the difference between the original Animal reference and the new Dog reference.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-i06",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I06",
          "componentType": "week07-lab",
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
          "id": "java21-w07-l03-s02-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C07:** If Animal a = null, what does a instanceof Dog evaluate to?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-c07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C07",
          "prompt": "If Animal a = null, what does a instanceof Dog evaluate to?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w07-i06",
        "java21-w07-c07"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "instanceof and pattern matching"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w07-l03-s03",
      "title": "Abstract classes and contracts",
      "blocks": [
        {
          "id": "java21-w07-l03-s03-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How much space does a shape cover?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine writing a program that calculates the area and perimeter of shapes. **Area** is the amount of space inside a flat shape. **Perimeter** is the distance around its edge.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A rectangle and a circle both have an area, but their formulas are different. What would it mean to create a general Shape with no dimensions? Returning zero for every Shape would give us a misleading answer.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We need a class that describes what every shape must be able to do without pretending to know the formula for every possible shape. Such a class is called an **abstract class**. It is written with `abstract` and cannot be used to create an object directly.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **abstract method** declares a required operation but has no method body. A **concrete class** is a class that can be used to create objects, subject to its constructor access rules. It must provide implementations for any inherited abstract methods that still have no body. Abstract classes can also contain fields, constructors and ordinary methods.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Define the promise and fulfill it",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "abstract class Shape {\n    public abstract double area();\n    public abstract double perimeter();\n    public String describe() {\n        return \"Area: \" + area();\n    }\n}\nclass Rectangle extends Shape {\n    private final double width, height;\n    Rectangle(double width, double height) {\n        if (!Double.isFinite(width) || !Double.isFinite(height)\n                || width <= 0 || height <= 0)\n            throw new IllegalArgumentException(\"Invalid dimensions\");\n        this.width = width;\n        this.height = height;\n    }\n    @Override public double area() { return width * height; }\n    @Override public double perimeter() { return 2 * (width + height); }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w07-l03-s03-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Shape promises that all concrete shapes will have `area()` and `perimeter()` methods that return a double. A promise about what operations a type provides is often called a **contract**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Notice the semicolons after the abstract methods. There are no braces with instructions inside them. The method `describe()` is different: it has a body and calls area().",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Rectangle stores its width and height in private final fields. The constructor checks both values. `Double.isFinite()` checks that a number is not infinity or NaN (which means Not a Number). If either value is not finite or is not positive, the constructor signals an invalid argument.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Rectangle's area method multiplies width by height. Its perimeter method adds width and height, then doubles the result.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Inside main, `Shape s = new Rectangle(3, 4);` works. `s.area()` returns 12.0 and `s.perimeter()` returns 14.0. The call to `s.describe()` uses the Rectangle version of area(), because it runs on that same Rectangle object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "But `new Shape()` is not allowed. We can declare a Shape reference without being able to create a general Shape object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-14",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week07-clarity/shapes.svg",
          "fallbackSrc": "/img/courses/java21/week07-clarity/shapes.png",
          "alt": "Abstract Shape contract with concrete implementations.",
          "caption": "Abstract Shape contract with concrete implementations.",
          "equivalent": "Abstract Shape contract with concrete implementations.",
          "showEquivalent": false
        },
        {
          "id": "java21-w07-l03-s03-clarity-15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Prepare for the shape laboratory",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For a circle of radius r (the distance from the center to its edge), area is π × r × r and perimeter is 2 × π × r. Java provides `Math.PI` for π.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A triangle with sides a, b and c has perimeter a + b + c. Each length must be positive, and any two sides added together must be greater than the third. Otherwise the sides cannot form a triangle with a positive area.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Half the perimeter is called the **semiperimeter**. We will name it t. Heron's formula calculates the area from the three side lengths:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-19",
          "type": "code",
          "contentVersion": "1.0",
          "text": "t = (a + b + c) / 2\narea = sqrt(t × (t-a) × (t-b) × (t-c))",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w07-l03-s03-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`sqrt` means square root. Use `Math.sqrt()` in Java. For sides 3, 4 and 5, t is 6. The number under the square root is 6 × 3 × 2 × 1 = 36. The area is 6 and the perimeter is 12.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In the laboratory, use finite positive lengths no greater than one million. Remember that double calculations are approximate, especially when a triangle is almost flat.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-22",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l03-s03-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose a concrete shape. Work out its area and perimeter on paper before submitting the prediction. Then follow the experiment to see which method Java selects and how the values are calculated.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-i07",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I07",
          "componentType": "week07-lab",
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
          "id": "java21-w07-l03-s03-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C08:** Can you create new Shape() directly? Can a Shape variable hold a Rectangle reference? Explain.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-c08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C08",
          "prompt": "Can you create new Shape() directly? Can a Shape variable hold a Rectangle reference? Explain.",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w07-i07",
        "java21-w07-c08"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Abstract classes and contracts"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w07-l04-s01",
      "title": "Object, final and method boundaries",
      "blocks": [
        {
          "id": "java21-w07-l04-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What do all Java objects have in common?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In our school example, Student extends Person. What about a class that has no `extends` written next to its name?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java has a general class called `Object`, found in `java.lang`. Every Java class except Object itself has Object as an ancestor, directly or through other parent classes. This is why different objects can have some common methods.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You met three of them in Week 06: `toString()` gives a text description, `equals()` compares objects according to the class's rules, and `hashCode()` gives an integer used by tools that look up objects efficiently.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Another method, `getClass()`, gives information about an object's actual class. For example, `Animal a = new Dog();` followed by `a.getClass().getSimpleName()` gives the String `Dog`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s01-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Be careful when changing equality",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "By default, Object's `equals()` checks whether two references identify the same object. A class can override it to compare information instead. Objects that compare as equal must have equal hash codes; different objects can still have the same hash code.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Two useful equality rules are **symmetry** and **transitivity**. Symmetry means if a.equals(b) is true, b.equals(a) must also be true (and both agree when false). Transitivity means if a equals b and b equals c, a must equal c. Adding new fields in a subclass can make these rules harder to keep. If a type represents a fixed value, consider a final value class or a record rather than allowing subclasses to change its equality rules.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s01-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Three different uses of final",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The word `final` does not always mean the same thing. Where we write it matters.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s01-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- A final variable cannot receive a different value after it has been assigned. If it stores a reference to a changeable object, the object itself may still change.\n- A final instance method cannot be overridden in a subclass.\n- A final class cannot be extended by another class.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s01-clarity-12",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class AccountLabel {\n    public final String category() { return \"Learning account\"; }\n}\nfinal class FixedLabel extends AccountLabel { }",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w07-l04-s01-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "AccountLabel declares `category()` as final. FixedLabel can still inherit and call the method, but cannot replace its implementation. Since FixedLabel itself is final, no class can extend it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A rule that must remain true for every valid object is called an **invariant**. Final methods or classes can help protect a design rule. They do not automatically make the object immutable. **Immutable** means its state cannot change after construction. A final class can still have fields and methods that change its state.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s01-clarity-15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Fields and static methods are different",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s01-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Dynamic dispatch applies to ordinary overridden instance methods. If a child declares a field with the same name as a parent field, that field hides the parent's field; the field selected depends on the declared reference type. Static methods with the same signature are hidden too. Access static methods through their class names so readers can see which method is intended.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s01-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C09:** Does making a class final automatically make its instances immutable? Explain the difference.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-c09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C09",
          "prompt": "Does making a class final automatically make its instances immutable? Explain the difference.",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w07-c09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Object, final and method boundaries"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w07-l04-s02",
      "title": "Inheritance versus composition",
      "blocks": [
        {
          "id": "java21-w07-l04-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Is it a thing, or does it use a thing?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A Student is a Person. That is why inheritance fits the school example. But consider a library that stores books. A Library is not a Book. It has Books.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When an object holds references to other objects and uses them as parts or collaborators, we call this **composition**. We express a has-a relationship using fields, instead of trying to extend the other class.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When an object asks another object to do some work for it, we call this **delegation**. A report might ask a printer to format a title. The report does not need to become a printer to use that feature.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s02-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Write a report that uses a printer",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s02-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Printer {\n    public String format(String text) { return \"[\" + text + \"]\"; }\n}\nclass Report {\n    private final Printer printer;\n    Report(Printer printer) { this.printer = printer; }\n    public String render(String title) {\n        return printer.format(title);\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w07-l04-s02-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Printer knows how to put brackets around some text. Report stores a reference to a Printer in its field `printer`. Its constructor accepts that reference. The method `render()` asks the printer to format the title, then returns the result.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try `new Report(new Printer()).render(\"Java\")` inside a method. The returned String is `[Java]`. The two classes have different jobs, and the Report uses the Printer's operation instead of copying it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Later, we could accept a different formatter through a common type. Week 08 introduces **interfaces**, a way to describe shared operations without requiring classes to inherit their implementation. For now, focus on the has-a relationship.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s02-clarity-10",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week07-clarity/design.svg",
          "fallbackSrc": "/img/courses/java21/week07-clarity/design.png",
          "alt": "Is-a versus has-a: inheritance and composition.",
          "caption": "Is-a versus has-a: inheritance and composition.",
          "equivalent": "Is-a versus has-a: inheritance and composition.",
          "showEquivalent": false
        },
        {
          "id": "java21-w07-l04-s02-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How do we decide which design fits?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s02-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Ask whether the child can genuinely be used wherever the parent is expected, while keeping the parent's promised behavior. If the parent Bird promises that every Bird can fly, a Penguin cannot keep that promise. Rather than forcing Penguin to provide a misleading fly method, describe shared bird behavior in the parent and model flying separately.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s02-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Composition keeps responsibilities separate. Inheritance makes sense when types really have an is-a relationship and support the same contract. Sharing a field name alone is not a reason to use inheritance.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s02-clarity-14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-l04-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Look at each relationship in the experiment. Decide whether one class is a kind of another or merely uses it. Submit a prediction and compare the two diagrams. Explain your decision in your own words.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-i08",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I08",
          "componentType": "week07-lab",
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
          "id": "java21-w07-l04-s02-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C10:** A Library needs to store Book objects. Should Library extend Book, or contain a collection of Books? Explain.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-c10",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C10",
          "prompt": "A Library needs to store Book objects. Should Library extend Book, or contain a collection of Books? Explain.",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w07-i08",
        "java21-w07-c10"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Inheritance versus composition"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w07-lab",
      "title": "Guided laboratory — Shape hierarchy (LAB01)",
      "blocks": [
        {
          "id": "java21-w07-lab-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What are we building?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We are going to build one common Shape class and three classes that know how to calculate their own area and perimeter. Allow about two hours. Work on one shape at a time; you do not need to solve the whole lab at once.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 1 — Prepare your files",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create `ShapeLab.java` with a public driver class called ShapeLab. The driver is the small program containing main that uses the other classes. You can place non-public Shape, Circle, Rectangle and Triangle classes in the same file, or place public classes in separate files with matching filenames.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Make Shape abstract. Declare `public abstract double area();` and `public abstract double perimeter();`. Each concrete class must override both methods. Use private final fields for dimensions so outside code cannot change them directly after creation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 2 — Build Rectangle",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start with width and height. Check that they are finite, greater than zero and no greater than 1,000,000. If a value is invalid, signal it using `IllegalArgumentException`. You can test invalid inputs separately; try/catch will be taught in Week 09.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Test width 3 and height 4. The area should be 12 and the perimeter should be 14. Do not move on until both methods work.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 3 — Build Circle",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Store the radius. Apply the same validation rule. Use `Math.PI` in the formulas. With radius 2, both area and perimeter are approximately 12.56637.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 4 — Build Triangle",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Store the three sides. Check that each one is finite, positive and within the same maximum. Also check that the sum of any two sides is strictly greater than the third. Sides 1, 2, 3 do not form a valid triangle with positive area.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use Heron's formula from Lesson 7.3, with `Math.sqrt`. Check sides 3, 4, 5: area 6, perimeter 12. Try another valid triangle and compare the result to your hand calculation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 5 — Use one loop for all shapes",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Place a Rectangle, Circle and Triangle in a `Shape[]`. Use one enhanced for loop to print each shape's area and perimeter. Do not use `instanceof` to choose the formula. The overridden methods already know what to do.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use `printf` with `%.2f` for two digits after the decimal point and `Locale.ROOT` to keep the decimal separator consistent. Locale is a Java setting for conventions such as number formatting. For the sample shapes the output should look like this:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-17",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Rectangle 12.00 14.00\nCircle 12.57 12.57\nTriangle 6.00 12.00",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w07-lab-clarity-18",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 6 — Test and submit",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Check zero, negative values, NaN, infinity and the invalid triangle 1,2,3. For ordinary-sized test cases the numerical comparison accepts an absolute error (the distance between expected and actual results) of up to 0.00001. Submit your source code and test evidence. The private instructor solution and tests remain separate. You can solve the lab in any valid way that meets the requirements.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-lab01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Guided laboratory — Shape hierarchy (LAB01)",
          "prompt": "**Goal:** implement a shared Shape type and three concrete shapes with correct areas and perimeters. Allocate 2 hours. Create ShapeLab.java containing a public driver class and non-public Shape, Circle, Rectangle and Triangle classes (or separate files with matching public class names). Make Shape abstract. Give it abstract area() and perimeter() methods returning double. Store each shape's dimensions in private final fields, validate finite positive dimensions up to 1,000,000, and reject triangles violating the strict triangle inequalities. Use Math.PI, Math.sqrt and @Override. Constructors may signal invalid arguments with IllegalArgumentException; try/catch is optional until Week 9.\n\nStep 1: create Rectangle and verify width 3, height 4 gives area 12 and perimeter 14. Step 2: add Circle with radius 2; expected area and perimeter are both approximately 12.56637. Step 3: add Triangle with sides 3,4,5; area 6 and perimeter 12. Step 4: place the three objects in a Shape[] and print area and perimeter for each using a single enhanced for loop. Do not use instanceof to choose a formula; dynamic dispatch handles it. Format using printf with %.2f and Locale.ROOT so decimal separators match the example. Test invalid dimensions 0, negative, NaN, infinity and triangle 1,2,3. Test another nondegenerate triangle and compare against a hand calculation. For this numerical exercise accept absolute error up to 0.00001 on ordinary-sized test cases. Deliver your source and test evidence. Expected output for the example shapes is Rectangle 12.00 14.00, Circle 12.57 12.57, Triangle 6.00 12.00 (one line each). Reference tests are intentionally separate from learner content. The guide gives the algorithm, not a full solution.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "ShapeLab.java",
          "starter": "",
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence.",
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w07-lab01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Guided laboratory — Shape hierarchy (LAB01)"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w07-practice",
      "title": "Practice set — from tracing to design",
      "blocks": [
        {
          "id": "java21-w07-practice-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P01:** Given class B extends A, which keyword introduces the relationship?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-p01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P01",
          "prompt": "Given class B extends A, which keyword introduces the relationship?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        },
        {
          "id": "java21-w07-practice-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P02:** Parent constructor prints P; Child constructor calls super() then prints C. What prints?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-p02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P02",
          "prompt": "Parent constructor prints P; Child constructor calls super() then prints C. What prints?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        },
        {
          "id": "java21-w07-practice-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P03:** Animal a = new Dog(); a.speak() using the lesson classes: result?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-p03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P03",
          "prompt": "Animal a = new Dog(); a.speak() using the lesson classes: result?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        },
        {
          "id": "java21-w07-practice-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P04:** ChildPrinter c = new ChildPrinter(); Object x = \"Java\"; what is c.show(x)?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-p04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P04",
          "prompt": "ChildPrinter c = new ChildPrinter(); Object x = \"Java\"; what is c.show(x)?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        },
        {
          "id": "java21-w07-practice-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P05:** Animal a = new Cat(); a instanceof Dog: result?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-p05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P05",
          "prompt": "Animal a = new Cat(); a instanceof Dog: result?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        },
        {
          "id": "java21-w07-practice-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P06:** What is the perimeter of a Rectangle(5, 7)?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-p06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P06",
          "prompt": "What is the perimeter of a Rectangle(5, 7)?",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        },
        {
          "id": "java21-w07-practice-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P07:** Write a Cat subclass of Animal that returns \"meow\" from speak().",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-p07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P07",
          "prompt": "Write a Cat subclass of Animal that returns \"meow\" from speak().",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        },
        {
          "id": "java21-w07-practice-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P08:** Write a method static double totalArea(Shape[] shapes) that sums areas without subtype checks.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-p08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P08",
          "prompt": "Write a method static double totalArea(Shape[] shapes) that sums areas without subtype checks.",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        },
        {
          "id": "java21-w07-practice-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P09:** Explain why a report containing a Printer is preferable to Report extends Printer.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-p09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P09",
          "prompt": "Explain why a report containing a Printer is preferable to Report extends Printer.",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w07-p01",
        "java21-w07-p02",
        "java21-w07-p03",
        "java21-w07-p04",
        "java21-w07-p05",
        "java21-w07-p06",
        "java21-w07-p07",
        "java21-w07-p08",
        "java21-w07-p09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Practice set — from tracing to design"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w07-quiz",
      "title": "Weekly quiz — 10 questions",
      "blocks": [
        {
          "id": "java21-w07-quiz-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose one answer for each question. Submit the complete quiz before viewing its answers.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-weekly-quiz",
          "type": "checkpoint",
          "contentVersion": "1.0",
          "title": "Weekly quiz — 10 questions",
          "grading": "server",
          "threshold": 0.8,
          "questions": [
            {
              "id": "q01",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What does extends declare?",
              "options": [
                {
                  "id": "a",
                  "text": "A superclass relationship"
                },
                {
                  "id": "b",
                  "text": "An object allocation"
                },
                {
                  "id": "c",
                  "text": "A method overload"
                },
                {
                  "id": "d",
                  "text": "A package"
                }
              ]
            },
            {
              "id": "q02",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "A superclass has only a String constructor. A child constructor must directly call it using:",
              "options": [
                {
                  "id": "a",
                  "text": "this()"
                },
                {
                  "id": "b",
                  "text": "super(name);"
                },
                {
                  "id": "c",
                  "text": "new Parent()"
                },
                {
                  "id": "d",
                  "text": "return name;"
                }
              ]
            },
            {
              "id": "q03",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which declaration is an override of public String speak()?",
              "options": [
                {
                  "id": "a",
                  "text": "public String speak(int x)"
                },
                {
                  "id": "b",
                  "text": "private String speak()"
                },
                {
                  "id": "c",
                  "text": "public String speak()"
                },
                {
                  "id": "d",
                  "text": "public int speak()"
                }
              ]
            },
            {
              "id": "q04",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "When is overload selection performed?",
              "options": [
                {
                  "id": "a",
                  "text": "When the object is collected"
                },
                {
                  "id": "b",
                  "text": "At runtime only"
                },
                {
                  "id": "c",
                  "text": "After printing"
                },
                {
                  "id": "d",
                  "text": "At compile time"
                }
              ]
            },
            {
              "id": "q05",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Animal a = new Dog(); which speak executes?",
              "options": [
                {
                  "id": "a",
                  "text": "Dog implementation"
                },
                {
                  "id": "b",
                  "text": "Always Animal"
                },
                {
                  "id": "c",
                  "text": "Neither"
                },
                {
                  "id": "d",
                  "text": "Both automatically"
                }
              ]
            },
            {
              "id": "q06",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "A cast from Animal holding Cat to Dog does what?",
              "options": [
                {
                  "id": "a",
                  "text": "Creates a Dog"
                },
                {
                  "id": "b",
                  "text": "Throws ClassCastException"
                },
                {
                  "id": "c",
                  "text": "Returns false"
                },
                {
                  "id": "d",
                  "text": "Creates a second Cat"
                }
              ]
            },
            {
              "id": "q07",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "null instanceof Dog evaluates to:",
              "options": [
                {
                  "id": "a",
                  "text": "true"
                },
                {
                  "id": "b",
                  "text": "null"
                },
                {
                  "id": "c",
                  "text": "false"
                },
                {
                  "id": "d",
                  "text": "A runtime exception"
                }
              ]
            },
            {
              "id": "q08",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which statement is valid?",
              "options": [
                {
                  "id": "a",
                  "text": "new Shape() for an abstract Shape"
                },
                {
                  "id": "b",
                  "text": "An abstract method must have a body"
                },
                {
                  "id": "c",
                  "text": "An abstract class cannot have a constructor"
                },
                {
                  "id": "d",
                  "text": "Shape s = new Rectangle(3,4)"
                }
              ]
            },
            {
              "id": "q09",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What does a final instance method prevent?",
              "options": [
                {
                  "id": "a",
                  "text": "Overriding that method"
                },
                {
                  "id": "b",
                  "text": "Calling that method"
                },
                {
                  "id": "c",
                  "text": "All state changes"
                },
                {
                  "id": "d",
                  "text": "Overloading all methods"
                }
              ]
            },
            {
              "id": "q10",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Library has books. Best relationship?",
              "options": [
                {
                  "id": "a",
                  "text": "Library extends Book"
                },
                {
                  "id": "b",
                  "text": "Library contains Book objects"
                },
                {
                  "id": "c",
                  "text": "Book extends Library"
                },
                {
                  "id": "d",
                  "text": "Make all fields static"
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w07-weekly-quiz"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Weekly quiz — 10 questions"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w07-assignment",
      "title": "Weekly assignment — Employee payroll system (A01)",
      "blocks": [
        {
          "id": "java21-w07-assignment-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Your task",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine an application that needs to calculate pay for different kinds of employees. Each employee has a name, but not everyone has the same pay rule. This is a useful place to apply polymorphism.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Build a fictional classroom simulator. All money is stored as whole cents. Do not connect it to a real payroll, banking or tax service. Allow about 90 minutes.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 1 — Define the shared class",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Make an abstract class named Employee. Store a private final name. Check that the name is not null or blank in the constructor. Declare `public abstract long payCents();` so every concrete employee must supply its own calculation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 2 — Build three employee types",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use private final fields and constructors that call `super(name)`. Use `@Override` on each payCents method.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**SalariedEmployee:** a fixed, nonnegative monthly amount in cents. The method returns that amount.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**HourlyEmployee:** a nonnegative number of hours from 0 to 200 and a nonnegative number of cents per hour. Multiply hours by cents per hour.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**CommissionEmployee:** a nonnegative base amount plus 5% of nonnegative sales cents. Round the commission down to a whole cent. All monetary inputs must be at most 1,000,000,000 cents. Use long arithmetic to keep intermediate products in range. No tax or deductions are required.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 3 — Calculate the total without type checks",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create an Employee array with one object of each type. Use a loop to call payCents() on each object. Print each name and amount, and add the amounts to a total. Do not choose formulas with an if statement or instanceof; the employee classes already provide their own formulas.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sample values: fixed pay 300000; 40 hours at 5000 cents per hour gives 200000; base 100000 plus 5% of 600000 gives 130000. The total is 630000 cents.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 4 — Test your work",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Check zero amounts, negative amounts, blank names and invalid hours. Use clear names and keep calculations separate from display code. Submit the source, a README explaining how to run it and test evidence.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How your work will be marked",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- Correct individual pay calculations and total: 40 points.\n- Parent contract, overriding and polymorphic loop: 25 points.\n- Input checks and protected state: 20 points.\n- Clear code, tests and README: 15 points.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-assignment-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Alternative valid solutions are accepted. Your code does not have to match the instructor's code word for word.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-a01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit Employee payroll system",
          "prompt": "Submit your source, README and test evidence.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Payroll.java",
          "starter": "",
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence.",
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w07-a01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Weekly assignment — Employee payroll system (A01)"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w07-teachback",
      "title": "Teach-back and mastery (T01)",
      "blocks": [
        {
          "id": "java21-w07-teachback-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine another learner asks why `Animal a = new Dog()` runs Dog's speak method but cannot call a Dog-only method through a. Explain in your own words. Include declared type, runtime type, signature selection, dynamic dispatch and a safe type check. Use an example to show how the checked Dog reference identifies the same object. Submit for rubric review.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w07-t01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Teach-back and mastery (T01)",
          "prompt": "Explain to another learner why Animal a = new Dog() can call Dog.speak() but cannot call a Dog-only method through a unless the reference is safely narrowed. Include declared type, runtime type, signature selection, dynamic dispatch and a type check. Use your own words. Submit for rubric review. Review any incorrect answers before moving forward. Aim for at least 80% of checkpoints and 8/10 on the quiz; complete the experiments and practice, and submit the lab and assignment. The course's overall 70% passing grade and assessment weights remain unchanged.",
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "showPrompt": false
        },
        {
          "id": "java21-w07-teachback-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Review any mistakes and retry practice before moving on. Aim for at least 80% of checkpoints and 8/10 on the quiz. Complete the experiments, practice, laboratory and assignment. The overall course passing grade of 70% and existing assessment weights remain unchanged.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w07-t01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Teach-back and mastery (T01)"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w07-summary",
      "title": "Week summary",
      "blocks": [
        {
          "id": "java21-w07-summary-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You can now describe a relationship between classes using extends. Constructor chaining prepares one object. Overloading selects a signature before the program runs; overriding selects an implementation at runtime. A cast does not change the object. Use instanceof to check compatibility first. An abstract class can describe operations without providing all their bodies. Object is the common root class, final restricts extension or overriding, and composition fits a has-a relationship. Next week you will build on these ideas with interfaces and design principles.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Week summary"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false,
      "presentation": "guided-reading"
    }
  ],
  "groups": [
    {
      "id": "java21-w07-group-1",
      "title": "Week introduction",
      "screenIds": [
        "java21-w07-intro"
      ]
    },
    {
      "id": "java21-w07-group-2",
      "title": "Lesson 7.1 — Building related types",
      "screenIds": [
        "java21-w07-l01-s01",
        "java21-w07-l01-s02"
      ]
    },
    {
      "id": "java21-w07-group-3",
      "title": "Lesson 7.2 — One operation, different behavior",
      "screenIds": [
        "java21-w07-l02-s01",
        "java21-w07-l02-s02",
        "java21-w07-l02-s03"
      ]
    },
    {
      "id": "java21-w07-group-4",
      "title": "Lesson 7.3 — Type checks and abstract classes",
      "screenIds": [
        "java21-w07-l03-s01",
        "java21-w07-l03-s02",
        "java21-w07-l03-s03"
      ]
    },
    {
      "id": "java21-w07-group-5",
      "title": "Lesson 7.4 — Designing with care",
      "screenIds": [
        "java21-w07-l04-s01",
        "java21-w07-l04-s02"
      ]
    },
    {
      "id": "java21-w07-group-6",
      "title": "Guided laboratory — Shape hierarchy (LAB01)",
      "screenIds": [
        "java21-w07-lab"
      ]
    },
    {
      "id": "java21-w07-group-7",
      "title": "Practice set — from tracing to design",
      "screenIds": [
        "java21-w07-practice"
      ]
    },
    {
      "id": "java21-w07-group-8",
      "title": "Weekly quiz — 10 questions",
      "screenIds": [
        "java21-w07-quiz"
      ]
    },
    {
      "id": "java21-w07-group-9",
      "title": "Weekly assignment — Employee payroll system (A01)",
      "screenIds": [
        "java21-w07-assignment"
      ]
    },
    {
      "id": "java21-w07-group-10",
      "title": "Teach-back and mastery (T01)",
      "screenIds": [
        "java21-w07-teachback"
      ]
    },
    {
      "id": "java21-w07-group-11",
      "title": "Week summary",
      "screenIds": [
        "java21-w07-summary"
      ]
    }
  ]
};
