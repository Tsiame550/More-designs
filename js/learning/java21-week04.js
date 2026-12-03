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
          "id": "java21-w04-intro-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Serious Track · Java Foundations · 9 hours**",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-intro-clarity-2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Welcome to Week 4",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-intro-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Week 3, you learned how to make decisions and repeat instructions. Now we will learn to group instructions into methods, solve problems by breaking them into smaller problems, and work with text.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-intro-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "By the end of this week, you will be able to write reusable methods, follow method calls, explain copied values, compare and change text, format output and check text patterns.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-intro-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Before you begin:** Complete Weeks 1–3. Plan for 3 hours of lessons, 2 hours of labs, 2 hours of practice, 30 minutes for the quiz and 1.5 hours for the assignment.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-intro-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When an example is a complete class, save it in a matching `.java` file. For example, save AddDemo in AddDemo.java. Run `javac --release 21 AddDemo.java` to compile, then `java AddDemo` to run. Short examples containing only instructions belong inside `main`; method definitions belong inside the class but outside `main`.",
          "format": "lesson-markdown"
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
      "countsTowardMastery": false,
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-l01-s01",
      "title": "Why methods exist",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l01-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why write the same instructions again?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a shop that calculates a total for every purchase. The program needs to add prices many times. We could copy the same calculation everywhere, but then a change to that calculation might need to be made in many places.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Instead, we can give a group of instructions a name and ask Java to run that group whenever we need it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **method** is a named group of instructions that performs a task. You already used a method called `main` in Week 1. Now you will write your own methods.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Give the method some information",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose our method needs to add two whole numbers. It must know which two numbers to add. We can give it two named variables to hold those numbers.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **parameter** is a named input variable in a method definition. An **argument** is the value supplied when we ask the method to run. For example, if we write `add(4, 6)`, the arguments are 4 and 6.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **method call** is an instruction that asks Java to run a method. A **return value** is the result the method sends back to the code that called it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Write your first reusable method",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read the program below. The method `add` describes the calculation. The method `main` uses it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "public class AddDemo {\n    static int add(int a, int b) {\n        return a + b;\n    }\n    public static void main(String[] args) {\n        int total = add(4, 6);\n        System.out.println(total);\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w04-l01-s01-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-13",
          "type": "code",
          "contentVersion": "1.0",
          "text": "10",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w04-l01-s01-clarity-14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the call",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "1. Java starts in `main`. It reaches `int total = add(4, 6);`.\n2. The call supplies 4 and 6. Java gives the parameters `a` and `b` those values.\n3. Inside `add`, Java calculates `a + b`, which is 10.\n4. `return` stops this call to `add` and sends 10 back to `main`.\n5. Java stores 10 in `total` and then prints it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read the method definition",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In `static int add(int a, int b)`, `add` is the name. The `int` before it tells Java that the result is a whole number. The two parameters inside parentheses each have a type and a name. A comma separates them. Even a method with no parameters needs parentheses.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The word `static` lets `main` call this method without first creating an object. An object is an individual value built from a class; we will study objects in Week 6.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Notice that writing the method above `main` does not make it run first. Its definition describes what to do when it is called. Java follows the call, not the order of definitions in the file.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-20",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "See the call happen",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The diagram shows where the inputs go and where the result comes back. In the experiment, make a prediction, then move through the instructions.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s01-clarity-22",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week04-clarity/call.svg",
          "fallbackSrc": "/img/courses/java21/week04-clarity/call.png",
          "alt": "Method call: arguments enter, a result returns.",
          "caption": "Method call: arguments enter, a result returns.",
          "equivalent": "Method call: arguments enter, a result returns.",
          "showEquivalent": false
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
          "id": "java21-w04-l01-s01-clarity-24",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C01:** What is the difference between a parameter and an argument?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-l01-s02",
      "title": "Returning a result versus performing an action",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l01-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Is displaying an answer the same as giving it back?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Think of a calculator. If it only displays 25, you can read that answer. But another calculation might need to use 25 directly. In Java, printing an answer and returning an answer are two different jobs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A method can send information back to the instruction that called it. Or it can do a job, such as displaying a greeting, without sending any value back.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The word **void** means that a method does not return a value. A method that returns a whole number can instead have `int` as its result type.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s02-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Compare two methods",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s02-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Our first method greets a person. Our second method calculates the square of a number (the number multiplied by itself). Pay attention to which method prints a message and which gives an answer back.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s02-clarity-7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "public class ReturnDemo {\n    static void greet(String name) {\n        System.out.println(\"Hello \" + name);\n    }\n    static int square(int n) {\n        return n * n;\n    }\n    public static void main(String[] args) {\n        greet(\"Lerato\");\n        int result = square(5);\n        System.out.println(result + 1);\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w04-l01-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s02-clarity-9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Hello Lerato\n26",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w04-l01-s02-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the output",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`greet(\"Lerato\")` prints Hello Lerato. It does not return a value, so we cannot write `int answer = greet(\"Lerato\");`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s02-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`square(5)` calculates 5 × 5 and returns 25. The method itself prints nothing. Java stores the returned value in `result`. Then `main` adds 1 and prints 26.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s02-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A method can call another method",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read `square(square(2))` from the inside out. Java must finish the inner `square(2)` first. Its answer is 4. The outer call then squares 4 and returns 16.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s02-clarity-15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Rules to remember",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s02-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A method with a result type other than `void` must return a compatible value on every normal path that can finish the method. A `void` method can use `return;` to stop early without sending a result back.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s02-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose names that describe the work, such as `calculateTotal` or `printReceipt`. Try to give each method one clear job. This makes it easier to reuse and test.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C02:** What does square(square(2)) return?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-l01-s03",
      "title": "Scope, lifetime and copied values",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l01-s03-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Can one method change another method's variable?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s03-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose you write 7 on a piece of paper. A friend copies the number onto a different piece of paper and changes their copy to 99. Your original number is still 7.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s03-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java works in a similar way when you give a whole number to a method. It copies the value into the method's parameter. This is called **pass-by-value**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s03-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Where can a variable be used?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s03-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A variable created inside a method or inside a pair of braces is called a **local variable**. The part of the code where a name can be used is its **scope**. A variable's **lifetime** is the time during execution when that variable exists.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s03-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For example, a variable declared inside an `if` block cannot be used outside that block. Each method call also gets its own parameters and local variables.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s03-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Watch a value being copied",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s03-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In the next program, `main` creates a variable called `x`. The method `change` receives the value of `x` in its own parameter, `n`. Predict whether the two values will still be the same when the method finishes.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s03-clarity-9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "public class CopyDemo {\n    static void change(int n) {\n        n = 99;\n        System.out.println(n);\n    }\n    public static void main(String[] args) {\n        int x = 7;\n        change(x);\n        System.out.println(x);\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w04-l01-s03-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s03-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "99\n7",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w04-l01-s03-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the two variables",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s03-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "1. `main` creates `x` with the value 7.\n2. `change(x)` copies 7 into `n`. The two variables are separate.\n3. The assignment `n = 99;` changes only `n`. The first print displays 99.\n4. The call finishes. Its parameter is no longer active. Back in `main`, `x` still holds 7, so the second print displays 7.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s03-clarity-14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Look ahead: what about objects?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s03-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **object reference** is a value that identifies an object. Java copies reference values too. If two references identify the same changeable object, changes to that object may be seen through both references. But giving a parameter a different reference does not change the caller's reference.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s03-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This is still pass-by-value. Do not call it pass-by-reference. We will see a changeable text object called StringBuilder later this week, and study references in detail in Week 6.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s03-clarity-17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try the experiment",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s03-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Watch the two separate boxes for `x` and `n`. Change the starting value, predict the value of `x` after the call, and step through the instructions.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s03-clarity-19",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week04-clarity/copy.svg",
          "fallbackSrc": "/img/courses/java21/week04-clarity/copy.png",
          "alt": "Separate local variables x and n.",
          "caption": "Separate local variables x and n.",
          "equivalent": "Separate local variables x and n.",
          "showEquivalent": false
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
          "id": "java21-w04-l01-s03-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C03:** Can main directly access n after change returns?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-l01-s04",
      "title": "Overloading and variable arguments",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l01-s04-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "One name, more than one task shape",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s04-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a program that calculates the area of a square or a rectangle. For a square, one side is enough. For a rectangle, we need a width and a height.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s04-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We could name the methods `squareArea` and `rectangleArea`. Java also lets us use the same name when the methods take different inputs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s04-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Method overloading** means defining methods with the same name but different parameter lists. Java uses the number and types of the arguments to choose a suitable method when it compiles the code.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s04-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if we do not know how many numbers will arrive?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s04-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sometimes we want to add two numbers, sometimes three, and sometimes none. We can use **varargs**, short for variable arguments, to allow a method to receive zero or more values of a particular type.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s04-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The three dots in `int... values` tell Java to collect the supplied integers into an **array**: a numbered group of values of the same type. We will study arrays in Week 5. For now, the enhanced `for` loop you learned in Week 3 can go through those values one by one.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s04-clarity-8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try both ideas in one program",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s04-clarity-9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "public class OverloadDemo {\n    static int area(int side) {\n        return side * side;\n    }\n    static int area(int width, int height) {\n        return width * height;\n    }\n    static int sum(int... values) {\n        int total = 0;\n        for (int value : values) {\n            total += value;\n        }\n        return total;\n    }\n    public static void main(String[] args) {\n        System.out.println(area(4));\n        System.out.println(area(4, 5));\n        System.out.println(sum(2, 3, 4));\n        System.out.println(sum());\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w04-l01-s04-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s04-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "16\n20\n9\n0",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w04-l01-s04-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Which version runs?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s04-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`area(4)` matches the version with one parameter. It returns 4 × 4 = 16. `area(4, 5)` matches the version with two parameters, so it returns 20.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s04-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`sum(2, 3, 4)` starts with a total of zero, adds each supplied number and returns 9. With `sum()`, there are no numbers for the loop to visit. The total stays at zero.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s04-clarity-15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What cannot be overloaded?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s04-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Changing only the return type is not enough. Java needs a different parameter list. When choosing among applicable overloads, an exact argument type match is generally preferred over a widening conversion, such as `int` to `long`. Avoid combinations that leave Java unable to choose a unique method while learning.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s04-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A varargs parameter must be the final parameter in the list. A method may have only one varargs parameter. You can call it with no values.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l01-s04-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C04:** Can two methods differ only in return type?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-l02-s01",
      "title": "A method that calls itself",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l02-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Solve a large problem using a smaller one",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine we need to calculate 4 × 3 × 2 × 1. We can first calculate 3 × 2 × 1, then multiply that answer by 4.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The smaller calculation follows exactly the same rule. We can keep making the problem smaller until we reach a point where we already know the answer.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This is the idea behind **recursion**: a method calls itself to solve a smaller version of a problem.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What is factorial?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The **factorial** of a nonnegative whole number `n` is the product of the whole numbers from 1 to n. We write it as n!. For example, 4! = 4 × 3 × 2 × 1 = 24. By definition, 0! = 1.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **base case** is the part of a recursive method that stops further calls. A **recursive case** is the part that calls the method again with a smaller problem.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Our rule is: if n is 0, return 1. Otherwise, multiply n by the factorial of n minus 1.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Write a method that follows this rule",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This example accepts 0 to 20. We will see why the limit matters after reading the program.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "public class FactorialDemo {\n    static long factorial(int n) {\n        if (n < 0 || n > 20) {\n            return -1; // invalid for this demonstration\n        }\n        if (n == 0) {\n            return 1;\n        }\n        return n * factorial(n - 1);\n    }\n    public static void main(String[] args) {\n        System.out.println(factorial(4));\n        System.out.println(factorial(0));\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w04-l02-s01-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-13",
          "type": "code",
          "contentVersion": "1.0",
          "text": "24\n1",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w04-l02-s01-clarity-14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the calls down",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For `factorial(4)`, Java cannot finish the multiplication until it knows `factorial(3)`. That call needs `factorial(2)`, which needs `factorial(1)`, which needs `factorial(0)`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java keeps track of active method calls using a **call stack**. Each call has a **stack frame**, which holds information needed by that call, including local variables. Think of frames as cards placed on a pile. The newest call is at the top. This is a simplified model, not a picture of physical JVM memory.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Now follow the answers back",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "At zero, the method returns 1 without making another call. The waiting call with n=1 multiplies 1 × 1 and returns 1. Next n=2 returns 2 × 1 = 2, n=3 returns 3 × 2 = 6, and n=4 returns 4 × 6 = 24.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The base case is important because every valid call moves one step closer to it. Without a stopping rule, calls may keep building up.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-20",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why reject values above 20?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first condition checks the input. The largest positive number a Java `long` can hold is smaller than 21!, so we limit this example to 20. Returning -1 tells the caller that the input is not accepted. Week 9 will teach exceptions, a more expressive way to report such problems.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-22",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Watch the stack",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use the experiment to predict an answer and follow calls and returns. Look for the moment when the direction changes from creating calls to returning results.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s01-clarity-24",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week04-clarity/stack.svg",
          "fallbackSrc": "/img/courses/java21/week04-clarity/stack.png",
          "alt": "Factorial calls descend to zero, then values return upward.",
          "caption": "Factorial calls descend to zero, then values return upward.",
          "equivalent": "Factorial calls descend to zero, then values return upward.",
          "showEquivalent": false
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
          "id": "java21-w04-l02-s01-clarity-26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C05:** Why does factorial(0) return 1 without making another call?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-l02-s02",
      "title": "Fibonacci and the cost of recursion",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l02-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build a sequence from two previous numbers",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start with 0 and 1. Add them to get 1. Now add the last two numbers to get 2. Repeat the rule and you get 3, then 5, then 8.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This is the **Fibonacci sequence**. Its positions begin at zero: fib(0)=0 and fib(1)=1. For any position n of 2 or more, fib(n) is fib(n-1) + fib(n-2).",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Here is a useful question: if a method calls itself twice, does it have to calculate the same answer more than once?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s02-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Two ways to solve the same problem",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s02-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first method below uses recursion. The second uses a loop and remembers the two most recent numbers. Both return the same number for the same valid input. Compare how much work they do.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s02-clarity-7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "public class FibonacciDemo {\n    static int fib(int n) {\n        if (n < 0 || n > 20) return -1;\n        if (n <= 1) return n;\n        return fib(n - 1) + fib(n - 2);\n    }\n    static int fibLoop(int n) {\n        if (n < 0 || n > 20) return -1;\n        int a = 0, b = 1;\n        for (int i = 0; i < n; i++) {\n            int next = a + b;\n            a = b;\n            b = next;\n        }\n        return a;\n    }\n    public static void main(String[] args) {\n        System.out.println(fib(6));\n        System.out.println(fibLoop(6));\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w04-l02-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s02-clarity-9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "8\n8",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w04-l02-s02-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why do some calculations repeat?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "To find fib(4), Java first works out fib(3), which needs fib(2). Later fib(4) also asks directly for fib(2). The same small calculation happens twice.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s02-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Draw each call as a box and connect it to its smaller calls. This creates a **call tree**, a diagram of which calls lead to which other calls. The interactive tree shows the order Java visits them and when their answers return.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s02-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Compare with the loop",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In `fibLoop`, `a` and `b` start as 0 and 1. Each trip through the loop calculates the next number, moves `a` to the old value of `b`, and moves `b` to the new number. After n trips, `a` holds fib(n). Both methods return 8 for n=6. The loop does one trip per index instead of recalculating many smaller results.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s02-clarity-15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "When can recursion become a problem?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s02-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If too many calls are active at once, they can use up the space available for stack frames. This is called a **stack overflow**; Java can report `StackOverflowError`. A missing base case, or a method that never gets closer to it, can cause this. Even a correct recursive method can go too deep. Do not run an intentionally endless recursive method to test this; study the logic instead.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l02-s02-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use recursion when the smaller problem is natural and the depth is limited. Prefer a loop when it is simpler or uses less work.",
          "format": "lesson-markdown"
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
          "id": "java21-w04-l02-s02-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C06:** What is fib(5) given the sequence begins 0,1?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-l03-s01",
      "title": "String values and positions",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l03-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Find a letter in a word",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose a program stores the word JAVA. You want to get the second letter or take a small part of the word. How can you tell Java which part you mean?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **String** is a sequence of text. Java gives each position a number, called an **index**. The first position is 0, not 1. So JAVA has four positions: 0, 1, 2 and 3.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What can we ask Java to do?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use `length()` to find the length. Use `charAt(index)` to get the value at one position. Use `substring(start, end)` to take part of the text. The start position is included; the end position is not included. `substring(start)` continues to the end.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use `indexOf` to find where some text first appears. If Java cannot find it, the method returns -1.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read the example one line at a time",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We use common English letters for this demonstration. Later in this screen, you will learn why some other text needs extra care.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "public class TextPositions {\n\n    public static void main(String[] args) {\n        String word = \"JAVA\";\n        System.out.println(word.length());\n        System.out.println(word.charAt(1));\n        System.out.println(word.substring(1, 3));\n        System.out.println(word.indexOf(\"VA\"));\n        System.out.println(word.indexOf(\"Z\"));\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w04-l03-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "4\nA\nAV\n2\n-1",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w04-l03-s01-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read the five results",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`length()` returns 4. `charAt(1)` gives A, the second letter. `substring(1,3)` includes positions 1 and 2, giving AV. `indexOf(\"VA\")` returns 2, where that text begins. `indexOf(\"Z\")` returns -1 because Z is not there. The search distinguishes uppercase and lowercase letters.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What happens at the edge?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The valid single-position indices are zero to length minus one. `charAt(4)` fails because there is no fifth position in JAVA. But `substring(4,4)` is valid: it takes no text and returns the empty String. The empty String has length zero and no valid `charAt` position.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An invalid index causes an error while the program is running, called a runtime exception. Check the bounds (the allowed range of positions) before using an index.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A deeper detail about text",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java represents text using UTF-16 code units. A **code unit** is a 16-bit unit used to represent text. Each English letter in this example uses one unit, but some symbols require two units. `length()` counts these units, and `charAt()` gets one unit. The count is not always the number of visible characters.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Explore the positions",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Move the start and end controls. Notice which positions are included, and what happens when start and end are equal.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s01-clarity-21",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week04-clarity/indices.svg",
          "fallbackSrc": "/img/courses/java21/week04-clarity/indices.png",
          "alt": "Text indexing and substring boundaries.",
          "caption": "Text indexing and substring boundaries.",
          "equivalent": "Text indexing and substring boundaries.",
          "showEquivalent": false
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
          "id": "java21-w04-l03-s01-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C07:** What is \"JAVA\".indexOf(\"Z\")?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-l03-s02",
      "title": "Immutability and comparing text",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l03-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why does the original text stay the same?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine that a student types a name with extra spaces on both sides. We want to remove the spaces. Java gives us a method called `trim()` for this kind of task.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "But Java does not edit the original String. It gives us a result that we can store in a variable. A value whose contents cannot be changed after it is created is called **immutable**. String objects are immutable.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Two ways to ask whether text is the same",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **reference** is a value that identifies an object. Think of it as a way to find that object, not as the text itself. Two references can identify different String objects even when the words inside them are the same.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For String references, `==` asks whether they identify the same object. `equals()` asks whether the text inside the objects is equal. For everyday text comparisons, use `equals()`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Watch the difference",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The keyword `new` explicitly creates a separate String object in the example below. We normally do not need to make a new String this way; here it helps us see the difference between an object and its contents.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "public class TextCompare {\n\n    public static void main(String[] args) {\n        String name = \"  Java  \";\n        String clean = name.trim();\n        System.out.println(\"[\" + name + \"]\");\n        System.out.println(clean.replace(\"J\", \"L\"));\n        String a = \"Java\";\n        String b = new String(\"Java\");\n        System.out.println(a == b);\n        System.out.println(a.equals(b));\n        System.out.println(\"ant\".compareTo(\"bat\") < 0);\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w04-l03-s02-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "[  Java  ]\nLava\nfalse\ntrue\ntrue",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w04-l03-s02-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the text changes",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`name.trim()` produces a result without the outside spaces. We store that result in `clean`. Printing `name` with square brackets around it shows that its original spaces remain. `clean.replace(\"J\", \"L\")` produces Lava. It does not edit `clean`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`trim()` removes leading and trailing characters whose numeric values are at most U+0020. It does not remove every kind of Unicode whitespace. `strip()` is a newer method that uses Unicode whitespace rules. Unicode is a standard for representing text from many languages. `replace()` replaces literal text; it does not use a regex pattern.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the comparisons",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The references `a` and `b` identify separate objects with the same text. Thus `a == b` returns false and `a.equals(b)` returns true. Java may reuse some literal String objects, so `==` can sometimes return true for equal text. That does not make it a text comparison.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`compareTo()` compares text in the order of its UTF-16 units (called **lexicographic order**). It returns a negative number, zero or a positive number. Do not assume the negative number must be -1. Here ant comes before bat, so the final print displays true. Use `equalsIgnoreCase()` when the difference between upper and lower case should not matter.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A reference that identifies no object has the value `null`. Calling a method on that reference fails. If `value` might be null, `\"Java\".equals(value)` safely gives false when it is null.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Compare references yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The arrows in the diagram identify objects, not copies of their text. Try the different situations in the experiment.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s02-clarity-21",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week04-clarity/equals.svg",
          "fallbackSrc": "/img/courses/java21/week04-clarity/equals.png",
          "alt": "Two different references can identify equal text.",
          "caption": "Two different references can identify equal text.",
          "equivalent": "Two different references can identify equal text.",
          "showEquivalent": false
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
          "id": "java21-w04-l03-s02-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C08:** Why does name.trim() alone not change name?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-l03-s03",
      "title": "Splitting text and using StringBuilder",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l03-s03-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Break one piece of text into smaller pieces",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine that a program receives the text `red,blue,green`. We want to print each color on its own line.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The `split()` method breaks a String into pieces where a given pattern matches. A **regular expression** is a pattern that describes text; we will study these patterns in Lesson 4.4. In `split(\",\")`, the comma is our pattern. The result is an array of Strings, which we can visit using an enhanced `for` loop.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build text one piece at a time",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Strings cannot be edited after they are created. If we keep adding text to a String in a long loop, we may create many temporary Strings and repeatedly copy the text we have already built.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java provides **StringBuilder**, an object designed to build changeable text. Something that can change is called **mutable**. Use `append()` to add more text, `reverse()` to reverse the text, and `toString()` to get an ordinary String containing the builder's current text.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try splitting and building",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The program first splits three colors. Then it uses a builder to collect numbers and spaces.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "public class BuilderDemo {\n\n    public static void main(String[] args) {\n        String data = \"red,blue,green\";\n        for (String part : data.split(\",\")) {\n            System.out.println(part);\n        }\n        StringBuilder builder = new StringBuilder();\n        for (int i = 1; i <= 3; i++) {\n            builder.append(i).append(\" \");\n        }\n        System.out.println(builder.toString().trim());\n        System.out.println(new StringBuilder(\"abc\").reverse());\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w04-l03-s03-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "red\nblue\ngreen\n1 2 3\ncba",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w04-l03-s03-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the two parts",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The enhanced loop first prints red, blue and green. Next, `new StringBuilder()` creates an empty builder. The loop adds a number and a space on each trip. The builder's contents become `1 2 3 `, including a final space. `toString().trim()` gives the text without that final space. The last line builds abc and reverses it to cba.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The `new` keyword creates an object. A **constructor** is a special part of a class that helps prepare a new object. We study constructors properly in Week 6.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`append` returns the builder itself, so we can put another method call immediately after it. This is called **method chaining**. A String returned by `toString()` remains unchanged if we later append more to the builder.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Useful limits",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "By default, `split()` removes empty pieces at the end. Use `split(\",\", -1)` to keep them. This is not enough to read every CSV file (a file of comma-separated values), because some quoted values may themselves contain commas.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java may optimize simple `+` expressions, so not every use of `+` is slow. StringBuilder helps when you repeatedly build a long piece of text. It is not intended for unsynchronized access by multiple threads (separate paths of execution); we will learn more in Week 12.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build and compare",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l03-s03-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Follow the builder one instruction at a time. Watch what happens to the saved String when another value is appended.",
          "format": "lesson-markdown"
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
          "id": "java21-w04-l03-s03-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C09:** What is the difference between String and StringBuilder?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-l04-s01",
      "title": "Text blocks and formatted output",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l04-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Make output easier to read",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a menu with several lines and a receipt that shows prices with two digits after the decimal point. We already know how to print text, but writing each line or choosing exactly how numbers appear can take extra work.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **text block** is a way to write a String over several lines. It begins and ends with three double quotation marks. The opening three quotes must be followed by a line break (spaces before that break are allowed).",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s01-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Tell Java how a value should look",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **format specifier** is a small instruction inside a format String that tells Java how to display a value. `printf` prints the formatted text. `String.format` returns the formatted text, so we can save it or use it later.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s01-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Here are the instructions we will use:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- `%s`: display a value as text.\n- `%d`: display a whole number of an appropriate integer type.\n- `%.2f`: display a floating-point value with two digits after the decimal point.\n- `%n`: start a new line using the system's line separator.\n- `%%`: display a percent sign.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Different regions use different number formats. A **locale** describes these language and regional rules. We use `java.util.Locale.ROOT` so our examples have consistent results.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s01-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Print a menu and format a number",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s01-clarity-10",
          "type": "code",
          "contentVersion": "1.0",
          "text": "public class FormatDemo {\n\n    public static void main(String[] args) {\n        String menu = \"\"\"\n                1. Add\n                2. Exit\n                \"\"\";\n        System.out.print(menu);\n        System.out.printf(java.util.Locale.ROOT, \"%s: %.2f%n\", \"Total\", 12.345);\n        String label = String.format(java.util.Locale.ROOT, \"%03d\", 7);\n        System.out.println(label);\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w04-l04-s01-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s01-clarity-12",
          "type": "code",
          "contentVersion": "1.0",
          "text": "1. Add\n2. Exit\nTotal: 12.35\n007",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w04-l04-s01-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the output",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The text block contains both menu lines. Its closing quotes are on a new line, so the String includes a newline after Exit. `print()` is enough. Java removes incidental indentation (extra spaces added to line up the code) and normalizes line endings in a text block. Changing where the closing quotes appear can change whether the last newline is included. Text blocks do not automatically replace variable names with their values.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In the `printf` line, `%s` uses Total and `%.2f` displays 12.345 as 12.35. The `%n` starts a new line. `String.format` then creates 007 and stores that text in `label`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s01-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Width and precision",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s01-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`%03d` asks for a minimum of three positions with zeroes added on the left when needed. `%6d` asks for at least six positions, padded on the left with spaces. `%-6s` adds spaces to the right when needed. A wider value is not cut off simply because a minimum width was given.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s01-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Formatting changes the way the number appears, not the number stored in a variable. Use a compatible format: passing a double to `%d` causes an exception at runtime. For calculations that require exact decimal money values, binary floating-point values are not the right general tool; a later course will study decimal arithmetic.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s01-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C10:** What does String.format(Locale.ROOT,\"%03d\",7) return?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-l04-s02",
      "title": "Regular expressions: patterns for text",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-l04-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Can Java check the shape of a piece of text?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine that a school issues fictional codes such as AB-123. The first two positions must be uppercase English letters, followed by a hyphen and three digits.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We could write several separate checks, but Java has a way to describe the entire pattern in one String.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **regular expression**, often shortened to **regex**, describes which text fits a pattern. The String method `matches()` checks whether the whole String fits the pattern.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read a pattern in small pieces",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **character class** is a set or range of characters from which one character may match. `[0-9]` matches one digit. `[A-Z]` matches one uppercase English letter.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **quantifier** tells the pattern how many times the previous part may repeat. For example, `{3}` means exactly three repetitions. So `[0-9]{3}` matches exactly three digits.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Other quantifiers are `+` (one or more), `*` (zero or more), `?` (zero or one) and `{2,5}` (two to five). Parentheses group parts of a pattern, and `|` means one alternative or another.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Now read `[A-Z]{2}-[0-9]{3}` from left to right: two letters, a hyphen, then three digits.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try the pattern in Java",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "public class RegexDemo {\n\n    public static void main(String[] args) {\n        System.out.println(\"123\".matches(\"[0-9]{3}\"));\n        System.out.println(\"12a\".matches(\"[0-9]{3}\"));\n        System.out.println(\"AB-123\".matches(\"[A-Z]{2}-[0-9]{3}\"));\n        System.out.println(\"a.b\".replace(\".\", \"-\"));\n        System.out.println(\"a  b\".replaceAll(\"\\\\s+\", \" \"));\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w04-l04-s02-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-13",
          "type": "code",
          "contentVersion": "1.0",
          "text": "true\nfalse\ntrue\na-b\na b",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w04-l04-s02-clarity-14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the matches",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "123 has exactly three digits, so the first result is true. 12a contains a letter where a digit is required, so the second result is false. AB-123 has exactly the required shape, so the third result is true.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Special characters and two kinds of escaping",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A dot `.` in a regex matches most individual characters, not just a dot. To match a literal dot, the regex needs a backslash before it. Java String literals also use backslashes for special meanings. Therefore, write `\"\\\\.\"` in Java source to send the pattern a backslash followed by a dot. The regex digit shorthand `\\d` is written `\"\\\\d\"` in Java source.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`replace()` treats the first argument as literal text, so replacing `.` in a.b gives a-b. `replaceAll()` treats the first argument as a regex. The Java literal `\"\\\\s+\"` describes one or more whitespace units in the regex, so replacing them with a single space gives a b.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What a pattern cannot tell us",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A pattern can check the shape of information, not whether it is real. Use short, simple patterns; some complex ones can take a long time to check on long inputs. In the classroom rule checker, only use fictional sample Strings. Passing length and character rules does not prove a password is secure. Never enter a real password.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-21",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Predict before checking",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-l04-s02-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose a pattern and a sample in the experiment. Read the pattern from left to right, then decide whether the whole sample matches.",
          "format": "lesson-markdown"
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
          "id": "java21-w04-l04-s02-clarity-24",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C11:** Does \"1234\" match \"[0-9]{3}\"?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-lab01-screen",
      "title": "Palindrome checker",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-lab01-screen-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Guided laboratories",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-lab01-screen-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Now use the ideas without copying the full reference solution. For each lab, first write down what the program should do, then write the method, call it with the sample inputs and compare your results with what you expect. Test ordinary inputs and values at the edges of the allowed range. Submit your code and evidence of its output. Use invented text only; never enter personal passwords. The reference solutions are available after submission.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-lab01-screen-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A palindrome reads the same forward and backward. Write `static boolean isPalindrome(String text)` for non-null ASCII letters, spaces and punctuation. Ignore case and non-alphanumeric characters. Treat an empty normalized String as a palindrome. First normalize with `toLowerCase(Locale.ROOT)` and `replaceAll(\"[^a-z0-9]\", \"\")`; the caret inside brackets means characters not in the set. Then compare with a reversed StringBuilder result using equals. Test Race car, Java and !!!.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-lab01-screen-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Work in small steps",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-lab01-screen-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "First make a version of the text without spaces, punctuation or differences in letter case. Next build a reversed copy of the cleaned text. Finally compare the two Strings using `equals()`. Test the three specified inputs, including the one that becomes empty.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-lab01-screen-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submission: method, test calls and observed output.",
          "format": "lesson-markdown"
        },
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-lab02-screen",
      "title": "Word counter",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-lab02-screen-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Write `static int countWords(String text)` for non-null ASCII text. A word here means a nonempty sequence separated by whitespace; punctuation remains part of a word. Trim first, check isEmpty, then split on one or more whitespace characters. Test empty, spaces only, and `one  two` with a tab before `three`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-lab02-screen-clarity-2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Work in small steps",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-lab02-screen-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "First remove outside spaces and check whether anything is left. If nothing is left, return zero. Otherwise split the text around groups of whitespace, then count the pieces. Test the tab case as well as ordinary spaces.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-lab02-screen-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submission: method, test calls and observed output.",
          "format": "lesson-markdown"
        },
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-lab03-screen",
      "title": "Classroom password pattern checker",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-lab03-screen-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use fictional sample strings only. Write `static boolean meetsRules(String text)` to check at least 8 characters, at least one ASCII uppercase letter, one lowercase letter and one digit. Restrict exercise input to printable ASCII; use a loop and char comparisons. A true result means rules passed, not that a password is secure. Test Demo1234, demo1234 and Ab1.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-lab03-screen-clarity-2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Work in small steps",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-lab03-screen-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Check the length. Then visit each character and remember whether you have seen each of the three required categories. Return true only if all requirements are met. This is a fictional text-pattern exercise, not a real account security test.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-lab03-screen-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submission: method, test calls and observed output.",
          "format": "lesson-markdown"
        },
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-practice",
      "title": "Practice set",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-practice-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Attempt these independently. All inputs are non-null unless stated. Methods must be declared inside a class. Submit answers before opening feedback.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-practice-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P01:** Write a method `static int cube(int n)` for n from -100 to 100.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w04-practice-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P02:** Predict output: int x=3; change(x); System.out.println(x); where change sets its int parameter to 8 and prints nothing.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w04-practice-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P03:** Write two overloads of `total`: one accepting two ints and one accepting three, each returning their sum (assume no overflow).",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w04-practice-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P04:** Write `static int sumTo(int n)` recursively for 0..100, returning 1+...+n and zero when n=0.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w04-practice-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P05:** List the results of \"HELLO\".charAt(0), substring(1,4), and indexOf(\"Z\"), in that order.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w04-practice-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P06:** Write `static boolean sameText(String a,String b)` for non-null text, ignoring case.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w04-practice-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P07:** Write `static String repeatStar(int n)` for 0..20 using StringBuilder.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w04-practice-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P08:** Format integer 42 to minimum width 5 with leading zeroes using String.format and Locale.ROOT.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w04-practice-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P09:** Write a regex for exactly three uppercase ASCII letters followed by two digits.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-quiz",
      "title": "Weekly quiz",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-quiz-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Select one answer for each question. Submit to receive your result and explanation. Target: at least 8/10; retry after review.",
          "format": "lesson-markdown"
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
          ],
          "format": "lesson-markdown"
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-assignment-screen",
      "title": "Weekly assignment — Caesar cipher",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-assignment-screen-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A Caesar cipher is a historical letter-shifting puzzle, not suitable for protecting real data. Create a console demonstration for fictional messages. The alphabet wraps from Z to A. Implement `static String shift(String text, int key)` accepting ASCII text and any int key, preserving uppercase/lowercase and leaving nonletters unchanged. Encrypt with key 3 and decrypt with key -3. Normalize the key using `Math.floorMod(key, 26)` (a nonnegative remainder for a positive divisor); avoid negating Integer.MIN_VALUE. For a letter, subtract its alphabet start to obtain position 0..25, add the normalized shift, take remainder 26, then add the start and cast to char. Use StringBuilder to accumulate output.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-assignment-screen-clarity-2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Plan before coding",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-assignment-screen-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use the alphabet positions 0 through 25. For each letter, decide which alphabet it belongs to (uppercase or lowercase). Work out its position, move it using the normalized key, wrap around and convert the new position back into a letter. Copy punctuation and spaces unchanged. Build the answer one character at a time. Test before writing the README.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-assignment-screen-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Acceptance examples:** ABC xyz! with 3 becomes DEF abc!; Zz with 1 becomes Aa; Aa with -1 becomes Zz. Empty input remains empty. Keys 29 and 3 give the same output. Provide a short README explaining the method, compile/run steps, tests and why this is not real security. Do not use private messages.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w04-assignment-screen-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Assignment A01:** Submit source, output evidence and README. Rubric (20 points): correct rotation 6; case and punctuation 4; negative and large keys 4; method decomposition/readability 3; tests and README 3.",
          "format": "lesson-markdown"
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w04-teachback-screen",
      "title": "Teach-back and revision",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w04-teachback-screen-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**T01:** Explain how a method call transfers control, why Java passes by value, and how recursion returns from the base case. Include one example of each.",
          "format": "lesson-markdown"
        },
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w04-teachback-screen-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Summary:** Methods package reusable instructions. Calls receive copied values and return results or perform actions. Overloads differ in parameters. Recursive calls must converge on a base case. Strings are immutable, indexed from zero, and compared by content with equals. StringBuilder builds mutable text. Formatting controls representation; regex describes patterns. Revisit any checkpoint you missed before moving to Week 5.",
          "format": "lesson-markdown"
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
      ],
      "presentation": "guided-reading"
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
