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
          "id": "java21-w06-intro-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Serious Track • Volume II: Object-Oriented Programming • Student edition"
        },
        {
          "id": "java21-w06-intro-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Prerequisites: Weeks 1–5 (variables, decisions, methods, Strings, arrays and ArrayList). This week, you will learn how to group related information and operations together, construct independent objects, protect their state, organize Java files and compare objects correctly. Plan 3 hours for lessons, 2 hours for guided labs, 2 hours for practice, 30 minutes for the quiz and 1–2 hours for the assignment. Work in Java 21. Examples that show only a class should be saved in the named file or included as a non-public top-level class alongside a driver class containing main. A driver is a small program that creates and uses the classes you are learning about. Complete runnable examples are in examples/."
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
      "countsTowardMastery": false
    },
    {
      "id": "java21-w06-l01-s01",
      "title": "State, behavior, classes and objects",
      "blocks": [
        {
          "id": "java21-w06-l01-s01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine managing three library books. Each book has a title, a number of available copies and a way to borrow a copy. With separate variables, you might have title1, copies1, title2, copies2, and so on. You must remember which values belong together. A method that updates a copy count might accidentally change the wrong book. An object groups related information and operations into one identifiable thing. **State** means its current information, such as the number of copies. **Behavior** means the operations it can perform, such as borrowing a copy. A **class** is a definition of a type of object: it describes what state and behavior objects of that type have. An **instance** is an individual object made from a class. Object-oriented programming (OOP) is a way of organizing programs around objects and their responsibilities."
        },
        {
          "id": "java21-w06-l01-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A class is not itself an individual book. Think of it as a specification for a book record; many records can follow that specification, each with its own state. This analogy is limited: Java classes may also contain shared members, which we will study later. Objects are not limited to physical things; an order, a timetable or a calculation can be represented as an object."
        },
        {
          "id": "java21-w06-l01-s01-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Book {\n    String title;\n    int copies;\n    void borrow() {\n        if (copies > 0) copies--;\n    }\n}",
          "language": "Java"
        },
        {
          "id": "java21-w06-l01-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **field** is a variable declared in the body of a class to hold information associated with the class or its objects. Here title and copies are instance fields, meaning each Book object has its own copies of those fields. The method borrow is an instance method: it acts on the particular Book object used to call it. No object has been created merely by declaring the class. The following code belongs inside main:"
        },
        {
          "id": "java21-w06-l01-s01-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Book first = new Book();\nfirst.title = \"Java\";\nfirst.copies = 3;\nBook second = new Book();\nsecond.title = \"Math\";\nsecond.copies = 2;\nfirst.borrow();\nSystem.out.println(first.copies);\nSystem.out.println(second.copies);",
          "language": "Java"
        },
        {
          "id": "java21-w06-l01-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: 2 then 2, on separate lines. `new Book()` creates an object; the variable first holds a reference (a value that identifies an object), not the entire object. The dot selects a field or method on that object. Calling first.borrow() changes first's object, not second's. The two objects happen to have equal copy counts afterward but remain separate. The diagram uses symbolic IDs, not real memory addresses. This first class deliberately allows direct field access so we can see the mechanism; later we will prevent uncontrolled changes."
        },
        {
          "id": "java21-w06-l01-s01-b7",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week06/objects.png",
          "alt": "One class, two independent objects.",
          "caption": "One class, two independent objects.",
          "equivalent": "One class, two independent objects."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w06-l01-s02",
      "title": "Constructing valid starting state",
      "blocks": [
        {
          "id": "java21-w06-l01-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An object needs a useful starting state. Otherwise every caller must remember to assign all fields after creation. Java gives instance fields default values (0 for int, false for boolean, null for references). These defaults are not necessarily meaningful for your application. A **constructor** is a special declaration that initializes a newly created object. It has the same name as the class and no return type, not even void. Java supplies a no-argument default constructor only when you declare no constructors at all. A no-argument constructor you write yourself is not the compiler-provided default constructor."
        },
        {
          "id": "java21-w06-l01-s02-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Student {\n    String name;\n    int mark;\n    Student(String name, int mark) {\n        this.name = name;\n        this.mark = mark;\n    }\n}",
          "language": "Java"
        },
        {
          "id": "java21-w06-l01-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The keyword `this` identifies the current object. In `this.name = name`, the left side is the object's field; the right side is the parameter. Without this distinction, `name = name` would simply assign the parameter to itself. The expression `new Student(\"Ada\", 82)` allocates a new Student, calls the constructor with those two arguments and returns a reference to the initialized object. Each new expression creates a distinct object. Because a constructor is explicitly declared, `new Student()` will not compile unless a matching no-argument constructor is added."
        },
        {
          "id": "java21-w06-l01-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You may offer multiple constructors with different parameter lists, just as methods can be overloaded. **Constructor chaining** means one constructor delegates to another constructor in the same class using `this(...)`. In Java 21 this call must be the first statement in that constructor. It helps keep initialization rules in one place."
        },
        {
          "id": "java21-w06-l01-s02-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Student(String name) {\n    this(name, 0);\n}",
          "language": "Java"
        },
        {
          "id": "java21-w06-l01-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Add this inside Student. Now `new Student(\"Neo\")` has name Neo and mark 0. This is not a call to an ordinary method: no second Student is created. The same object is being initialized. Do not create a cycle of constructor calls; Java rejects recursive constructor invocation. Constructors can enforce rules, as we will see in the next lesson."
        },
        {
          "id": "java21-w06-l01-s02-b7",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week06/construct.png",
          "alt": "Constructor delegation for a single object.",
          "caption": "Constructor delegation for a single object.",
          "equivalent": "Constructor delegation for a single object."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w06-l01-s03",
      "title": "References, aliasing and null",
      "blocks": [
        {
          "id": "java21-w06-l01-s03-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Two variables may refer to the same object. **Aliasing** means multiple references identify the same object. A reference assignment copies the reference, not the object. This is the same principle you observed with arrays. Java passes all arguments by value: if you pass a reference to a method, the method receives a copy of that reference. The method can change the object through the copied reference, but reassigning its parameter does not change the caller's variable."
        },
        {
          "id": "java21-w06-l01-s03-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Student a = new Student(\"Ada\", 82);\nStudent b = a;\nb.mark = 90;\nStudent c = new Student(\"Ada\", 82);\nSystem.out.println(a.mark); // 90\nSystem.out.println(c.mark); // 82",
          "language": "Java"
        },
        {
          "id": "java21-w06-l01-s03-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`null` means that a reference does not identify any object. It is not a blank Student or an object with zero marks. If you assign `b = null`, a still refers to the original object. Accessing `b.mark` afterward throws NullPointerException. Check `b != null` before dereferencing when absence is a legitimate possibility. A **dereference** is using a reference to access the object it identifies. Java automatically manages object memory; an object that can no longer be reached by the running program can become eligible for garbage collection (automatic reclamation of unused memory). Do not assume collection happens immediately or use this as a way of managing external resources. Our diagrams model reference relationships rather than the JVM's exact memory layout."
        },
        {
          "id": "java21-w06-l01-s03-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week06/references.png",
          "alt": "Two reference variables pointing to the same object.",
          "caption": "Two reference variables pointing to the same object.",
          "equivalent": "Two reference variables pointing to the same object."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w06-l02-s01",
      "title": "Encapsulation and access modifiers",
      "blocks": [
        {
          "id": "java21-w06-l02-s01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A bank account simulator must not accept a negative deposit or allow its balance to become negative. If any code can directly assign a balance, the class cannot reliably enforce those rules. **Encapsulation** means grouping state with its operations and controlling how other code accesses or changes that state. An **invariant** is a condition that should remain true for every valid object, such as balance >= 0. Java's access modifiers determine which code may access a declaration. `private` limits a member to code within its enclosing top-level class (including nested classes); `public` allows access from code that can access the declaring class, subject to module rules. No modifier gives package access; a package is a named group of related Java classes. `protected` allows access within the same package and also through qualifying subclass access outside it. A subclass is a class based on another class; detailed inheritance rules come in Week 7. Top-level classes can be public or package-access, not private or protected."
        },
        {
          "id": "java21-w06-l02-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **getter** is a method that returns a field or a derived value. A **setter** is a method that updates state according to rules. Not every field needs a setter. A balance should change through deposit and withdraw, not an unrestricted setBalance. Use whole units for this fictional exercise; real financial systems need precise currency modeling, authorization and transaction controls beyond this lesson."
        },
        {
          "id": "java21-w06-l02-s01-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class BankAccount {\n    private int balance;\n    BankAccount(int opening) {\n        if (opening < 0) throw new IllegalArgumentException(\"Negative opening\");\n        balance = opening;\n    }\n    public int getBalance() { return balance; }\n    public boolean deposit(int amount) {\n        if (amount <= 0 || amount > Integer.MAX_VALUE - balance) return false;\n        balance += amount;\n        return true;\n    }\n    public boolean withdraw(int amount) {\n        if (amount <= 0 || amount > balance) return false;\n        balance -= amount;\n        return true;\n    }\n}",
          "language": "Java"
        },
        {
          "id": "java21-w06-l02-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Here `throw new IllegalArgumentException(...)` stops construction with an error indicating an unacceptable argument. An exception is a Java object representing a problem that interrupts normal execution; full exception handling is Week 9. Do not silently create an invalid account. The deposit guard also prevents int overflow, using the largest valid int from Week 2. A successful operation returns true, a rejected operation returns false and leaves the balance unchanged. A getter lets callers observe state without directly writing the private field. `account.balance = -100` in a separate class is a compile-time access error. Encapsulation is about API boundaries, not protecting data from malicious access or providing account security."
        },
        {
          "id": "java21-w06-l02-s01-b5",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week06/encapsulation.png",
          "alt": "Requests must pass through public methods to change private balance.",
          "caption": "Requests must pass through public methods to change private balance.",
          "equivalent": "Requests must pass through public methods to change private balance."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w06-l02-s02",
      "title": "Instance members, static members and constants",
      "blocks": [
        {
          "id": "java21-w06-l02-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Each object has its own instance fields, but some information belongs to the class as a whole. A **static member** is associated with the class rather than an individual object. A static field has one shared value for a particular loaded class. A static method has no current object (`this`), so it cannot directly access an instance field unless it has a reference to an object. Call static members using the class name for clarity. main is static because it can start without first creating an instance of the driver class."
        },
        {
          "id": "java21-w06-l02-s02-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Ticket {\n    static final int MAX_TICKETS = 100;\n    private static int created = 0;\n    private final int id;\n    Ticket() {\n        if (created >= MAX_TICKETS) {\n            throw new IllegalStateException(\"Sold out\");\n        }\n        created++;\n        id = created;\n    }\n    public int getId() { return id; }\n    public static int getCreated() { return created; }\n}",
          "language": "Java"
        },
        {
          "id": "java21-w06-l02-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`final` on a field means it can be assigned only once; for reference fields it does not make the referenced object immutable. `static final` is commonly used for class-wide constants. MAX_TICKETS is one constant; id is a different final instance value for each Ticket. In main, create Ticket a, b and c with new Ticket(). Their IDs are 1, 2 and 3, while Ticket.getCreated() is 3. No particular Ticket owns that counter. This count is not persistent after the application exits and this code is not designed for concurrent use (Week 12)."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w06-l02-s03",
      "title": "Packages, imports and file organization",
      "blocks": [
        {
          "id": "java21-w06-l02-s03-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **package** gives classes a namespace: a naming context that helps distinguish similarly named classes and organize related code. The first line of a typical packaged source file is a package declaration. Use lowercase names such as `learning.library`. The fully qualified name combines package and class, for example `learning.library.Book`. An **import** lets you use a type's simple name rather than repeatedly writing its fully qualified name. Imports do not install libraries or copy code. java.lang types such as String and System are implicitly available; classes in the same package are also available by simple name."
        },
        {
          "id": "java21-w06-l02-s03-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "// File: src/learning/library/Book.java\npackage learning.library;\npublic class Book {\n    private final String title;\n    public Book(String title) { this.title = title; }\n    public String getTitle() { return title; }\n}",
          "language": "Java"
        },
        {
          "id": "java21-w06-l02-s03-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "// File: src/learning/app/Main.java\npackage learning.app;\nimport learning.library.Book;\npublic class Main {\n    public static void main(String[] args) {\n        Book b = new Book(\"Java\");\n        System.out.println(b.getTitle());\n    }\n}",
          "language": "Java"
        },
        {
          "id": "java21-w06-l02-s03-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use the directory tree shown below. The folder src is a source root (the starting folder for package paths). From the project root, run `javac -d out src/learning/library/Book.java src/learning/app/Main.java` then `java -cp out learning.app.Main`. The -d option chooses the output directory; -cp tells Java where to locate compiled classes. The compiler creates the corresponding package folders for class files. Output: Java. A public top-level class must be in a file named after it, with matching capitalization. If two imported classes share a simple name, use a fully qualified name for at least one of them. Avoid putting every class in the unnamed package once your project grows. In an IDE, create packages under the source root instead of merely making unrelated folders."
        },
        {
          "id": "java21-w06-l02-s03-b5",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week06/packages.png",
          "alt": "Source folders and the compiled package tree.",
          "caption": "Source folders and the compiled package tree.",
          "equivalent": "Source folders and the compiled package tree."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w06-l03-s01",
      "title": "toString and object identity",
      "blocks": [
        {
          "id": "java21-w06-l03-s01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Printing an object calls a text-representation method. `toString()` returns a String describing the object. Every Java class has access to methods from Object, the general base class of Java objects. We will explore how this inheritance works in Week 7. If you do not provide your own toString, the inherited default usually includes the class name, an @ and a hexadecimal representation of the hash code. It is not a reliable physical memory address. You can define a more useful description with the same method signature. `@Override` is an annotation (a marker giving information to the compiler) that asks the compiler to check you are replacing an inherited method correctly."
        },
        {
          "id": "java21-w06-l03-s01-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "@Override\npublic String toString() {\n    return \"Book[title=\" + title + \"]\";\n}",
          "language": "Java"
        },
        {
          "id": "java21-w06-l03-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In a Book class with a title field, printing `new Book(\"Java\")` would now display `Book[title=Java]`. Do not include secret values in descriptions or logs. Identity asks whether two references identify the very same object; `a == b` compares identity for reference variables. Equality can instead mean the two objects represent the same logical value. Java's `equals` method provides a way to define that value comparison; without overriding it, Object.equals uses identity. Two independently created Book objects with the same title are not automatically equal."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w06-l03-s02",
      "title": "equals and hashCode as a contract",
      "blocks": [
        {
          "id": "java21-w06-l03-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **contract** is a rule that other code may rely on. If we define two objects as equal, Java requires them to have equal hash codes. A **hash code** is an int derived from an object that helps data structures locate likely matches efficiently. Different objects may have the same hash code; a matching hash code does not prove equality. Collections using hashing come in Week 10. Equality should be reflexive (a equals itself), symmetric (a equals b implies b equals a), transitive (a equals b and b equals c implies a equals c), consistent while compared information is unchanged, and false when compared with null. Choose fields that represent the value and do not change unexpectedly."
        },
        {
          "id": "java21-w06-l03-s02-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "final class CourseCode {\n    private final String code;\n    CourseCode(String code) {\n        this.code = java.util.Objects.requireNonNull(code);\n    }\n    @Override public boolean equals(Object other) {\n        if (this == other) return true;\n        if (other == null || getClass() != other.getClass()) return false;\n        CourseCode c = (CourseCode) other;\n        return code.equals(c.code);\n    }\n    @Override public int hashCode() { return code.hashCode(); }\n    @Override public String toString() { return code; }\n}",
          "language": "Java"
        },
        {
          "id": "java21-w06-l03-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`final` on a class prevents other classes from extending it; extending means creating a specialized class from an existing one. `Objects.requireNonNull` rejects null; `getClass()` identifies the runtime class of the object. `(CourseCode) other` is a cast that treats the reference as a CourseCode after we have checked its type. `code.equals(c.code)` compares String contents. The corresponding hashCode uses the same field, preserving the contract. For more fields use `Objects.hash(field1, field2, ...)`. Avoid relying on an exact numeric hash in applications; collisions are possible. `Objects.equals(a,b)` handles null references without trying to call a method on null. When overriding equality, review the hashCode implementation at the same time."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w06-l04-s01",
      "title": "Immutable objects and defensive copies",
      "blocks": [
        {
          "id": "java21-w06-l04-s01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **immutable object** is an object whose observable state cannot change after construction. This makes it easier to reason about whether two references will observe the same value over time. A final field only prevents reassignment of that field; an array or list referenced by a final field can still be changed. To build an immutable class, make state private, initialize it fully, avoid mutating methods, prevent uncontrolled subclassing, and copy mutable input and output where needed. A **defensive copy** is an independent copy made to prevent outside code from changing internal state through a shared reference."
        },
        {
          "id": "java21-w06-l04-s01-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "final class Scores {\n    private final int[] values;\n    Scores(int[] input) {\n        values = java.util.Arrays.copyOf(input, input.length);\n    }\n    public int[] getValues() {\n        return java.util.Arrays.copyOf(values, values.length);\n    }\n}",
          "language": "Java"
        },
        {
          "id": "java21-w06-l04-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If the constructor stored input directly, the caller could later modify the internal array. If getValues returned values directly, the caller could modify it through that reference. Both copies are necessary here. The copies are sufficient because int elements are primitive values; a shallow copy of an array of mutable objects would not make each element independent. Strings, by contrast, are already immutable. Reassigning a variable that holds an immutable object is allowed unless the variable is final; the old object itself does not change."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w06-l04-s02",
      "title": "Records as compact value types",
      "blocks": [
        {
          "id": "java21-w06-l04-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **record** is a special Java class designed to represent a fixed set of named data components. The compiler supplies private final component fields, a constructor for those components, accessor methods, and implementations of equals, hashCode and toString. Records are implicitly final. Use a record when the main purpose of a type is to carry values, not when you require an object whose state changes through operations. Records do not guarantee deep immutability: a mutable array or list component may still be modified unless you handle it carefully."
        },
        {
          "id": "java21-w06-l04-s02-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "record Point(int x, int y) { }",
          "language": "Java"
        },
        {
          "id": "java21-w06-l04-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`Point p = new Point(2, 3);` creates a Point. `p.x()` returns 2; accessor methods are named x() and y(), not getX() and getY(). `p.equals(new Point(2, 3))` is true. `p == new Point(2, 3)` is false. The generated text representation normally appears as `Point[x=2, y=3]`. Do not parse toString as a file format. Records can define methods and validate constructor arguments. A compact constructor lets you check component parameters before the compiler assigns them to the fields:"
        },
        {
          "id": "java21-w06-l04-s02-b4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "record Mark(String name, int score) {\n    Mark {\n        if (name == null || name.isBlank() || score < 0 || score > 100) {\n            throw new IllegalArgumentException(\"Invalid mark\");\n        }\n    }\n}",
          "language": "Java"
        },
        {
          "id": "java21-w06-l04-s02-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A public record requires a public compact constructor. For immutable record components such as String and int, no defensive array copy is needed. For a list component, `List.copyOf` can create an unmodifiable snapshot, but mutable elements can still change. We will revisit collections in Week 10. Choose a normal class for BankAccount because its balance changes; choose a record for a fixed coordinate or mark snapshot."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w06-lab01-screen",
      "title": "BankAccount",
      "blocks": [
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
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence."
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w06-lab02-screen",
      "title": "Student",
      "blocks": [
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
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence."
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w06-lab03-screen",
      "title": "Book",
      "blocks": [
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
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence."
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w06-practice",
      "title": "Practice set — Submit each response separately",
      "blocks": [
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
          "reviewRequired": true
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
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence."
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
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence."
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
          "reviewRequired": true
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
          "reviewRequired": true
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
          "reviewRequired": true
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
          "reviewRequired": true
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
          "reviewRequired": true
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
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence."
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
      "contentVersion": "1.0"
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w06-assignment",
      "title": "Assignment A01 — Library system with Book and Member classes",
      "blocks": [
        {
          "id": "java21-w06-assignment-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Build a small console library model using the Book rules from LAB03 and a Member class. A Member has a private final name, a private ArrayList<Book> holding borrowed book references, and a maximum of two active loans. A loan is the relationship recording that a member has borrowed a particular book object. Use reference identity for this introductory assignment: a member cannot borrow the same Book object twice, even when more copies exist. Do not override Book.equals for this assignment; two books with the same title can still be distinct catalog objects. Member.borrow(Book) must reject null, a duplicate object, a full loan list or a book with no copies. It must decrease the book's available count only on success and record the loan. Member.returnBook(Book) must reject absent loans, otherwise restore one copy and remove that loan; if restoring the copy fails, leave the loan unchanged and report false. Do not expose the mutable loan list. Provide getLoanCount() and a display of current loans (for example a String listing their titles). Only call Book.borrow/returnCopy through Member after the initial setup; this prevents bypassing the loan model. This is an in-memory single-threaded classroom model, not a production library service."
        },
        {
          "id": "java21-w06-assignment-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use at least two Book objects and two Member objects. In the driver, demonstrate: Ada borrows Java with one copy; Neo fails to borrow the same unavailable book; Ada cannot borrow the same object again; Ada borrows Math; a third loan is rejected; Ada returns Java; Neo borrows Java; returning a non-borrowed book fails. Print the outcome and verify available counts. Add tests for null, blank names, negative stock, duplicate books, zero copies and two separate members. Include a README (a short project guide) with compilation/run instructions, your class responsibilities and design decisions. The reference solution is one possible design, not the only accepted answer. Grading: correct behavior/invariants 50%, class responsibilities and encapsulation 25%, readability 15%, tests and README 10%."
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
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence."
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w06-teachback",
      "title": "Teach-back and recap",
      "blocks": [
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
          "reviewRequired": true
        },
        {
          "id": "java21-w06-teachback-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You have learned to create a class, initialize it with constructors, distinguish separate objects from shared references, maintain invariants, organize packages, define meaningful equality and choose immutable value types. Before proceeding, review any incorrect checkpoints and retry them. Aim for at least 80% checkpoint mastery and 8/10 on the quiz, complete all eight interactive predictions (or accessible equivalents), the practice and labs, and submit the assignment. Unreviewed work remains pending rather than being automatically treated as correct. Next week: inheritance and polymorphism."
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
      "contentVersion": "1.0"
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
