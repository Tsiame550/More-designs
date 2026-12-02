export const java21Week03 = {
  "id": "java21-w03",
  "contentVersion": "1.0",
  "title": "Control flow",
  "lessons": [
    {
      "id": "java21-w03-intro",
      "title": "Java 21 | Week 03 — Control flow",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-intro-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "**Serious Track · Java Foundations · 9 hours suggested**"
        },
        {
          "id": "java21-w03-intro-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Prerequisites: Week 1 program structure and Week 2 variables, booleans, operators and Scanner. Use Java 21. All snippets belong inside `public static void main(String[] args)` unless a complete class is shown. Save the provided complete examples in files matching their class names. Compile with `javac --release 21 FileName.java` and run with `java FileName`."
        },
        {
          "id": "java21-w03-intro-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Plan: four lessons (3 hours), guided labs (2 hours), practice (2 hours), quiz (30 minutes), assignment (1.5 hours). You should be able to select appropriate decisions and loops, trace execution, validate input and debug a small console application."
        },
        {
          "id": "java21-w03-intro-examples",
          "contentVersion": "1.0",
          "type": "heading",
          "text": "Download runnable Java examples"
        },
        {
          "id": "java21-w03-intro-example01",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example01.java",
          "href": "/img/courses/java21/week03/examples/Example01.java"
        },
        {
          "id": "java21-w03-intro-example02",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example02.java",
          "href": "/img/courses/java21/week03/examples/Example02.java"
        },
        {
          "id": "java21-w03-intro-example03",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example03.java",
          "href": "/img/courses/java21/week03/examples/Example03.java"
        },
        {
          "id": "java21-w03-intro-example04",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example04.java",
          "href": "/img/courses/java21/week03/examples/Example04.java"
        },
        {
          "id": "java21-w03-intro-example05",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example05.java",
          "href": "/img/courses/java21/week03/examples/Example05.java"
        },
        {
          "id": "java21-w03-intro-example06",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example06.java",
          "href": "/img/courses/java21/week03/examples/Example06.java"
        },
        {
          "id": "java21-w03-intro-example07",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example07.java",
          "href": "/img/courses/java21/week03/examples/Example07.java"
        },
        {
          "id": "java21-w03-intro-example08",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example08.java",
          "href": "/img/courses/java21/week03/examples/Example08.java"
        },
        {
          "id": "java21-w03-intro-example09",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example09.java",
          "href": "/img/courses/java21/week03/examples/Example09.java"
        },
        {
          "id": "java21-w03-intro-example10",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example10.java",
          "href": "/img/courses/java21/week03/examples/Example10.java"
        },
        {
          "id": "java21-w03-intro-example11",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example11.java",
          "href": "/img/courses/java21/week03/examples/Example11.java"
        },
        {
          "id": "java21-w03-intro-example12",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example12.java",
          "href": "/img/courses/java21/week03/examples/Example12.java"
        },
        {
          "id": "java21-w03-intro-example13",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example13.java",
          "href": "/img/courses/java21/week03/examples/Example13.java"
        },
        {
          "id": "java21-w03-intro-example14",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example14.java",
          "href": "/img/courses/java21/week03/examples/Example14.java"
        },
        {
          "id": "java21-w03-intro-example15",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example15.java",
          "href": "/img/courses/java21/week03/examples/Example15.java"
        },
        {
          "id": "java21-w03-intro-example16",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example16.java",
          "href": "/img/courses/java21/week03/examples/Example16.java"
        },
        {
          "id": "java21-w03-intro-example17",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Example17.java",
          "href": "/img/courses/java21/week03/examples/Example17.java"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Java 21 | Week 03 — Control flow"
        }
      ],
      "countsTowardMastery": false
    },
    {
      "id": "java21-w03-l01-s01",
      "title": "A program that chooses",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l01-s01-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Imagine a school system that needs to decide whether a mark qualifies as a pass. Printing “Pass” every time would be incorrect. A program needs to select instructions according to information it receives. **Control flow** is the order in which instructions execute. By default, statements in a block execute from top to bottom. A **condition** is an expression that produces a boolean (`true` or `false`). A **branch** is a possible path through the program."
        },
        {
          "id": "java21-w03-l01-s01-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int mark = 63;\nif (mark >= 50) {\n    System.out.println(\"Pass\");\n} else {\n    System.out.println(\"Try again\");\n}\nSystem.out.println(\"Finished\");"
        },
        {
          "id": "java21-w03-l01-s01-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: `Pass`, then `Finished` on a new line. Java evaluates `mark >= 50` before choosing a branch. Parentheses enclose the condition; braces enclose the statements belonging to each branch. `if` runs its block only when the condition is true. `else` runs when the condition is false. After either block finishes, execution continues after the decision. If you remove `else`, the false path simply skips the if block. The boundary value 50 is included because we used `>=`, not `>`."
        },
        {
          "id": "java21-w03-l01-s01-b4",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week03/decision.png",
          "alt": "Decision paths: mark at least 50 leads to Pass; otherwise Try again; both join at Finished.",
          "caption": "Decision paths: mark at least 50 leads to Pass; otherwise Try again; both join at Finished.",
          "equivalent": "Decision paths: mark at least 50 leads to Pass; otherwise Try again; both join at Finished."
        },
        {
          "id": "java21-w03-i01",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week03-lab",
          "evidence": true,
          "simulation": "i01",
          "title": "Decision tree",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Trace Java control flow.",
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
          "id": "java21-w03-l01-s01-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C01",
          "prompt": "For marks 49, 50 and 51, what is printed before Finished? Why does 50 pass?",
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
        "java21-w03-i01",
        "java21-w03-l01-s01-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "A program that chooses"
        }
      ]
    },
    {
      "id": "java21-w03-l01-s02",
      "title": "More than two paths",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l01-s02-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A chain of `else if` conditions makes one choice among several alternatives. The first true condition wins; the remaining conditions are skipped. An **interval** is a range of numbers, such as 50 through 69 inclusive."
        },
        {
          "id": "java21-w03-l01-s02-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int mark = 76;\nif (mark < 0 || mark > 100) {\n    System.out.println(\"Invalid\");\n} else if (mark >= 80) {\n    System.out.println(\"Distinction\");\n} else if (mark >= 50) {\n    System.out.println(\"Pass\");\n} else {\n    System.out.println(\"Retry\");\n}"
        },
        {
          "id": "java21-w03-l01-s02-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: `Pass`. The first condition checks invalid values. The second is false at 76. The third is true, so Java prints Pass and skips the last branch. If you put `mark >= 50` before `mark >= 80`, a mark of 90 would be classified as Pass instead. Two independent if statements can both execute; a chain selects at most one branch."
        },
        {
          "id": "java21-w03-l01-s02-b4",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A **nested condition** is a decision inside another decision. For example, a library may check whether a member is registered before checking whether a book is available."
        },
        {
          "id": "java21-w03-l01-s02-b5",
          "contentVersion": "1.0",
          "type": "code",
          "text": "boolean registered = true;\nboolean available = false;\nif (registered) {\n    if (available) {\n        System.out.println(\"Borrow\");\n    } else {\n        System.out.println(\"Unavailable\");\n    }\n} else {\n    System.out.println(\"Register first\");\n}"
        },
        {
          "id": "java21-w03-l01-s02-b6",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: `Unavailable`. The inner decision is reached only when registered is true. Use braces even for a one-line block to prevent an `else` attaching to the wrong `if`. Variables declared inside braces are accessible only in that block and its nested blocks; this region is called **scope**. A stray semicolon after an `if` creates an empty statement, so the intended block may execute regardless of the condition."
        },
        {
          "id": "java21-w03-i02",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week03-lab",
          "evidence": true,
          "simulation": "i02",
          "title": "Ordered conditions",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Trace Java control flow.",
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
          "id": "java21-w03-l01-s02-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C02",
          "prompt": "What classification is produced for 80 and 101 by the mark program? Explain why ordering matters.",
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
        "java21-w03-i02",
        "java21-w03-l01-s02-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "More than two paths"
        }
      ]
    },
    {
      "id": "java21-w03-l01-s03",
      "title": "Choosing a value",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l01-s03-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Sometimes you want to choose a value rather than execute a series of statements. An **expression** produces a value. The conditional operator (`?:`), also called the ternary operator because it takes three operands, selects one of two values."
        },
        {
          "id": "java21-w03-l01-s03-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int mark = 48;\nString message = mark >= 50 ? \"Pass\" : \"Retry\";\nSystem.out.println(message);"
        },
        {
          "id": "java21-w03-l01-s03-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: `Retry`. Read the expression as “if the condition is true, use Pass; otherwise use Retry.” Only the selected expression is evaluated. This is useful for short value choices, not long multi-step decisions. The equivalent if/else declares `String message;` before the branches and assigns it in both. Java rejects reading an uninitialized local variable if a possible path leaves it without a value."
        },
        {
          "id": "java21-w03-l01-s03-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C03",
          "prompt": "Rewrite `int fee = member ? 10 : 20;` as an if/else, assuming boolean member already exists. What fee is selected for false?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w03-l01-s03-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Lesson summary: conditions produce booleans; branches select instructions; chains choose the first matching branch; ternary selects a value."
        }
      ],
      "requiredActivityIds": [
        "java21-w03-l01-s03-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Choosing a value"
        }
      ]
    },
    {
      "id": "java21-w03-l02-s01",
      "title": "Traditional switch",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l02-s01-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A menu often uses a single value to select one of several exact choices. A **switch statement** selects a matching case using a value called the selector. A **case** identifies a possible match; `default` is the fallback when no case matches. Traditional colon-style cases may continue into the following case if no `break` stops them. This is called **fall-through**."
        },
        {
          "id": "java21-w03-l02-s01-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int choice = 2;\nswitch (choice) {\n    case 1:\n        System.out.println(\"Balance\");\n        break;\n    case 2:\n        System.out.println(\"Deposit\");\n        break;\n    default:\n        System.out.println(\"Unknown choice\");\n}"
        },
        {
          "id": "java21-w03-l02-s01-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: `Deposit`. The selector is evaluated once. Java enters case 2 and `break` exits the switch. Without that break, this example prints Deposit then Unknown choice. Use if/else for ranges or unrelated conditions; ordinary switch cases are useful for discrete matches. A traditional switch can use int-compatible small integral types, String and enum values (named fixed choices, studied later); it does not accept primitive long, float, double or boolean in Java 21."
        },
        {
          "id": "java21-w03-i03",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week03-lab",
          "evidence": true,
          "simulation": "i03",
          "title": "Switch fall-through",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Trace Java control flow.",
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
          "id": "java21-w03-l02-s01-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C04",
          "prompt": "Remove the break after case 2. What lines appear for choice 2? What does choice 9 print?",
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
        "java21-w03-i03",
        "java21-w03-l02-s01-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Traditional switch"
        }
      ]
    },
    {
      "id": "java21-w03-l02-s02",
      "title": "Arrow cases and switch expressions",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l02-s02-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Arrow cases avoid accidental fall-through. A switch statement may execute instructions; a **switch expression** instead returns a value. All possible inputs must be covered by a switch expression (this is called exhaustive coverage)."
        },
        {
          "id": "java21-w03-l02-s02-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int day = 6;\nString kind = switch (day) {\n    case 1, 2, 3, 4, 5 -> \"Weekday\";\n    case 6, 7 -> \"Weekend\";\n    default -> \"Invalid day\";\n};\nSystem.out.println(kind);"
        },
        {
          "id": "java21-w03-l02-s02-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: `Weekend`. Commas group several cases. The semicolon ends the assignment, not an individual branch. If an arrow branch needs several statements, put them in braces and use `yield` to supply its result: `default -> { System.out.println(\"Invalid input\"); yield \"Invalid day\"; }`. A statement switch with arrow cases does not need `yield` because it does not produce a value."
        },
        {
          "id": "java21-w03-l02-s02-b4",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "**Pattern matching bridge (Java 21).** A reference is a value that refers to an object; an object is a program value with a type and potentially data and operations. We will study objects deeply in Week 6. `Object` is a general reference type that can refer to many kinds of objects, including String and Integer. `null` means a reference refers to no object. A **type pattern** tests an object's type and introduces a name for that value when matched. A **guard** is an extra boolean condition following `when`."
        },
        {
          "id": "java21-w03-l02-s02-b5",
          "contentVersion": "1.0",
          "type": "code",
          "text": "Object item = \"Java\";\nString description = switch (item) {\n    case null -> \"Missing\";\n    case String s when s.isEmpty() -> \"Empty text\";\n    case String s -> \"Text: \" + s;\n    case Integer n -> \"Integer: \" + n;\n    default -> \"Other\";\n};\nSystem.out.println(description);"
        },
        {
          "id": "java21-w03-l02-s02-b6",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: `Text: Java`. The `String s` pattern matches text and makes `s` available within that case. `s.isEmpty()` checks whether the text contains zero characters. The guarded case must precede the broader String case; otherwise it is unreachable. Without an explicit null case, a null selector generally throws a NullPointerException, a runtime error caused by an absent object; default is not a general null handler. This example is a guided preview; do not require independent object hierarchy design yet."
        },
        {
          "id": "java21-w03-i04",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week03-lab",
          "evidence": true,
          "simulation": "i04",
          "title": "Pattern switch",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Trace Java control flow.",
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
          "id": "java21-w03-l02-s02-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C05",
          "prompt": "What does the day expression return for 7 and 0? What does the pattern example return for `\"\"`, `null` and `42`?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w03-l02-s02-b9",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Lesson summary: colon cases may fall through, arrow cases do not; switch expressions yield values; type patterns select objects by type."
        }
      ],
      "requiredActivityIds": [
        "java21-w03-i04",
        "java21-w03-l02-s02-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Arrow cases and switch expressions"
        }
      ]
    },
    {
      "id": "java21-w03-l03-s01",
      "title": "Counting with for",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l03-s01-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Writing the same print instruction 100 times is inefficient and hard to maintain. A **loop** repeats a block of instructions. One execution of the body is an **iteration**. A **counter** is a variable that tracks repetition."
        },
        {
          "id": "java21-w03-l03-s01-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "for (int i = 1; i <= 3; i++) {\n    System.out.println(i);\n}"
        },
        {
          "id": "java21-w03-l03-s01-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: 1, 2, 3 (each on its own line). The header has three parts separated by semicolons: initialization (`int i = 1`) runs once; condition (`i <= 3`) is checked before each iteration; update (`i++`) runs after the body. At i=4 the condition fails and the body is skipped. The counter is not accessible outside this loop because it was declared in the header."
        },
        {
          "id": "java21-w03-l03-s01-b4",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week03/loop.png",
          "alt": "For loop: initialize, test, body, update, return to test; false exits.",
          "caption": "For loop: initialize, test, body, update, return to test; false exits.",
          "equivalent": "For loop: initialize, test, body, update, return to test; false exits."
        },
        {
          "id": "java21-w03-l03-s01-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Trace table (a trace records values in execution order):"
        },
        {
          "id": "java21-w03-l03-s01-b6",
          "contentVersion": "1.0",
          "type": "table",
          "caption": "Loop trace",
          "headers": [
            "i before test",
            "condition",
            "output so far",
            "next i"
          ],
          "rows": [
            [
              "1",
              "true",
              "1",
              "2"
            ],
            [
              "2",
              "true",
              "1, 2",
              "3"
            ],
            [
              "3",
              "true",
              "1, 2, 3",
              "4"
            ],
            [
              "4",
              "false",
              "1, 2, 3",
              "no update"
            ]
          ]
        },
        {
          "id": "java21-w03-l03-s01-b7",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "An **off-by-one error** occurs when a boundary causes one too many or one too few iterations. Changing `<=` to `<` prints only 1 and 2. A loop may execute zero times if its first test fails. An **accumulator** stores a running result: `int sum = 0;` before a loop, then `sum += i;` inside it adds each counter value. For 1 through 3, sum becomes 6. Initialize outside the loop or the sum resets every iteration."
        },
        {
          "id": "java21-w03-i05",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week03-lab",
          "evidence": true,
          "simulation": "i05",
          "title": "For loop trace",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Trace Java control flow.",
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
          "id": "java21-w03-l03-s01-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C06",
          "prompt": "For `for (int i=2; i<7; i+=2)`, list the values printed by a body that prints i, and the counter value when the condition first fails.",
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
        "java21-w03-i05",
        "java21-w03-l03-s01-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Counting with for"
        }
      ]
    },
    {
      "id": "java21-w03-l03-s02",
      "title": "While and do-while",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l03-s02-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Use a `while` loop when repetition depends on a condition and the number of iterations may not be known in advance. A while loop checks before executing; a `do-while` checks after executing and therefore runs at least once."
        },
        {
          "id": "java21-w03-l03-s02-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int remaining = 3;\nwhile (remaining > 0) {\n    System.out.println(remaining);\n    remaining--;\n}"
        },
        {
          "id": "java21-w03-l03-s02-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: 3, 2, 1. If remaining starts at 0, there is no output. Forgetting the decrement would make the condition remain true forever. An **infinite loop** is repetition without a reachable exit. `while (true)` is intentional only when the body has a reliable exit, for instance a user selecting Quit. Stop an accidental loop in the IDE with its Stop control or Ctrl+C in the terminal. Never run an unbounded loop in the browser runner."
        },
        {
          "id": "java21-w03-l03-s02-b4",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int n = 0;\ndo {\n    System.out.println(n);\n    n++;\n} while (n < 0);"
        },
        {
          "id": "java21-w03-l03-s02-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: `0`. Although the condition is false after the first body execution, the body already ran. Notice the required semicolon after the final condition."
        },
        {
          "id": "java21-w03-i06",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week03-lab",
          "evidence": true,
          "simulation": "i06",
          "title": "Pre-test and post-test",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Trace Java control flow.",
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
          "id": "java21-w03-l03-s02-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C07",
          "prompt": "With n initially 0, compare the output of `while (n < 0) { System.out.println(n); n++; }` and the do-while above. Why are they different?",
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
        "java21-w03-i06",
        "java21-w03-l03-s02-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "While and do-while"
        }
      ]
    },
    {
      "id": "java21-w03-l03-s03",
      "title": "Skipping and stopping",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l03-s03-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "`break` exits the nearest enclosing loop (or switch). `continue` skips the rest of the current loop body and goes to the next iteration: in a basic for loop the update still runs, then the condition is checked; in while the condition is checked immediately; in do-while the final condition is checked."
        },
        {
          "id": "java21-w03-l03-s03-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "for (int i = 1; i <= 6; i++) {\n    if (i == 2) { continue; }\n    if (i == 5) { break; }\n    System.out.println(i);\n}"
        },
        {
          "id": "java21-w03-l03-s03-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: 1, 3, 4. At 2, printing is skipped; at 5 the loop ends entirely. In a while loop, ensure progress happens before any continue that would otherwise skip the update."
        },
        {
          "id": "java21-w03-l03-s03-b4",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A **label** is a name followed by a colon before a statement. A labeled break exits the named enclosing statement; a labeled continue advances the named enclosing loop. They are useful occasionally when multiple loops are involved, but excessive labels can obscure control flow."
        },
        {
          "id": "java21-w03-l03-s03-b5",
          "contentVersion": "1.0",
          "type": "code",
          "text": "outer:\nfor (int row = 1; row <= 3; row++) {\n    for (int col = 1; col <= 3; col++) {\n        if (col == 2) { continue outer; }\n        System.out.println(row + \":\" + col);\n    }\n}"
        },
        {
          "id": "java21-w03-l03-s03-b6",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: 1:1, 2:1, 3:1. A `break outer;` instead would end both loops at the first row's second column."
        },
        {
          "id": "java21-w03-l03-s03-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C08",
          "prompt": "Give the output of the first loop. If `continue` at i=2 becomes `break`, what changes?",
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
        "java21-w03-l03-s03-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Skipping and stopping"
        }
      ]
    },
    {
      "id": "java21-w03-l03-s04",
      "title": "Nested and enhanced loops",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l03-s04-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A nested loop runs inside another loop. Imagine three rows of four seats. For each row, the inner loop visits all four seats, restarting its counter each time. The inner body runs 3 × 4 = 12 times here."
        },
        {
          "id": "java21-w03-l03-s04-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "for (int row = 1; row <= 3; row++) {\n    for (int col = 1; col <= 4; col++) {\n        System.out.print(\"*\");\n    }\n    System.out.println();\n}"
        },
        {
          "id": "java21-w03-l03-s04-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output:"
        },
        {
          "id": "java21-w03-l03-s04-b4",
          "contentVersion": "1.0",
          "type": "code",
          "text": "****\n****\n****"
        },
        {
          "id": "java21-w03-l03-s04-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "`print` keeps characters on the same line. The empty `println()` moves to the next line after the inner loop finishes. For a triangle, set the inner bound to `col <= row`; the number of stars grows with each row."
        },
        {
          "id": "java21-w03-l03-s04-b6",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week03/grid.png",
          "alt": "Nested loop visits each row and column in order.",
          "caption": "Nested loop visits each row and column in order.",
          "equivalent": "Nested loop visits each row and column in order."
        },
        {
          "id": "java21-w03-l03-s04-b7",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "An **array** is a fixed-length collection of values of one type; full coverage is in Week 5. Here is a minimal bridge: `int[] scores = {70, 85, 60};` creates three integers in order. The **enhanced for** loop visits each value directly without an explicit counter."
        },
        {
          "id": "java21-w03-l03-s04-b8",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int[] scores = {70, 85, 60};\nfor (int score : scores) {\n    System.out.println(score);\n}"
        },
        {
          "id": "java21-w03-l03-s04-b9",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: 70, 85, 60. Read the header as “for each integer score in scores.” Use enhanced for when you need each value, not its position. Assigning `score = 0;` does not replace the stored integer in the array; score is a local copy of each primitive value."
        },
        {
          "id": "java21-w03-i07",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week03-lab",
          "evidence": true,
          "simulation": "i07",
          "title": "Nested loop grid",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Trace Java control flow.",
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
          "id": "java21-w03-l03-s04-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C09",
          "prompt": "How many stars does a triangle with four rows print? What does the enhanced loop print for `{8, 3, 8}`?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w03-l03-s04-b12",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Lesson summary: for suits counted repetition, while suits condition-based repetition, do-while guarantees a first body execution. Nested loops multiply work only when their iteration counts are fixed; continue skips, break exits."
        }
      ],
      "requiredActivityIds": [
        "java21-w03-i07",
        "java21-w03-l03-s04-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Nested and enhanced loops"
        }
      ]
    },
    {
      "id": "java21-w03-l04-s01",
      "title": "Validate before using input",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l04-s01-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "**Input validation** checks whether data meets the program's requirements before it is used. A mark must be an integer from 0 to 100. Checking only the range is insufficient if someone types a word. Scanner's `hasNext()` checks whether another token (a whitespace-separated piece of input) exists; `hasNextInt()` checks whether the next token can be read as an int without consuming it. `next()` consumes a token as text. `nextInt()` consumes an integer token. At end of input, `hasNext()` is false."
        },
        {
          "id": "java21-w03-l04-s01-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "Scanner sc = new Scanner(System.in);\nboolean accepted = false;\nwhile (!accepted && sc.hasNext()) {\n    if (!sc.hasNextInt()) {\n        sc.next();\n        System.out.println(\"Enter an integer\");\n        continue;\n    }\n    int mark = sc.nextInt();\n    if (mark < 0 || mark > 100) {\n        System.out.println(\"Use 0 to 100\");\n    } else {\n        System.out.println(\"Accepted: \" + mark);\n        accepted = true;\n    }\n}"
        },
        {
          "id": "java21-w03-l04-s01-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Add `import java.util.Scanner;` above the class. For input `hello 120 75`, output is Enter an integer, Use 0 to 100, Accepted: 75. The invalid token must be consumed; otherwise each iteration sees the same token. If input ends before a valid value, this example exits without acceptance. In an actual console, hasNext may wait for input. A production interface should give a clear prompt; this short example focuses on validation."
        },
        {
          "id": "java21-w03-l04-s01-b4",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week03/validation.png",
          "alt": "Input validation: read token, check integer, check range, accept or retry.",
          "caption": "Input validation: read token, check integer, check range, accept or retry.",
          "equivalent": "Input validation: read token, check integer, check range, accept or retry."
        },
        {
          "id": "java21-w03-i08",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week03-lab",
          "evidence": true,
          "simulation": "i08",
          "title": "Validation stream",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Trace Java control flow.",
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
          "id": "java21-w03-l04-s01-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C10",
          "prompt": "Why must `sc.next()` run on invalid text? What happens if input ends after `hello`?",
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
        "java21-w03-i08",
        "java21-w03-l04-s01-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Validate before using input"
        }
      ]
    },
    {
      "id": "java21-w03-l04-s02",
      "title": "Random choices and debugging",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l04-s02-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A **pseudo-random number generator** produces a sequence of values using an algorithm. `Random` from `java.util` is useful for games and simulations, not security. `new Random().nextInt(10)` returns an integer from 0 through 9; adding 1 moves that range to 1 through 10. A **seed** is an initial value for the generator; a fixed seed can make experiments reproducible. For testing a guessing game, use a known target rather than requiring a particular random outcome."
        },
        {
          "id": "java21-w03-l04-s02-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "Random random = new Random();\nint target = random.nextInt(10) + 1;\nSystem.out.println(target);"
        },
        {
          "id": "java21-w03-l04-s02-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Add `import java.util.Random;`. Output varies, but must be within 1–10. Do not confuse the exclusive upper bound in nextInt with an inclusive range."
        },
        {
          "id": "java21-w03-l04-s02-b4",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "**Debugging** is finding and correcting defects. A **breakpoint** is a marker that asks the debugger to pause before executing a selected instruction. **Step over** executes the current source line and pauses at the next available line in the same method when possible; **step into** enters a called method when available; **resume** continues until another breakpoint or program termination. A **watch** displays the current value of an expression or variable while paused. IDE details vary; use the Debug action rather than ordinary Run."
        },
        {
          "id": "java21-w03-l04-s02-b5",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int total = 0;\nfor (int i = 1; i < 3; i++) {\n    total += i;\n}\nSystem.out.println(total);"
        },
        {
          "id": "java21-w03-l04-s02-b6",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Suppose the intended sum is 1+2+3. Set a breakpoint at `total += i;`, launch Debug, inspect i and total, step over, and repeat. The observed pairs before addition are (1,0) and (2,1); the loop exits before i=3 enters its body. Actual output is 3, not intended 6. Change `<` to `<=` and rerun. Avoid changing multiple things at once; test the same input after each fix."
        },
        {
          "id": "java21-w03-i09",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week03-lab",
          "evidence": true,
          "simulation": "i09",
          "title": "Debug trace",
          "instructions": "Predict the result, then step through the example. Change the example to compare paths.",
          "goal": "Trace Java control flow.",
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
          "id": "java21-w03-l04-s02-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C11",
          "prompt": "What expression generates integers 5 through 9 inclusive using random? What condition repairs the sum example? Explain a breakpoint in your own words.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w03-l04-s02-b9",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Lesson summary: validate type and range separately; consume invalid input; use reproducible tests; inspect program state to locate defects."
        }
      ],
      "requiredActivityIds": [
        "java21-w03-i09",
        "java21-w03-l04-s02-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Random choices and debugging"
        }
      ]
    },
    {
      "id": "java21-w03-lab01-screen",
      "title": "Number guessing game",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-lab01",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Number guessing game",
          "prompt": "Create each class in a separate file. First predict its behavior, then run and record actual results. A simulation is not proof of a real Java run.\n\nBuild a game with target 1–10. Begin with fixed target 7; later replace it with `new Random().nextInt(10) + 1`. Read integer guesses until correct or input ends. Reject text and numbers outside 1–10 without increasing the valid attempt count. For valid guesses, print Low, High or Correct; print the attempt count on success. At end of input without success, print Game ended. Use a while loop and if/else chain. Print Invalid for rejected guesses and Correct: N on success, where N is the count. A `return;` inside main ends the program immediately; we will study methods and return in Week 4. Test input `x 0 3 9 7`; then test first-try success and end of input. Record outputs and explain which condition ends the loop.",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "language": "Java 21",
          "filename": "GuessGame.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        }
      ],
      "requiredActivityIds": [
        "java21-w03-lab01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Number guessing game"
        }
      ]
    },
    {
      "id": "java21-w03-lab02-screen",
      "title": "FizzBuzz",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-lab02",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "FizzBuzz",
          "prompt": "Print integers 1–30, one per line. Replace multiples of 3 with Fizz, multiples of 5 with Buzz and multiples of both with FizzBuzz. A multiple of 3 has remainder zero when divided by 3 (`n % 3 == 0`). First write the loop that prints numbers, then add conditions. Test 3, 5, 15 and 30. Explain why checking both divisibility conditions first matters.",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "language": "Java 21",
          "filename": "FizzBuzz.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        }
      ],
      "requiredActivityIds": [
        "java21-w03-lab02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "FizzBuzz"
        }
      ]
    },
    {
      "id": "java21-w03-lab03-screen",
      "title": "Multiplication table",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-lab03",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Multiplication table",
          "prompt": "Use nested loops to print a 1–5 multiplication table: five rows, five integer products per row, separated by spaces. Print each row on a separate line. Start with row=1 and col=1. Inside the inner loop print row*col; after the inner loop print a newline. Test the top-left, bottom-right and row 3 column 4 values. Leading or trailing horizontal whitespace is not important, but row boundaries are.",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "language": "Java 21",
          "filename": "Multiplication.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        }
      ],
      "requiredActivityIds": [
        "java21-w03-lab03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Multiplication table"
        }
      ]
    },
    {
      "id": "java21-w03-practice",
      "title": "Independent practice",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-p01",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P01 · Easy",
          "prompt": "Predict output: `int x=5; if(x>5) System.out.println(\"A\"); else System.out.println(\"B\");`",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w03-p02",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P02 · Easy",
          "prompt": "Write a boolean condition for ages 13–17 inclusive, using int age.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w03-p03",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P03 · Easy",
          "prompt": "Give the output of `for(int i=5;i>=1;i-=2) System.out.println(i);`.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w03-p04",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P04 · Medium",
          "prompt": "Write a switch expression assigning 1 to Mon, 2 to Tue, and 0 to all other non-null String day values.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w03-p05",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P05 · Medium",
          "prompt": "Print the sum of even numbers 2 through 20 inclusive, using a loop.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w03-p06",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P06 · Medium",
          "prompt": "Print 1 through 10 except 4 and 7, using continue.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w03-p07",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P07 · Medium",
          "prompt": "Print a right triangle of stars with four rows, using nested loops.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w03-p08",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P08 · Hard",
          "prompt": "Read tokens until a valid integer from 1 to 5 is entered or input ends. Print the accepted number or No valid input.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w03-p09",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P09 · Hard",
          "prompt": "Debug `int i=1; while(i<=3){ if(i==2) continue; System.out.println(i); i++; }`. Explain the infinite loop and repair it so it prints 1 and 3 then stops. Do not run the broken loop.",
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
        "java21-w03-p01",
        "java21-w03-p02",
        "java21-w03-p03",
        "java21-w03-p04",
        "java21-w03-p05",
        "java21-w03-p06",
        "java21-w03-p07",
        "java21-w03-p08",
        "java21-w03-p09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Independent practice"
        }
      ]
    },
    {
      "id": "java21-w03-quiz",
      "title": "Weekly quiz",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-quiz-instructions",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Choose one answer per question. Submit before viewing answers. Mastery target: 8/10; unlimited retries."
        },
        {
          "id": "java21-w03-weekly-quiz",
          "contentVersion": "1.0",
          "type": "checkpoint",
          "title": "Week 3 quiz",
          "grading": "server",
          "threshold": 0.8,
          "questions": [
            {
              "id": "q01",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does if require in its parentheses?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "An integer"
                },
                {
                  "id": "b",
                  "text": "A boolean condition"
                },
                {
                  "id": "c",
                  "text": "A String"
                },
                {
                  "id": "d",
                  "text": "A class name"
                }
              ]
            },
            {
              "id": "q02",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "For mark=90, which branch wins if >=50 precedes >=80?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "Distinction"
                },
                {
                  "id": "b",
                  "text": "Both"
                },
                {
                  "id": "c",
                  "text": "Pass"
                },
                {
                  "id": "d",
                  "text": "Neither"
                }
              ]
            },
            {
              "id": "q03",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is 4 > 5 ? 10 : 20?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "10"
                },
                {
                  "id": "b",
                  "text": "20"
                },
                {
                  "id": "c",
                  "text": "false"
                },
                {
                  "id": "d",
                  "text": "Error"
                }
              ]
            },
            {
              "id": "q04",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What can happen with a colon case without break?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "Fall-through"
                },
                {
                  "id": "b",
                  "text": "Automatic exit"
                },
                {
                  "id": "c",
                  "text": "Compilation always fails"
                },
                {
                  "id": "d",
                  "text": "Selector changes"
                }
              ]
            },
            {
              "id": "q05",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does an arrow switch expression need?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "Every case must have break"
                },
                {
                  "id": "b",
                  "text": "All possible inputs covered"
                },
                {
                  "id": "c",
                  "text": "A loop"
                },
                {
                  "id": "d",
                  "text": "A null selector"
                }
              ]
            },
            {
              "id": "q06",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "How many iterations: for(int i=0;i<4;i++)?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "3"
                },
                {
                  "id": "b",
                  "text": "4"
                },
                {
                  "id": "c",
                  "text": "5"
                },
                {
                  "id": "d",
                  "text": "0"
                }
              ]
            },
            {
              "id": "q07",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which loop executes its body at least once?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "for"
                },
                {
                  "id": "b",
                  "text": "while"
                },
                {
                  "id": "c",
                  "text": "enhanced for"
                },
                {
                  "id": "d",
                  "text": "do-while"
                }
              ]
            },
            {
              "id": "q08",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does continue do in a basic for loop?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "Exits program"
                },
                {
                  "id": "b",
                  "text": "Skips remaining body then performs update"
                },
                {
                  "id": "c",
                  "text": "Skips update"
                },
                {
                  "id": "d",
                  "text": "Restarts initialization"
                }
              ]
            },
            {
              "id": "q09",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Why consume an invalid Scanner token?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "To avoid repeatedly testing the same token"
                },
                {
                  "id": "b",
                  "text": "To close Scanner"
                },
                {
                  "id": "c",
                  "text": "To generate random input"
                },
                {
                  "id": "d",
                  "text": "To change the type"
                }
              ]
            },
            {
              "id": "q10",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is the range of random.nextInt(5)+2?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "2–7"
                },
                {
                  "id": "b",
                  "text": "0–5"
                },
                {
                  "id": "c",
                  "text": "2–6"
                },
                {
                  "id": "d",
                  "text": "1–5"
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w03-weekly-quiz"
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
      "id": "java21-w03-assignment-screen",
      "title": "Weekly assignment — ATM simulator",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-assignment-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Build a fictional console ATM, not a real banking application. Start with 1000 whole currency units (use long). Menu: 1 Balance, 2 Deposit, 3 Withdraw, 4 Exit. Use a loop and switch. Display `Balance: N`, `Deposited`, `Withdrawn`, `Invalid amount`, `Insufficient funds`, `Invalid choice`, or `Goodbye` as appropriate. Display menu before reading each choice. Reject noninteger choices and amounts, nonpositive amounts and amounts above 1,000,000. Reject deposits that would raise balance above 1,000,000; reject withdrawals above balance. After every transaction, return to menu. If input ends, exit cleanly; do not mutate balance for an incomplete transaction. No credentials, actual money or network services. Submit source, output evidence for successful and rejected transactions, and a short explanation of your loop and switch."
        },
        {
          "id": "java21-w03-assignment-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Rubric (20 points): menu and loop 4; switch branches 4; correct balance changes 4; validation and insufficient funds 4; clean exit and test evidence 2; readability and explanation 2. Passing mastery is 16/20. Keep formal course grading separate."
        },
        {
          "id": "java21-w03-assignment",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Submit the ATM assignment",
          "prompt": "Submit your source, actual output evidence, and an explanation of the loop and switch.",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "language": "Java 21",
          "filename": "ATM.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        }
      ],
      "requiredActivityIds": [
        "java21-w03-assignment"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Weekly assignment — ATM simulator"
        }
      ]
    },
    {
      "id": "java21-w03-teachback-screen",
      "title": "Teach-back and review",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-teachback",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Teach-back",
          "prompt": "Explain the difference between an if/else chain and two separate if statements, and between while and do-while. Give a suitable example of each loop.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true
        },
        {
          "id": "java21-w03-teachback-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Before advancing, complete checkpoints, practice, actual lab evidence, assignment submission and quiz at least 8/10. Open responses require rubric-based review; you can retry. Next week: methods and Strings in depth."
        }
      ],
      "requiredActivityIds": [
        "java21-w03-teachback"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Teach-back and review"
        }
      ]
    },
    {
      "id": "java21-w03-references",
      "title": "References",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-references-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Syllabus: Free Tech & Design Courses: Catalog and Syllabi, Serious Track, Week 3 (page 9). Further reading: Java SE 21 Language Specification, chapters 14 (statements) and 15 (expressions); Java SE 21 API, java.util.Scanner and java.util.Random. These official references are for further study."
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "References"
        }
      ],
      "countsTowardMastery": false
    }
  ],
  "groups": [
    {
      "id": "java21-w03-group-1",
      "title": "Java 21 | Week 03 — Control flow",
      "screenIds": [
        "java21-w03-intro"
      ]
    },
    {
      "id": "java21-w03-group-2",
      "title": "Lesson 3.1 — Decisions",
      "screenIds": [
        "java21-w03-l01-s01",
        "java21-w03-l01-s02",
        "java21-w03-l01-s03"
      ]
    },
    {
      "id": "java21-w03-group-3",
      "title": "Lesson 3.2 — Multiple choices",
      "screenIds": [
        "java21-w03-l02-s01",
        "java21-w03-l02-s02"
      ]
    },
    {
      "id": "java21-w03-group-4",
      "title": "Lesson 3.3 — Repetition",
      "screenIds": [
        "java21-w03-l03-s01",
        "java21-w03-l03-s02",
        "java21-w03-l03-s03",
        "java21-w03-l03-s04"
      ]
    },
    {
      "id": "java21-w03-group-5",
      "title": "Lesson 3.4 — Responsive and debuggable programs",
      "screenIds": [
        "java21-w03-l04-s01",
        "java21-w03-l04-s02"
      ]
    },
    {
      "id": "java21-w03-group-6",
      "title": "Guided laboratory — three programs",
      "screenIds": [
        "java21-w03-lab01-screen",
        "java21-w03-lab02-screen",
        "java21-w03-lab03-screen"
      ]
    },
    {
      "id": "java21-w03-group-7",
      "title": "Independent practice",
      "screenIds": [
        "java21-w03-practice"
      ]
    },
    {
      "id": "java21-w03-group-8",
      "title": "Weekly quiz",
      "screenIds": [
        "java21-w03-quiz"
      ]
    },
    {
      "id": "java21-w03-group-9",
      "title": "Weekly assignment — ATM simulator",
      "screenIds": [
        "java21-w03-assignment-screen"
      ]
    },
    {
      "id": "java21-w03-group-10",
      "title": "Teach-back and review",
      "screenIds": [
        "java21-w03-teachback-screen"
      ]
    },
    {
      "id": "java21-w03-group-11",
      "title": "References",
      "screenIds": [
        "java21-w03-references"
      ]
    }
  ]
};
