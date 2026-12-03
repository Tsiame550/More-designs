export const java21Week06 = {
  "id": "java21-w06",
  "title": "Classes and Objects",
  "contentVersion": "1.0",
  "lessons": [
    {
      "id": "java21-w06-intro",
      "title": "Java 21 | Week 06 — Classes and Objects",
      "blocks": [
        {
          "id": "java21-w06-intro-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "MORE Education • Volume II: Object-Oriented Programming • Clarity-First Edition",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-intro-clarity-2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Welcome to Week 06",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-intro-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "So far, you have learned to store information, make decisions, repeat instructions, write methods and use arrays and lists. You can now write programs that solve many small problems.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-intro-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This week we will learn how to keep related information and operations together. Imagine building a library program with many books and members. Instead of keeping all the information in unrelated variables, you will learn to organize it into classes and objects.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-intro-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You will create objects, give them starting values, protect their information, organize your Java files and compare objects. We will build each idea one step at a time.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-intro-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Before you start, make sure you understand variables, methods, Strings, arrays and ArrayList from Weeks 01–05. Plan about three hours for lessons, two for guided labs, two for practice, 30 minutes for the quiz and one to two hours for the assignment. Take breaks and repeat experiments when needed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-intro-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use Java 21. Some examples show only a class or a few instructions that belong inside another class. A **driver** is a small program with a main method that creates and uses the classes you are studying. Complete programs are supplied in the examples folder. Save public classes in files with matching names; you can also put non-public top-level classes in the same file as a driver.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-intro-b3",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "ObjectDemo.java",
          "href": "/img/courses/java21/week06/examples/ObjectDemo.java"
        },
        {
          "id": "java21-w06-intro-b4",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "TicketDemo.java",
          "href": "/img/courses/java21/week06/examples/TicketDemo.java"
        },
        {
          "id": "java21-w06-intro-b5",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "ValueDemo.java",
          "href": "/img/courses/java21/week06/examples/ValueDemo.java"
        },
        {
          "id": "java21-w06-intro-b6",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "packages/src/learning/app/Main.java",
          "href": "/img/courses/java21/week06/examples/packages/src/learning/app/Main.java"
        },
        {
          "id": "java21-w06-intro-b7",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "packages/src/learning/library/Book.java",
          "href": "/img/courses/java21/week06/examples/packages/src/learning/library/Book.java"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Java 21 | Week 06 — Classes and Objects"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false,
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w06-l01-s01",
      "title": "State, behavior, classes and objects",
      "blocks": [
        {
          "id": "java21-w06-l01-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why keep information together?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine that you are writing a program for a library. The library has three books. Each book has a title and a number of copies that are available to borrow.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You could create separate variables for every book, such as `title1`, `copies1`, `title2` and `copies2`. This works for a small example. But as the library grows, it becomes harder to remember which variables belong to which book. You might change the wrong copy count.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We need a way to keep the information about one book together with the instructions that work on that information.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **object** is an individual thing that a Java program creates and manages. It can hold information and provide operations that work on that information. A book, a timetable or even an order can be represented by an object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The information an object holds at a particular moment is called its **state**. The operations it can perform are called its **behavior**. A book's available copy count is part of its state; borrowing a copy is part of its behavior.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A class describes what objects of a type are like",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Before creating books, we tell Java what information each book needs and what it can do. This description is called a **class**. A class defines a type of object. An individual object created from that class is also called an **instance**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Think of a blank library registration form. The form describes what information every book record should have. Filling in two copies of the form gives two separate records. In the same way, one class can describe many objects. The analogy is not exact: classes can also hold shared information, as we will learn later.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Organizing a program around objects and their responsibilities is called **object-oriented programming (OOP)**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Write your first class",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-12",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Book {\n    String title;\n    int copies;\n    void borrow() {\n        if (copies > 0) copies--;\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w06-l01-s01-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The word `class` tells Java we are defining a type called `Book`. The braces enclose the definition.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`String title` and `int copies` are variables declared inside the class, outside its methods. A variable declared in this part of a class is called a **field**. These are **instance fields**, so every Book object gets its own title and copy count.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The method `borrow()` checks if copies are available. If the count is greater than zero, `copies--` subtracts one. This is an **instance method** because it works on the particular object used to call it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We have described a book, but we have not created one yet.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Create two independent objects",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Put these instructions inside `main`:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-19",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Book first = new Book();\nfirst.title = \"Java\";\nfirst.copies = 3;\nBook second = new Book();\nsecond.title = \"Math\";\nsecond.copies = 2;\nfirst.borrow();\nSystem.out.println(first.copies);\nSystem.out.println(second.copies);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w06-l01-s01-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read `Book first = new Book();` carefully. `new Book()` creates one object. The variable `first` stores a **reference**, a value that identifies that object. It does not contain the whole object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The dot in `first.title` selects a field of the object identified by `first`. The dot in `first.borrow()` selects a method of that object. We assign the first book three copies and the second two copies.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When `first.borrow()` runs, only the first book loses a copy. The two printed lines are `2` and `2`. Even though the counts are now equal, the books are separate objects.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-23",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week06-clarity/objects.svg",
          "fallbackSrc": "/img/courses/java21/week06-clarity/objects.png",
          "alt": "One class, two independent objects.",
          "caption": "One class, two independent objects.",
          "equivalent": "One class, two independent objects.",
          "showEquivalent": false
        },
        {
          "id": "java21-w06-l01-s01-clarity-24",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The labels in the picture identify objects for learning purposes. They are not real addresses in memory. Our first class allows direct field access so that you can see how fields work. We will protect the fields later.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-25",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s01-clarity-26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose which book to borrow from. Predict both copy counts, then submit your prediction and follow the instructions one at a time. Watch which object's field changes.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-i01",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I01",
          "componentType": "week06-lab",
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
          "id": "java21-w06-l01-s01-clarity-28",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C01:** If first and second are separate Book objects, does first.borrow() change second.copies? Explain.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-c01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C01",
          "prompt": "If first and second are separate Book objects, does first.borrow() change second.copies? Explain.",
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
        "java21-w06-i01",
        "java21-w06-c01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "State, behavior, classes and objects"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w06-l01-s02",
      "title": "Constructing valid starting state",
      "blocks": [
        {
          "id": "java21-w06-l01-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why give an object its starting information at creation?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine creating a student record. You want every student to have a name and a mark. In the previous screen, we created a book and then filled in its fields separately. What if we forget one of those assignments?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java gives instance fields starting values automatically: `int` starts at zero, `boolean` starts at false, and a reference starts at `null` (it identifies no object). These are called **default values**. They might not be useful for our program.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java allows us to prepare an object as part of creating it. A **constructor** is a special declaration in a class that initializes a new object. To initialize something means to give it its starting information. A constructor has the same name as the class and has no return type, not even `void`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Write a constructor for Student",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Student {\n    String name;\n    int mark;\n    Student(String name, int mark) {\n        this.name = name;\n        this.mark = mark;\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w06-l01-s02-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The two parameters, `name` and `mark`, receive values when we create a Student. The class fields have the same names as the parameters. How can Java tell which one we mean?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`this` is a keyword that refers to the current object. In `this.name = name`, the left side means the object's name field. The right side means the parameter named `name`. If we wrote `name = name`, Java would assign the parameter to itself and leave the field unchanged.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When we write `new Student(\"Ada\", 82)`, Java allocates space for one Student object, runs the constructor using the two argument values and gives us a reference to that object. Each successful `new` expression creates a separate object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Can we create a Student without arguments?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When we declare no constructors at all, Java supplies a **default constructor** with no parameters. But once we declare our own constructor, Java no longer supplies that default. Our current Student class has only a two-argument constructor, so `new Student()` does not compile.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We can write our own constructor with no parameters if we need one. It is a no-argument constructor, not the compiler-provided default constructor.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Reuse the initialization instructions",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sometimes we want to provide only a name and start the mark at zero. We could write the field assignments again, but that creates duplicated instructions. Java lets us define several constructors with different parameter lists. This is called **constructor overloading**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Add the following constructor inside the same Student class:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-16",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Student(String name) {\n    this(name, 0);\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w06-l01-s02-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`this(name, 0)` asks another constructor in the same class to finish the initialization. This is called **constructor chaining**. In Java 21, the call must be the first statement in this constructor.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When we write `new Student(\"Neo\")`, the one-argument constructor receives Neo and passes Neo and 0 to the two-argument constructor. Only one Student object is created. Both constructors work on that same object. Java does not allow constructors to call one another in an endless cycle.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-19",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week06-clarity/construct.svg",
          "fallbackSrc": "/img/courses/java21/week06-clarity/construct.png",
          "alt": "Constructor delegation for a single object.",
          "caption": "Constructor delegation for a single object.",
          "equivalent": "Constructor delegation for a single object.",
          "showEquivalent": false
        },
        {
          "id": "java21-w06-l01-s02-clarity-20",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the constructor",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s02-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Select the one-argument example first. Predict the number of objects and the final mark. Step through the creation and watch the fields receive values. Then try the two-argument example. Later we will add checks that reject invalid starting values.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-i02",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I02",
          "componentType": "week06-lab",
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
          "id": "java21-w06-l01-s02-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C02:** A class declares only Student(String name, int mark). Why does new Student() fail to compile?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-c02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C02",
          "prompt": "A class declares only Student(String name, int mark). Why does new Student() fail to compile?",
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
        "java21-w06-i02",
        "java21-w06-c02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Constructing valid starting state"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w06-l01-s03",
      "title": "References, aliasing and null",
      "blocks": [
        {
          "id": "java21-w06-l01-s03-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Does giving an object a second name create a new object?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Recall what happened when we assigned one array variable to another in Week 05. Java copied the reference, not the entire array. The same rule applies to other objects.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine two people have the same library book number written on different pieces of paper. They can both use that number to find the same book record. Having two pieces of paper does not create two books.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When two or more references identify the same object, we call this **aliasing**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow three Student variables",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Student a = new Student(\"Ada\", 82);\nStudent b = a;\nb.mark = 90;\nStudent c = new Student(\"Ada\", 82);\nSystem.out.println(a.mark); // 90\nSystem.out.println(c.mark); // 82",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w06-l01-s03-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first line creates one Student with a mark of 82. The second line copies its reference into `b`. No new Student is created. Both `a` and `b` identify the same object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`b.mark = 90` changes that object's mark. Reading `a.mark` now gives 90. The fourth line uses `new`, so `c` identifies a different object. Its mark is still 82. The program displays 90 and 82 on separate lines.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-9",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week06-clarity/references.svg",
          "fallbackSrc": "/img/courses/java21/week06-clarity/references.png",
          "alt": "Two reference variables pointing to the same object.",
          "caption": "Two reference variables pointing to the same object.",
          "equivalent": "Two reference variables pointing to the same object.",
          "showEquivalent": false
        },
        {
          "id": "java21-w06-l01-s03-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What does null mean?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The value `null` means that a reference identifies no object. It does not mean a blank Student or a Student with a mark of zero.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If we write `b = null;`, only the reference in `b` changes. The reference in `a` remains unchanged, so `a.mark` still gives 90.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Using a reference to access an object's fields or methods is called **dereferencing**. Trying to read `b.mark` after `b = null` causes a problem during execution called `NullPointerException`. If a missing object is a valid possibility in your program, check `b != null` before accessing it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What happens when a reference is passed to a method?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java always passes argument values by copying them. This rule is called **pass-by-value**, which you learned in Week 04. For an object reference, the copied value is the reference. A method can change a field of the same object through its copy, but assigning its parameter a different reference does not change the caller's variable.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What happens when nobody can reach an object?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java manages object memory automatically. If the running program can no longer reach an object, it may become eligible for removal from memory. This process is called **garbage collection**. It does not necessarily happen immediately. It is not a substitute for closing files or other external resources; we will study those in Week 09.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Our diagrams show which references identify which objects, not the JVM's exact memory layout.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Test the difference",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l01-s03-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Compare the scenario where two variables share an object with the scenario where each variable receives a new object. Predict the mark of `a` after `b` is cleared. Watch what happens at each step.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-i03",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I03",
          "componentType": "week06-lab",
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
          "id": "java21-w06-l01-s03-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C03:** After b = a, b.mark = 90 and b = null, what is a.mark, and does a become null?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-c03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C03",
          "prompt": "After b = a, b.mark = 90 and b = null, what is a.mark, and does a become null?",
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
        "java21-w06-i03",
        "java21-w06-c03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "References, aliasing and null"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w06-l02-s01",
      "title": "Encapsulation and access modifiers",
      "blocks": [
        {
          "id": "java21-w06-l02-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why should we protect an object's information?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a classroom banking program. An account starts with 100 fictional units. We want to allow deposits and withdrawals, but we must never allow a negative balance.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If another part of the program can write any number directly into `balance`, it can break that rule. Instead, we can ask other code to use methods that check a request before changing the balance.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Keeping an object's information and operations together, and controlling how other code accesses or changes that information, is called **encapsulation**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A rule that must remain true for every valid object is called an **invariant**. In our account example, `balance >= 0` is an invariant.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Tell Java who may use a field or method",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **access modifier** is a keyword that controls which code may access a declaration. A **package** is a named group of Java classes; we will create packages in the next lesson. A **subclass** is a class based on another class, which we will study in Week 07.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- `private`: code inside the enclosing top-level class (including nested classes) can access the member, but unrelated classes cannot.\n- No access modifier: code in the same package can access the member. This is called package access.\n- `protected`: code in the same package can access it, and subclasses outside the package can access it under specific rules.\n- `public`: code that can access the declaring class can access the member, subject to Java's module rules.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A top-level class is a class that is not declared inside another class. It may be public or have package access; it cannot be private or protected.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **getter** is a method that gives back a value. A **setter** is a method that changes a field according to rules. Not every field needs a setter. For an account, it is better to provide `deposit` and `withdraw` than a method that accepts any balance.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build a protected account",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-12",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class BankAccount {\n    private int balance;\n    BankAccount(int opening) {\n        if (opening < 0) throw new IllegalArgumentException(\"Negative opening\");\n        balance = opening;\n    }\n    public int getBalance() { return balance; }\n    public boolean deposit(int amount) {\n        if (amount <= 0 || amount > Integer.MAX_VALUE - balance) return false;\n        balance += amount;\n        return true;\n    }\n    public boolean withdraw(int amount) {\n        if (amount <= 0 || amount > balance) return false;\n        balance -= amount;\n        return true;\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w06-l02-s01-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start with `private int balance`. Other unrelated classes cannot directly assign a new value to this field.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The constructor checks the opening amount first. If it is negative, `throw new IllegalArgumentException(...)` stops normal construction and reports an unacceptable argument. An **exception** is an object Java uses to represent a problem that interrupts normal execution. We will study handling exceptions in Week 09.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`getBalance()` reads the balance and returns it without allowing callers to write directly to the field.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow a deposit",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose the balance is 100 and the deposit is 40. The first check asks whether the amount is zero or negative. The next check asks whether adding it would exceed `Integer.MAX_VALUE`, the largest `int` you learned about in Week 02. This prevents overflow. If either check fails, the method returns false without changing the balance. Otherwise it adds the amount and returns true.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-18",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow a withdrawal",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose the balance is 100 and the requested withdrawal is 120. The amount is larger than the balance. Java returns false before reaching the subtraction, leaving the balance at 100.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If a separate class tries `account.balance = -100;`, the compiler rejects the direct access. This is how the class controls normal access to its fields. It is not a security system for real bank accounts. Real financial applications require authorization, precise currency handling and transaction controls; this lesson uses fictional whole units only.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-21",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week06-clarity/encapsulation.svg",
          "fallbackSrc": "/img/courses/java21/week06-clarity/encapsulation.png",
          "alt": "Requests must pass through public methods to change private balance.",
          "caption": "Requests must pass through public methods to change private balance.",
          "equivalent": "Requests must pass through public methods to change private balance.",
          "showEquivalent": false
        },
        {
          "id": "java21-w06-l02-s01-clarity-22",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Test the validation gate",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s01-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose an operation. Predict whether it succeeds and what the balance will be afterward. Then step through the check. Notice that the field changes only when the operation is accepted.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-i04",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I04",
          "componentType": "week06-lab",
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
          "id": "java21-w06-l02-s01-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C04:** An account has balance 100. withdraw(120) is called. What does it return and what is the resulting balance?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-c04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C04",
          "prompt": "An account has balance 100. withdraw(120) is called. What does it return and what is the resulting balance?",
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
        "java21-w06-i04",
        "java21-w06-c04"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Encapsulation and access modifiers"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w06-l02-s02",
      "title": "Instance members, static members and constants",
      "blocks": [
        {
          "id": "java21-w06-l02-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Does every piece of information need a separate copy?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a program that creates tickets for an event. Each ticket needs its own ID. But the total number of tickets created should be one shared number, not a separate counter in every ticket.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A field or method declared in a class is called a **member**. Instance members belong to individual objects. A **static member** belongs to the class itself rather than to a particular object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For one loaded class, a static field has one shared value. A static method has no current object (`this`). It cannot directly read an instance field unless it has a reference to an object. Use the class name to call static members, so that this difference is clear.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s02-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Create a Ticket class",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s02-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Ticket {\n    static final int MAX_TICKETS = 100;\n    private static int created = 0;\n    private final int id;\n    Ticket() {\n        if (created >= MAX_TICKETS) {\n            throw new IllegalStateException(\"Sold out\");\n        }\n        created++;\n        id = created;\n    }\n    public int getId() { return id; }\n    public static int getCreated() { return created; }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w06-l02-s02-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`MAX_TICKETS` is shared by the class. It is declared with `static final`. The word `final` on a field means the field can only be assigned once. A value that is not meant to be changed is called a **constant**. Static final fields are commonly used for class-wide constants.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`created` is the shared counter. Each time a Ticket is created successfully, the constructor increases it by one. If the counter has reached the limit, it throws `IllegalStateException` to report that a ticket cannot be created in the current situation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`id` is a final instance field. Every ticket gets its own ID when it is created. Unlike `created`, this field does not belong to all tickets together.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s02-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read the result",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In `main`, create three tickets: `Ticket a = new Ticket();`, `Ticket b = new Ticket();`, and `Ticket c = new Ticket();`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s02-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Their individual IDs are 1, 2 and 3. `Ticket.getCreated()` gives 3 because the method reads the shared counter. No particular ticket owns that counter.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s02-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This also explains why the conventional `main` method is static: Java can start it without first creating an object of the class that contains it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s02-clarity-14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Two limits to remember",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A final reference field cannot be assigned another reference, but the object it identifies may still change. We will return to this idea when studying immutable objects.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s02-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The ticket counter exists only during the current running program. It does not automatically save its value when the program closes. The example also assumes instructions run one at a time; running several tasks at once requires additional care, covered in Week 12.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s02-clarity-17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try creating tickets",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Select a scenario and predict the final ID and shared count. Watch the counter increase while each ticket keeps its own assigned ID.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-i05",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I05",
          "componentType": "week06-lab",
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
          "id": "java21-w06-l02-s02-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C05:** After creating three Ticket objects from a fresh program, what are the third object's id and Ticket.getCreated()? Which of these values is shared?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-c05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C05",
          "prompt": "After creating three Ticket objects from a fresh program, what are the third object's id and Ticket.getCreated()? Which of these values is shared?",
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
        "java21-w06-i05",
        "java21-w06-c05"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Instance members, static members and constants"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w06-l02-s03",
      "title": "Packages, imports and file organization",
      "blocks": [
        {
          "id": "java21-w06-l02-s03-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why put classes into groups?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a large school program with classes for students, teachers, library books and payments. Putting every file into one folder makes the project harder to manage. Two different parts of the project might even need a class with the same name.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java uses a **package** to give related classes a named group. A package also gives classes a naming context, called a **namespace**, so two classes with the same simple name can still be distinguished.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For example, a class named Book in the package `learning.library` has the complete name `learning.library.Book`. This is called its **fully qualified name**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 1 — Create the library class",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "// File: src/learning/library/Book.java\npackage learning.library;\npublic class Book {\n    private final String title;\n    public Book(String title) { this.title = title; }\n    public String getTitle() { return title; }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w06-l02-s03-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The package declaration tells Java that Book belongs to `learning.library`. Package names normally use lowercase letters. The class is public, so another package can use it if access is allowed. Its filename must be `Book.java` with matching capitalization.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 2 — Use Book in another package",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "// File: src/learning/app/Main.java\npackage learning.app;\nimport learning.library.Book;\npublic class Main {\n    public static void main(String[] args) {\n        Book b = new Book(\"Java\");\n        System.out.println(b.getTitle());\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w06-l02-s03-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Main belongs to the `learning.app` package. The `import learning.library.Book;` line lets us use the simple name Book instead of typing `learning.library.Book` every time. An **import** makes a type's simple name available in the source file; it does not install or copy a library.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java automatically makes types from `java.lang`, such as String and System, available by their simple names. Types in the same package are also available by simple name. If two types you need have the same simple name, use the fully qualified name for at least one.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 3 — Organize the files",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The folder `src` is our **source root**, the starting folder for package paths. Inside it, the package name `learning.library` becomes the folder path `learning/library`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-14",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week06-clarity/packages.svg",
          "fallbackSrc": "/img/courses/java21/week06-clarity/packages.png",
          "alt": "Source folders and the compiled package tree.",
          "caption": "Source folders and the compiled package tree.",
          "equivalent": "Source folders and the compiled package tree.",
          "showEquivalent": false
        },
        {
          "id": "java21-w06-l02-s03-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If you use an editor that manages Java projects, create packages under the source root rather than unrelated folders. Avoid keeping every class in the unnamed package once your project grows.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 4 — Compile the two classes",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Open a terminal at the project root, the folder containing `src`. Enter:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-18",
          "type": "code",
          "contentVersion": "1.0",
          "text": "javac -d out src/learning/library/Book.java src/learning/app/Main.java",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w06-l02-s03-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The `-d out` option tells the compiler to store the compiled classes inside `out`. It creates the package folders there as needed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-20",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 5 — Run the program",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-21",
          "type": "code",
          "contentVersion": "1.0",
          "text": "java -cp out learning.app.Main",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w06-l02-s03-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The `-cp out` option tells Java where to look for compiled classes. This search location is called the **classpath**. Use Main's full class name, including its package, without `.class` at the end.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The program prints `Java`. If Java cannot find the class, check that your terminal is at the project root and that the compiled package tree matches the picture.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l02-s03-clarity-24",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C06:** What command runs learning.app.Main when the compiled files are inside out?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-c06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C06",
          "prompt": "What command runs learning.app.Main when the compiled files are inside out?",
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
        "java21-w06-c06"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Packages, imports and file organization"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w06-l03-s01",
      "title": "toString and object identity",
      "blocks": [
        {
          "id": "java21-w06-l03-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What should happen when we print an object?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose you create a Book with the title Java. You might expect `System.out.println(book)` to display that title. But Java needs to know how you want the entire object described as text.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The method `toString()` returns a String describing an object. Every ordinary Java class has access to methods from `Object`, the general base class of Java objects. We will explore how classes receive methods from other classes in Week 07.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If we do not write our own `toString`, the default version usually produces the class name, an `@` sign and the hash code in hexadecimal (base 16). This is not a reliable physical memory address and may not be helpful to a reader.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s01-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Give a book a useful text description",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s01-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Add this method to a Book class that has a title field:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s01-clarity-7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "@Override\npublic String toString() {\n    return \"Book[title=\" + title + \"]\";\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w06-l03-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **annotation** is a marker that gives Java or its tools extra information. `@Override` asks the compiler to check that we are correctly replacing an existing method with our own version. The method returns a String such as `Book[title=Java]`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If the class has a constructor accepting a title, printing `new Book(\"Java\")` now displays that description. Do not include passwords or other secret information in descriptions or logs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s01-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Is the same book the same as an equal book?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s01-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine two different copies of a book record, both with the title Java. They contain the same title, but they are not the very same object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s01-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Identity** asks whether two references identify the very same object. For reference variables, `a == b` compares identity.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s01-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Equality** asks whether objects should be considered equal according to the rules of their class. Java provides the `equals` method for this. The default `Object.equals` compares identity. Unless Book provides its own equality rule, two independently created Book objects with the same title produce false for both `==` and `equals`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In the next screen we will define a meaningful value comparison ourselves.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C07:** Two distinct Book objects contain the same title and neither overrides equals. What are the results of a == b and a.equals(b)?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-c07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C07",
          "prompt": "Two distinct Book objects contain the same title and neither overrides equals. What are the results of a == b and a.equals(b)?",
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
        "java21-w06-c07"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "toString and object identity"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w06-l03-s02",
      "title": "equals and hashCode as a contract",
      "blocks": [
        {
          "id": "java21-w06-l03-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "When should two different objects count as equal?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine two student records refer to a course with code JAVA101. The program creates two CourseCode objects at different times. They are different objects, but we want them to represent the same course code if their text is equal.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We can define this rule using `equals`. Java also requires us to provide a matching rule for `hashCode`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **hash code** is an integer associated with an object. Some Java tools use it to narrow down where to look for matching values. We will study these tools in Week 10. A matching hash code is not proof that two objects are equal. Two different values may have the same hash code; this is called a **collision**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A rule that other code can rely on is called a **contract**. Java's equality contract requires equal objects to have equal hash codes. It does not require objects with equal hash codes to be equal.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Define a value type for course codes",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "final class CourseCode {\n    private final String code;\n    CourseCode(String code) {\n        this.code = java.util.Objects.requireNonNull(code);\n    }\n    @Override public boolean equals(Object other) {\n        if (this == other) return true;\n        if (other == null || getClass() != other.getClass()) return false;\n        CourseCode c = (CourseCode) other;\n        return code.equals(c.code);\n    }\n    @Override public int hashCode() { return code.hashCode(); }\n    @Override public String toString() { return code; }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w06-l03-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`final` on a class prevents other classes from extending it (creating a more specialized class based on it). This keeps the equality rule straightforward. `Objects.requireNonNull(code)` rejects a missing code instead of allowing a null value into the object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Walk through equals one check at a time",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "First, `this == other` asks whether both references identify the same object. If they do, the method returns true.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Next, it checks whether `other` is null or has a different actual class. `getClass()` tells us the class of an object while the program runs. The method returns false if either check fails.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "After those checks, `(CourseCode) other` tells Java to treat the reference as a CourseCode. This is called a **cast**. We will explore casting in Week 07.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Finally, `code.equals(c.code)` compares the contents of the two Strings. Equal text gives true. The `hashCode()` method uses that same text field to calculate the hash. This is why equal CourseCode objects receive equal hash codes.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For a class comparing several fields, `Objects.hash(field1, field2, ...)` can help calculate a matching hash code. `Objects.equals(a, b)` compares values while safely handling null references.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Rules an equality method must follow",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- Reflexive: an object equals itself.\n- Symmetric: if a equals b, b also equals a.\n- Transitive: if a equals b and b equals c, then a equals c.\n- Consistent: repeating the comparison gives the same result while the information used in the comparison stays unchanged.\n- Comparing an object with null gives false.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose fields that describe the value and do not change unexpectedly. Whenever you change an equality method, review its hashCode method as well. Do not depend on a particular numeric hash value in your application.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-18",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Compare references and values",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l03-s02-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try the different CourseCode scenarios. Predict the result of `==` and `equals` before stepping through the checks. Remember that equal values do not require the same object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-i06",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I06",
          "componentType": "week06-lab",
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
          "id": "java21-w06-l03-s02-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C08:** If a.equals(b) is true, what must be true of their hash codes? Does the reverse implication hold?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-c08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C08",
          "prompt": "If a.equals(b) is true, what must be true of their hash codes? Does the reverse implication hold?",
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
        "java21-w06-i06",
        "java21-w06-c08"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "equals and hashCode as a contract"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w06-l04-s01",
      "title": "Immutable objects and defensive copies",
      "blocks": [
        {
          "id": "java21-w06-l04-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if we want information that cannot change?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose a program saves a snapshot of a student's scores. After saving it, we want the snapshot to keep the same values even if someone changes the original array.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **immutable object** is an object whose observable state cannot change after it has been created. This means that another reference to that object cannot unexpectedly change the value we see.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A final field is useful, but it does not solve the whole problem. A final reference cannot be assigned a different reference. If it identifies an array, however, the values inside that array may still change.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s01-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Keep a separate copy",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s01-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **defensive copy** is an independent copy made to prevent outside code from changing internal information through a shared reference. For our scores, we need to copy the array when it enters the object and again when we give it back.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s01-clarity-7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "final class Scores {\n    private final int[] values;\n    Scores(int[] input) {\n        values = java.util.Arrays.copyOf(input, input.length);\n    }\n    public int[] getValues() {\n        return java.util.Arrays.copyOf(values, values.length);\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w06-l04-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The class is final so other classes cannot extend it. The field is private and final. The constructor makes a new array using `Arrays.copyOf(input, input.length)`. The object stores the copy rather than the caller's array.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The getter also makes a copy. If it returned `values` directly, outside code could change the internal array through that reference, even though the field itself is final.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s01-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why are two copies necessary?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s01-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Think of a caller who creates an array containing 7 and 9. If the constructor stores the caller's reference directly, changing the first element afterward also changes the object's internal value. Copying on input prevents that.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s01-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Now imagine the caller asks for the values. Returning the original internal array would give the caller another way to modify it. Copying on output prevents that second route.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s01-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if an array contains objects?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Here, the array contains integers. Copying those integers gives us independent elements. A **shallow copy** copies the elements themselves; if those elements are references to mutable objects, the references still identify the same objects. You may need to copy or protect the individual objects too. Strings are already immutable.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "To build an immutable class, keep fields private, initialize them completely, avoid operations that change observable state, prevent uncontrolled subclassing and copy mutable information where necessary. A variable holding an immutable object can still be reassigned unless the variable is final; that does not change the old object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s01-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Test the copy choices",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s01-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose whether to copy on input and output. Predict the internal values after outside code changes an array. Follow the references and see which changes reach the object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-i07",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I07",
          "componentType": "week06-lab",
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
          "id": "java21-w06-l04-s01-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C09:** Why is private final int[] values alone insufficient to make Scores immutable?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-c09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C09",
          "prompt": "Why is private final int[] values alone insufficient to make Scores immutable?",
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
        "java21-w06-i07",
        "java21-w06-c09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Immutable objects and defensive copies"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w06-l04-s02",
      "title": "Records as compact value types",
      "blocks": [
        {
          "id": "java21-w06-l04-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if a class only needs to carry values?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine storing a position on a map with two numbers, x and y. We could write a normal class with fields, a constructor, getters, equals, hashCode and toString. Java provides a shorter way to express this common kind of class.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **record** is a special Java class designed to carry a fixed set of named values. Each named value is called a **component**. Java supplies private final component fields, a constructor, methods to read the components and implementations of equals, hashCode and toString. A record is implicitly final: other classes cannot extend it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s02-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Create a record",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s02-clarity-5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "record Point(int x, int y) { }",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w06-l04-s02-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`Point p = new Point(2, 3);` creates a Point whose x component is 2 and y component is 3. A method that reads a component is called an **accessor**. Java generates `x()` and `y()`, not `getX()` and `getY()`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s02-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If we create another Point with values 2 and 3, `p == new Point(2, 3)` gives false because they are distinct objects. But `p.equals(new Point(2, 3))` gives true because the components are equal. Printing p normally displays `Point[x=2, y=3]`. Use that for reading, not as a file format to parse later.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s02-clarity-8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Check values when a record is created",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A record can have methods and rules for valid data. A **compact constructor** is a shorter record constructor that allows us to check component parameters before Java assigns them to fields.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s02-clarity-10",
          "type": "code",
          "contentVersion": "1.0",
          "text": "record Mark(String name, int score) {\n    Mark {\n        if (name == null || name.isBlank() || score < 0 || score > 100) {\n            throw new IllegalArgumentException(\"Invalid mark\");\n        }\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w06-l04-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This constructor refuses a null name, an empty or blank name, and a score outside 0 through 100. The checks use the Boolean operators from Week 02. If a check fails, Java throws IllegalArgumentException. Otherwise Java assigns the component values automatically. A public record requires a public compact constructor.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s02-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Does a record always make its contents immutable?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s02-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The components are final, but a component that refers to an array or another changeable object can still identify something whose contents change. For immutable components such as String and int, this is not a problem.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For a list, `List.copyOf` can produce an unmodifiable snapshot (a list whose contents cannot be added, removed or replaced through that list), but changeable objects inside it can still change. We will study lists in more detail in Week 10.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use a normal class for a BankAccount because its balance changes. Use a record for a fixed coordinate or a snapshot of a mark.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s02-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try the record explorer",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-l04-s02-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Compare separate Point objects and test valid and invalid Mark construction. Submit a prediction before observing each result.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-i08",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Interactive experiment I08",
          "componentType": "week06-lab",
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
          "id": "java21-w06-l04-s02-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C10:** For two independently created Point(2,3) records, what are the results of == and equals? What method reads x?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-c10",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Checkpoint C10",
          "prompt": "For two independently created Point(2,3) records, what are the results of == and equals? What method reads x?",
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
        "java21-w06-i08",
        "java21-w06-c10"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Records as compact value types"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w06-lab01-screen",
      "title": "BankAccount",
      "blocks": [
        {
          "id": "java21-w06-lab01-screen-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Guided laboratory — Three collaborating models",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab01-screen-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Now you will create three classes of your own. For each lab, write the class first, then a driver with a main method. Predict the results before running it. Test valid and invalid values separately.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab01-screen-clarity-3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 1 — Create the account",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab01-screen-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Give BankAccount a private balance and a constructor that rejects negative opening amounts. Add getBalance(), deposit(int) and withdraw(int). Use the validation and overflow rules from Lesson 6.2. Return true for a successful operation and false for a rejected request.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab01-screen-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 2 — Follow a transaction sequence",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab01-screen-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start with 100 fictional units. Deposit 40, withdraw 25, attempt to withdraw 200 and attempt to deposit 0. Print each operation result and the final balance. Predict which operations succeed first.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab01-screen-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 3 — Test the limits",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab01-screen-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try opening with 0 and Integer.MAX_VALUE. Reject negative opening amounts, overflow and invalid requests without changing valid state. Submit the class, driver and boundary tests. If a live runner is unavailable, run locally and submit your output for review.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "BankAccount",
          "prompt": "Create a standalone BankAccount class and a driver. Give it a private balance, a constructor that rejects negative opening amounts, getBalance(), deposit(int) and withdraw(int). Use the rules from Lesson 6.2, including overflow protection. Walk through the following scenario manually before executing: open with 100, deposit 40, withdraw 25, reject withdraw 200, reject deposit 0. Print each operation result and the final balance. Try opening with 0 and Integer.MAX_VALUE; reject overflow and invalid arguments without changing state. Use fictional values only. Submit your class, driver and evidence of boundary tests. If a live runner is unavailable, run locally and submit the output for review.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "BankAccount.java",
          "starter": "",
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence.",
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w06-lab01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "BankAccount"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w06-lab02-screen",
      "title": "Student",
      "blocks": [
        {
          "id": "java21-w06-lab02-screen-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 1 — Protect student information",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab02-screen-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Give Student a private final name and private mark. Reject null or blank names and marks outside 0–100 in the constructor. Add getName(), getMark(), setMark(int) returning false for invalid marks, and hasPassed() returning true for marks at least 50.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab02-screen-clarity-3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 2 — Create two students",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab02-screen-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create Ada with 49 and Neo with 80. Raise Ada's mark to 50 and try setting Neo's mark to 101. Print both marks and pass states. Check that the objects remain independent.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab02-screen-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 3 — Test the limits",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab02-screen-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Test 0, 49, 50 and 100, as well as invalid values. Submit code and a table of expected and actual results.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Student",
          "prompt": "Design Student with a private final name and private mark. Reject null/blank names and marks outside 0–100 during construction. Add getName(), getMark(), setMark(int) returning false for an invalid mark, and hasPassed() which returns true for marks >= 50. Create two students Ada (49) and Neo (80). Raise Ada to 50, try setting Neo to 101, then print their marks and pass states. Confirm independent state and exact boundaries 0,49,50,100. Submit code and a table of tests.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Student.java",
          "starter": "",
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence.",
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w06-lab02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Student"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w06-lab03-screen",
      "title": "Book",
      "blocks": [
        {
          "id": "java21-w06-lab03-screen-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 1 — Keep stock valid",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab03-screen-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create Book with a private final title, private final totalCopies and private availableCopies. Reject null or blank titles and negative totals. Provide getters for all three fields. borrow() returns false when no copies are available. returnCopy() returns false when all copies are already present. Otherwise each operation updates the count and returns true.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab03-screen-clarity-3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 2 — Test the operations",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab03-screen-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create a Book with two copies. Borrow three times and return three times. Print the result and available count after every request. Test a book with zero copies.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab03-screen-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 3 — Explain your design",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab03-screen-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Explain why letting callers assign availableCopies directly could break the rule `0 <= availableCopies <= totalCopies`. Submit code and test evidence.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-lab03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Book",
          "prompt": "Design a Book with a private final title, private final totalCopies and private availableCopies. Reject blank/null title or a negative total. borrow() returns false if no copies are available; returnCopy() returns false if all copies are already present. Getters return the title, total and available count. Create a Book with two copies. Borrow three times; return three times. Print the success/failure and available count after each operation. Test a book with zero copies. Explain why allowing callers to set availableCopies directly would break the invariant 0 <= availableCopies <= totalCopies.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Book.java",
          "starter": "",
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence.",
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w06-lab03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Book"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w06-practice",
      "title": "Practice set — Submit each response separately",
      "blocks": [
        {
          "id": "java21-w06-practice-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P01:** Explain class versus object, and give two independent instances of a class not shown in the lesson.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-p01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P01",
          "prompt": "Explain class versus object, and give two independent instances of a class not shown in the lesson.",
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
          "id": "java21-w06-practice-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P02:** Write a Counter class with a private int value initially 0, a getter and increment() which adds one unless value is Integer.MAX_VALUE. Create two counters and increment only the first twice; show both values.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-p02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P02",
          "prompt": "Write a Counter class with a private int value initially 0, a getter and increment() which adds one unless value is Integer.MAX_VALUE. Create two counters and increment only the first twice; show both values.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Counter.java",
          "starter": "",
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence.",
          "showPrompt": false
        },
        {
          "id": "java21-w06-practice-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P03:** Write a Product class with fields String name and int quantity, a two-argument constructor and a one-argument constructor delegating with this(name,0). Construct Product(\"Pen\") and Product(\"Book\",4); print quantities. No validation required for this exercise.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-p03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P03",
          "prompt": "Write a Product class with fields String name and int quantity, a two-argument constructor and a one-argument constructor delegating with this(name,0). Construct Product(\"Pen\") and Product(\"Book\",4); print quantities. No validation required for this exercise.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Product.java",
          "starter": "",
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence.",
          "showPrompt": false
        },
        {
          "id": "java21-w06-practice-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P04:** Trace: Student a = new Student(\"Ada\",60); Student b = a; b.mark = 75; b = new Student(\"Neo\",40); What are a.mark and b.mark? Use the introductory Student with accessible fields.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-p04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P04",
          "prompt": "Trace: Student a = new Student(\"Ada\",60); Student b = a; b.mark = 75; b = new Student(\"Neo\",40); What are a.mark and b.mark? Use the introductory Student with accessible fields.",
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
          "id": "java21-w06-practice-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P05:** A private balance is 100. A setter permits setBalance(-50). Explain which invariant is broken and propose a safer public operation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-p05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P05",
          "prompt": "A private balance is 100. A setter permits setBalance(-50). Explain which invariant is broken and propose a safer public operation.",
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
          "id": "java21-w06-practice-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P06:** With the Ticket class in Lesson 6.2 and a fresh program, create two tickets. What are their IDs, and what is Ticket.getCreated()? Why is getCreated static?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-p06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P06",
          "prompt": "With the Ticket class in Lesson 6.2 and a fresh program, create two tickets. What are their IDs, and what is Ticket.getCreated()? Why is getCreated static?",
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
          "id": "java21-w06-practice-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P07:** Design a package called learning.shop with public class Item in Item.java and a driver learning.app.Main. Which import does Main need to use the simple class name Item, and which relative source file contains Item if src is the source root?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-p07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P07",
          "prompt": "Design a package called learning.shop with public class Item in Item.java and a driver learning.app.Main. Which import does Main need to use the simple class name Item, and which relative source file contains Item if src is the source root?",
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
          "id": "java21-w06-practice-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P08:** CourseCode objects have equal code values but are distinct. Predict == and equals. Can they have different hash codes under the contract? Explain.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-p08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P08",
          "prompt": "CourseCode objects have equal code values but are distinct. Predict == and equals. Can they have different hash codes under the contract? Explain.",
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
          "id": "java21-w06-practice-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P09:** Create a record Size(int width, int height) that rejects negative components in a compact constructor and has an area() method returning long. Test Size(3,4), Size(0,8), Size(50000,50000) and rejection of a negative dimension.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-p09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Practice P09",
          "prompt": "Create a record Size(int width, int height) that rejects negative components in a compact constructor and has an area() method returning long. Test Size(3,4), Size(0,8), Size(50000,50000) and rejection of a negative dimension.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Size.java",
          "starter": "",
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence.",
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w06-p01",
        "java21-w06-p02",
        "java21-w06-p03",
        "java21-w06-p04",
        "java21-w06-p05",
        "java21-w06-p06",
        "java21-w06-p07",
        "java21-w06-p08",
        "java21-w06-p09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Practice set — Submit each response separately"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w06-quiz",
      "title": "Weekly quiz — 10 questions",
      "blocks": [
        {
          "id": "java21-w06-weekly-quiz",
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
              "prompt": "Which describes a class?",
              "options": [
                {
                  "id": "a",
                  "text": "An individual object only"
                },
                {
                  "id": "b",
                  "text": "A definition of a type of object"
                },
                {
                  "id": "c",
                  "text": "A printed message"
                },
                {
                  "id": "d",
                  "text": "A memory address."
                }
              ]
            },
            {
              "id": "q02",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which is a constructor for class Book?",
              "options": [
                {
                  "id": "a",
                  "text": "void Book()"
                },
                {
                  "id": "b",
                  "text": "int Book()"
                },
                {
                  "id": "c",
                  "text": "Book(String title) { }"
                },
                {
                  "id": "d",
                  "text": "new Book() { }."
                }
              ]
            },
            {
              "id": "q03",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "If only a two-argument constructor is declared, what happens when new Book() is used with no matching constructor?",
              "options": [
                {
                  "id": "a",
                  "text": "Uses compiler default"
                },
                {
                  "id": "b",
                  "text": "Compile-time error"
                },
                {
                  "id": "c",
                  "text": "Returns null"
                },
                {
                  "id": "d",
                  "text": "Always creates a blank book."
                }
              ]
            },
            {
              "id": "q04",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What is the purpose of this.name = name?",
              "options": [
                {
                  "id": "a",
                  "text": "Copy the parameter into the current object's field"
                },
                {
                  "id": "b",
                  "text": "Create a second object"
                },
                {
                  "id": "c",
                  "text": "Make the field static"
                },
                {
                  "id": "d",
                  "text": "Delete the parameter."
                }
              ]
            },
            {
              "id": "q05",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which access modifier is most appropriate for a balance field controlled by methods?",
              "options": [
                {
                  "id": "a",
                  "text": "public"
                },
                {
                  "id": "b",
                  "text": "private"
                },
                {
                  "id": "c",
                  "text": "static"
                },
                {
                  "id": "d",
                  "text": "final only."
                }
              ]
            },
            {
              "id": "q06",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "How many copies of a static field are shared by three instances of the same loaded class?",
              "options": [
                {
                  "id": "a",
                  "text": "Three"
                },
                {
                  "id": "b",
                  "text": "Zero"
                },
                {
                  "id": "c",
                  "text": "One"
                },
                {
                  "id": "d",
                  "text": "Six."
                }
              ]
            },
            {
              "id": "q07",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "If two reference variables identify the same object, what does == return?",
              "options": [
                {
                  "id": "a",
                  "text": "false"
                },
                {
                  "id": "b",
                  "text": "true"
                },
                {
                  "id": "c",
                  "text": "null"
                },
                {
                  "id": "d",
                  "text": "The hash code."
                }
              ]
            },
            {
              "id": "q08",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "If a.equals(b) is true, which must hold?",
              "options": [
                {
                  "id": "a",
                  "text": "a == b"
                },
                {
                  "id": "b",
                  "text": "Different hash codes"
                },
                {
                  "id": "c",
                  "text": "Equal hash codes"
                },
                {
                  "id": "d",
                  "text": "a and b must be null."
                }
              ]
            },
            {
              "id": "q09",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which protects an internal int array from changes through caller references?",
              "options": [
                {
                  "id": "a",
                  "text": "final alone"
                },
                {
                  "id": "b",
                  "text": "A public field"
                },
                {
                  "id": "c",
                  "text": "Return the original array"
                },
                {
                  "id": "d",
                  "text": "Copy on input and output."
                }
              ]
            },
            {
              "id": "q10",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "For record Point(int x,int y), how do you read x from p?",
              "options": [
                {
                  "id": "a",
                  "text": "p.x()"
                },
                {
                  "id": "b",
                  "text": "p.getX() by default"
                },
                {
                  "id": "c",
                  "text": "Point.x"
                },
                {
                  "id": "d",
                  "text": "p[0]."
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w06-weekly-quiz"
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
      "id": "java21-w06-assignment",
      "title": "Assignment A01 — Library system with Book and Member classes",
      "blocks": [
        {
          "id": "java21-w06-assignment-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What are we building?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-assignment-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A small console program that keeps track of books and people who borrow them. A **loan** records that a member has borrowed a particular book object. This program keeps information in memory and runs one task at a time. It is a classroom model, not a production library service.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-assignment-clarity-3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 1 — Reuse the Book class",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-assignment-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Follow the Book rules from LAB03. Do not override Book.equals for this assignment. Two books with the same title can still be different catalog objects.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-assignment-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 2 — Create Member",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-assignment-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A Member has a private final name and a private ArrayList<Book> of references to borrowed books. Reject null or blank names. Allow at most two active loans. Do not expose the changeable list. Provide getLoanCount() and a way to display current loan titles.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-assignment-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 3 — Borrow a book",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-assignment-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Member.borrow(Book) must reject a null reference, a book object already borrowed by this member, a full loan list or a book with no available copies. Compare the actual object, not its title. Only decrease stock and record the loan if the checks succeed. Return true for success and false for failure.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-assignment-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 4 — Return a book",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-assignment-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Member.returnBook(Book) must reject a book not on the member's loan list. If the loan exists, ask Book to restore one copy. If restoring fails, leave the loan unchanged and return false. Otherwise remove the loan and return true. After initial setup, use Book.borrow and Book.returnCopy only through Member to keep the loan records and stock consistent.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-assignment-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 5 — Test the complete workflow",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-assignment-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create at least two Member objects and enough Book objects to test the loan limit. Use Java with one copy, Math and Art. Demonstrate these requests in order:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-assignment-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- Ada borrows Java.\n- Neo tries to borrow Java when no copy is available.\n- Ada tries to borrow Java again.\n- Ada borrows Math.\n- Ada tries a third loan, Art.\n- Ada returns Java.\n- Neo borrows Java.\n- Ada tries to return a book she does not have.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-assignment-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Print every outcome and verify the final available counts. Test null references, blank names, negative stock, duplicate loans, zero copies and separate members. Also test a duplicate loan with more than one copy available, to make sure the duplicate rule works independently of stock.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-assignment-clarity-15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 6 — Submit",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-assignment-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Include source files, test evidence and a README explaining how to compile and run the program, each class's responsibilities and your design decisions. Other valid implementations are accepted.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-assignment-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Grading: correct behavior and invariants 50%, class responsibilities and encapsulation 25%, readability 15%, tests and README 10%.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-a01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit Library system",
          "prompt": "Submit the Book, Member and driver source files, along with README and test evidence. You can paste all source files into the source field with each filename marked.",
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "Review against the supplied criteria after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "LibraryDemo.java",
          "starter": "",
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence.",
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w06-a01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Assignment A01 — Library system with Book and Member classes"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w06-teachback",
      "title": "Teach-back and recap",
      "blocks": [
        {
          "id": "java21-w06-teachback-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**T01:** Explain to a beginner how new Book(...) creates an object, why two reference variables may identify it, how private fields and public methods protect state, and why equals and == can give different answers. Include a short example of each. Submit your explanation for rubric-based review.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w06-t01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Teach-back",
          "prompt": "Explain to a beginner how new Book(...) creates an object, why two reference variables may identify it, how private fields and public methods protect state, and why equals and == can give different answers. Include a short example of each. Submit your explanation for rubric-based review.",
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
          "id": "java21-w06-teachback-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You have learned to create a class, initialize it with constructors, distinguish separate objects from shared references, maintain invariants, organize packages, define meaningful equality and choose immutable value types. Before proceeding, review any incorrect checkpoints and retry them. Aim for at least 80% checkpoint mastery and 8/10 on the quiz, complete all eight interactive predictions (or accessible equivalents), the practice and labs, and submit the assignment. Unreviewed work remains pending rather than being automatically treated as correct. Next week: inheritance and polymorphism.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w06-t01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Teach-back and recap"
        }
      ],
      "contentVersion": "1.0",
      "presentation": "guided-reading"
    }
  ],
  "groups": [
    {
      "id": "java21-w06-group-1",
      "title": "Week introduction",
      "screenIds": [
        "java21-w06-intro"
      ]
    },
    {
      "id": "java21-w06-group-2",
      "title": "Lesson 6.1 — From separate variables to objects",
      "screenIds": [
        "java21-w06-l01-s01",
        "java21-w06-l01-s02",
        "java21-w06-l01-s03"
      ]
    },
    {
      "id": "java21-w06-group-3",
      "title": "Lesson 6.2 — Protecting and sharing state",
      "screenIds": [
        "java21-w06-l02-s01",
        "java21-w06-l02-s02",
        "java21-w06-l02-s03"
      ]
    },
    {
      "id": "java21-w06-group-4",
      "title": "Lesson 6.3 — What makes objects equal?",
      "screenIds": [
        "java21-w06-l03-s01",
        "java21-w06-l03-s02"
      ]
    },
    {
      "id": "java21-w06-group-5",
      "title": "Lesson 6.4 — Immutable designs and records",
      "screenIds": [
        "java21-w06-l04-s01",
        "java21-w06-l04-s02"
      ]
    },
    {
      "id": "java21-w06-group-6",
      "title": "Guided laboratory — Three collaborating models",
      "screenIds": [
        "java21-w06-lab01-screen",
        "java21-w06-lab02-screen",
        "java21-w06-lab03-screen"
      ]
    },
    {
      "id": "java21-w06-group-7",
      "title": "Practice set — Submit each response separately",
      "screenIds": [
        "java21-w06-practice"
      ]
    },
    {
      "id": "java21-w06-group-8",
      "title": "Weekly quiz — 10 questions",
      "screenIds": [
        "java21-w06-quiz"
      ]
    },
    {
      "id": "java21-w06-group-9",
      "title": "Assignment A01 — Library system with Book and Member classes",
      "screenIds": [
        "java21-w06-assignment"
      ]
    },
    {
      "id": "java21-w06-group-10",
      "title": "Teach-back and recap",
      "screenIds": [
        "java21-w06-teachback"
      ]
    }
  ]
};
