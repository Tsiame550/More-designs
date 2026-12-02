export const java21Week04 = {
  "id": "java21-w04",
  "contentVersion": "1.0",
  "title": "Methods and Strings",
  "lessons": [
    {
      "id": "java21-w04-intro",
      "title": "Java 21 | Week 04 — Methods and Strings in depth",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-intro-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "**Serious Track · Java Foundations · 9 hours**"
        },
        {
          "id": "java21-w04-intro-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Prerequisites: Weeks 1–3. Plan: 3 hours lessons, 2 hours labs, 2 hours practice, 30 minutes quiz, 1.5 hours assignment. By the end you can write reusable methods, explain copied arguments and local scope, trace recursion, compare and transform text, format output and use basic regular expressions. Save complete examples in matching .java files; compile with `javac --release 21 Name.java`, run with `java Name`. Snippets containing statements alone belong in main; method declarations belong inside the class but outside main."
        },
        {
          "id": "java21-w04-intro-examples",
          "contentVersion": "1.0",
          "type": "heading",
          "text": "Download runnable Java examples"
        },
        {
          "id": "java21-w04-intro-adddemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "AddDemo.java",
          "href": "/img/courses/java21/week04/examples/AddDemo.java"
        },
        {
          "id": "java21-w04-intro-builderdemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "BuilderDemo.java",
          "href": "/img/courses/java21/week04/examples/BuilderDemo.java"
        },
        {
          "id": "java21-w04-intro-copydemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "CopyDemo.java",
          "href": "/img/courses/java21/week04/examples/CopyDemo.java"
        },
        {
          "id": "java21-w04-intro-factorialdemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "FactorialDemo.java",
          "href": "/img/courses/java21/week04/examples/FactorialDemo.java"
        },
        {
          "id": "java21-w04-intro-fibonaccidemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "FibonacciDemo.java",
          "href": "/img/courses/java21/week04/examples/FibonacciDemo.java"
        },
        {
          "id": "java21-w04-intro-formatdemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "FormatDemo.java",
          "href": "/img/courses/java21/week04/examples/FormatDemo.java"
        },
        {
          "id": "java21-w04-intro-overloaddemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "OverloadDemo.java",
          "href": "/img/courses/java21/week04/examples/OverloadDemo.java"
        },
        {
          "id": "java21-w04-intro-regexdemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "RegexDemo.java",
          "href": "/img/courses/java21/week04/examples/RegexDemo.java"
        },
        {
          "id": "java21-w04-intro-returndemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "ReturnDemo.java",
          "href": "/img/courses/java21/week04/examples/ReturnDemo.java"
        },
        {
          "id": "java21-w04-intro-textcompare",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "TextCompare.java",
          "href": "/img/courses/java21/week04/examples/TextCompare.java"
        },
        {
          "id": "java21-w04-intro-textpositions",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "TextPositions.java",
          "href": "/img/courses/java21/week04/examples/TextPositions.java"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Java 21 | Week 04 — Methods and Strings in depth"
        }
      ],
      "countsTowardMastery": false
    },
    {
      "id": "java21-w04-l01-s01",
      "title": "Why methods exist",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l01-s01-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Imagine a shop printing a receipt for every purchase. Rewriting the same calculation each time makes changes difficult: if the tax rule changes, every copy must be repaired. A **method** is a named group of instructions that performs a task. Defining a method describes the task; calling it requests execution. A **parameter** is a named input variable in the method definition. An **argument** is the value supplied at a call. A **return value** is the result sent back to the caller."
        },
        {
          "id": "java21-w04-l01-s01-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "public class AddDemo {\n    static int add(int a, int b) {\n        return a + b;\n    }\n    public static void main(String[] args) {\n        int total = add(4, 6);\n        System.out.println(total);\n    }\n}"
        },
        {
          "id": "java21-w04-l01-s01-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Expected output:"
        },
        {
          "id": "java21-w04-l01-s01-b4",
          "contentVersion": "1.0",
          "type": "code",
          "text": "10"
        },
        {
          "id": "java21-w04-l01-s01-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "`static` lets main call this method without creating an object (objects are taught in Week 6). `int` before add declares the result type. The two `int` parameters receive 4 and 6. `return` ends this invocation and sends 10 to the caller. The assignment to total happens after the call returns. The comma separates parameters or arguments. Parentheses are necessary even if no arguments are needed. A method declaration does not execute its body simply because it appears above main."
        },
        {
          "id": "java21-w04-l01-s01-b6",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week04/call.png",
          "alt": "Method call: arguments enter, a result returns.",
          "caption": "Method call: arguments enter, a result returns.",
          "equivalent": "Method call: arguments enter, a result returns."
        },
        {
          "id": "java21-w04-i01",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week04-lab",
          "evidence": true,
          "simulation": "i01",
          "title": "Method call trace",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Predict how Java evaluates the example.",
          "accessibilityText": "Every step is shown as text and announced when it changes.",
          "actions": [
            "predict",
            "reset"
          ],
          "acceptanceTests": [
            "Reset returns to the initial state."
          ],
          "completionCondition": "review"
        },
        {
          "id": "java21-w04-l01-s01-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C01",
          "prompt": "What is the difference between a parameter and an argument?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        }
      ],
      "requiredActivityIds": [
        "java21-w04-i01",
        "java21-w04-l01-s01-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Why methods exist"
        }
      ]
    },
    {
      "id": "java21-w04-l01-s02",
      "title": "Returning a result versus performing an action",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l01-s02-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A method that performs an action without supplying a result uses `void` as its return type. Printing and returning are different: printing sends text to the console, while returning supplies a value to the calling code. A non-void method must return a compatible value on every reachable normal path. A void method can use `return;` to finish early."
        },
        {
          "id": "java21-w04-l01-s02-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "public class ReturnDemo {\n    static void greet(String name) {\n        System.out.println(\"Hello \" + name);\n    }\n    static int square(int n) {\n        return n * n;\n    }\n    public static void main(String[] args) {\n        greet(\"Lerato\");\n        int result = square(5);\n        System.out.println(result + 1);\n    }\n}"
        },
        {
          "id": "java21-w04-l01-s02-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Expected output:"
        },
        {
          "id": "java21-w04-l01-s02-b4",
          "contentVersion": "1.0",
          "type": "code",
          "text": "Hello Lerato\n26"
        },
        {
          "id": "java21-w04-l01-s02-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Notice that square never prints anything itself. Its result can be stored, printed or used in another expression. A call to greet cannot be assigned to a variable because it produces no value. Choose meaningful names that describe the action, such as calculateTotal or printReceipt. Keep each method focused on a single responsibility. A method can call another method: `square(square(2))` evaluates the inner call first (4), then the outer call (16)."
        },
        {
          "id": "java21-w04-l01-s02-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C02",
          "prompt": "What does square(square(2)) return?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        }
      ],
      "requiredActivityIds": [
        "java21-w04-l01-s02-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Returning a result versus performing an action"
        }
      ]
    },
    {
      "id": "java21-w04-l01-s03",
      "title": "Scope, lifetime and copied values",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l01-s03-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "**Scope** is the region of source code where a name can be used. A **local variable** is a variable declared within a method or block. Its **lifetime** is the period during which that variable exists during execution. Each call gets its own local variables and parameters. A name declared inside an if block cannot be used outside it. Java passes arguments **by value**: the value of an argument is copied into a parameter. Changing a primitive parameter does not change the caller's variable."
        },
        {
          "id": "java21-w04-l01-s03-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "public class CopyDemo {\n    static void change(int n) {\n        n = 99;\n        System.out.println(n);\n    }\n    public static void main(String[] args) {\n        int x = 7;\n        change(x);\n        System.out.println(x);\n    }\n}"
        },
        {
          "id": "java21-w04-l01-s03-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Expected output:"
        },
        {
          "id": "java21-w04-l01-s03-b4",
          "contentVersion": "1.0",
          "type": "code",
          "text": "99\n7"
        },
        {
          "id": "java21-w04-l01-s03-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "An **object reference** is a value that identifies an object, such as a StringBuilder introduced later this week. References are copied too. Two copied references can identify the same object; changing that object's contents can be visible through both references, but assigning a new reference to a parameter does not replace the caller's reference. We will revisit this in Week 6. Do not call this pass-by-reference: the copied value may be a reference, but the passing mechanism is still pass-by-value."
        },
        {
          "id": "java21-w04-l01-s03-b6",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week04/copy.png",
          "alt": "Separate local variables x and n.",
          "caption": "Separate local variables x and n.",
          "equivalent": "Separate local variables x and n."
        },
        {
          "id": "java21-w04-i02",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week04-lab",
          "evidence": true,
          "simulation": "i02",
          "title": "Copy simulator",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Predict how Java evaluates the example.",
          "accessibilityText": "Every step is shown as text and announced when it changes.",
          "actions": [
            "predict",
            "reset"
          ],
          "acceptanceTests": [
            "Reset returns to the initial state."
          ],
          "completionCondition": "review"
        },
        {
          "id": "java21-w04-l01-s03-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C03",
          "prompt": "Can main directly access n after change returns?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        }
      ],
      "requiredActivityIds": [
        "java21-w04-i02",
        "java21-w04-l01-s03-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Scope, lifetime and copied values"
        }
      ]
    },
    {
      "id": "java21-w04-l01-s04",
      "title": "Overloading and variable arguments",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l01-s04-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "**Overloading** means declaring methods with the same name but different parameter lists. The compiler selects an applicable method using the argument types and number of arguments. A return type alone cannot distinguish overloads. An exact match is generally preferred over a widening conversion; avoid ambiguous combinations when learning."
        },
        {
          "id": "java21-w04-l01-s04-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "public class OverloadDemo {\n    static int area(int side) {\n        return side * side;\n    }\n    static int area(int width, int height) {\n        return width * height;\n    }\n    static int sum(int... values) {\n        int total = 0;\n        for (int value : values) {\n            total += value;\n        }\n        return total;\n    }\n    public static void main(String[] args) {\n        System.out.println(area(4));\n        System.out.println(area(4, 5));\n        System.out.println(sum(2, 3, 4));\n        System.out.println(sum());\n    }\n}"
        },
        {
          "id": "java21-w04-l01-s04-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Expected output:"
        },
        {
          "id": "java21-w04-l01-s04-b4",
          "contentVersion": "1.0",
          "type": "code",
          "text": "16\n20\n9\n0"
        },
        {
          "id": "java21-w04-l01-s04-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "**Varargs** (variable arguments) allow zero or more arguments of one type. `int... values` collects the supplied integers into an array, a numbered sequence of values of the same type. Arrays are taught fully in Week 5; here the enhanced for loop from Week 3 visits each value. A varargs parameter must be last and only one is permitted per method. With no arguments the loop has no iterations, so sum returns zero. `area(4)` matches the one-parameter definition, while `area(4,5)` matches the two-parameter definition."
        },
        {
          "id": "java21-w04-l01-s04-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C04",
          "prompt": "Can two methods differ only in return type?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        }
      ],
      "requiredActivityIds": [
        "java21-w04-l01-s04-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Overloading and variable arguments"
        }
      ]
    },
    {
      "id": "java21-w04-l02-s01",
      "title": "A method that calls itself",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l02-s01-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "**Recursion** is solving a task by calling the same method on a smaller version of the task. The **base case** is the condition that stops further calls. The **recursive case** reduces the problem and calls the method again. The factorial of a nonnegative integer n, written n!, is the product of integers from 1 through n; 0! is defined as 1. For example 4! = 4 × 3 × 2 × 1 = 24."
        },
        {
          "id": "java21-w04-l02-s01-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "public class FactorialDemo {\n    static long factorial(int n) {\n        if (n < 0 || n > 20) {\n            return -1; // invalid for this demonstration\n        }\n        if (n == 0) {\n            return 1;\n        }\n        return n * factorial(n - 1);\n    }\n    public static void main(String[] args) {\n        System.out.println(factorial(4));\n        System.out.println(factorial(0));\n    }\n}"
        },
        {
          "id": "java21-w04-l02-s01-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Expected output:"
        },
        {
          "id": "java21-w04-l02-s01-b4",
          "contentVersion": "1.0",
          "type": "code",
          "text": "24\n1"
        },
        {
          "id": "java21-w04-l02-s01-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "The first condition rejects values outside 0–20: 21! exceeds the maximum long. The -1 result is a documented error indicator; Week 9 teaches exceptions for better error handling. The second condition is the base case. Every valid recursive call decreases n by one, so it reaches zero. The multiplication must wait until the smaller call returns. A **call stack** is a structure that tracks active method calls; a **stack frame** stores information for a particular invocation, including local variables. Think of each suspended invocation as a card placed on a pile. When the top call returns, its caller resumes. This is a conceptual model, not a literal diagram of JVM memory."
        },
        {
          "id": "java21-w04-l02-s01-b6",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week04/stack.png",
          "alt": "Factorial calls descend to zero, then values return upward.",
          "caption": "Factorial calls descend to zero, then values return upward.",
          "equivalent": "Factorial calls descend to zero, then values return upward."
        },
        {
          "id": "java21-w04-i03",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week04-lab",
          "evidence": true,
          "simulation": "i03",
          "title": "Factorial stack",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Predict how Java evaluates the example.",
          "accessibilityText": "Every step is shown as text and announced when it changes.",
          "actions": [
            "predict",
            "reset"
          ],
          "acceptanceTests": [
            "Reset returns to the initial state."
          ],
          "completionCondition": "review"
        },
        {
          "id": "java21-w04-l02-s01-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C05",
          "prompt": "Why does factorial(0) return 1 without making another call?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        }
      ],
      "requiredActivityIds": [
        "java21-w04-i03",
        "java21-w04-l02-s01-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "A method that calls itself"
        }
      ]
    },
    {
      "id": "java21-w04-l02-s02",
      "title": "Fibonacci and the cost of recursion",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l02-s02-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "The **Fibonacci sequence** starts 0, 1, and each later number is the sum of the two preceding numbers. We define fib(0)=0, fib(1)=1 and fib(n)=fib(n-1)+fib(n-2) for n≥2. The direct recursive form is useful for studying calls but repeats work."
        },
        {
          "id": "java21-w04-l02-s02-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "public class FibonacciDemo {\n    static int fib(int n) {\n        if (n < 0 || n > 20) return -1;\n        if (n <= 1) return n;\n        return fib(n - 1) + fib(n - 2);\n    }\n    static int fibLoop(int n) {\n        if (n < 0 || n > 20) return -1;\n        int a = 0, b = 1;\n        for (int i = 0; i < n; i++) {\n            int next = a + b;\n            a = b;\n            b = next;\n        }\n        return a;\n    }\n    public static void main(String[] args) {\n        System.out.println(fib(6));\n        System.out.println(fibLoop(6));\n    }\n}"
        },
        {
          "id": "java21-w04-l02-s02-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Expected output:"
        },
        {
          "id": "java21-w04-l02-s02-b4",
          "contentVersion": "1.0",
          "type": "code",
          "text": "8\n8"
        },
        {
          "id": "java21-w04-l02-s02-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "For fib(4), the left call fib(3) computes fib(2); the right call also computes fib(2). Those duplicate calls grow rapidly as n increases. The loop instead remembers the two most recent values. It does one iteration per index. A **stack overflow** occurs when too many method frames exhaust the available stack; Java can report StackOverflowError. A missing base case or a recursive call that never approaches it can cause this. Even correct recursion can be too deep for the available stack. Do not run intentionally unbounded recursion; inspect the logic instead. Use recursion when the smaller subproblem is natural and depth is bounded; prefer iteration when it is simpler or uses fewer resources."
        },
        {
          "id": "java21-w04-i04",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week04-lab",
          "evidence": true,
          "simulation": "i04",
          "title": "Fibonacci call tree",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Predict how Java evaluates the example.",
          "accessibilityText": "Every step is shown as text and announced when it changes.",
          "actions": [
            "predict",
            "reset"
          ],
          "acceptanceTests": [
            "Reset returns to the initial state."
          ],
          "completionCondition": "review"
        },
        {
          "id": "java21-w04-l02-s02-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C06",
          "prompt": "What is fib(5) given the sequence begins 0,1?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        }
      ],
      "requiredActivityIds": [
        "java21-w04-i04",
        "java21-w04-l02-s02-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Fibonacci and the cost of recursion"
        }
      ]
    },
    {
      "id": "java21-w04-l03-s01",
      "title": "String values and positions",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l03-s01-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A `String` is a sequence of text. Java stores it as a sequence of UTF-16 code units, where a **code unit** is a 16-bit unit of text representation. Common English letters each occupy one unit, while some symbols require two. The examples below use simple Latin letters. An **index** is a numbered position starting at zero. `length()` counts code units, not necessarily visible characters. `charAt(index)` retrieves one code unit. Valid indices run from zero to length minus one. `substring(start,end)` takes the units from start inclusive to end exclusive; `substring(start)` continues to the end."
        },
        {
          "id": "java21-w04-l03-s01-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "public class TextPositions {\n\n    public static void main(String[] args) {\n        String word = \"JAVA\";\n        System.out.println(word.length());\n        System.out.println(word.charAt(1));\n        System.out.println(word.substring(1, 3));\n        System.out.println(word.indexOf(\"VA\"));\n        System.out.println(word.indexOf(\"Z\"));\n    }\n}"
        },
        {
          "id": "java21-w04-l03-s01-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Expected output:"
        },
        {
          "id": "java21-w04-l03-s01-b4",
          "contentVersion": "1.0",
          "type": "code",
          "text": "4\nA\nAV\n2\n-1"
        },
        {
          "id": "java21-w04-l03-s01-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "`indexOf` searches for the first occurrence and returns -1 if absent. It is case-sensitive. An empty string has length zero and no valid charAt index. An out-of-range index causes a runtime exception. Check bounds before accessing a position. `substring(4,4)` on JAVA is valid and empty, while `charAt(4)` is invalid."
        },
        {
          "id": "java21-w04-l03-s01-b6",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week04/indices.png",
          "alt": "Text indexing and substring boundaries.",
          "caption": "Text indexing and substring boundaries.",
          "equivalent": "Text indexing and substring boundaries."
        },
        {
          "id": "java21-w04-i05",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week04-lab",
          "evidence": true,
          "simulation": "i05",
          "title": "Substring explorer",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Predict how Java evaluates the example.",
          "accessibilityText": "Every step is shown as text and announced when it changes.",
          "actions": [
            "predict",
            "reset"
          ],
          "acceptanceTests": [
            "Reset returns to the initial state."
          ],
          "completionCondition": "review"
        },
        {
          "id": "java21-w04-l03-s01-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C07",
          "prompt": "What is \"JAVA\".indexOf(\"Z\")?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        }
      ],
      "requiredActivityIds": [
        "java21-w04-i05",
        "java21-w04-l03-s01-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "String values and positions"
        }
      ]
    },
    {
      "id": "java21-w04-l03-s02",
      "title": "Immutability and comparing text",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l03-s02-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "**Immutable** means an object's contents cannot be changed after creation. Strings are immutable. Methods such as replace or trim return a resulting String rather than editing the original. Assign the result if you need it later. `trim()` removes leading and trailing characters with values at most U+0020; it does not remove all Unicode whitespace. `strip()` is a modern alternative based on Unicode whitespace. `replace` replaces literal text, not a regular expression."
        },
        {
          "id": "java21-w04-l03-s02-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "public class TextCompare {\n\n    public static void main(String[] args) {\n        String name = \"  Java  \";\n        String clean = name.trim();\n        System.out.println(\"[\" + name + \"]\");\n        System.out.println(clean.replace(\"J\", \"L\"));\n        String a = \"Java\";\n        String b = new String(\"Java\");\n        System.out.println(a == b);\n        System.out.println(a.equals(b));\n        System.out.println(\"ant\".compareTo(\"bat\") < 0);\n    }\n}"
        },
        {
          "id": "java21-w04-l03-s02-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Expected output:"
        },
        {
          "id": "java21-w04-l03-s02-b4",
          "contentVersion": "1.0",
          "type": "code",
          "text": "[  Java  ]\nLava\nfalse\ntrue\ntrue"
        },
        {
          "id": "java21-w04-l03-s02-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "For Strings, `==` checks whether two references identify the same object, while `equals` checks text contents. Java may share some literal String objects, so `==` can sometimes be true for equal text; that does not make it a content comparison. `new String(\"Java\")` explicitly creates a different String object for this demonstration; normally do not create unnecessary copies. `compareTo` compares text lexicographically, using the numeric order of UTF-16 units; it returns a negative number, zero, or a positive number. Do not assume the negative result is always -1. For case-insensitive comparison use equalsIgnoreCase when appropriate. If a reference may be null (identifies no object), calling a method on it fails; `\"Java\".equals(value)` safely returns false for null."
        },
        {
          "id": "java21-w04-l03-s02-b6",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week04/equals.png",
          "alt": "Two different references can identify equal text.",
          "caption": "Two different references can identify equal text.",
          "equivalent": "Two different references can identify equal text."
        },
        {
          "id": "java21-w04-i06",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week04-lab",
          "evidence": true,
          "simulation": "i06",
          "title": "String comparison",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Predict how Java evaluates the example.",
          "accessibilityText": "Every step is shown as text and announced when it changes.",
          "actions": [
            "predict",
            "reset"
          ],
          "acceptanceTests": [
            "Reset returns to the initial state."
          ],
          "completionCondition": "review"
        },
        {
          "id": "java21-w04-l03-s02-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C08",
          "prompt": "Why does name.trim() alone not change name?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        }
      ],
      "requiredActivityIds": [
        "java21-w04-i06",
        "java21-w04-l03-s02-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Immutability and comparing text"
        }
      ]
    },
    {
      "id": "java21-w04-l03-s03",
      "title": "Splitting text and using StringBuilder",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l03-s03-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "`split` divides text around matches of a separator pattern and returns an array of Strings. A **regular expression** is a pattern describing text; more on that next lesson. `split(\",\")` treats comma as the separator. Default split drops trailing empty pieces; `split(\",\", -1)` preserves them. This is not a complete CSV parser because quoted commas require more rules."
        },
        {
          "id": "java21-w04-l03-s03-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A **StringBuilder** is a mutable (changeable) text-building object. `append` adds content, `reverse` reverses the sequence, and `toString()` produces a String from its current contents. Repeated concatenation inside a long loop can create many intermediate Strings; a builder avoids repeatedly copying an ever-growing prefix. Java may optimize simple concatenation, so do not claim every `+` is inefficient. StringBuilder is not designed for unsynchronized sharing between threads (Week 12)."
        },
        {
          "id": "java21-w04-l03-s03-b3",
          "contentVersion": "1.0",
          "type": "code",
          "text": "public class BuilderDemo {\n\n    public static void main(String[] args) {\n        String data = \"red,blue,green\";\n        for (String part : data.split(\",\")) {\n            System.out.println(part);\n        }\n        StringBuilder builder = new StringBuilder();\n        for (int i = 1; i <= 3; i++) {\n            builder.append(i).append(\" \");\n        }\n        System.out.println(builder.toString().trim());\n        System.out.println(new StringBuilder(\"abc\").reverse());\n    }\n}"
        },
        {
          "id": "java21-w04-l03-s03-b4",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Expected output:"
        },
        {
          "id": "java21-w04-l03-s03-b5",
          "contentVersion": "1.0",
          "type": "code",
          "text": "red\nblue\ngreen\n1 2 3\ncba"
        },
        {
          "id": "java21-w04-l03-s03-b6",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "`append` returns the builder itself, allowing calls to be chained. A String produced by toString is independent of subsequent builder changes. The `new` keyword creates an object; the constructor initializes it. We will study constructors formally in Week 6."
        },
        {
          "id": "java21-w04-i07",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week04-lab",
          "evidence": true,
          "simulation": "i07",
          "title": "Builder trace",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Predict how Java evaluates the example.",
          "accessibilityText": "Every step is shown as text and announced when it changes.",
          "actions": [
            "predict",
            "reset"
          ],
          "acceptanceTests": [
            "Reset returns to the initial state."
          ],
          "completionCondition": "review"
        },
        {
          "id": "java21-w04-l03-s03-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C09",
          "prompt": "What is the difference between String and StringBuilder?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        }
      ],
      "requiredActivityIds": [
        "java21-w04-i07",
        "java21-w04-l03-s03-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Splitting text and using StringBuilder"
        }
      ]
    },
    {
      "id": "java21-w04-l04-s01",
      "title": "Text blocks and formatted output",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l04-s01-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A **text block** is a multi-line String literal delimited by three double quotes. The opening delimiter must be followed by a line break (after optional whitespace). Java removes incidental indentation and normalizes line endings. The position of the closing delimiter controls whether the final newline is included. Text blocks do not automatically interpolate variables."
        },
        {
          "id": "java21-w04-l04-s01-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A **format specifier** describes how a value appears in output. `printf` prints formatted text; `String.format` returns formatted text. `%s` accepts a String representation, `%d` an integer, `%.2f` a floating-point value with two digits after the decimal point, `%n` a platform newline, and `%%` a literal percent sign. Field width is a minimum: `%6d` pads on the left, `%-6s` pads on the right. Formatting changes the representation, not the original numeric value. Decimal formatting depends on locale; use `java.util.Locale.ROOT` for deterministic exercises. A **locale** is a set of language and regional conventions."
        },
        {
          "id": "java21-w04-l04-s01-b3",
          "contentVersion": "1.0",
          "type": "code",
          "text": "public class FormatDemo {\n\n    public static void main(String[] args) {\n        String menu = \"\"\"\n                1. Add\n                2. Exit\n                \"\"\";\n        System.out.print(menu);\n        System.out.printf(java.util.Locale.ROOT, \"%s: %.2f%n\", \"Total\", 12.345);\n        String label = String.format(java.util.Locale.ROOT, \"%03d\", 7);\n        System.out.println(label);\n    }\n}"
        },
        {
          "id": "java21-w04-l04-s01-b4",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Expected output:"
        },
        {
          "id": "java21-w04-l04-s01-b5",
          "contentVersion": "1.0",
          "type": "code",
          "text": "1. Add\n2. Exit\nTotal: 12.35\n007"
        },
        {
          "id": "java21-w04-l04-s01-b6",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "The text block has a newline after Exit, so print does not need println. `%03d` means minimum width three, padded with zeroes. `%d` given a double is an incompatible formatting conversion and causes a runtime exception. Use matching specifiers. Do not use binary floating point for exact financial calculations; later courses will cover decimal arithmetic."
        },
        {
          "id": "java21-w04-l04-s01-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C10",
          "prompt": "What does String.format(Locale.ROOT,\"%03d\",7) return?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        }
      ],
      "requiredActivityIds": [
        "java21-w04-l04-s01-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Text blocks and formatted output"
        }
      ]
    },
    {
      "id": "java21-w04-l04-s02",
      "title": "Regular expressions: patterns for text",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l04-s02-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A **regular expression** (regex) describes which text matches a pattern. `matches` checks the entire String; it does not merely search for a substring. A **character class** such as `[0-9]` matches one digit. A **quantifier** specifies repetition: `+` means one or more, `*` means zero or more, `?` means optional, `{3}` means exactly three, and `{2,5}` means two through five. `.` matches most single characters, not a literal period. A backslash escapes a special regex character; Java String literals also use backslashes for escapes, so a literal period pattern is written `\"\\\\.\"` in Java source (two backslashes followed by a period inside the quotes). `\\d` is a regex digit shorthand written `\"\\\\d\"` in Java. Parentheses group patterns; `|` offers alternatives."
        },
        {
          "id": "java21-w04-l04-s02-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "public class RegexDemo {\n\n    public static void main(String[] args) {\n        System.out.println(\"123\".matches(\"[0-9]{3}\"));\n        System.out.println(\"12a\".matches(\"[0-9]{3}\"));\n        System.out.println(\"AB-123\".matches(\"[A-Z]{2}-[0-9]{3}\"));\n        System.out.println(\"a.b\".replace(\".\", \"-\"));\n        System.out.println(\"a  b\".replaceAll(\"\\\\s+\", \" \"));\n    }\n}"
        },
        {
          "id": "java21-w04-l04-s02-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Expected output:"
        },
        {
          "id": "java21-w04-l04-s02-b4",
          "contentVersion": "1.0",
          "type": "code",
          "text": "true\nfalse\ntrue\na-b\na b"
        },
        {
          "id": "java21-w04-l04-s02-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "`replaceAll` interprets its first argument as a regular expression, unlike replace. The pattern `\"\\\\s+\"` in a Java literal describes one or more whitespace units in the regex engine. Start with simple bounded patterns; complex patterns can be slow on long inputs. A regex checks shape, not whether the information is real. A password-strength classroom checker can check length and character categories, but cannot establish actual account security. Never ask students to enter a real password; use invented sample text only."
        },
        {
          "id": "java21-w04-i08",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week04-lab",
          "evidence": true,
          "simulation": "i08",
          "title": "Regex matcher",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Predict how Java evaluates the example.",
          "accessibilityText": "Every step is shown as text and announced when it changes.",
          "actions": [
            "predict",
            "reset"
          ],
          "acceptanceTests": [
            "Reset returns to the initial state."
          ],
          "completionCondition": "review"
        },
        {
          "id": "java21-w04-l04-s02-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C11",
          "prompt": "Does \"1234\" match \"[0-9]{3}\"?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        }
      ],
      "requiredActivityIds": [
        "java21-w04-i08",
        "java21-w04-l04-s02-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Regular expressions: patterns for text"
        }
      ]
    },
    {
      "id": "java21-w04-lab01-screen",
      "title": "Palindrome checker",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-lab01",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Palindrome checker",
          "prompt": "Work independently after reading each walkthrough. Test the normal and boundary inputs before submitting. Do not enter personal passwords. For each lab submit source code and output evidence. The reference solutions are private until submission.\n\nA palindrome reads the same forward and backward. Write `static boolean isPalindrome(String text)` for non-null ASCII letters, spaces and punctuation. Ignore case and non-alphanumeric characters. Treat an empty normalized String as a palindrome. First normalize with `toLowerCase(Locale.ROOT)` and `replaceAll(\"[^a-z0-9]\", \"\")`; the caret inside brackets means characters not in the set. Then compare with a reversed StringBuilder result using equals. Test Race car, Java and !!!.\n\nSubmission: method, test calls and observed output.",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "language": "Java 21",
          "filename": "Palindrome.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        }
      ],
      "requiredActivityIds": [
        "java21-w04-lab01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Palindrome checker"
        }
      ]
    },
    {
      "id": "java21-w04-lab02-screen",
      "title": "Word counter",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-lab02",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Word counter",
          "prompt": "Write `static int countWords(String text)` for non-null ASCII text. A word here means a nonempty sequence separated by whitespace; punctuation remains part of a word. Trim first, check isEmpty, then split on one or more whitespace characters. Test empty, spaces only, and `one  two` with a tab before `three`.\n\nSubmission: method, test calls and observed output.",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "language": "Java 21",
          "filename": "WordCounter.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        }
      ],
      "requiredActivityIds": [
        "java21-w04-lab02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Word counter"
        }
      ]
    },
    {
      "id": "java21-w04-lab03-screen",
      "title": "Classroom password pattern checker",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-lab03",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Classroom password pattern checker",
          "prompt": "Use fictional sample strings only. Write `static boolean meetsRules(String text)` to check at least 8 characters, at least one ASCII uppercase letter, one lowercase letter and one digit. Restrict exercise input to printable ASCII; use a loop and char comparisons. A true result means rules passed, not that a password is secure. Test Demo1234, demo1234 and Ab1.\n\nSubmission: method, test calls and observed output.",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "language": "Java 21",
          "filename": "RuleChecker.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        }
      ],
      "requiredActivityIds": [
        "java21-w04-lab03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Classroom password pattern checker"
        }
      ]
    },
    {
      "id": "java21-w04-practice",
      "title": "Practice set",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-practice-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Attempt these independently. All inputs are non-null unless stated. Methods must be declared inside a class. Submit answers before opening feedback."
        },
        {
          "id": "java21-w04-p01",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P01",
          "prompt": "Write a method `static int cube(int n)` for n from -100 to 100.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w04-p02",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P02",
          "prompt": "Predict output: int x=3; change(x); System.out.println(x); where change sets its int parameter to 8 and prints nothing.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w04-p03",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P03",
          "prompt": "Write two overloads of `total`: one accepting two ints and one accepting three, each returning their sum (assume no overflow).",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w04-p04",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P04",
          "prompt": "Write `static int sumTo(int n)` recursively for 0..100, returning 1+...+n and zero when n=0.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w04-p05",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P05",
          "prompt": "List the results of \"HELLO\".charAt(0), substring(1,4), and indexOf(\"Z\"), in that order.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w04-p06",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P06",
          "prompt": "Write `static boolean sameText(String a,String b)` for non-null text, ignoring case.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w04-p07",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P07",
          "prompt": "Write `static String repeatStar(int n)` for 0..20 using StringBuilder.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w04-p08",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P08",
          "prompt": "Format integer 42 to minimum width 5 with leading zeroes using String.format and Locale.ROOT.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w04-p09",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P09",
          "prompt": "Write a regex for exactly three uppercase ASCII letters followed by two digits.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        }
      ],
      "requiredActivityIds": [
        "java21-w04-p01",
        "java21-w04-p02",
        "java21-w04-p03",
        "java21-w04-p04",
        "java21-w04-p05",
        "java21-w04-p06",
        "java21-w04-p07",
        "java21-w04-p08",
        "java21-w04-p09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Practice set"
        }
      ]
    },
    {
      "id": "java21-w04-quiz",
      "title": "Weekly quiz",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-quiz-instructions",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Select one answer for each question. Submit to receive your result and explanation. Target: at least 8/10; retry after review."
        },
        {
          "id": "java21-w04-weekly-quiz",
          "contentVersion": "1.0",
          "type": "checkpoint",
          "title": "Week 4 quiz",
          "grading": "server",
          "threshold": 0.8,
          "questions": [
            {
              "id": "q01",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which keyword sends a value back to a caller?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "print"
                },
                {
                  "id": "b",
                  "text": "return"
                },
                {
                  "id": "c",
                  "text": "void"
                },
                {
                  "id": "d",
                  "text": "static"
                }
              ]
            },
            {
              "id": "q02",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which pair of methods can be overloaded?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "Same parameters, only return type differs"
                },
                {
                  "id": "b",
                  "text": "Same name, one int versus two ints"
                },
                {
                  "id": "c",
                  "text": "Same name and same parameters"
                },
                {
                  "id": "d",
                  "text": "Same name and same parameters, only parameter names differ"
                }
              ]
            },
            {
              "id": "q03",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Java passes arguments using which mechanism?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "By reference always"
                },
                {
                  "id": "b",
                  "text": "By name"
                },
                {
                  "id": "c",
                  "text": "By value"
                },
                {
                  "id": "d",
                  "text": "By text substitution"
                }
              ]
            },
            {
              "id": "q04",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is 0! ?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "0"
                },
                {
                  "id": "b",
                  "text": "1"
                },
                {
                  "id": "c",
                  "text": "Undefined"
                },
                {
                  "id": "d",
                  "text": "-1"
                }
              ]
            },
            {
              "id": "q05",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is fib(6) with fib(0)=0 and fib(1)=1?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "5"
                },
                {
                  "id": "b",
                  "text": "6"
                },
                {
                  "id": "c",
                  "text": "8"
                },
                {
                  "id": "d",
                  "text": "13"
                }
              ]
            },
            {
              "id": "q06",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is \"JAVA\".substring(0,2)?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "J"
                },
                {
                  "id": "b",
                  "text": "JA"
                },
                {
                  "id": "c",
                  "text": "JAV"
                },
                {
                  "id": "d",
                  "text": "AVA"
                }
              ]
            },
            {
              "id": "q07",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which compares String contents?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "=="
                },
                {
                  "id": "b",
                  "text": "equals"
                },
                {
                  "id": "c",
                  "text": "length"
                },
                {
                  "id": "d",
                  "text": "charAt"
                }
              ]
            },
            {
              "id": "q08",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which is mutable?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "String"
                },
                {
                  "id": "b",
                  "text": "int literal"
                },
                {
                  "id": "c",
                  "text": "StringBuilder"
                },
                {
                  "id": "d",
                  "text": "String literal"
                }
              ]
            },
            {
              "id": "q09",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which formats a double to two decimal places?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "%d"
                },
                {
                  "id": "b",
                  "text": "%s"
                },
                {
                  "id": "c",
                  "text": "%.2f"
                },
                {
                  "id": "d",
                  "text": "%n"
                }
              ]
            },
            {
              "id": "q10",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which text matches [0-9]{2}?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "123"
                },
                {
                  "id": "b",
                  "text": "a1"
                },
                {
                  "id": "c",
                  "text": "09"
                },
                {
                  "id": "d",
                  "text": "9"
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w04-weekly-quiz"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Weekly quiz"
        }
      ]
    },
    {
      "id": "java21-w04-assignment-screen",
      "title": "Weekly assignment — Caesar cipher",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-assignment-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A Caesar cipher is a historical letter-shifting puzzle, not suitable for protecting real data. Create a console demonstration for fictional messages. The alphabet wraps from Z to A. Implement `static String shift(String text, int key)` accepting ASCII text and any int key, preserving uppercase/lowercase and leaving nonletters unchanged. Encrypt with key 3 and decrypt with key -3. Normalize the key using `Math.floorMod(key, 26)` (a nonnegative remainder for a positive divisor); avoid negating Integer.MIN_VALUE. For a letter, subtract its alphabet start to obtain position 0..25, add the normalized shift, take remainder 26, then add the start and cast to char. Use StringBuilder to accumulate output."
        },
        {
          "id": "java21-w04-assignment-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "**Acceptance examples:** ABC xyz! with 3 becomes DEF abc!; Zz with 1 becomes Aa; Aa with -1 becomes Zz. Empty input remains empty. Keys 29 and 3 give the same output. Provide a short README explaining the method, compile/run steps, tests and why this is not real security. Do not use private messages."
        },
        {
          "id": "java21-w04-assignment-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "**Assignment A01:** Submit source, output evidence and README. Rubric (20 points): correct rotation 6; case and punctuation 4; negative and large keys 4; method decomposition/readability 3; tests and README 3."
        },
        {
          "id": "java21-w04-assignment",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Submit the Caesar puzzle",
          "prompt": "Submit source, output evidence and a README with your method, run steps and tests.",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "language": "Java 21",
          "filename": "CaesarPuzzle.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        }
      ],
      "requiredActivityIds": [
        "java21-w04-assignment"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Weekly assignment — Caesar cipher"
        }
      ]
    },
    {
      "id": "java21-w04-teachback-screen",
      "title": "Teach-back and revision",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-teachback",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Teach-back",
          "prompt": "Explain how a method call transfers control, why Java passes by value, and how recursion returns from the base case. Include one example of each.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w04-teachback-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "**Summary:** Methods package reusable instructions. Calls receive copied values and return results or perform actions. Overloads differ in parameters. Recursive calls must converge on a base case. Strings are immutable, indexed from zero, and compared by content with equals. StringBuilder builds mutable text. Formatting controls representation; regex describes patterns. Revisit any checkpoint you missed before moving to Week 5."
        }
      ],
      "requiredActivityIds": [
        "java21-w04-teachback"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Teach-back and revision"
        }
      ]
    }
  ],
  "groups": [
    {
      "id": "java21-w04-group-1",
      "title": "Java 21 | Week 04 — Methods and Strings in depth",
      "screenIds": [
        "java21-w04-intro"
      ]
    },
    {
      "id": "java21-w04-group-2",
      "title": "Lesson 4.1 — Reusable instructions",
      "screenIds": [
        "java21-w04-l01-s01",
        "java21-w04-l01-s02",
        "java21-w04-l01-s03",
        "java21-w04-l01-s04"
      ]
    },
    {
      "id": "java21-w04-group-3",
      "title": "Lesson 4.2 — Recursion",
      "screenIds": [
        "java21-w04-l02-s01",
        "java21-w04-l02-s02"
      ]
    },
    {
      "id": "java21-w04-group-4",
      "title": "Lesson 4.3 — Understanding text",
      "screenIds": [
        "java21-w04-l03-s01",
        "java21-w04-l03-s02",
        "java21-w04-l03-s03"
      ]
    },
    {
      "id": "java21-w04-group-5",
      "title": "Lesson 4.4 — Formatting and patterns",
      "screenIds": [
        "java21-w04-l04-s01",
        "java21-w04-l04-s02"
      ]
    },
    {
      "id": "java21-w04-group-6",
      "title": "Guided laboratories",
      "screenIds": [
        "java21-w04-lab01-screen",
        "java21-w04-lab02-screen",
        "java21-w04-lab03-screen"
      ]
    },
    {
      "id": "java21-w04-group-7",
      "title": "Practice set",
      "screenIds": [
        "java21-w04-practice"
      ]
    },
    {
      "id": "java21-w04-group-8",
      "title": "Weekly quiz",
      "screenIds": [
        "java21-w04-quiz"
      ]
    },
    {
      "id": "java21-w04-group-9",
      "title": "Weekly assignment — Caesar cipher",
      "screenIds": [
        "java21-w04-assignment-screen"
      ]
    },
    {
      "id": "java21-w04-group-10",
      "title": "Teach-back and revision",
      "screenIds": [
        "java21-w04-teachback-screen"
      ]
    }
  ]
};
