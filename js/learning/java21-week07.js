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
          "id": "java21-w07-intro-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Serious Track · Volume II: Object-Oriented Programming · Student edition"
        },
        {
          "id": "java21-w07-intro-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You already know how to create classes, construct objects and protect their fields. This week you will discover how to express relationships between types and write code that works with different kinds of objects without repeating the same decisions everywhere. By the end you can trace constructor execution, distinguish overriding from overloading, predict which method executes, cast references safely, design abstract classes and decide whether inheritance is appropriate."
        },
        {
          "id": "java21-w07-intro-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Prerequisites:** Weeks 1–6. Review methods, references, constructors, encapsulation, arrays and equals. Plan 3 hours for lessons, 2 hours for the guided lab, 2 hours for practice, 30 minutes for the quiz and 1–2 hours for the assignment. Use Java 21. Code fragments are placed in their named class or inside main as indicated; complete runnable examples are in examples/. The interactive tools are simplified simulations, not a Java compiler."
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
      "countsTowardMastery": false
    },
    {
      "id": "java21-w07-l01-s01",
      "title": "Inheritance and the is-a relationship",
      "blocks": [
        {
          "id": "java21-w07-l01-s01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a school system that manages people. Every person has a name. A student has a name and a student number. A teacher has a name and a subject. We could duplicate the name field, validation and getter in Student and Teacher. But if we correct the validation, we would have to remember to update both classes. More importantly, both students and teachers can be treated as people when we print a school directory."
        },
        {
          "id": "java21-w07-l01-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Inheritance** is a relationship in which one class extends another, obtaining its accessible members and becoming a subtype of that class. The class being extended is called a superclass (or parent class); the extending class is called a subclass (or child class). A subtype is a type whose objects can be used wherever the superclass type is expected, provided its behavior honors that superclass's promises. The keyword `extends` declares this relationship. Java classes have at most one direct superclass. The relationship can continue through several levels."
        },
        {
          "id": "java21-w07-l01-s01-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Person {\n    private final String name;\n    Person(String name) {\n        if (name == null || name.isBlank()) {\n            throw new IllegalArgumentException(\"Name required\");\n        }\n        this.name = name;\n    }\n    public String getName() { return name; }\n}\nclass Student extends Person {\n    private final int number;\n    Student(String name, int number) {\n        super(name);\n        this.number = number;\n    }\n    public int getNumber() { return number; }\n}\nclass Teacher extends Person {\n    Teacher(String name) { super(name); }\n}",
          "language": "Java"
        },
        {
          "id": "java21-w07-l01-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`super(name)` invokes the superclass constructor; we will trace it shortly. `IllegalArgumentException` is an error signal used when an argument violates a rule; detailed exception handling comes in Week 9. The Student object contains the Person state as part of itself, not as a separately allocated Person object. Student cannot directly access Person's private field name. It can call the inherited public getName() method. `Student s = new Student(\"Ada\", 42);` creates one student object. `s.getName()` returns Ada and `s.getNumber()` returns 42. A Teacher has the inherited getName method but no getNumber method. Sibling classes (two classes with the same parent) are not subtypes of one another."
        },
        {
          "id": "java21-w07-l01-s01-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When deciding whether to extend a class, ask whether the proposed subtype genuinely is a kind of its parent, and whether every parent operation still makes sense for the child. A book is not a library; a library has books. Sharing a few fields is not enough to justify inheritance. We return to this distinction in lesson 7.4."
        },
        {
          "id": "java21-w07-l01-s01-b6",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week07/hierarchy.png",
          "alt": "Class hierarchy: Student and Teacher extend Person.",
          "caption": "Class hierarchy: Student and Teacher extend Person.",
          "equivalent": "Class hierarchy: Student and Teacher extend Person."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w07-l01-s02",
      "title": "Superclass constructors and initialization order",
      "blocks": [
        {
          "id": "java21-w07-l01-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A child class must initialize the part of the object defined by its parent. A constructor is not inherited: the subclass needs its own constructors, which invoke a superclass constructor. In Java 21 an explicit `super(...)` or `this(...)` constructor invocation must be the first statement. If neither is written, the compiler inserts an implicit `super()`; this is valid only when an accessible no-argument superclass constructor exists. `this(...)` delegates within the same class, and the chain ultimately reaches a superclass constructor."
        },
        {
          "id": "java21-w07-l01-s02-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Parent {\n    Parent(String name) { System.out.println(\"Parent: \" + name); }\n}\nclass Child extends Parent {\n    Child() { this(\"Ada\"); }\n    Child(String name) {\n        super(name);\n        System.out.println(\"Child: \" + name);\n    }\n}\n// In main:\nChild child = new Child();",
          "language": "Java"
        },
        {
          "id": "java21-w07-l01-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output, on separate lines: Parent: Ada; Child: Ada. One allocation occurs. Initially instance fields receive default values (such as null and 0); construction proceeds through the superclass chain, then each class's instance field initializers and initializer blocks in textual order, then the remaining statements of that class's constructor. For this example, the no-argument Child constructor delegates, the Parent constructor runs, and the Child constructor prints. Only when the whole construction finishes does the new expression return the reference to child. Java does not automatically choose a matching Parent(String) just because Child receives a String. Write `super(name)` explicitly."
        },
        {
          "id": "java21-w07-l01-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Do not call methods that subclasses can override from constructors. The method selected might belong to the subclass, whose own fields are not yet initialized. A constructor should establish valid state, rather than relying on behavior from an object that is still being constructed. See ConstructorDemo.java for the actual sequence."
        },
        {
          "id": "java21-w07-l01-s02-b5",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week07/construct.png",
          "alt": "One object, constructor chain and return order.",
          "caption": "One object, constructor chain and return order.",
          "equivalent": "One object, constructor chain and return order."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w07-l02-s01",
      "title": "Method overriding and super.method()",
      "blocks": [
        {
          "id": "java21-w07-l02-s01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Inheritance becomes more useful when a subclass can provide its own version of a method. **Overriding** means declaring an instance method in a subclass that replaces inherited behavior for the same method signature. For now, a signature means the method name and parameter types in order (not the return type). An overriding method must have a compatible return type and must not reduce the inherited method's accessibility. The `@Override` annotation asks the compiler to verify that the method really overrides a superclass or interface method. An annotation is a piece of information attached to a declaration; here it catches mistakes such as spelling or parameter mismatches."
        },
        {
          "id": "java21-w07-l02-s01-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Animal {\n    public String speak() { return \"sound\"; }\n}\nclass Dog extends Animal {\n    @Override\n    public String speak() { return \"woof\"; }\n    public String parentSound() { return super.speak(); }\n}\n// In main:\nDog d = new Dog();\nSystem.out.println(d.speak());\nSystem.out.println(d.parentSound());",
          "language": "Java"
        },
        {
          "id": "java21-w07-l02-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: woof then sound. `super.speak()` explicitly invokes the superclass implementation; it does not create an Animal object. The receiver is still the Dog object. A subclass can extend an inherited behavior instead of replacing it entirely, for example returning `super.speak() + \"!\"`. Do not use super just to get around validation or violate a parent's rules."
        },
        {
          "id": "java21-w07-l02-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Private methods are not inherited as overridable methods; static methods belong to classes and are hidden rather than overridden; final methods cannot be overridden. Fields are not dynamically dispatched. These are distinct from ordinary instance method calls. Java also allows covariant return types: if a parent method returns Person, a valid override may return Student, a more specific reference type. A primitive return type must match exactly. Keep the @Override annotation on every intended override."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w07-l02-s02",
      "title": "Overriding versus overloading",
      "blocks": [
        {
          "id": "java21-w07-l02-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Week 4 you learned that **overloading** is declaring multiple methods with the same name but different parameter lists. The compiler chooses an applicable overload using the declared types of the receiver and arguments, among other language rules; it does not select a new overload just because an argument's object has a different runtime type. Overriding, in contrast, chooses the implementation of an already selected instance method at runtime. The distinction matters whenever both mechanisms appear together."
        },
        {
          "id": "java21-w07-l02-s02-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class ParentPrinter {\n    public String show(Object value) { return \"parent object\"; }\n}\nclass ChildPrinter extends ParentPrinter {\n    @Override\n    public String show(Object value) { return \"child object\"; }\n    public String show(String value) { return \"child string\"; }\n}\n// In main:\nParentPrinter p = new ChildPrinter();\nSystem.out.println(p.show(\"Java\"));\nChildPrinter c = new ChildPrinter();\nSystem.out.println(c.show(\"Java\"));",
          "language": "Java"
        },
        {
          "id": "java21-w07-l02-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: child object then child string. For p, the compiler can see only show(Object) on ParentPrinter. At runtime the actual ChildPrinter overrides it, so child object is returned. For c, the compiler sees both overloads; String is more specific than Object for this argument, so show(String) is selected. Its implementation returns child string. If the argument were stored in an Object variable, c.show(argument) would select show(Object). Changing only the return type does not create a valid overload. Accidentally writing `show(String value)` when you intended to override `show(Object value)` creates an overload; @Override helps expose this mistake."
        },
        {
          "id": "java21-w07-l02-s02-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week07/dispatch.png",
          "alt": "Two stages of a method call: select signature, then choose implementation.",
          "caption": "Two stages of a method call: select signature, then choose implementation.",
          "equivalent": "Two stages of a method call: select signature, then choose implementation."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w07-l02-s03",
      "title": "Polymorphism and dynamic dispatch",
      "blocks": [
        {
          "id": "java21-w07-l02-s03-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Polymorphism** means using one common type to work with objects of different concrete types, allowing their behavior to differ. The declared type (also called static type) is the type the compiler knows from a declaration. The runtime type is the actual class of the referenced object. **Dynamic dispatch** is choosing the overriding instance method implementation based on the runtime type after the compiler has selected a signature. Consider an array of Animal references:"
        },
        {
          "id": "java21-w07-l02-s03-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Cat extends Animal {\n    @Override public String speak() { return \"meow\"; }\n}\n// In main:\nAnimal[] animals = {new Dog(), new Cat(), new Animal()};\nfor (Animal a : animals) {\n    System.out.println(a.speak());\n}",
          "language": "Java"
        },
        {
          "id": "java21-w07-l02-s03-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: woof, meow, sound, one per line. The loop does not ask whether the object is a dog or a cat. Each iteration uses the same operation, speak(), and Java invokes the appropriate implementation. If tomorrow we add Bird extends Animal with its own speak(), the loop need not change. This is useful when we want to vary behavior without continually editing a chain of type checks. The compiler checks that Animal declares speak(); it would reject a call to a Dog-only method through an Animal variable even when the object is actually a Dog."
        },
        {
          "id": "java21-w07-l02-s03-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Do not confuse polymorphism with storing an object inside a new object of the parent type. An assignment `Animal a = new Dog()` stores a Dog reference in a variable declared Animal; the object remains a Dog. Object identity and state do not change. Only the operations visible to the compiler are limited by the declared type."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w07-l03-s01",
      "title": "Upcasting, downcasting and failed casts",
      "blocks": [
        {
          "id": "java21-w07-l03-s01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **cast** requests that a reference be treated as a different compatible type. **Upcasting** is converting a reference to a superclass type; Java performs this automatically because every Dog is an Animal. **Downcasting** requests a more specific subtype. The compiler may permit the expression, but Java checks the actual object at runtime. A bad cast produces a `ClassCastException` (an error signal indicating the object cannot be treated as that requested type). A cast does not transform an object or run a constructor."
        },
        {
          "id": "java21-w07-l03-s01-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Animal a = new Dog();   // implicit upcast\nDog d = (Dog) a;        // safe: actual object is Dog\nAnimal b = new Cat();\nDog bad = (Dog) b;      // compiles, fails at runtime",
          "language": "Java"
        },
        {
          "id": "java21-w07-l03-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The final line is intentionally incorrect at runtime; run separately in the teaching example or simulator. A cast from an unrelated class may be rejected at compile time instead. A null reference can be cast to a compatible reference type and stays null; calling an instance method through it causes a NullPointerException. No object is created. You generally should not downcast just to call a method if that method belongs in the common parent contract. Use the common method when possible; for truly subtype-specific operations, check the type first."
        },
        {
          "id": "java21-w07-l03-s01-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week07/casts.png",
          "alt": "Declared type, runtime type and cast outcomes.",
          "caption": "Declared type, runtime type and cast outcomes.",
          "equivalent": "Declared type, runtime type and cast outcomes."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w07-l03-s02",
      "title": "instanceof and pattern matching",
      "blocks": [
        {
          "id": "java21-w07-l03-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The `instanceof` operator tests whether a non-null reference identifies an object compatible with a specified reference type. It returns a boolean. A null reference always gives false. In Java 21, **pattern matching for instanceof** combines a type test and the declaration of a variable with the tested type. The variable is available where the compiler knows the match succeeded."
        },
        {
          "id": "java21-w07-l03-s02-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Animal a = new Dog();\nif (a instanceof Dog dog) {\n    System.out.println(dog.speak());\n} else {\n    System.out.println(\"Not a dog\");\n}",
          "language": "Java"
        },
        {
          "id": "java21-w07-l03-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If a identifies a Dog, Java introduces dog as a Dog reference to the same object. No explicit cast is needed. For a Cat or null the else branch executes. `if (a instanceof Dog dog && dog.speak().equals(\"woof\"))` is valid: Java evaluates the second condition only if the match succeeds. The pattern variable cannot be used after an ordinary if where the match may have failed. Avoid `||` when the right side depends on a successful match on the left, because the right side is evaluated when the left is false."
        },
        {
          "id": "java21-w07-l03-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use type checks sparingly. In a method that prints every animal's sound, a.speak() is enough (assuming a is non-null). A type check is appropriate if a behavior truly is unique to Dog, not part of Animal. Always decide how your program should handle null rather than assuming every reference identifies an object."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w07-l03-s03",
      "title": "Abstract classes and contracts",
      "blocks": [
        {
          "id": "java21-w07-l03-s03-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sometimes a parent class represents an idea too general to create directly. Every shape has an area and perimeter, but the equations differ for each shape. Returning 0 for every generic Shape would be misleading. An **abstract class** is a class declared with `abstract` that cannot be instantiated directly. An **abstract method** declares a required operation without a body. A concrete class is a class that can be instantiated (subject to its constructors); it must implement any inherited abstract methods that remain unimplemented. Abstract classes may also contain fields, constructors and ordinary concrete methods."
        },
        {
          "id": "java21-w07-l03-s03-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "abstract class Shape {\n    public abstract double area();\n    public abstract double perimeter();\n    public String describe() {\n        return \"Area: \" + area();\n    }\n}\nclass Rectangle extends Shape {\n    private final double width, height;\n    Rectangle(double width, double height) {\n        if (!Double.isFinite(width) || !Double.isFinite(height)\n                || width <= 0 || height <= 0)\n            throw new IllegalArgumentException(\"Invalid dimensions\");\n        this.width = width;\n        this.height = height;\n    }\n    @Override public double area() { return width * height; }\n    @Override public double perimeter() { return 2 * (width + height); }\n}",
          "language": "Java"
        },
        {
          "id": "java21-w07-l03-s03-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Inside main, `Shape s = new Rectangle(3, 4);` is legal. `new Shape()` is not. s.area() returns 12.0; s.perimeter() returns 14.0; describe() calls the overridden area method on the same Rectangle. The abstract class defines the operations all shapes must provide. Each concrete type supplies the mathematics appropriate to itself. For a Circle, use πr² and 2πr. For a Triangle with side lengths a, b, c, all must be positive and each pair must sum to more than the third. With semiperimeter t = (a+b+c)/2, Heron's formula gives sqrt(t(t-a)(t-b)(t-c)); perimeter is a+b+c. For a 3–4–5 triangle, area is 6, perimeter is 12. Limit this week's lab to reasonable finite lengths (at most one million) and note that floating-point arithmetic is approximate, particularly for almost-flat triangles."
        },
        {
          "id": "java21-w07-l03-s03-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week07/shapes.png",
          "alt": "Abstract Shape contract with concrete implementations.",
          "caption": "Abstract Shape contract with concrete implementations.",
          "equivalent": "Abstract Shape contract with concrete implementations."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w07-l04-s01",
      "title": "Object, final and method boundaries",
      "blocks": [
        {
          "id": "java21-w07-l04-s01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Every Java class ultimately extends `java.lang.Object`, even if no extends clause is written. Object defines common operations such as toString(), equals(), hashCode() and getClass(). You learned the first three in Week 6; getClass() returns information about the runtime class. For example, `Animal a = new Dog(); a.getClass().getSimpleName()` returns Dog. Java's default Object.equals compares identity unless a class overrides it. Equal objects must have equal hash codes; unequal objects may share a hash code. When overriding equality in a hierarchy, be careful not to break symmetry (a.equals(b) and b.equals(a) must agree) or transitivity. Prefer a final value class or a record when subclassing would complicate equality."
        },
        {
          "id": "java21-w07-l04-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`final` has several meanings depending on where it is written. A final variable cannot be assigned again after initialization (a referenced mutable object can still change). A final instance method cannot be overridden, and a final class cannot be extended. This can preserve a design invariant, meaning a rule that must remain true for all valid objects. Example:"
        },
        {
          "id": "java21-w07-l04-s01-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class AccountLabel {\n    public final String category() { return \"Learning account\"; }\n}\nfinal class FixedLabel extends AccountLabel { }",
          "language": "Java"
        },
        {
          "id": "java21-w07-l04-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Attempting to extend FixedLabel or override category() causes compilation failure. A final method is still inherited if accessible. A final class can have mutable fields, so final on the class does not automatically imply immutability. Inheritance does not override fields: if a subclass declares a field with the same name, the field selected depends on the declared reference type. Static methods behave similarly: they are selected by the type, not dynamic dispatch. Use class names when accessing static methods. Avoid field or static method hiding where it could confuse readers."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w07-l04-s02",
      "title": "Inheritance versus composition",
      "blocks": [
        {
          "id": "java21-w07-l04-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Not every reuse problem is an inheritance problem. **Composition** means building an object that holds and uses other objects as parts or collaborators. A library has a catalog; a classroom has a list of students. In both cases, a field containing a reference expresses the relationship more accurately than extends. Delegation means asking the contained object to perform work on your behalf. Imagine a printer used by a report:"
        },
        {
          "id": "java21-w07-l04-s02-b2",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Printer {\n    public String format(String text) { return \"[\" + text + \"]\"; }\n}\nclass Report {\n    private final Printer printer;\n    Report(Printer printer) { this.printer = printer; }\n    public String render(String title) {\n        return printer.format(title);\n    }\n}",
          "language": "Java"
        },
        {
          "id": "java21-w07-l04-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A Report is not a Printer. It uses one. `new Report(new Printer()).render(\"Java\")` returns [Java]. A different formatter could be supplied through a common parent type; in Week 8 you will learn interfaces, which allow such contracts without requiring shared implementation. Composition keeps independent responsibilities separate. Inheritance is useful when objects can substitute for their parent and share a coherent contract; a parent should not expose operations that make no sense for its child. For example, if a parent Bird promises fly() for all birds, Penguin cannot faithfully fulfill that promise. Redesign the parent around behavior all birds support and model flying separately. Do not use inheritance just because two classes happen to contain a name."
        },
        {
          "id": "java21-w07-l04-s02-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week07/design.png",
          "alt": "Is-a versus has-a: inheritance and composition.",
          "caption": "Is-a versus has-a: inheritance and composition.",
          "equivalent": "Is-a versus has-a: inheritance and composition."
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w07-lab",
      "title": "Guided laboratory — Shape hierarchy (LAB01)",
      "blocks": [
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
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence."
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w07-practice",
      "title": "Practice set — from tracing to design",
      "blocks": [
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
          "reviewRequired": true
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
          "reviewRequired": true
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
          "reviewRequired": true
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
          "reviewRequired": true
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
          "reviewRequired": true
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
          "reviewRequired": true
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
          "reviewRequired": true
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
          "reviewRequired": true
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w07-quiz",
      "title": "Weekly quiz — 10 questions",
      "blocks": [
        {
          "id": "java21-w07-quiz-instructions",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submit the complete quiz before viewing its answers."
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w07-assignment",
      "title": "Weekly assignment — Employee payroll system (A01)",
      "blocks": [
        {
          "id": "java21-w07-assignment-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Build an educational payroll simulator using fictional amounts in whole cents; it is not a real payroll, tax or banking service. Create abstract Employee with a validated nonblank name and abstract long payCents(). Create SalariedEmployee (fixed nonnegative monthly amount), HourlyEmployee (nonnegative hours 0–200 and nonnegative cents per hour), and CommissionEmployee (nonnegative base amount plus a fixed 5% of nonnegative sales cents, rounded down to whole cents). Limit each monetary input to 1,000,000,000 cents so multiplication stays within long. Use private final fields, constructors with super(name), and @Override. No tax, deduction or real financial advice is required. Use an Employee[] with one of each type; print each name and pay, then a total by calling payCents() rather than checking types. Supply a README and test evidence. Example salaries: 300000; 40 hours × 5000 = 200000; 100000 base + 5% of 600000 = 130000; total 630000 cents. Test zero amounts, invalid negative amounts, blank names and an invalid hour count. Use clear names and separate calculation from display. Suggested time 90 minutes."
        },
        {
          "id": "java21-w07-assignment-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Rubric (100 points): correct pay calculations and aggregate 40; parent contract, overrides and polymorphic loop 25; validated inputs and private state 20; readability and tests/README 15. Alternative valid designs are accepted if they meet the contract. No exact source matching."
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
          "runInstructions": "Compile and run locally with Java 21. Submit source and your test evidence."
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w07-teachback",
      "title": "Teach-back and mastery (T01)",
      "blocks": [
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
          "reviewRequired": true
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
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w07-summary",
      "title": "Week summary",
      "blocks": [
        {
          "id": "java21-w07-summary-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Inheritance expresses an is-a relationship and shares accessible behavior. Constructor chains initialize a single object. Overload selection is compile-time; overriding is runtime for instance methods. Casts do not change objects; instanceof checks compatibility safely. Abstract classes define required behavior, while concrete subclasses implement it. Object is the root class, final restricts extension or overriding, and composition is preferred when the relationship is has-a. Next week builds on these ideas with interfaces and design principles."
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
      "countsTowardMastery": false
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
