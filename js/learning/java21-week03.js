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
          "id": "java21-w03-intro-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Last week, you learned how to remember information, work out answers and read input. This week, we will make our programs choose what to do and repeat work for us.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-intro-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Think of a school system. It should not print “Pass” for every student. It needs to look at each mark first. If it has 100 students to check, it should not need 100 copies of the same instructions either.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-intro-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "These two ideas, choosing and repeating, are the heart of this week.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-intro-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Before you begin",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-intro-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You should know how to create, compile and run Java programs, use variables, compare numbers, work with `true` and `false`, and read input using `Scanner`. Review Weeks 01 and 02 if you need to.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-intro-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Most examples are short pieces of code, not complete programs. Put them inside `main` unless a complete class is shown. Complete versions are in the `examples` folder. Save each one in a file with the same name as its class. For example, compile `Example01.java` using `javac --release 21 Example01.java`, then run `java Example01`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-intro-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Your learning route",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-intro-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We have four lessons (3 hours), three guided lab activities (2 hours), practice (2 hours), a quiz (30 minutes) and a project assignment (1.5 hours). The suggested total is 9 hours. Take as much time as you need to understand each idea.",
          "format": "lesson-markdown"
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
      "countsTowardMastery": false,
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-l01-s01",
      "title": "A program that chooses",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l01-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why do we need decisions?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine that a student receives 63 marks out of 100. The school rule is that a mark of 50 or more is a pass. A mark below 50 means the student must try again.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "So the program needs to ask a question before it prints a message: is the mark at least 50?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A question that Java can work out as `true` or `false` is called a **condition**. For example, `63 >= 50` gives `true`. `49 >= 50` gives `false`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Up to now, most of our instructions have run from top to bottom. A decision allows Java to choose a different path. We call each possible path a **branch**. The order in which a program carries out its instructions is called **control flow**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Your first decision",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int mark = 63;\nif (mark >= 50) {\n    System.out.println(\"Pass\");\n} else {\n    System.out.println(\"Try again\");\n}\nSystem.out.println(\"Finished\");",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l01-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read the code a little at a time.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- `int mark = 63;` stores the student's mark.\n- `if (mark >= 50)` asks whether the mark is 50 or more.\n- The first pair of braces contains the instructions for a true answer. This group of instructions is called a **block**.\n- `else` introduces the block for a false answer.\n- The last print instruction is outside both blocks. It runs after either path has finished.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Notice the parentheses around the condition and the braces around the instructions. They have different jobs. The parentheses contain the question; the braces group the work.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the decision",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-12",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week03-clarity/decision.svg",
          "fallbackSrc": "/img/courses/java21/week03-clarity/decision.png",
          "alt": "Decision paths: mark at least 50 leads to Pass; otherwise Try again; both join at Finished.",
          "caption": "Decision paths: mark at least 50 leads to Pass; otherwise Try again; both join at Finished.",
          "equivalent": "Decision paths: mark at least 50 leads to Pass; otherwise Try again; both join at Finished.",
          "showEquivalent": false
        },
        {
          "id": "java21-w03-l01-s01-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Look at the two paths in the diagram. Java does not follow both paths in this example. It chooses one and then continues at `Finished`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Before using the experiment, predict what changes when the mark moves from 49 to 50.",
          "format": "lesson-markdown"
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
          "id": "java21-w03-l01-s01-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "After the experiment",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "With `mark = 63`, the condition is true. The program displays:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-18",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Pass\nFinished",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w03-l01-s01-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "What if we remove the `else` block? A false condition then means Java skips the `if` block and continues with the next instruction. It does not automatically print another message.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-20",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Look closely at the boundary",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **boundary value** is a value at the edge of a rule. Here it is 50. The operator `>=` means greater than or equal to. It includes 50. If you use `>` instead, you exclude 50. That one symbol changes the school's rule.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Test values just below, exactly at and just above the boundary when checking a decision.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s01-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C01:** Try marks 49, 50 and 51. For each mark, write the message that comes before Finished. Explain why a mark of 50 passes.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-l01-s02",
      "title": "More than two paths",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l01-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "When two paths are not enough",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Our school now wants four possible results: Invalid, Distinction, Pass and Retry. A mark must be between 0 and 100. A mark of 80 or more earns a distinction. A mark of at least 50, but below 80, is a pass.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A range of numbers is called an **interval**. For example, 50 through 69 inclusive means both 50 and 69 belong to that range.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We can add more questions using `else if`. Java asks them in order and stops choosing as soon as it finds a true condition.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Write the rules in order",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int mark = 76;\nif (mark < 0 || mark > 100) {\n    System.out.println(\"Invalid\");\n} else if (mark >= 80) {\n    System.out.println(\"Distinction\");\n} else if (mark >= 50) {\n    System.out.println(\"Pass\");\n} else {\n    System.out.println(\"Retry\");\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l01-s02-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Here is what happens when the mark is 76:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Question | Answer | What Java does |\n| --- | --- | --- |\n| Below 0 or above 100? | false | Move to the next question |\n| At least 80? | false | Move to the next question |\n| At least 50? | true | Print Pass |\n| Otherwise | Not checked | Skip this branch |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output: `Pass`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first condition uses `||` (OR). A mark cannot be valid if it is below 0 or above 100. Checking this first prevents an impossible mark from receiving a grade.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Does the order matter?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Think about a mark of 90. Both `mark >= 50` and `mark >= 80` are true. What would happen if we asked about 50 first? Use the experiment to compare the two orders.",
          "format": "lesson-markdown"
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
          "id": "java21-w03-l01-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "With the lower rule first, the answer becomes Pass. Java never reaches the distinction question. This is why we check invalid values first and higher grade limits before lower ones.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Two separate `if` statements are different. Java can run both blocks if both conditions are true. In one `if` / `else if` / `else` chain, at most one block runs. An `else` is the fallback if all earlier conditions are false.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A decision inside another decision",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a library. Before it checks whether a book is available, it must check whether the person is registered. If the person is not registered, the program does not need to check the book.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A decision inside another decision is called a **nested condition**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-19",
          "type": "code",
          "contentVersion": "1.0",
          "text": "boolean registered = true;\nboolean available = false;\nif (registered) {\n    if (available) {\n        System.out.println(\"Borrow\");\n    } else {\n        System.out.println(\"Unavailable\");\n    }\n} else {\n    System.out.println(\"Register first\");\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l01-s02-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start outside and work inward. `registered` is true, so Java enters the first block. Inside it, `available` is false, so Java prints `Unavailable`. The outside `else` is skipped.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-21",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Two mistakes to avoid",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Always use braces, even if there is only one instruction in a block. Without braces, an `else` belongs to the nearest unmatched `if`, which may not be the one you intended.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The part of a program in which a name can be used is its **scope**. A local variable declared inside a block can be used after its declaration in that block and its inner blocks, but not after the block ends.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-24",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Do not add a semicolon just after `if (condition)`. It creates an empty statement. For example, `if (mark >= 50);` does nothing when true. A following separate block may then run regardless of the mark.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s02-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C02:** Using the grade program above, what messages appear for marks 80 and 101? Explain why the order of the checks matters.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-l01-s03",
      "title": "Choosing a value",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l01-s03-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Sometimes we only need to choose a value",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s03-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose you need to store either the word “Pass” or “Retry” in a variable. You could write a full if/else statement, but Java has a shorter way to choose between two values.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s03-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **expression** is code that produces a value. For example, `2 + 3` produces 5. The **conditional operator** (`?:`) is an expression that chooses between two values. It has three parts, so it is also called the **ternary operator**. The values or expressions that an operator works on are called its **operands**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s03-clarity-4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int mark = 48;\nString message = mark >= 50 ? \"Pass\" : \"Retry\";\nSystem.out.println(message);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l01-s03-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read the expression in three parts",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s03-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Part | What it means |\n| --- | --- |\n| `mark >= 50` | Ask a question |\n| `? \"Pass\"` | Use this value if true |\n| `: \"Retry\"` | Use this value if false |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s03-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The mark is 48, so the question is false. Java selects `\"Retry\"`, stores it in `message` and prints it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s03-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Only the chosen expression is worked out. The other one is not run.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s03-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "The longer version",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s03-clarity-10",
          "type": "code",
          "contentVersion": "1.0",
          "text": "String message;\nif (mark >= 50) {\n    message = \"Pass\";\n} else {\n    message = \"Retry\";\n}\nSystem.out.println(message);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l01-s03-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Declare `message` outside the branches so it can be used after them. Both paths must give it a value before we read it. Java rejects a program if a local variable might be read before it has been assigned.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s03-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use the conditional operator for short value choices. If several instructions must run, an ordinary if/else usually reads more clearly.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s03-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C03:** Rewrite `int fee = member ? 10 : 20;` using if/else. Assume `member` is a boolean variable that already exists. What fee is chosen when `member` is false?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w03-l01-s03-clarity-15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What you have learned",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l01-s03-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A condition gives true or false. A branch is one path. An if/else chain chooses the first matching path. A conditional expression chooses a value. You can now tell Java to make decisions instead of running every instruction in order.",
          "format": "lesson-markdown"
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-l02-s01",
      "title": "Traditional switch",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l02-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Imagine a menu",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A simple banking simulator might offer option 1 to see a balance and option 2 to deposit fictional money. We want to choose one action based on the number the student enters.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When one value has several exact matches, Java offers a tool called a **switch statement**. The value it checks is called the **selector**. Each possible match is a **case**. The `default` case handles values that do not match the other cases.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s01-clarity-4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int choice = 2;\nswitch (choice) {\n    case 1:\n        System.out.println(\"Balance\");\n        break;\n    case 2:\n        System.out.println(\"Deposit\");\n        break;\n    default:\n        System.out.println(\"Unknown choice\");\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l02-s01-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow choice 2",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s01-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java reads `choice` once and finds `case 2`. It prints `Deposit`. Then it sees `break`, which tells it to leave the switch. It does not go into `default`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The expected output is `Deposit`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s01-clarity-8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if we forget break?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Traditional cases use a colon (`:`). Once Java enters a matching case, it can continue to the instructions below it, even if the next case would not match. This is called **fall-through**. It stops at a `break` or when it reaches the end of the switch (assuming the code does not exit in some other way).",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Predict the output if you remove the break after case 2. Then compare it with the experiment.",
          "format": "lesson-markdown"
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
          "id": "java21-w03-l02-s01-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "After removing that break, choice 2 prints `Deposit` and then `Unknown choice` on the next line. This is an example of unintended fall-through.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s01-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Which tool should I use?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use `if` and `else if` when you need to check ranges or different conditions. A traditional switch is useful when one value must match an exact choice.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Java 21, ordinary constant cases can use types such as `byte`, `short`, `char`, `int`, their corresponding wrapper types, `String`, and enum types (named fixed choices that we will study later). The primitive types `long`, `float`, `double` and `boolean` are not permitted as switch selectors in Java 21. The next section introduces a broader form of switch for object references.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s01-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C04:** Remove the break after case 2 in the example. Which lines will appear for choice 2? What does choice 9 print?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-l02-s02",
      "title": "Arrow cases and switch expressions",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l02-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A switch can give us a value",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a calendar program. Days 1 to 5 are weekdays, while 6 and 7 are weekend days. We want to store a word describing the day in a variable.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Modern Java lets us use an arrow (`->`) instead of a colon for cases. The arrow form does not fall through into the following case.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **switch expression** produces a value, unlike a switch statement that simply runs instructions.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int day = 6;\nString kind = switch (day) {\n    case 1, 2, 3, 4, 5 -> \"Weekday\";\n    case 6, 7 -> \"Weekend\";\n    default -> \"Invalid day\";\n};\nSystem.out.println(kind);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l02-s02-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read it from the top. Java sees day 6, finds the case containing 6 and 7, and chooses `\"Weekend\"`. The assignment stores that value in `kind`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output: `Weekend`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A comma lets several values share one case. The final semicolon ends the whole assignment.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Every possible input must be covered by the switch expression, so Java knows what to do for all allowed values. This is called **exhaustive coverage**. In this example, `default` covers other integer values. A branch may also throw an exception rather than produce a value; exceptions are covered in Week 09.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "When one case needs more instructions",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "default -> {\n    System.out.println(\"Invalid input\");\n    yield \"Invalid day\";\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l02-s02-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This is a replacement for the original default case. The word `yield` supplies the value of a switch expression when an arrow case has a block of instructions. An arrow-style switch statement does not use `yield` to supply a result, because it is not an expression.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A preview of objects and patterns",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sometimes a program receives different kinds of information: a piece of text, a whole number, or nothing at all. We may want to handle each kind differently.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We will study objects in Week 06. For now, an **object** is a Java value with a type, which can hold data and provide operations. A **reference** is a value that identifies an object. `Object` is a general reference type that can refer to objects such as a `String` or an `Integer`. `null` means the reference identifies no object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **type pattern** checks whether an object has a particular type and gives us a name to use for it if it matches. A **guard** is an extra condition introduced using `when`. The following Java 21 example combines those ideas.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-17",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Object item = \"Java\";\nString description = switch (item) {\n    case null -> \"Missing\";\n    case String s when s.isEmpty() -> \"Empty text\";\n    case String s -> \"Text: \" + s;\n    case Integer n -> \"Integer: \" + n;\n    default -> \"Other\";\n};\nSystem.out.println(description);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l02-s02-clarity-18",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read each case as a question",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- `case null` asks whether there is no object.\n- `case String s when s.isEmpty()` asks whether the object is a String and contains no characters. The name `s` refers to that String. `isEmpty()` is the operation that checks its length is zero.\n- `case String s` handles other text.\n- `case Integer n` handles an Integer object and gives it the name `n`.\n- `default` handles other non-null types.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "With `item = \"Java\"`, the result is `Text: Java`.",
          "format": "lesson-markdown"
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
          "id": "java21-w03-l02-s02-clarity-22",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why the case order matters again",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The special empty-String case must come before the general String case. If the general case comes first, it covers every String, so Java rejects the later guarded case as unreachable.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-24",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If no explicit null case handles a null selector, the switch normally throws a `NullPointerException`. This is a runtime exception related to trying to use an absent object. A plain `default` is not a catch-all for null.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For now, focus on reading and predicting the example. You do not need to design your own object types yet.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C05:** What does the day switch expression return for 7 and 0? What does the pattern switch return for `\"\"`, `null` and `42`?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w03-l02-s02-clarity-28",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Remember",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l02-s02-clarity-29",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Traditional colon cases can fall through. Arrow cases do not. A switch expression produces a value. A type pattern lets us choose a case based on the kind of object we have.",
          "format": "lesson-markdown"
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-l03-s01",
      "title": "Counting with for",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l03-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why write the same instruction again and again?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose a program must print the numbers 1 to 100. We could write 100 printing instructions, but that would take time and make the program harder to change.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **loop** is a way to repeat instructions. Each time its body (the instructions being repeated) runs, we call that an **iteration**. A **counter** is a variable that helps us keep track of repetitions.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Our first counting loop",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "for (int i = 1; i <= 3; i++) {\n    System.out.println(i);\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l03-s01-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The `for` loop has three parts inside its parentheses.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Part | Code | Job |\n| --- | --- | --- |\n| Initialization | `int i = 1` | Give the counter its starting value once |\n| Condition | `i <= 3` | Ask whether the body should run |\n| Update | `i++` | Add 1 after each completed body |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Semicolons separate these parts. The braces contain the body.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the order of work",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-10",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week03-clarity/loop.svg",
          "fallbackSrc": "/img/courses/java21/week03-clarity/loop.png",
          "alt": "For loop: initialize, test, body, update, return to test; false exits.",
          "caption": "For loop: initialize, test, body, update, return to test; false exits.",
          "equivalent": "For loop: initialize, test, body, update, return to test; false exits.",
          "showEquivalent": false
        },
        {
          "id": "java21-w03-l03-s01-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The arrow going back to the condition is important. Java does not create `i` again each time. It checks the condition again using the updated value.",
          "format": "lesson-markdown"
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
          "id": "java21-w03-l03-s01-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **trace** is a record of what happens as instructions run, in order. Here is the trace for our loop:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| i before test | Condition | Output so far | Next i |\n| --- | --- | --- | --- |\n| 1 | true | 1 | 2 |\n| 2 | true | 1, 2 | 3 |\n| 3 | true | 1, 2, 3 | 4 |\n| 4 | false | 1, 2, 3 | No update |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-16",
          "type": "code",
          "contentVersion": "1.0",
          "text": "1\n2\n3",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w03-l03-s01-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The counter does reach 4, but the body does not run with 4. Because `i` was declared in the loop header, it is not available outside the loop.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-18",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A small change can change the number of repetitions",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Replace `i <= 3` with `i < 3`. The loop prints only 1 and 2. This kind of mistake is called an **off-by-one error**: a boundary makes the loop run once too many or once too few. If the first condition is false, a for loop can run zero times.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-20",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Keep a running total",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine adding the prices of several items. We need one variable to remember the total so far. Such a variable is called an **accumulator**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-22",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int sum = 0;\nfor (int i = 1; i <= 3; i++) {\n    sum += i;\n}\nSystem.out.println(sum);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l03-s01-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The total starts at 0. It becomes 1, then 3, then 6. Declare `sum` before the loop, so the value survives from one iteration to the next. If you declare and initialize it inside the body, it starts again on every iteration.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s01-clarity-24",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C06:** Suppose a loop has header `for (int i=2; i<7; i+=2)` and its body prints `i`. Which values appear? What is the value of the counter when the condition first becomes false?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-l03-s02",
      "title": "While and do-while",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l03-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if we do not know how many repetitions we need?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine asking a student to enter a valid mark. Some students will get it right on the first try. Others may need several tries. We cannot know the number of repetitions in advance.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **while loop** repeats while its condition is true. It checks the condition before each repetition.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s02-clarity-4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int remaining = 3;\nwhile (remaining > 0) {\n    System.out.println(remaining);\n    remaining--;\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l03-s02-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Here `remaining` starts at 3. Java checks that 3 is greater than 0, prints it and subtracts 1. It does the same with 2 and 1. At 0 the condition becomes false and the loop stops.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s02-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output: 3, 2, 1, each on its own line. If `remaining` starts at 0, nothing is printed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s02-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Make sure the loop can stop",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If we forget `remaining--`, the value stays at 3. The condition never becomes false. A loop that cannot reach a stopping point is called an **infinite loop**. Do not run the broken version. If you accidentally start a loop that does not stop, use the editor's Stop control or Ctrl+C in the terminal.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A deliberate `while (true)` can be useful for menus, but only if the program has a reliable way to exit, such as a Quit choice. Never run an unbounded loop in the browser runner.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s02-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Do the work first, then ask the question",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sometimes a program needs to do something at least once. For example, it may need to display a menu before asking whether to display it again.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s02-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **do-while loop** runs its body before checking the condition.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s02-clarity-13",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int n = 0;\ndo {\n    System.out.println(n);\n    n++;\n} while (n < 0);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l03-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Notice the semicolon after `while (n < 0)`. Java prints the starting value 0, adds one, then checks whether 1 is less than 0. It is false, so the loop ends.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try comparing both loop forms before and after changing the condition.",
          "format": "lesson-markdown"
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
          "id": "java21-w03-l03-s02-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A while loop may never run. A do-while body starts at least once when the loop is reached normally. These are sometimes called pre-test and post-test loops, meaning the check occurs before or after the body.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C07:** Start with `n = 0`. Compare the output of `while (n < 0) { System.out.println(n); n++; }` with the do-while example above. Explain why the outputs differ.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-l03-s03",
      "title": "Skipping and stopping",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l03-s03-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "When a loop should skip something",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s03-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine printing numbers 1 to 6. We want to skip 2, and we want to stop as soon as we reach 5.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s03-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`continue` tells Java to skip the rest of the current loop body. It does not end the whole loop. `break` tells Java to leave the nearest enclosing loop or switch altogether.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s03-clarity-4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "for (int i = 1; i <= 6; i++) {\n    if (i == 2) { continue; }\n    if (i == 5) { break; }\n    System.out.println(i);\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l03-s03-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow each number",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s03-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| i | What happens |\n| --- | --- |\n| 1 | Print 1 |\n| 2 | Skip printing |\n| 3 | Print 3 |\n| 4 | Print 4 |\n| 5 | Leave the loop |\n| 6 | Never reached |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s03-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output: 1, 3, 4, each on a new line.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s03-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In a basic for loop, `continue` still lets the update run before the next condition check. In a while loop, it goes directly to the condition. In a do-while loop, it goes to the condition at the end. If you put a while-loop update after `continue`, it may be skipped forever. Ensure that the loop can still make progress.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s03-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Give a loop a name",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s03-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A loop inside another loop is a **nested loop**. Sometimes we need to skip or leave the outside loop from inside the inner loop.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s03-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **label** is a name followed by a colon before a statement. A labeled `break` exits the named enclosing statement. A labeled `continue` moves to the next iteration of the named enclosing loop.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s03-clarity-12",
          "type": "code",
          "contentVersion": "1.0",
          "text": "outer:\nfor (int row = 1; row <= 3; row++) {\n    for (int col = 1; col <= 3; col++) {\n        if (col == 2) { continue outer; }\n        System.out.println(row + \":\" + col);\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l03-s03-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The inner loop checks `col`. At column 2, `continue outer` skips the rest of the outside loop's current body and moves to the next row. It prints:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s03-clarity-14",
          "type": "code",
          "contentVersion": "1.0",
          "text": "1:1\n2:1\n3:1",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w03-l03-s03-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If you replace `continue outer;` with `break outer;`, both loops end at column 2 of the first row. Only `1:1` is printed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s03-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Labels are useful in some situations, but using many of them can make it hard to follow the program. Prefer a clear loop structure when you can.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s03-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C08:** What does the first loop print? What would it print if you replaced `continue` at `i == 2` with `break`?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-l03-s04",
      "title": "Nested and enhanced loops",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l03-s04-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Walk through rows and columns",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s04-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a room with three rows of four seats. If you want to visit every seat, you can visit the four seats in the first row, then the four in the second row, and finally the four in the third row.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s04-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **nested loop** works the same way. The outside loop chooses the row. The inside loop visits each column in that row. The inside counter starts again when the outside loop enters a new row.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s04-clarity-4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "for (int row = 1; row <= 3; row++) {\n    for (int col = 1; col <= 4; col++) {\n        System.out.print(\"*\");\n    }\n    System.out.println();\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l03-s04-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build a rectangle",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s04-clarity-6",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week03-clarity/grid.svg",
          "fallbackSrc": "/img/courses/java21/week03-clarity/grid.png",
          "alt": "Nested loop visits each row and column in order.",
          "caption": "Nested loop visits each row and column in order.",
          "equivalent": "Nested loop visits each row and column in order.",
          "showEquivalent": false
        },
        {
          "id": "java21-w03-l03-s04-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For each row, Java prints four stars using `print`, which keeps them on the same line. When the inside loop finishes, `println()` without a message moves to a new line.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s04-clarity-8",
          "type": "code",
          "contentVersion": "1.0",
          "text": "****\n****\n****",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w03-l03-s04-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "There are 3 rows and 4 stars in every row, so the body that prints a star runs 3 × 4 = 12 times.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s04-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Change the rectangle into a triangle",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s04-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Replace the inside condition `col <= 4` with `col <= row`. Now row 1 has one star, row 2 has two stars, and so on. If the outside loop runs four times, the inner counts are 1, 2, 3 and 4. We must add these counts instead of multiplying two fixed lengths.",
          "format": "lesson-markdown"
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
          "id": "java21-w03-l03-s04-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Visit a group of values without a counter",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s04-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **array** holds a fixed number of values of the same declared type. Week 05 explains arrays in depth. For now, imagine three student marks stored in a row.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s04-clarity-15",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int[] scores = {70, 85, 60};\nfor (int score : scores) {\n    System.out.println(score);\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l03-s04-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read the loop header as “for each integer score in scores.” The colon separates the variable that receives each value from the array we are going through. Java gives `score` the first value, runs the body, then repeats for the next value.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s04-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output: 70, 85, 60, each on its own line.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s04-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This is called an **enhanced for loop** (or for-each loop). Use it when you need each value but do not need its position. The original array can include repeated values, and the loop visits every one.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s04-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If you assign `score = 0;` inside this loop, it does not replace the stored integers in the array. Here each `score` is a local copy of a primitive value. We will return to arrays and their positions in Week 05.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s04-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C09:** How many stars appear in a triangle with four rows? What does the enhanced loop print when the array contains `{8, 3, 8}`?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w03-l03-s04-clarity-22",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Choose a loop for the job",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l03-s04-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A basic for loop is useful for counting. A while loop is useful when repetition depends on a condition. A do-while runs its body first. A nested loop repeats work inside other repeated work. `continue` skips; `break` exits. Use the simplest structure that expresses the rule.",
          "format": "lesson-markdown"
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-l04-s01",
      "title": "Validate before using input",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l04-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "People do not always type what we expect",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine asking a student for a mark. Instead of 75, the student types `hello` or `120`. If we use that information without checking it, our program may fail or accept an impossible mark.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Input validation** means checking whether information meets our rules before using it. For our school example, we need two checks: can Java read the input as a whole number, and is the number between 0 and 100?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s01-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Understand how Scanner reads",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We used `Scanner` last week. It can read pieces of input separated by spaces or other whitespace. Each piece is called a **token**. In `hello 120 75` there are three tokens.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s01-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Operation | What it does |\n| --- | --- |\n| `hasNext()` | Checks whether another token exists |\n| `hasNextInt()` | Checks whether the next token can be read as an int, without moving past it |\n| `next()` | Reads and moves past one token as text |\n| `nextInt()` | Reads and moves past one integer token |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When we say an operation **consumes** a token, we mean it reads it and moves to the next one. When there is no more input, we have reached the end of input (often called EOF, short for end of file). `hasNext()` then gives false. In a real console, it may wait for someone to type or signal the end of input.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s01-clarity-8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build the validation loop",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Add `import java.util.Scanner;` above your class.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s01-clarity-10",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Scanner sc = new Scanner(System.in);\nboolean accepted = false;\nwhile (!accepted && sc.hasNext()) {\n    if (!sc.hasNextInt()) {\n        sc.next();\n        System.out.println(\"Enter an integer\");\n        continue;\n    }\n    int mark = sc.nextInt();\n    if (mark < 0 || mark > 100) {\n        System.out.println(\"Use 0 to 100\");\n    } else {\n        System.out.println(\"Accepted: \" + mark);\n        accepted = true;\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l04-s01-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start with `accepted = false` because we have not yet found a valid mark. The loop continues only while we have not accepted a mark and there is more input.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s01-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If the next token is not an integer, `next()` moves past it and `continue` sends us back to the loop condition. Otherwise, `nextInt()` reads the number. We check its range before accepting it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s01-clarity-13",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week03-clarity/validation.svg",
          "fallbackSrc": "/img/courses/java21/week03-clarity/validation.png",
          "alt": "Input validation: read token, check integer, check range, accept or retry.",
          "caption": "Input validation: read token, check integer, check range, accept or retry.",
          "equivalent": "Input validation: read token, check integer, check range, accept or retry.",
          "showEquivalent": false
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
          "id": "java21-w03-l04-s01-clarity-15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the input in order",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s01-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For `hello 120 75`, the program displays:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s01-clarity-17",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Enter an integer\nUse 0 to 100\nAccepted: 75",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w03-l04-s01-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first token is text, the second is a number outside the allowed range, and the third passes both checks. After accepting 75, the loop condition fails because `accepted` is true.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s01-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If we forget to consume invalid text, each repetition sees the same token. If input ends before a valid value is entered, the loop stops without accepting a mark. This small example focuses on the validation itself; a real interface should also show a helpful prompt before reading input.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s01-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C10:** Why must `sc.next()` run when the input is invalid text? What happens if the input ends immediately after `hello`?",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-l04-s02",
      "title": "Random choices and debugging",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-l04-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Let the computer choose a number",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For a number guessing game, it would be boring if the answer were always 7. We want Java to choose a number for us.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **pseudo-random number generator** uses a set of mathematical steps (an algorithm) to create a sequence of values that behave like random numbers. Java provides one through `Random` in `java.util`. It is suitable for classroom games and simulations, not for security secrets.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Add `import java.util.Random;` above the class.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s02-clarity-5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Random random = new Random();\nint target = random.nextInt(10) + 1;\nSystem.out.println(target);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l04-s02-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`nextInt(10)` chooses a number from 0 up to 9. The upper bound 10 is **exclusive**, meaning it is not included. Adding 1 moves the entire range to 1 through 10. Your output may be different every time, but it must fall inside that range.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s02-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **seed** is the starting information used by the generator. A fixed seed can make the same sequence appear again, which is useful for testing. For our guessing-game lab we will first use a fixed target of 7, so we know exactly what should happen.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s02-clarity-8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Find out why a program gives the wrong answer",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose our program is meant to add 1 + 2 + 3. We expect 6, but it prints 3. How can we find the mistake without changing everything at once?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s02-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A mistake in a program is often called a **bug**. Finding and correcting bugs is called **debugging**. A **debugger** is a tool that lets us pause a program and examine what is happening.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s02-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int total = 0;\nfor (int i = 1; i < 3; i++) {\n    total += i;\n}\nSystem.out.println(total);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-l04-s02-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We can place a **breakpoint** at `total += i;`. This is a marker asking the debugger to pause before that instruction runs. Use the Debug action in your editor instead of ordinary Run. The exact buttons depend on which editor you use.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s02-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Debugger control | What it helps you do |\n| --- | --- |\n| Step over | Run the current source line and pause at the next available line in the same method, when possible |\n| Step into | Enter a called method when the debugger can do so |\n| Resume | Continue until the next breakpoint or the program ends |\n| Watch | Display a variable or expression while the program is paused |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use the interactive debugger to inspect `i` and `total`. Try to predict which values appear before each addition.",
          "format": "lesson-markdown"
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
          "id": "java21-w03-l04-s02-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Find and repair the mistake",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s02-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The debugger shows `(i=1, total=0)` before the first addition and `(i=2, total=1)` before the second addition. There is no third addition. When i becomes 3, `i < 3` is false, so the loop ends.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Actual output: `3`. Intended output: `6`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s02-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Change the condition to `i <= 3` and run the same program again. It now adds 1, 2 and 3. Change one thing at a time and repeat the same test. This helps you know which change fixed the problem.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s02-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C11:** Write an expression using `random` that produces integers from 5 to 9, including both 5 and 9. Which condition fixes the sum program? Explain a breakpoint in your own words.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w03-l04-s02-clarity-22",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What you can now do",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-l04-s02-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You can make decisions, repeat work, reject invalid input and follow a program step by step to find mistakes. The labs will help you put these skills together.",
          "format": "lesson-markdown"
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-lab01-screen",
      "title": "Number guessing game",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-lab01-screen-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Guided laboratory — three programs",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-lab01-screen-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Now it is your turn to write code. You will use the ideas from this week to build three small programs. Create each class in its own file. Before running a test, predict what should happen. Record the actual output after running it. A browser simulation helps you understand a concept, but it is not evidence that your Java program ran correctly.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-lab01-screen-clarity-3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What are we building?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-lab01-screen-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The computer holds a secret classroom number between 1 and 10. A player guesses the number. After each valid guess, the program tells the player whether it is too low, too high or correct.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-lab01-screen-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build it in steps",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-lab01-screen-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "1. Start with a fixed target of 7. This makes it easier to check your program.\n2. Use a while loop to read guesses until the player succeeds or input ends.\n3. Use Scanner to check the input. Reject text and integers outside 1–10. Invalid guesses must not increase the number of valid attempts.\n4. For each valid guess, increase the attempt count. Print `Low`, `High`, or `Correct: N` where N is the number of valid guesses on success.\n5. If input ends without success, print `Game ended`.\n6. Once the fixed-target version works, replace the target with `new Random().nextInt(10) + 1`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-lab01-screen-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Test your work",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-lab01-screen-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use target 7 and input `x 0 3 9 7`. Print `Invalid` for the two rejected guesses. Also test a correct first guess and input ending without success. Record the output, and explain which condition or instruction ends your loop.",
          "format": "lesson-markdown"
        },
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-lab02-screen",
      "title": "FizzBuzz",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-lab02-screen-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "The problem",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-lab02-screen-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Print the numbers from 1 to 30, one per line. Instead of printing a number divisible by 3, print Fizz. For a number divisible by 5, print Buzz. If the number is divisible by both, print FizzBuzz.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-lab02-screen-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A number is a **multiple** of 3 if dividing by 3 leaves no remainder. You can check this using `n % 3 == 0`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-lab02-screen-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build it in steps",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-lab02-screen-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "1. First write a for loop that prints 1 through 30.\n2. Add a condition to check whether a number is divisible by both 3 and 5.\n3. Add the separate checks for 3 and 5, then a fallback that prints the number itself.\n4. Run the program. Check positions 3, 5, 15 and 30.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-lab02-screen-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Explain why the condition for both must appear before the separate conditions in your chain. Submit your complete program and actual output.",
          "format": "lesson-markdown"
        },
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-lab03-screen",
      "title": "Multiplication table",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-lab03-screen-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "The problem",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-lab03-screen-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We want to display a table with five rows and five columns. Each number is the row number multiplied by the column number. This means the value in row 3, column 4 is calculated using `3 * 4`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-lab03-screen-clarity-3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build it in steps",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-lab03-screen-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "1. Use an outside loop with `row` from 1 to 5.\n2. Inside it, use a second loop with `col` from 1 to 5.\n3. Inside the second loop, print `row * col` followed by a space.\n4. After the second loop finishes, print a newline so that the next row starts on a new line.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-lab03-screen-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Check the top-left value, bottom-right value and row 3 column 4. Your output must have five rows with five integer products in each row. Extra spaces at the beginning or end of a row do not matter, but the row breaks do. Submit your program and actual output.",
          "format": "lesson-markdown"
        },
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-practice",
      "title": "Independent practice",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-practice-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try these on your own. Start with the easier questions and work toward the more challenging ones. Use the code editor for coding questions. You will see feedback after submitting each answer. When an answer needs a human review, it will be marked as pending review.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-practice-clarity-2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P01 | Easy — Choose the printed message",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-practice-clarity-3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int x = 5;\nif (x > 5) System.out.println(\"A\");\nelse System.out.println(\"B\");",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-practice-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "What does this code print?",
          "format": "lesson-markdown"
        },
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w03-practice-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P02 | Easy — Write a condition",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-practice-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A person's age is stored in an integer variable called `age`. Write a condition that is true for ages 13 through 17, including both 13 and 17.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w03-practice-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P03 | Easy — Count backwards",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-practice-clarity-10",
          "type": "code",
          "contentVersion": "1.0",
          "text": "for (int i = 5; i >= 1; i -= 2) System.out.println(i);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-practice-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Write the output in the order it appears.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w03-practice-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P04 | Medium — Choose a number with switch",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-practice-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Assume `day` is a non-null String. Write a switch expression that produces 1 for `\"Mon\"`, 2 for `\"Tue\"`, and 0 for all other non-null strings. Store the result in an int.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w03-practice-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P05 | Medium — Keep a total",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-practice-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use a loop to add the even numbers from 2 to 20, including 20. Print the total, not the individual numbers.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w03-practice-clarity-19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P06 | Medium — Skip two numbers",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-practice-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use `continue` to print the numbers 1 through 10 except 4 and 7.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w03-practice-clarity-22",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P07 | Medium — Draw a triangle",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-practice-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use two nested loops to print a right triangle made of stars, with four rows. The first row must have one star. Each new row must have one more star than the previous row.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w03-practice-clarity-25",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P08 | Hard — Check a person's input",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-practice-clarity-26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use Scanner to read pieces of input until you receive a valid integer from 1 to 5 or input ends. Move past invalid text and reject numbers outside the range. Print the accepted number. If no valid input is found, print `No valid input`.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w03-practice-clarity-28",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P09 | Hard — Find the bug without running it",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-practice-clarity-29",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int i = 1;\nwhile (i <= 3) {\n    if (i == 2) continue;\n    System.out.println(i);\n    i++;\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w03-practice-clarity-30",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This program does not stop as intended. Do not run the broken loop. Explain why it keeps repeating and change the code so it prints 1 and 3, then stops.",
          "format": "lesson-markdown"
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
          "evidence": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-quiz",
      "title": "Weekly quiz",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-quiz-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose one answer per question. Submit the whole quiz before viewing answers. Mastery target: 8/10; unlimited retries.",
          "format": "lesson-markdown"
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
              "prompt": "What must the condition inside the parentheses of an if statement produce?",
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
              "prompt": "The mark is 90. In an if/else chain, Java checks mark >= 50 before mark >= 80. Which message is chosen?",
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
              "prompt": "What value does the expression `4 > 5 ? 10 : 20` produce?",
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
              "prompt": "What can happen when a traditional switch case uses a colon but has no break?",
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
              "prompt": "What must an arrow-style switch expression cover?",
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
              "prompt": "How many times does the body of `for(int i=0;i<4;i++)` run?",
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
              "prompt": "Why should we read and move past an invalid Scanner token?",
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
              "prompt": "What range of integers can `random.nextInt(5)+2` produce?",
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
          ],
          "format": "lesson-markdown"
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-assignment-screen",
      "title": "Weekly assignment — ATM simulator",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-assignment-screen-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What are we building?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-assignment-screen-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a small practice ATM on your computer. It will let a person check a fictional balance, add money to it or remove money from it. This is only a classroom simulation. Do not connect it to real accounts, credentials, money or network services.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-assignment-screen-clarity-3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 1 — Prepare the information",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-assignment-screen-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start the balance at 1000 whole currency units, stored in a `long` variable. Use whole units only so you can focus on control flow rather than decimal calculations.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-assignment-screen-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 2 — Build the menu",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-assignment-screen-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Display the menu before reading each choice:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-assignment-screen-clarity-7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "1 Balance | 2 Deposit | 3 Withdraw | 4 Exit",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w03-assignment-screen-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use a loop to show the menu again after each transaction. Use a switch to choose the action. Option 4 displays `Goodbye` and ends the program.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-assignment-screen-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 3 — Make each option work",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-assignment-screen-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Option | Expected behavior |\n| --- | --- |\n| 1 | Display `Balance: N` where N is the current balance |\n| 2 | Read an amount and add it to the balance if valid; display `Deposited` |\n| 3 | Read an amount and subtract it if valid and affordable; display `Withdrawn` |\n| 4 | Display `Goodbye` and exit |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-assignment-screen-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 4 — Protect the balance",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-assignment-screen-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Check the input before changing the balance. Reject a choice that is not an integer or not one of the four choices using `Invalid choice`. Reject an amount that is not an integer, is zero or negative, or is above 1,000,000 using `Invalid amount`. A deposit must not raise the balance above 1,000,000; reject it using `Invalid amount`. A withdrawal that is larger than the current balance must display `Insufficient funds`. Leave the balance unchanged whenever an operation is rejected.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-assignment-screen-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If input ends, exit cleanly. If the person chose Deposit or Withdraw but input ended before an amount was received, the balance must remain unchanged.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-assignment-screen-clarity-14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 5 — Test and submit",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-assignment-screen-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Test checking the balance, a successful deposit and withdrawal, invalid choices and amounts, insufficient funds, the upper balance limit and incomplete input. Submit your source code, output evidence for successful and rejected transactions, and a short explanation of how you used the loop and switch.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-assignment-screen-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Marking criterion | Points |\n| --- | --- |\n| Menu and loop | 4 |\n| Switch branches | 4 |\n| Correct balance changes | 4 |\n| Validation and insufficient funds | 4 |\n| Clean exit and test evidence | 2 |\n| Readability and explanation | 2 |\n| Total | 20 |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w03-assignment-screen-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Mastery target: 16/20. Formal course grading stays separate.",
          "format": "lesson-markdown"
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-teachback-screen",
      "title": "Teach-back and review",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-teachback-screen-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**T01:** In your own words, explain how an if/else chain differs from two separate if statements. Explain the difference between while and do-while, and give an example of a situation where each loop is useful.",
          "format": "lesson-markdown"
        },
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
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w03-teachback-screen-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Before moving on, complete your checkpoints, practice, actual lab evidence, assignment submission and quiz. Aim for at least 8/10 in the quiz. You can review and retry. Open answers use the marking criteria, with manual review where needed. Next week, we will study methods and Strings in depth.",
          "format": "lesson-markdown"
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w03-references",
      "title": "References",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w03-references-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Syllabus: Free Tech & Design Courses: Catalog and Syllabi, Serious Track, Week 3 (page 9). Further reading: Java SE 21 Language Specification, chapters 14 (statements) and 15 (expressions); Java SE 21 API, java.util.Scanner and java.util.Random.",
          "format": "lesson-markdown"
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
      "countsTowardMastery": false,
      "presentation": "guided-reading"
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
