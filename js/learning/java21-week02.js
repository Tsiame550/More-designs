export const java21Week02 = {
  "id": "java21-w02",
  "contentVersion": "1.0",
  "title": "Variables, data types and operators",
  "lessons": [
    {
      "id": "java21-w02-intro",
      "contentVersion": "1.0",
      "title": "Variables, data types and operators",
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Variables, data types and operators"
        }
      ],
      "blocks": [
        {
          "id": "java21-w02-intro-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Last week, you wrote a Java program that displayed a message. This week, we will make our programs remember information and work with it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-intro-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Think of a small shop. A customer buys three items, each costing 20 maloti. The shop's program needs to remember the price and the number of items. It also needs to work out the total.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-intro-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "By the end of this week, you will be able to build programs that do this kind of work and much more. You will learn how Java stores different kinds of values, calculates answers and reads information typed by a person.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-intro-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Before you start",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-intro-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You should be able to create a Java file, compile it with Java 21, run it and print a message. If you cannot do one of these yet, review Week 01.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-intro-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Most short examples below belong inside the `main` method you learned last week. A short piece of code that is not a complete program is called a **code fragment**. The supplied example files show how to put fragments into complete programs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-intro-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Your learning route",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-intro-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Part | Time |\n| --- | --- |\n| Lesson 1: Values and types | 50 min |\n| Lesson 2: Expressions and operators | 70 min |\n| Lesson 3: Conversions and accuracy | 35 min |\n| Lesson 4: Text, input and useful tools | 55 min |\n| Guided lab | 120 min |\n| Practice | 120 min |\n| Quiz | 30 min |\n| Assignment | 90 min |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-intro-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "About 9 hours and 30 minutes in total. Take more time where needed. Understanding matters more than speed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-example-arithmeticdemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "ArithmeticDemo.java",
          "href": "/img/courses/java21/week02/examples/ArithmeticDemo.java"
        },
        {
          "id": "java21-w02-example-assignmentdemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "AssignmentDemo.java",
          "href": "/img/courses/java21/week02/examples/AssignmentDemo.java"
        },
        {
          "id": "java21-w02-example-conversiondemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "ConversionDemo.java",
          "href": "/img/courses/java21/week02/examples/ConversionDemo.java"
        },
        {
          "id": "java21-w02-example-incrementdemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "IncrementDemo.java",
          "href": "/img/courses/java21/week02/examples/IncrementDemo.java"
        },
        {
          "id": "java21-w02-example-inputdemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "InputDemo.java",
          "href": "/img/courses/java21/week02/examples/InputDemo.java"
        },
        {
          "id": "java21-w02-example-overflowdemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "OverflowDemo.java",
          "href": "/img/courses/java21/week02/examples/OverflowDemo.java"
        },
        {
          "id": "java21-w02-example-precisiondemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "PrecisionDemo.java",
          "href": "/img/courses/java21/week02/examples/PrecisionDemo.java"
        },
        {
          "id": "java21-w02-example-stringdemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "StringDemo.java",
          "href": "/img/courses/java21/week02/examples/StringDemo.java"
        },
        {
          "id": "java21-w02-example-wrapperdemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "WrapperDemo.java",
          "href": "/img/courses/java21/week02/examples/WrapperDemo.java"
        }
      ],
      "requiredActivityIds": [],
      "countsTowardMastery": false,
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w02-l01-s01",
      "contentVersion": "1.0",
      "title": "Remembering information",
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Which statement assigns an existing variable?"
        }
      ],
      "blocks": [
        {
          "id": "java21-w02-l01-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why does a program need to remember things?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine you want to calculate the total price of three items. Each item costs 20. You could write `3 * 20` directly in your program. But what if the price changes tomorrow? What if a customer buys five items instead?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "It would be useful to give each piece of information a name, so we can find it and use it again.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **value** is a piece of information, such as 3, 20 or the text \"Maseru\".",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **data type** tells Java what kind of value something is and which operations are allowed on it. For example, a whole number and a piece of text are different types of information.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **variable** is a named place for a value in a program. You can read its value and, unless the variable is protected from change, give it a new value.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Create your first variable",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-8",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int quantity = 3;",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l01-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read this instruction from left to right.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- `int` is the data type. It tells Java that we want to hold a whole number within a certain range.\n- `quantity` is the name we chose. Java will use this name when we ask for the value again.\n- `=` places the value on its right into the variable on its left. Here it does not mean \"is equal to\" in the mathematical sense.\n- `3` is the starting value.\n- `;` ends the instruction.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Think of the named boxes in these diagrams as a model of how Java behaves. They are not exact pictures of physical computer memory.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Three different jobs",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-13",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int count;\ncount = 3;\ncount = 5;",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l01-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first line creates the name and tells Java its type. This is called a **declaration**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The second line gives the variable its first value. This is its first assignment. When we declare a variable and give it a starting value together, as in `int count = 3;`, we call that **initialization**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The third line replaces the old value with a new one. Giving a variable a value is called **assignment**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The variable `count` is now 5. It does not hold both 3 and 5.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-18",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Does Java remember the formula or the answer?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-19",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int quantity = 3;\nint price = 20;\nint total = quantity * price;\nquantity = 5;\nSystem.out.println(total);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l01-s01-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first two lines prepare the information. The third line reads the two values and multiplies them. It stores the answer in `total`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The fourth line changes `quantity`. It does not tell Java to repeat the third line. Think about this before you run the experiment: does `total` change automatically?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-i01",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week02-lab",
          "evidence": true,
          "simulation": "i01",
          "title": "Assignment trace",
          "instructions": "Predict total after quantity changes, then step through the statements. Explain why total stays 60.",
          "goal": "Predict total after quantity changes, then step through the statements. Explain why total stays 60.",
          "accessibilityText": "Use the labeled controls and read each result as text.",
          "actions": [
            "reset",
            "predict"
          ],
          "acceptanceTests": [
            "Predictions precede reveal. Reset restores the starting state."
          ],
          "completionCondition": "review"
        },
        {
          "id": "java21-w02-l01-s01-clarity-23",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week02-clarity/assignment.svg",
          "fallbackSrc": "/img/courses/java21/week02-clarity/assignment.png",
          "alt": "The variable holds a calculated value, not a live formula",
          "caption": "The variable holds a calculated value, not a live formula",
          "equivalent": "The variable holds a calculated value, not a live formula",
          "showEquivalent": false
        },
        {
          "id": "java21-w02-l01-s01-clarity-24",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "After the experiment",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-26",
          "type": "code",
          "contentVersion": "1.0",
          "text": "60",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w02-l01-s01-clarity-27",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java stored the answer 60, not a formula that keeps running. To calculate the new total, write `total = quantity * price;` again. Now the answer would be 100. Any text already printed stays as it was.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-28",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Choose names that help you read the program",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-29",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A name used to identify something in Java is called an **identifier**. For example, `itemCount` tells us more than `x` when we are counting items.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-30",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java treats uppercase and lowercase letters as different. `price` and `Price` are different names. Do not begin a name with a digit or use a word that Java has reserved for its own instructions, such as `int`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-31",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use **lower camel case** for ordinary variable names: the first word starts with a small letter, and later words start with a capital letter, as in `studentCount`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-32",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if a value must not change?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-33",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "There are seven days in a week. We do not want another instruction to accidentally assign 8 to this value.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-34",
          "type": "code",
          "contentVersion": "1.0",
          "text": "final int DAYS_PER_WEEK = 7;",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l01-s01-clarity-35",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`final` tells Java that the variable cannot receive another value after it has been assigned. A named value intended to stay the same is called a **constant**. We usually write constant names in uppercase, with underscores between words.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-36",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You can still read `DAYS_PER_WEEK`. You can also give a final variable its first value later, rather than at the declaration, but you cannot assign it a second time.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-37",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "One important mistake",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-38",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A variable declared inside a method is called a **local variable**. Java must know that a local variable has been given a value before you read it. `int count;` is allowed, but printing `count` immediately after that declaration is not. Give it a value first.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-39",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Check your understanding",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-clarity-40",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Explain the difference between declaration, initialization and a later assignment. Write one variable and one `final` constant of type `int`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s01-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Written checkpoint",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Checkpoint: distinguish declaration, initialization and later assignment; write a variable and a final constant.",
          "rubric": [
            "Compare your response with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-l01-s01-check",
          "contentVersion": "1.0",
          "type": "checkpoint",
          "title": "Check your understanding",
          "grading": "formative",
          "feedbackPerQuestion": true,
          "threshold": 1,
          "questions": [
            {
              "id": "check",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which statement assigns an existing variable?",
              "points": 1,
              "correctOptionId": "a",
              "options": [
                {
                  "id": "a",
                  "text": "quantity = 5;",
                  "feedback": "A type before the name makes it a declaration."
                },
                {
                  "id": "b",
                  "text": "int quantity = 5;",
                  "feedback": "Review the example, then try again. A type before the name makes it a declaration."
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w02-i01",
        "java21-w02-l01-s01-check"
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w02-l01-s02",
      "contentVersion": "1.0",
      "title": "Bits and the eight primitive types",
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Can a signed byte hold 128?"
        }
      ],
      "blocks": [
        {
          "id": "java21-w02-l01-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How can a computer represent a number?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We normally use ten digits, from 0 to 9. Computers also work with patterns made of only two digits: 0 and 1.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This way of writing numbers is called **binary**. A single binary digit is called a **bit**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start with four bits. Their positions have different values, just as positions in our usual number system have different values.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-5",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week02-clarity/bits.svg",
          "fallbackSrc": "/img/courses/java21/week02-clarity/bits.png",
          "alt": "Four binary place values: 8, 4, 2 and 1",
          "caption": "Four binary place values: 8, 4, 2 and 1",
          "equivalent": "Four binary place values: 8, 4, 2 and 1",
          "showEquivalent": false
        },
        {
          "id": "java21-w02-l01-s02-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "From left to right the positions are worth 8, 4, 2 and 1. A 1 includes that position's value. A 0 leaves it out.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For `0101`, include 4 and 1. The result is 5. Written out: `0 × 8 + 1 × 4 + 0 × 2 + 1 × 1 = 5`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Each extra bit doubles the number of patterns we can make. With four bits there are 2 × 2 × 2 × 2 = 16 patterns. With n bits there are 2 to the power n patterns.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A group of eight bits is called a **byte**. Eight bits have 256 possible patterns.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What about negative numbers?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose you want to store temperatures below zero. We need a way to represent both positive and negative numbers.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java's signed whole-number types use **two's complement**. In this number system, the position on the far left has a negative value. The other positions have positive values.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For eight bits, the weights are -128, 64, 32, 16, 8, 4, 2 and 1.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`10000000` therefore means -128. `01111111` means 64 + 32 + 16 + 8 + 4 + 2 + 1 = 127.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If we instead give the leftmost position a positive weight of 128, all 256 patterns represent numbers from 0 to 255. This is called an **unsigned** interpretation. Signed means the representation can include negative numbers. Java's `byte` is signed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try changing the bits",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In the experiment, click bits to change them between 0 and 1. Compare the same pattern in signed and unsigned modes. The bits stay the same; the way we read them changes.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-i02",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week02-lab",
          "evidence": true,
          "simulation": "i02",
          "title": "Binary explorer",
          "instructions": "Toggle eight bits and switch signed/unsigned interpretation. The unsigned setting is a teaching comparison, not a Java byte type.",
          "goal": "Toggle eight bits and switch signed/unsigned interpretation. The unsigned setting is a teaching comparison, not a Java byte type.",
          "accessibilityText": "Use the labeled controls and read each result as text.",
          "actions": [
            "reset",
            "predict"
          ],
          "acceptanceTests": [
            "Predictions precede reveal. Reset restores the starting state."
          ],
          "completionCondition": "review"
        },
        {
          "id": "java21-w02-l01-s02-clarity-19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why are there different types?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A program might need to store a small number, a country's population, a temperature with a fraction, a grade or a yes/no answer. One kind of value does not suit all of these jobs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java has eight built-in value types, called **primitive types**. We have already used one: `int`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-22",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Whole numbers",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Type | Bits | Smallest and largest values |\n| --- | --- | --- |\n| `byte` | 8 | -128 to 127 |\n| `short` | 16 | -32,768 to 32,767 |\n| `int` | 32 | -2,147,483,648 to 2,147,483,647 |\n| `long` | 64 | -9,223,372,036,854,775,808 to 9,223,372,036,854,775,807 |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-24",
          "type": "code",
          "contentVersion": "1.0",
          "text": "byte level = 12;\nshort year = 2026;\nint people = 500;\nlong views = 3_000_000_000L;",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l01-s02-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The underscores make a large number easier for a person to read. The `L` tells Java that this written number is a `long`. We will study these writing rules in Lesson 2.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use `int` for ordinary whole numbers and `long` for very large counts. `byte` and `short` are useful in certain compact data formats. Java usually uses `int` when it performs arithmetic with them.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-27",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Numbers with a fractional part",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-28",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`float` and `double` can represent numbers such as 23.5. They use a limited number of binary digits and a scale, which tells Java how large or small the number is. This way of representing numbers is called **floating-point**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-29",
          "type": "code",
          "contentVersion": "1.0",
          "text": "float temp = 23.5F;\ndouble mass = 3.75;",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l01-s02-clarity-30",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Type | Bits | Approximate precision |\n| --- | --- | --- |\n| `float` | 32 | About 7 significant decimal digits |\n| `double` | 64 | About 15–16 significant decimal digits |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-31",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Precision describes how much detail in a number can be kept. Significant digits describe its meaningful digits, not just the digits after the decimal point. Use `double` for most approximate decimal calculations.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-32",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For deeper study: the smallest positive nonzero `float` is about 1.4 × 10^-45 and the largest is about 3.4 × 10^38. For `double`, these limits are about 4.9 × 10^-324 and 1.8 × 10^308. Negative values have corresponding magnitudes. The very smallest values are called subnormal values. Neither type can represent every real number between its limits. Both have positive and negative zero, positive and negative infinity, and a special value called `NaN` (not a number).",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-33",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Text units and yes/no facts",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-34",
          "type": "code",
          "contentVersion": "1.0",
          "text": "char grade = 'A';\nboolean ready = true;",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l01-s02-clarity-35",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A `char` holds one 16-bit unit of UTF-16, a system Java uses to represent text. Such a unit is called a **code unit**. It has a numeric value from 0 to 65535. Some human-visible characters need more than one code unit, so `char` is not always a whole character. Use single quotes for a `char`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-36",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A `boolean` holds either `true` or `false`. Use it for facts such as whether a student has submitted an assignment. The Java language does not specify how many bits a boolean must occupy in physical memory.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-37",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java also has **reference types**, which hold a reference to an object. For now, think of an object as a piece of data with operations that work with it, and a reference as a way to find that object. You will explore objects in Week 06. `String` is a reference type for text and will be introduced later this week.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-38",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Check your understanding",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-clarity-39",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Why does 128 not fit in a `byte`? Which types would you choose for a population count, a one-code-unit grade and a yes/no availability value? Explain your choices.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s02-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Written checkpoint",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Checkpoint: explain why 128 does not fit in byte and choose suitable types for population, grade and availability.",
          "rubric": [
            "Compare your response with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-l01-s02-check",
          "contentVersion": "1.0",
          "type": "checkpoint",
          "title": "Check your understanding",
          "grading": "formative",
          "feedbackPerQuestion": true,
          "threshold": 1,
          "questions": [
            {
              "id": "check",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Can a signed byte hold 128?",
              "points": 1,
              "correctOptionId": "a",
              "options": [
                {
                  "id": "b",
                  "text": "Yes, the maximum is 255.",
                  "feedback": "Review the example, then try again. The signed range is −128 through 127."
                },
                {
                  "id": "a",
                  "text": "No, the maximum is 127.",
                  "feedback": "The signed range is −128 through 127."
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w02-i02",
        "java21-w02-l01-s02-check"
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w02-l01-s03",
      "contentVersion": "1.0",
      "title": "Overflow and choosing types",
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Why does a long destination not prevent overflow?"
        }
      ],
      "blocks": [
        {
          "id": "java21-w02-l01-s03-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What happens when a number is too large?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a counter that can only show numbers up to 999. If you try to increase it again, it cannot display 1000 using its three positions.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java's whole-number types have limits too. When arithmetic produces a result that is outside the range of a type, we call that **overflow**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For ordinary `int` and `long` arithmetic, Java keeps the result within the fixed number of bits. The value can wrap around to the other end of the range instead of reporting an error.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start near the largest value. Use Increment to increase the value by one. Predict what happens at the limit, then observe the result for both `byte` and `int`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-i03",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week02-lab",
          "evidence": true,
          "simulation": "i03",
          "title": "Overflow explorer",
          "instructions": "Advance a byte from 126 through 127 to -128. Compare with int.",
          "goal": "Advance a byte from 126 through 127 to -128. Compare with int.",
          "accessibilityText": "Use the labeled controls and read each result as text.",
          "actions": [
            "reset",
            "predict"
          ],
          "acceptanceTests": [
            "Predictions precede reveal. Reset restores the starting state."
          ],
          "completionCondition": "review"
        },
        {
          "id": "java21-w02-l01-s03-clarity-8",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week02-clarity/overflow.svg",
          "fallbackSrc": "/img/courses/java21/week02-clarity/overflow.png",
          "alt": "A signed byte wraps from 127 to -128 when incremented",
          "caption": "A signed byte wraps from 127 to -128 when incremented",
          "equivalent": "A signed byte wraps from 127 to -128 when incremented",
          "showEquivalent": false
        },
        {
          "id": "java21-w02-l01-s03-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read the same behavior in Java",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-10",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int max = Integer.MAX_VALUE;\nSystem.out.println(max + 1);\nbyte small = 127;\nsmall++;\nSystem.out.println(small);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l01-s03-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`Integer.MAX_VALUE` is a named value Java provides for the largest possible `int`. The `Integer` class will be explained later this week. `++` means increase by one.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-13",
          "type": "code",
          "contentVersion": "1.0",
          "text": "-2147483648\n-128",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w02-l01-s03-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Why did `small++` work? Java includes a conversion back to `byte` when it performs this instruction. The result keeps only the eight bits the byte can hold.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Compare this with `byte small = 128;`. Java rejects that instruction before running it because 128 does not fit. And `small = small + 1;` is rejected because Java calculates the addition as an `int`. You will learn how to request conversions in Lesson 3.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why does a larger variable not always fix the problem?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-17",
          "type": "code",
          "contentVersion": "1.0",
          "text": "long wrong = 2_000_000_000 * 2;\nlong right = 2_000_000_000L * 2;\nSystem.out.println(wrong);\nSystem.out.println(right);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l01-s03-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In the first line, both numbers are `int`. Java performs the multiplication as `int` before storing the result in the `long`. The result has already overflowed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In the second line, `L` makes the first number a `long`. Java performs the multiplication using `long` arithmetic. The result fits.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-21",
          "type": "code",
          "contentVersion": "1.0",
          "text": "-294967296\n4000000000",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w02-l01-s03-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The type of the calculation matters before the type of the variable that receives its answer.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When you need Java to report overflow rather than wrap, Java provides `Math.addExact` and `Math.multiplyExact`. These report an arithmetic exception when the result does not fit. An **exception** is a report of a problem during program execution; Week 09 teaches how to handle these reports.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-24",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Check your understanding",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "What is the result of adding one to the largest `int`? What happens when a `byte` at 127 is incremented? Why does the large multiplication need the `L` before the calculation?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l01-s03-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Written checkpoint",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Checkpoint: predict max + 1 and explain why the long destination example needs an L suffix.",
          "rubric": [
            "Compare your response with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-l01-s03-check",
          "contentVersion": "1.0",
          "type": "checkpoint",
          "title": "Check your understanding",
          "grading": "formative",
          "feedbackPerQuestion": true,
          "threshold": 1,
          "questions": [
            {
              "id": "check",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Why does a long destination not prevent overflow?",
              "points": 1,
              "correctOptionId": "a",
              "options": [
                {
                  "id": "a",
                  "text": "The operands are both int, so the multiplication happens as int.",
                  "feedback": "Use an L suffix on one operand so the multiplication is carried out as long."
                },
                {
                  "id": "b",
                  "text": "The destination turns the operands into long automatically.",
                  "feedback": "Review the example, then try again. Use an L suffix on one operand so the multiplication is carried out as long."
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w02-i03",
        "java21-w02-l01-s03-check"
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w02-l02-s01",
      "contentVersion": "1.0",
      "title": "Literals, expressions and arithmetic",
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "What is 18 - 6 / 3 + 2?"
        }
      ],
      "blocks": [
        {
          "id": "java21-w02-l02-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Values written directly in code",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Look at `int count = 42;`. We wrote the number 42 directly in the code. A value written directly in source code is called a **literal**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`42`, `3.5`, `'A'`, `true` and `\"Hello\"` are examples. A whole-number literal is usually an `int`. Add `L` for a `long`. A decimal literal is normally `double`; add `F` to make it a `float`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`1_000_000` means the same as `1000000`. Underscores help us read large numbers. Do not place them at the beginning or end of a number, directly beside a decimal point, or just before a type suffix such as L.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java also lets you write a number in binary with `0b`, in hexadecimal (a number system with 16 digits) with `0x`, or in octal (a number system with eight digits) with a leading zero. `0b1010`, `0xA` and `012` all mean ten. Avoid adding a zero at the beginning of ordinary whole-number literals by accident.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Let Java work out a variable's type",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "var quantity = 3;\nvar cost = 12.5;",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l02-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java can see that 3 is an `int` and 12.5 is a `double`. The word `var` asks Java to work out the local variable's type from its starting value. This is called **local type inference**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The type does not change later. `quantity` is still an `int` and cannot hold text. This fixed type is sometimes called its static type.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`var x;` is not allowed because there is no value to tell Java the type. Neither is `var x = null;`: `null` means no object reference, so there is no specific type to infer here. Use `var` for suitable local variables, not class fields or ordinary method parameters (inputs to a method).",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Calculate with Java",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **operator** is a symbol that asks Java to do something with one or more values. The values it works on are called **operands**. A piece of code that produces a value, such as `3 + 4`, is called an **expression**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Operator | Job | Example |\n| --- | --- | --- |\n| `+` | Add | `3 + 4` |\n| `-` | Subtract | `9 - 2` |\n| `*` | Multiply | `3 * 4` |\n| `/` | Divide | `12 / 3` |\n| `%` | Find the remainder | `17 % 5` |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine you have 17 items and each box holds five. You can fill three boxes, and two items will be left over.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-15",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int boxes = 17;\nSystem.out.println(boxes / 5);\nSystem.out.println(boxes % 5);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l02-s01-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-17",
          "type": "code",
          "contentVersion": "1.0",
          "text": "3\n2",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w02-l02-s01-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When both operands are whole-number types, Java uses **integer division**. It removes the fractional part instead of rounding to the nearest number. This is called truncating toward zero. `7 / 2` is 3, and `-7 / 2` is -3. `%` gives the remainder: `7 % 2` is 1, and `-7 % 2` is -1.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If an integer division by zero is evaluated, Java reports `ArithmeticException`. Floating-point division by zero behaves differently and can give infinity or NaN.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-20",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Which calculation happens first?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "What do you think Java will do with `2 + 3 * 4`? Add first or multiply first?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java has rules for grouping operators. These rules are called **operator precedence**. Multiplication, division and remainder group more tightly than addition and subtraction. Parentheses let you show which part must be grouped together.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-i04",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week02-lab",
          "evidence": true,
          "simulation": "i04",
          "title": "Expression grouping",
          "instructions": "Select parentheses or no parentheses and reveal the intermediate values.",
          "goal": "Select parentheses or no parentheses and reveal the intermediate values.",
          "accessibilityText": "Use the labeled controls and read each result as text.",
          "actions": [
            "reset",
            "predict"
          ],
          "acceptanceTests": [
            "Predictions precede reveal. Reset restores the starting state."
          ],
          "completionCondition": "review"
        },
        {
          "id": "java21-w02-l02-s01-clarity-24",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week02-clarity/precedence.svg",
          "fallbackSrc": "/img/courses/java21/week02-clarity/precedence.png",
          "alt": "Parentheses change the grouping of an expression",
          "caption": "Parentheses change the grouping of an expression",
          "equivalent": "Parentheses change the grouping of an expression",
          "showEquivalent": false
        },
        {
          "id": "java21-w02-l02-s01-clarity-25",
          "type": "code",
          "contentVersion": "1.0",
          "text": "System.out.println(2 + 3 * 4);\nSystem.out.println((2 + 3) * 4);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l02-s01-clarity-26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-27",
          "type": "code",
          "contentVersion": "1.0",
          "text": "14\n20",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w02-l02-s01-clarity-28",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In the first instruction, `3 * 4` gives 12, then 2 is added. In the second, the parentheses group 2 and 3 first, giving 5, then Java multiplies by 4.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-29",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "At the same arithmetic precedence, operations group from left to right: `20 / 5 * 2` means `(20 / 5) * 2`, giving 8. Java also evaluates operands from left to right. Evaluation order (which operand is read or calculated first) and grouping (which operators belong together) are related but different rules.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-30",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Check your understanding",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-clarity-31",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Work out `18 - 6 / 3 + 2`. Show which calculation you do first and how you reach the final answer.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s01-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Written checkpoint",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Checkpoint: predict 18 - 6 / 3 + 2 and explain the order.",
          "rubric": [
            "Compare your response with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-l02-s01-check",
          "contentVersion": "1.0",
          "type": "checkpoint",
          "title": "Check your understanding",
          "grading": "formative",
          "feedbackPerQuestion": true,
          "threshold": 1,
          "questions": [
            {
              "id": "check",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is 18 - 6 / 3 + 2?",
              "points": 1,
              "correctOptionId": "a",
              "options": [
                {
                  "id": "b",
                  "text": "6",
                  "feedback": "Review the example, then try again. Divide first: 18 - 2 + 2 is 18."
                },
                {
                  "id": "a",
                  "text": "18",
                  "feedback": "Divide first: 18 - 2 + 2 is 18."
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w02-i04",
        "java21-w02-l02-s01-check"
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w02-l02-s02",
      "contentVersion": "1.0",
      "title": "Updating and comparing values",
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Which expression means x is greater than 1 and less than 10?"
        }
      ],
      "blocks": [
        {
          "id": "java21-w02-l02-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Change a value using its old value",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose a student earns five more points. We want to add them to the points already stored.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int score = 10;\nscore = score + 5;",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l02-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java reads the old value 10, adds 5, then puts the new value 15 back into `score`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We can write the second instruction as `score += 5;`. This shorter form is called **compound assignment**. Java combines an operation with assignment. `-=`, `*=`, `/=` and `%=` work in a similar way.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For an `int`, `score += 5` does the same job as `score = score + 5`. For a narrower type such as `byte`, Java also converts the result back to that type. It can overflow, so do not assume the shorter form makes the operation safer.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Increase or decrease by one",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`++` increases a variable by one. This is called **incrementing**. `--` decreases it by one, called **decrementing**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "There are two ways to place these symbols. Putting them before the name is called **prefix**, and putting them after the name is called **postfix**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-10",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int x = 5;\nSystem.out.println(x++);\nSystem.out.println(x);\nSystem.out.println(++x);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l02-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-12",
          "type": "code",
          "contentVersion": "1.0",
          "text": "5\n6\n7",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w02-l02-s02-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first print instruction uses the old value 5, then the variable becomes 6. The next prints 6 without changing it. The final instruction increases the value to 7 before using it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In real programs, write changes on their own lines when that makes the code easier to read.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Ask questions about values",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sometimes we need an answer such as \"yes\" or \"no\", rather than a number. Java represents these answers as `true` and `false`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-17",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int age = 18;\nboolean adult = age >= 18;",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l02-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java checks whether 18 is greater than or equal to 18. The result is `true`. Symbols that compare values are called **comparison operators**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Operator | Question |\n| --- | --- |\n| `==` | Are the values equal? |\n| `!=` | Are the values different? |\n| `<` | Is the first smaller? |\n| `<=` | Is the first smaller or equal? |\n| `>` | Is the first larger? |\n| `>=` | Is the first larger or equal? |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Remember: `=` assigns a value. `==` checks equality.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-21",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Ask more than one question",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a program accepts an age only when it is at least 0 and at most 120. Both comparisons must be true.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-23",
          "type": "code",
          "contentVersion": "1.0",
          "text": "boolean valid = age >= 0 && age <= 120;",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l02-s02-clarity-24",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`&&` means AND: both sides must be true. `||` means OR: at least one side must be true. `!` means NOT: it changes true to false or false to true. These are **logical operators**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The following table shows every possible combination of two boolean values. A table like this is called a **truth table**. `^` means XOR (exclusive OR): exactly one side must be true.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| A | B | A AND B | A OR B | A XOR B |\n| --- | --- | --- | --- | --- |\n| false | false | false | false | false |\n| false | true | false | true | true |\n| true | false | false | true | true |\n| true | true | true | true | false |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-27",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Can Java skip a question?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-28",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "With AND, if the first answer is false, the whole result must be false. Java does not need to check the second answer. With OR, if the first answer is true, the whole result must be true. Skipping the second part when its result is not needed is called **short-circuit evaluation**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-29",
          "type": "code",
          "contentVersion": "1.0",
          "text": "boolean valid = divisor != 0 && 20 / divisor > 2;",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l02-s02-clarity-30",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If `divisor` is zero, the first check is false. Java skips the division, so it does not try to divide by zero.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-31",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Single `&` and `|` also work with booleans, but they evaluate both sides. `^` evaluates both as well. `!` only works on one boolean value.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-i05",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week02-lab",
          "evidence": true,
          "simulation": "i05",
          "title": "Boolean explorer",
          "instructions": "Toggle two truth values, choose an operator, predict and check. In the short-circuit mode display which operand was evaluated.",
          "goal": "Toggle two truth values, choose an operator, predict and check. In the short-circuit mode display which operand was evaluated.",
          "accessibilityText": "Use the labeled controls and read each result as text.",
          "actions": [
            "reset",
            "predict"
          ],
          "acceptanceTests": [
            "Predictions precede reveal. Reset restores the starting state."
          ],
          "completionCondition": "review"
        },
        {
          "id": "java21-w02-l02-s02-clarity-33",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try different combinations. Look not only at the final result, but also at whether Java had to evaluate the right side.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-34",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A mistake to avoid",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-35",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In mathematics you might write `1 < x < 10`. Java cannot read this as two numeric comparisons. The first comparison gives a boolean, which cannot then be compared numerically with 10. Write two separate comparisons joined by `&&` instead.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-36",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Check your understanding",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-clarity-37",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Explain the difference between `x++` and `++x`. Rewrite `1 < x < 10` as a valid Java expression using two comparisons.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s02-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Written checkpoint",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Checkpoint: explain the difference between x++ and ++x, and rewrite the chained comparison as two comparisons joined by &&.",
          "rubric": [
            "Compare your response with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-l02-s02-check",
          "contentVersion": "1.0",
          "type": "checkpoint",
          "title": "Check your understanding",
          "grading": "formative",
          "feedbackPerQuestion": true,
          "threshold": 1,
          "questions": [
            {
              "id": "check",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which expression means x is greater than 1 and less than 10?",
              "points": 1,
              "correctOptionId": "a",
              "options": [
                {
                  "id": "a",
                  "text": "1 < x && x < 10",
                  "feedback": "Use two comparisons joined by &&."
                },
                {
                  "id": "b",
                  "text": "1 < x < 10",
                  "feedback": "Review the example, then try again. Use two comparisons joined by &&."
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w02-i05",
        "java21-w02-l02-s02-check"
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w02-l02-s03",
      "contentVersion": "1.0",
      "title": "Bitwise operations and full precedence",
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "What are 6 & 3 and 6 ^ 3, in that order?"
        }
      ],
      "blocks": [
        {
          "id": "java21-w02-l02-s03-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Working with bits instead of whole numbers",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Earlier, you learned that a number can be written as a pattern of bits. Sometimes we want to change or compare those individual bits instead of adding or subtracting the whole numbers.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Operators that work on individual bits of whole-number values are called **bitwise operators**. They are useful when a program needs to work with small on/off settings or compact data.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start with 5 and 3. We will show their lowest four bits to make the example easier to read. Java uses 32 bits when these values are `int`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "5 = 0101\n3 = 0011",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w02-l02-s03-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "AND: keep the bits that are on in both numbers",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Compare the two patterns one column at a time. The `&` operator produces 1 only when both bits in that column are 1.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-8",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week02-clarity/bitwise.svg",
          "fallbackSrc": "/img/courses/java21/week02-clarity/bitwise.png",
          "alt": "Bitwise AND compares corresponding positions",
          "caption": "Bitwise AND compares corresponding positions",
          "equivalent": "Bitwise AND compares corresponding positions",
          "showEquivalent": false
        },
        {
          "id": "java21-w02-l02-s03-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The result is `0001`, which means 1. So `5 & 3` gives 1.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "OR and XOR",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The `|` operator (OR) gives 1 when at least one of the two bits is 1. `5 | 3` gives `0111`, or 7.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The `^` operator (XOR) gives 1 only when the two bits differ. `5 ^ 3` gives `0110`, or 6.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Complement: flip every bit",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The `~` operator changes every 0 to 1 and every 1 to 0. This is called the **bitwise complement**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Be careful: `~5` is not 10 in Java. Java flips all 32 bits of the `int`, not just the four that we displayed. Reading the new pattern as a signed 32-bit number gives -6.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Move the bits",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **shift** moves the bits of a number to the left or right.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`5 << 1` shifts left by one position. The lowest four bits change from `0101` to `1010`, so the result is 10. `5 >> 1` shifts right by one position and gives 2.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For a negative `int`, the `>>` operator copies the leftmost bit (the sign bit) into the newly opened positions. The `>>>` operator fills those positions with zeros instead. Both work on the full width of the value.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-20",
          "type": "code",
          "contentVersion": "1.0",
          "text": "System.out.println(-8 >> 1);\nSystem.out.println(-8 >>> 1);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l02-s03-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-22",
          "type": "code",
          "contentVersion": "1.0",
          "text": "-4\n2147483644",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w02-l02-s03-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The two answers differ because the operators fill the left positions differently. Left shifts discard bits that move beyond the fixed width. A left shift does not always give the same mathematical result as multiplication, because bits can be lost.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-24",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try the bitwise experiment",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use the four-bit view first. Choose two numbers between 0 and 15, then change the operator. Read each column before checking the result. Next, switch to the full 32-bit view and explore complement and shifts.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-i06",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week02-lab",
          "evidence": true,
          "simulation": "i06",
          "title": "Bitwise explorer",
          "instructions": "Set A and B between 0 and 15; inspect rows for &, | and ^. Complement and shifts use separate signed 32-bit mode with full-width output.",
          "goal": "Set A and B between 0 and 15; inspect rows for &, | and ^. Complement and shifts use separate signed 32-bit mode with full-width output.",
          "accessibilityText": "Use the labeled controls and read each result as text.",
          "actions": [
            "reset",
            "predict"
          ],
          "acceptanceTests": [
            "Predictions precede reveal. Reset restores the starting state."
          ],
          "completionCondition": "review"
        },
        {
          "id": "java21-w02-l02-s03-clarity-27",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A deeper rule about shift distances",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-28",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java does not use every bit in the number that tells it how far to shift. For an `int`, it uses only the lowest five bits of that number; for a `long`, it uses six. So `1 << 32` is the same as `1 << 0`, and the result is 1. This rule is called masking the shift distance.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-29",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Reference: which operators group first?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-30",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Keep this table for reference. You do not have to memorize it today. Read from the highest precedence to the lowest.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-31",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Group | Operators |\n| --- | --- |\n| Postfix | `++`, `--` |\n| Prefix and cast | `++`, `--`, `+`, `-`, `!`, `~`, casts |\n| Multiply and divide | `*`, `/`, `%` |\n| Add and subtract | `+`, `-` |\n| Shifts | `<<`, `>>`, `>>>` |\n| Relational comparisons | `<`, `<=`, `>`, `>=` |\n| Equality | `==`, `!=` |\n| Bitwise AND | `&` |\n| XOR | `^` |\n| Bitwise OR | `\\|` (vertical bar) |\n| Logical AND | `&&` |\n| Logical OR | `\\|\\|` (two vertical bars) |\n| Assignment | `=`, `+=`, `-=`, `*=`, `/=`, `%=` |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-32",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Assignment groups from right to left. Most other two-operand operators in this table group from left to right. Use parentheses when mixing bitwise operations and comparisons; they make your intention clear. The conditional operator comes next week.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-33",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Check your understanding",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-clarity-34",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Write 6 and 3 in binary using four bits. Calculate `6 & 3` and `6 ^ 3`. Explain what happens in each column.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l02-s03-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Written checkpoint",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Checkpoint: calculate 6 & 3 and 6 ^ 3.",
          "rubric": [
            "Compare your response with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-l02-s03-check",
          "contentVersion": "1.0",
          "type": "checkpoint",
          "title": "Check your understanding",
          "grading": "formative",
          "feedbackPerQuestion": true,
          "threshold": 1,
          "questions": [
            {
              "id": "check",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What are 6 & 3 and 6 ^ 3, in that order?",
              "points": 1,
              "correctOptionId": "a",
              "options": [
                {
                  "id": "b",
                  "text": "5 and 2",
                  "feedback": "Review the example, then try again. AND keeps shared set bits. XOR keeps differing bits."
                },
                {
                  "id": "a",
                  "text": "2 and 5",
                  "feedback": "AND keeps shared set bits. XOR keeps differing bits."
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w02-i06",
        "java21-w02-l02-s03-check"
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w02-l03-s01",
      "contentVersion": "1.0",
      "title": "Conversions and casting",
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "What does double result = 7 / 2 produce?"
        }
      ],
      "blocks": [
        {
          "id": "java21-w02-l03-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Can we move a value from one type to another?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a program has counted seven items. Later, you need to use that count in a calculation that includes decimal numbers. The value 7 is an `int`, but it can also be represented as the `double` value 7.0.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Changing a value from one type to another is called a **conversion**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int count = 7;\ndouble widened = count;\nSystem.out.println(widened);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l03-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output: `7.0`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java allows some conversions without asking us to write anything extra. A conversion of this kind between suitable numeric types, such as `int` to `long` or `int` to `double`, is called a **widening conversion**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The usual widening paths are:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- `byte` → `short` → `int` → `long` → `float` → `double`.\n- `char` → `int` → `long` → `float` → `double`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You may skip steps along these paths. But widening does not always keep every digit. `int` to `float`, and `long` to `float` or `double`, can lose precision. A `boolean` cannot be converted to a number in Java.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if the new type cannot keep all the information?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose a number is 9.8, but you want to store only its whole-number part. Java needs you to request this kind of conversion.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-12",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int whole = (int) 9.8;\nSystem.out.println(whole);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l03-s01-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output: `9`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A conversion to a type with a more restricted representation is called a **narrowing conversion**. Writing the destination type in parentheses, as in `(int)`, is called a **cast**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A cast to `int` removes the fractional part. It does not round to the nearest number. `(int) -9.8` gives -9, not -10.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For deeper study: a floating-point value too large or too small for `int` becomes the nearest `int` limit when cast. NaN becomes 0. Casting an integer to `byte` keeps only the lowest eight bits. For example, `(byte) 130` becomes -126.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A whole-number constant known when the program is compiled can be assigned directly to `byte`, `short` or `char` if it fits. An ordinary `int` variable needs an explicit cast for these conversions, even when its current value happens to fit.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-18",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int count = 7;\ndouble widened = count;\nint truncated = (int) -9.8;\nbyte wrapped = (byte) 130;\nSystem.out.println(widened);\nSystem.out.println(truncated);\nSystem.out.println(wrapped);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l03-s01-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-20",
          "type": "code",
          "contentVersion": "1.0",
          "text": "7.0\n-9\n-126",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w02-l03-s01-clarity-21",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Which type does Java use during arithmetic?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When Java calculates with `byte`, `short` or `char`, it usually converts those operands to `int` first. This automatic change for arithmetic is called **numeric promotion**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For the mixed numeric operations taught here, Java chooses `double` if either operand is `double`. Otherwise it chooses `float`, then `long`, and finally `int`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-24",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Now look closely at this code:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-25",
          "type": "code",
          "contentVersion": "1.0",
          "text": "double result = 7 / 2;",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l03-s01-clarity-26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Will the variable contain 3.5? Think about the type of each operand before you answer.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-i07",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week02-lab",
          "evidence": true,
          "simulation": "i07",
          "title": "Division and conversion",
          "instructions": "Compare 7/2, (double)7/2 and (double)(7/2); reveal operand types before the calculation.",
          "goal": "Compare 7/2, (double)7/2 and (double)(7/2); reveal operand types before the calculation.",
          "accessibilityText": "Use the labeled controls and read each result as text.",
          "actions": [
            "reset",
            "predict"
          ],
          "acceptanceTests": [
            "Predictions precede reveal. Reset restores the starting state."
          ],
          "completionCondition": "review"
        },
        {
          "id": "java21-w02-l03-s01-clarity-28",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week02-clarity/conversion.svg",
          "fallbackSrc": "/img/courses/java21/week02-clarity/conversion.png",
          "alt": "Conversion can happen before or after division",
          "caption": "Conversion can happen before or after division",
          "equivalent": "Conversion can happen before or after division",
          "showEquivalent": false
        },
        {
          "id": "java21-w02-l03-s01-clarity-29",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "After the experiment: the timing matters",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-30",
          "type": "code",
          "contentVersion": "1.0",
          "text": "System.out.println(7 / 2);\nSystem.out.println((double) 7 / 2);\nSystem.out.println((double) (7 / 2));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l03-s01-clarity-31",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-32",
          "type": "code",
          "contentVersion": "1.0",
          "text": "3\n3.5\n3.0",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w02-l03-s01-clarity-33",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In the first expression, both operands are `int`. Java divides and removes the fractional part. In the second expression, the cast changes 7 to 7.0 before division. Java uses floating-point division and keeps the fraction.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-34",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In the third, the parentheses make Java finish the integer division first. The cast changes 3 into 3.0. It cannot bring back the missing half.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-35",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For the original `double result = 7 / 2;`, the result is therefore 3.0. Java calculates the right-hand side before storing its result.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-36",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Check your understanding",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-clarity-37",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Explain why storing `7 / 2` in a `double` does not keep the fraction. Show how to change the calculation to produce 3.5.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s01-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Written checkpoint",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Checkpoint: explain why an int division stored in double does not preserve the fraction.",
          "rubric": [
            "Compare your response with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-l03-s01-check",
          "contentVersion": "1.0",
          "type": "checkpoint",
          "title": "Check your understanding",
          "grading": "formative",
          "feedbackPerQuestion": true,
          "threshold": 1,
          "questions": [
            {
              "id": "check",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does double result = 7 / 2 produce?",
              "points": 1,
              "correctOptionId": "a",
              "options": [
                {
                  "id": "a",
                  "text": "3.0",
                  "feedback": "Integer division happens before the widening assignment."
                },
                {
                  "id": "b",
                  "text": "3.5",
                  "feedback": "Review the example, then try again. Integer division happens before the widening assignment."
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w02-i07",
        "java21-w02-l03-s01-check"
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w02-l03-s02",
      "contentVersion": "1.0",
      "title": "Floating-point accuracy",
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Does displaying 0.30 change the stored value?"
        }
      ],
      "blocks": [
        {
          "id": "java21-w02-l03-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why do some calculations look strange?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You know that one third is 0.333... in our usual decimal system. No matter how many threes you write, a finite number of digits cannot represent the fraction exactly.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A similar problem happens in binary. Many familiar decimal fractions, including 0.1 and 0.2, need more binary digits than a `double` can hold. Java stores the closest values it can represent.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s02-clarity-4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "System.out.println(0.1 + 0.2);\nSystem.out.println(0.1 + 0.2 == 0.3);\nSystem.out.printf(\"%.2f%n\", 0.1 + 0.2);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l03-s02-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output on a system that uses a decimal dot:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s02-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "0.30000000000000004\nfalse\n0.30",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w02-l03-s02-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first line displays the calculated value. The second compares that result with the stored representation of 0.3; the two are not exactly equal. The third uses `printf`, a printing method that lets us choose how the output looks. `%.2f` asks for two digits after the decimal point, and `%n` starts a new line.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s02-clarity-8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Predict before you explain",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Does seeing `0.30` on the screen prove that the stored number is exactly three tenths?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-precision-prediction",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Precision prediction",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Does seeing 0.30 on the screen prove that the stored number is exactly three tenths?",
          "rubric": [
            "Compare your response with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-l03-s02-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How can we compare approximate answers?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s02-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Instead of asking whether two calculated decimal values are exactly equal, we can ask whether the difference between them is small enough for our task.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s02-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **tolerance** is the largest difference we agree to allow (here we use a strict less-than test).",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s02-clarity-14",
          "type": "code",
          "contentVersion": "1.0",
          "text": "boolean close = Math.abs(a - b) < 1e-9;",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l03-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`Math.abs` gets the distance from zero, ignoring the sign. `1e-9` is a short way of writing 0.000000001. This example assumes that `a` and `b` are suitable small finite values. A tolerance must make sense for the scale of the numbers and task; the same fixed tolerance is not suitable for every comparison or for infinity and NaN.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s02-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For money calculations that need exact decimal rules, a program can use whole-number minor units (such as cents) where suitable, or Java's `BigDecimal` type with explicit rounding rules. That is an optional later topic. This week's calculator examples use approximate decimal arithmetic for learning, not real financial transactions.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s02-clarity-17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Check your understanding",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Explain the difference between rounding the text shown on the screen and changing the number stored in the program. Refer to the example using `%.2f`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l03-s02-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Written checkpoint",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Predict: does 0.30 on screen prove the stored number is exactly three tenths? Explain why not. Checkpoint: distinguish display rounding from changing a stored value.",
          "rubric": [
            "Compare your response with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-l03-s02-check",
          "contentVersion": "1.0",
          "type": "checkpoint",
          "title": "Check your understanding",
          "grading": "formative",
          "feedbackPerQuestion": true,
          "threshold": 1,
          "questions": [
            {
              "id": "check",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Does displaying 0.30 change the stored value?",
              "points": 1,
              "correctOptionId": "a",
              "options": [
                {
                  "id": "b",
                  "text": "Yes, formatting rounds the stored value.",
                  "feedback": "Review the example, then try again. The number remains a binary floating-point approximation."
                },
                {
                  "id": "a",
                  "text": "No, formatting changes only the display.",
                  "feedback": "The number remains a binary floating-point approximation."
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w02-l03-s02-check"
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w02-l04-s01",
      "contentVersion": "1.0",
      "title": "Text and keyboard input",
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "What does nextLine read after nextInt leaves the cursor at the newline?"
        }
      ],
      "blocks": [
        {
          "id": "java21-w02-l04-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How does a program remember a name?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A person's name is not a whole number or a yes/no answer. Java provides a type called `String` to hold text.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "String name = \"Lerato\";\nSystem.out.println(name);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l04-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output: `Lerato`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use double quotation marks for String text. A `String` is an object representing text, not a primitive type. Its text cannot be changed inside the existing object. This property is called **immutability**. We can still assign a different String to the variable `name`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Join pieces of text",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "String name = \"Lerato\";\nint points = 4;\nSystem.out.println(name + \": \" + points);\nSystem.out.println(\"Total: \" + 2 + 3);\nSystem.out.println(\"Total: \" + (2 + 3));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l04-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Lerato: 4\nTotal: 23\nTotal: 5",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w02-l04-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Joining pieces of text is called **concatenation**. Java uses `+` for this when at least one of the operands is a String. In the second print instruction, Java joins the text with 2 and then with 3. In the third instruction, the parentheses group 2 + 3 before the number is joined to the text.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "To check whether the text inside a String matches another String, use `name.equals(\"Lerato\")`. Do not use `==` for this job: for String references, `==` checks whether the two references identify the same object. Week 04 explains this further.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Let a person enter information",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "So far, we have chosen the values in our code. What if every person who runs the program has a different name or age?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Information that enters a program is called **input**. Java comes with reusable code called a **library**. One tool in the library is `Scanner`, which helps us read input.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Before using Scanner, we write an `import` instruction. It lets us use the short name `Scanner` instead of writing its full name every time.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-16",
          "type": "code",
          "contentVersion": "1.0",
          "text": "import java.util.Scanner;",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l04-s01-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Inside `main`, we can create a Scanner using `new Scanner(System.in)`. `System.in` is the program's standard input, which normally receives what the user types on the keyboard.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **method** is a named operation we can call. Here are three Scanner methods you will use:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Method | What it reads |\n| --- | --- |\n| `nextInt()` | The next whole number |\n| `nextDouble()` | The next number as a double |\n| `nextLine()` | The rest of the current line |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first two methods read a **token**, a piece of input separated by spaces, tabs or line breaks by default. `nextLine()` works differently: it reads the rest of the line and moves past its ending.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-21",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build a complete input program",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A locale is a set of language and regional conventions, including how numbers are written. We use `Locale.US` in these examples to keep decimal-dot input and output consistent on different computers.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Save the following in `InputDemo.java`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-24",
          "type": "code",
          "contentVersion": "1.0",
          "text": "import java.util.Scanner;\nimport java.util.Locale;\npublic class InputDemo {\n    public static void main(String[] args) {\n        Scanner input = new Scanner(System.in).useLocale(Locale.US);\n        System.out.print(\"Age: \");\n        int age = input.nextInt();\n        input.nextLine();\n        System.out.print(\"Name: \");\n        String name = input.nextLine();\n        System.out.println(name + \" is \" + age);\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l04-s01-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "First, the program creates the Scanner and chooses its number format. Then it asks for an age and reads a whole number. The next `nextLine()` finishes reading the age line. After that, the program asks for a name, reads it and prints the message.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example session (the numbers and name are typed by the learner):",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-27",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Age: 18\nName: Lerato\nLerato is 18",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w02-l04-s01-clarity-28",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why is there an extra nextLine()?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-29",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine the typed input as a line of characters waiting to be read. After typing 18 and pressing Enter, there is a line ending after the number. `nextInt()` reads the number but leaves that line ending waiting. The next `nextLine()` reads the remainder of the current line, which can be empty.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-30",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week02-clarity/scanner.svg",
          "fallbackSrc": "/img/courses/java21/week02-clarity/scanner.png",
          "alt": "The Scanner cursor moves past the number, then the line ending, then the name",
          "caption": "The Scanner cursor moves past the number, then the line ending, then the name",
          "equivalent": "The Scanner cursor moves past the number, then the line ending, then the name",
          "showEquivalent": false
        },
        {
          "id": "java21-w02-l04-s01-clarity-31",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use the experiment to watch where Scanner stops. Try it with the extra `nextLine()` and without it. Notice which text remains unread in each case.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-i08",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week02-lab",
          "evidence": true,
          "simulation": "i08",
          "title": "Scanner cursor",
          "instructions": "Step through the fixed input \"18\\nLerato\\n\" with and without the extra nextLine.",
          "goal": "Step through the fixed input \"18\\nLerato\\n\" with and without the extra nextLine.",
          "accessibilityText": "Use the labeled controls and read each result as text.",
          "actions": [
            "reset",
            "predict"
          ],
          "acceptanceTests": [
            "Predictions precede reveal. Reset restores the starting state."
          ],
          "completionCondition": "review"
        },
        {
          "id": "java21-w02-l04-s01-clarity-33",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If the extra call is removed, the name can become an empty String even though the person typed a name. The input has not been deleted. The name is still waiting on the next line.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-34",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For now, enter valid numbers. If `nextInt()` cannot read a token as an int, it can report `InputMismatchException`. Week 03 teaches input validation, and Week 09 teaches exception handling. Closing a Scanner that reads `System.in` also closes standard input. These short standalone examples leave it open to avoid closing shared input.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-35",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Check your understanding",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-clarity-36",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Explain why `nextLine()` can return an empty name directly after `nextInt()`. What does the extra call to `nextLine()` do?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s01-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Written checkpoint",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Checkpoint: explain why nextInt followed by nextLine can yield an empty name.",
          "rubric": [
            "Compare your response with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-l04-s01-check",
          "contentVersion": "1.0",
          "type": "checkpoint",
          "title": "Check your understanding",
          "grading": "formative",
          "feedbackPerQuestion": true,
          "threshold": 1,
          "questions": [
            {
              "id": "check",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does nextLine read after nextInt leaves the cursor at the newline?",
              "points": 1,
              "correctOptionId": "a",
              "options": [
                {
                  "id": "a",
                  "text": "An empty remainder before the newline.",
                  "feedback": "nextLine consumes the remainder of the current line and its newline."
                },
                {
                  "id": "b",
                  "text": "The next complete line automatically.",
                  "feedback": "Review the example, then try again. nextLine consumes the remainder of the current line and its newline."
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w02-i08",
        "java21-w02-l04-s01-check"
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w02-l04-s02",
      "contentVersion": "1.0",
      "title": "Math, wrappers and formatted output",
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Which method converts the text \"120\" to an int?"
        }
      ],
      "blocks": [
        {
          "id": "java21-w02-l04-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Let Java help with common calculations",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose you need the square root of 81 or the larger of two numbers. Java already provides tools for these jobs in a class called `Math`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **class** is a named definition that can group data and operations. A **static method** belongs to the class and can be called using the class name. You do not need to create a separate Math object. An individual object created from a class is called an instance. We will study classes and static members in Week 06.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Example | Meaning | Result |\n| --- | --- | --- |\n| `Math.abs(-7)` | Distance from zero | 7 |\n| `Math.max(4, 9)` | Larger value | 9 |\n| `Math.min(4, 9)` | Smaller value | 4 |\n| `Math.sqrt(81)` | Square root | 9.0 |\n| `Math.pow(2, 3)` | 2 multiplied by itself three times | 8.0 |\n| `Math.round(2.6)` | Round to nearest whole number | 3L |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`Math.PI` is Java's approximation of pi. `Math.round` returns a `long` when its argument is a `double`. `Math.sqrt` of a negative number returns NaN. `Math.abs(Integer.MIN_VALUE)` stays negative: the corresponding positive value is too large for an `int`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if a tool expects an object instead of a primitive value?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A primitive `int` is a whole-number value. Some Java tools need objects rather than primitive values. Java provides a class that represents each primitive as an object. These are called **wrapper classes**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Primitive | Wrapper |\n| --- | --- |\n| `byte` | `Byte` |\n| `short` | `Short` |\n| `int` | `Integer` |\n| `long` | `Long` |\n| `float` | `Float` |\n| `double` | `Double` |\n| `char` | `Character` |\n| `boolean` | `Boolean` |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When Java automatically wraps a primitive value in its wrapper, we call it **autoboxing**. Automatically getting the primitive value back is called **unboxing**. These conversions will become especially useful in Week 05 when you learn ArrayList.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Turn numeric text into a number",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The text `\"120\"` and the number 120 are different kinds of information. Converting text into a value is called **parsing**. Java provides methods such as `Integer.parseInt` and `Double.parseDouble` for this.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-12",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Integer boxed = 42;\nint ordinary = boxed;\nint parsed = Integer.parseInt(\"120\");\ndouble decimal = Double.parseDouble(\"3.5\");\nSystem.out.println(ordinary + parsed);\nSystem.out.println(decimal);\nSystem.out.println(Math.pow(2, 3));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l04-s02-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-14",
          "type": "code",
          "contentVersion": "1.0",
          "text": "162\n3.5\n8.0",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w02-l04-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first line wraps 42. The second gets its primitive int value back. The next two turn numeric text into numbers. Java then adds 42 and 120, displays the decimal, and calculates 2 to the power of 3.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`Integer` and `Double` belong to `java.lang`, a library package that Java makes available automatically.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Mistakes to avoid",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`Integer.parseInt(\"abc\")` cannot produce an integer, so Java reports `NumberFormatException`. An `Integer` reference may contain `null`; trying to unbox that reference reports `NullPointerException`. You will learn about exceptions in Week 09.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Do not rely on `==` for checking wrapper values. It can compare object references rather than the numbers you meant to compare. Use `equals` for non-null wrappers of the same type, or safely unbox them before comparing.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-20",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Make the output easy to read",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A calculation may be correct but look untidy. We can tell Java exactly how to present the numbers to the reader.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-22",
          "type": "code",
          "contentVersion": "1.0",
          "text": "System.out.printf(java.util.Locale.US,\n    \"Quantity: %d, price: %.2f%n\", 3, 12.5);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-l04-s02-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-24",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Quantity: 3, price: 12.50",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w02-l04-s02-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The quoted text is a **format string**, a pattern that tells Java how to display the values that follow it. `%d` is a place for a whole-number value, `%.2f` is a place for a floating-point value with two decimal places, `%s` is a place for text, and `%n` ends the line.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java fills the places in order using the supplied values. If you supply the wrong kind of value for a placeholder, Java may report a formatting error while running the program.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-27",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Check your understanding",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-clarity-28",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Which methods turn `\"120\"` into an integer and calculate a square root? How would you display a decimal with two places? Why does trying to parse `\"abc\"` as an integer fail?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-l04-s02-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Written checkpoint",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Checkpoint: choose a method to parse \"120\", calculate a square root and display a decimal to two places. Explain why parsing \"abc\" fails.",
          "rubric": [
            "Compare your response with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-l04-s02-check",
          "contentVersion": "1.0",
          "type": "checkpoint",
          "title": "Check your understanding",
          "grading": "formative",
          "feedbackPerQuestion": true,
          "threshold": 1,
          "questions": [
            {
              "id": "check",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which method converts the text \"120\" to an int?",
              "points": 1,
              "correctOptionId": "a",
              "options": [
                {
                  "id": "b",
                  "text": "Math.sqrt(120)",
                  "feedback": "Review the example, then try again. parseInt converts valid whole-number text."
                },
                {
                  "id": "a",
                  "text": "Integer.parseInt(\"120\")",
                  "feedback": "parseInt converts valid whole-number text."
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w02-l04-s02-check"
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w02-lab",
      "contentVersion": "1.0",
      "title": "Unit converter and tip calculator",
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Unit converter and tip calculator"
        }
      ],
      "blocks": [
        {
          "id": "java21-w02-lab-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You have learned how to store numbers, read input and calculate with them. Now use those skills to write two complete programs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use Java 21 on your computer or the platform's approved real Java runner. A simulation is useful for learning, but it is not evidence that your own program runs. Save each program in a file with the same name as its public class.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Task A — Convert kilometers to miles (45 minutes)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a road sign tells you the distance in kilometers, but a map uses miles. Your program will convert between them.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "One mile is 1.609344 kilometers. To find the number of miles, divide the number of kilometers by 1.609344.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Predict before you code",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "What will the answer be for 0 kilometers and for 1.609344 kilometers?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-a-prediction",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Predict the lab output",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Before running the converter, predict the miles for 0 km and 1.609344 km, in that order. Enter two numbers separated by a comma or a new line.",
          "rubric": [
            "Compare your response with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-lab-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build the program",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "1. Create a Java class named `UnitConverter`.\n2. Create a Scanner, using `Locale.US` as in Lesson 4.\n3. Create a `final double` variable holding the conversion factor 1.609344.\n4. Ask the user for a nonnegative distance in kilometers. Read it as a `double`.\n5. Divide the distance by the conversion factor and store the answer.\n6. Display the answer to two decimal places using formatted output.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Assume the user enters a valid nonnegative finite number. You will learn to check input next week.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Test your work",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Input (km) | Expected output (miles) |\n| --- | --- |\n| 0 | 0.00 |\n| 1.609344 | 1.00 |\n| 10 | 6.21 |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Write down the actual result for each test. Explain why `double` is a useful type for distances.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-a",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Lab task A",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Task A — Convert kilometers to miles (45 min). Ask for a nonnegative distance in kilometers. Use the constant 1.609344 kilometers per mile. Divide kilometers by this constant; display the result to two decimal places. Before running, predict the result for 0 and 1.609344. Use Scanner and Locale.US as in L04. Create a final double for the conversion factor; declare a double for input; calculate and print. Test 0 → 0.00, 1.609344 → 1.00 and 10 → 6.21. Record actual output and explain why double is appropriate. Assume valid nonnegative finite input; robust validation arrives next week.",
          "rubric": [
            "Compare your submission with the review criteria after submission."
          ],
          "evidence": true,
          "language": "Java 21",
          "filename": "UnitConverter.java",
          "starter": "",
          "runInstructions": "Compile and run your source locally in Java 21. Record the actual results.",
          "showPrompt": false
        },
        {
          "id": "java21-w02-lab-clarity-16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Task B — Tip calculator (55 minutes)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This is an arithmetic exercise using fictional amounts. Suppose a bill is 200 maloti and you want to calculate an additional 15 percent. A percent means a number out of 100.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "First calculate the additional amount: `bill * percentage / 100.0`. Then add that amount to the original bill.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build the program",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "1. Create a class named `TipCalculator`.\n2. Ask for a nonnegative bill and a nonnegative percentage. Read both as `double` values.\n3. Calculate the tip and store it in a variable.\n4. Calculate the total and store it in another variable.\n5. Print both answers with two decimal places.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use valid finite inputs of ordinary size. Do not write input-validation code yet.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Bill | Percentage | Expected tip | Expected total |\n| --- | --- | --- | --- |\n| 200 | 15 | 30.00 | 230.00 |\n| 99.99 | 10 | 10.00 | 109.99 |\n| 0 | 0 | 0.00 | 0.00 |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Why would `15 / 100` give zero when both values are integers? Explain why we used `100.0`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-b",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Lab task B",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Task B — Tip calculator (55 min). Ask for a nonnegative bill in maloti and a nonnegative tip percentage such as 15. Calculate tip = bill * percentage / 100.0 and total = bill + tip. Format both to two decimal places. Test bill 200, percentage 15 → tip 30.00, total 230.00; 99.99 and 10 → 10.00 and 109.99; 0 and 0 → 0.00 and 0.00. This is an arithmetic exercise, not a recommendation about tipping. Explain why 15/100 would be zero if both operands were ints. Use valid finite inputs of ordinary size.",
          "rubric": [
            "Compare your submission with the review criteria after submission."
          ],
          "evidence": true,
          "language": "Java 21",
          "filename": "TipCalculator.java",
          "starter": "",
          "runInstructions": "Compile and run your source locally in Java 21. Record the actual results.",
          "showPrompt": false
        },
        {
          "id": "java21-w02-lab-clarity-25",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Review your two programs (20 minutes)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submit both source files and a table containing your predictions and actual output. If a result differs from your prediction, explain what you learned. Do not change your recorded prediction after running the program.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-clarity-27",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Each task is worth 8 points: correct input and types (2), calculation (3), output (1) and tests (2). Your explanations are worth another 4 points, for a total of 20. Model programs are provided after submission, subject to the course's assessment rules.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-lab-evidence",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Submit lab evidence",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Record predicted and observed output for both programs and explain any discrepancy.",
          "rubric": [
            "Compare your submission with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w02-lab-a",
        "java21-w02-lab-b",
        "java21-w02-lab-evidence"
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w02-practice",
      "contentVersion": "1.0",
      "title": "Nine problems",
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Nine problems"
        }
      ],
      "blocks": [
        {
          "id": "java21-w02-practice-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try each problem before checking the answer. For coding questions, run your program after making a prediction. If you make a mistake, use the feedback to learn what happened.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-practice-clarity-2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P01 — Choose types (easy)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-practice-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Declare an `int` for 12 items, a `double` for a price of 4.50, a `boolean` for availability and a `final int` for 60 minutes per hour. Explain why you chose each type.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-p01",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P01",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "P01 (easy): declare an int for 12 items, a double for a price of 4.50, a boolean for availability and a final int for 60 minutes per hour. Explain the type choices.",
          "rubric": [
            "Compare your submission with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-practice-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P02 — Copy a value (easy)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-practice-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int a = 7;\nint b = a;\na = 9;\nSystem.out.println(b);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-practice-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "What will Java print? Explain why.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-p02",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P02",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "P02 (easy): trace int a=7; int b=a; a=9; print b. Explain why.",
          "rubric": [
            "Compare your submission with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-practice-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P03 — Read a binary number (easy)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-practice-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Convert `01100101` to a decimal number. Show the place values you used. Can 200 fit in a signed `byte`? Explain your answer.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-p03",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P03",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "P03 (easy): convert binary 01100101 to decimal; explain whether 200 fits a signed byte.",
          "rubric": [
            "Compare your submission with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-practice-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P04 — Calculate before running (medium)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-practice-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Predict the result of each expression: `17 / 4`, `17 % 4`, `2 + 3 * 4`, `(2 + 3) * 4`, and `(double) 17 / 4`. Then write a program to check the results.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-p04",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P04",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "P04 (medium): predict 17/4, 17%4, 2+3*4, (2+3)*4, and (double)17/4. Write a program to check.",
          "rubric": [
            "Compare your submission with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-practice-clarity-15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P05 — Follow the changing value (medium)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-practice-clarity-16",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int n = 4;\nSystem.out.println(n++);\nSystem.out.println(++n);\nSystem.out.println(n);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-practice-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Write the output and the value stored in `n` after each instruction.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-p05",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P05",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "P05 (medium): trace int n=4; print n++; print ++n; print n. Give values after each instruction.",
          "rubric": [
            "Compare your submission with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-practice-clarity-19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P06 — Check a valid mark (medium)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-practice-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Write a boolean expression that checks whether an `int` called `mark` is from 0 to 100, including both 0 and 100. Explain the results for -1, 0, 100 and 101.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-p06",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P06",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "P06 (medium): write a boolean expression checking whether an int mark is between 0 and 100 inclusive. Explain what happens for -1, 0, 100 and 101.",
          "rubric": [
            "Compare your submission with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-practice-clarity-22",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P07 — Compare the bits (medium)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-practice-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Calculate `12 & 10`, `12 | 10`, `12 ^ 10` and `12 >> 1`. For the first three, show the four lowest bits of each operand and the result.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-p07",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P07",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "P07 (medium): compute 12 & 10, 12 | 10, 12 ^ 10 and 12 >> 1; show the low four-bit patterns for the first three.",
          "rubric": [
            "Compare your submission with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-practice-clarity-25",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P08 — Fix a calculation that overflows (hard)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-practice-clarity-26",
          "type": "code",
          "contentVersion": "1.0",
          "text": "long total = 2_000_000_000 * 2;",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w02-practice-clarity-27",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Predict the stored value. Repair the calculation, and explain why converting the result to `long` after the multiplication would not fix it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-p08",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P08",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "P08 (hard): predict `long total = 2_000_000_000 * 2;` and repair the calculation. Explain why casting the already calculated result does not help.",
          "rubric": [
            "Compare your submission with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-practice-clarity-29",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "P09 — Read and calculate student scores (hard)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-practice-clarity-30",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Write a program that reads a fictional student's full name (it may contain spaces) and two decimal scores. Calculate the average and display it to two decimal places. Test with Ada Mokoena, 72.5 and 87.5. Explain which Scanner methods you used and why.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-p09",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "P09",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "P09 (hard): write a program reading a person's fictional name (possibly containing spaces) and two decimal scores, then printing their average to two places. Test Ada Mokoena, 72.5 and 87.5. Explain the Scanner methods you chose.",
          "rubric": [
            "Compare your submission with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [],
      "countsTowardMastery": false,
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w02-quiz",
      "contentVersion": "1.0",
      "title": "Ten questions",
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Ten questions"
        }
      ],
      "blocks": [
        {
          "id": "java21-w02-quiz-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose one answer for each question. Submit the whole quiz to see your score, correct answers and explanations.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-quiz-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Mastery: 8/10; review incorrect concepts and retry. Formal course grades use the syllabus weights. No time penalty for practice retries.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-weekly-quiz",
          "contentVersion": "1.0",
          "type": "checkpoint",
          "title": "Week 2 quiz",
          "grading": "server",
          "threshold": 0.8,
          "questions": [
            {
              "id": "q01",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which instruction creates an int variable and gives it a starting value?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "int count = 5;"
                },
                {
                  "id": "b",
                  "text": "count = 5;"
                },
                {
                  "id": "c",
                  "text": "final count;"
                }
              ]
            },
            {
              "id": "q02",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is the largest signed byte value?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "255"
                },
                {
                  "id": "b",
                  "text": "127"
                },
                {
                  "id": "c",
                  "text": "128"
                }
              ]
            },
            {
              "id": "q03",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What type does Java choose in var x = 2.5;?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "int"
                },
                {
                  "id": "b",
                  "text": "float"
                },
                {
                  "id": "c",
                  "text": "double"
                }
              ]
            },
            {
              "id": "q04",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is the result of 17 / 4 when both numbers are int values?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "4"
                },
                {
                  "id": "b",
                  "text": "4.25"
                },
                {
                  "id": "c",
                  "text": "5"
                }
              ]
            },
            {
              "id": "q05",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is printed by int x=5; System.out.println(x++);?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "6"
                },
                {
                  "id": "b",
                  "text": "5"
                },
                {
                  "id": "c",
                  "text": "4"
                }
              ]
            },
            {
              "id": "q06",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which expression checks whether n is from 1 to 10, including 1 and 10?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "1 < n < 10"
                },
                {
                  "id": "b",
                  "text": "n >= 1 || n <= 10"
                },
                {
                  "id": "c",
                  "text": "n >= 1 && n <= 10"
                }
              ]
            },
            {
              "id": "q07",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is 5 & 3?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "1"
                },
                {
                  "id": "b",
                  "text": "7"
                },
                {
                  "id": "c",
                  "text": "6"
                }
              ]
            },
            {
              "id": "q08",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is (int) -9.8?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "-10"
                },
                {
                  "id": "b",
                  "text": "-9"
                },
                {
                  "id": "c",
                  "text": "9"
                }
              ]
            },
            {
              "id": "q09",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Why can nextLine() return empty text just after nextInt()?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "Scanner cannot read text"
                },
                {
                  "id": "b",
                  "text": "Java deletes the next name"
                },
                {
                  "id": "c",
                  "text": "The remainder of the current line may be empty"
                }
              ]
            },
            {
              "id": "q10",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is Integer.parseInt(\"42\")?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "The int 42"
                },
                {
                  "id": "b",
                  "text": "The String \"42\""
                },
                {
                  "id": "c",
                  "text": "A boolean"
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w02-weekly-quiz"
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w02-assignment",
      "contentVersion": "1.0",
      "title": "Compound interest calculator",
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Compound interest calculator"
        }
      ],
      "blocks": [
        {
          "id": "java21-w02-assignment-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Time: about 90 minutes.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Understand the problem first",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a fictional savings account begins with 1000 maloti. For this exercise, suppose it earns 5 percent in one year. That means 50 is added to the starting amount. At the end of the first year the balance is 1050.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In the second year, the 5 percent is calculated using 1050, not the original 1000. That gives 52.50 of additional interest. The balance becomes 1102.50.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When interest is added to a balance and can itself earn interest in later periods, this is called **compounding**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Understand the formula",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We give the values short mathematical names:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- P (principal): the amount you start with.\n- r (annual rate): the annual percentage written as a decimal, such as 0.05 for 5 percent.\n- n: the number of times interest is added each year.\n- t: the number of years.\n- A: the projected final balance.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The formula is `A = P × (1 + r/n)^(n×t)`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The `^` here means \"raised to the power of\" in mathematics. It is NOT the Java power operator. In Java, use `Math.pow` (because `^` in Java means XOR).",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "First divide the percentage by 100 to get the decimal rate. Next divide the annual rate by the number of periods per year. Add 1 to get the growth factor. Multiply periods per year by years to get the exponent, the number that tells us the power to use. Finally multiply the principal by the power of the growth factor.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "To find the interest alone, subtract the starting amount from the projected balance.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Your task",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create a standalone program named `CompoundInterest`. Ask for the starting amount, annual percentage, number of compounding periods per year and number of years. Use `int` for periods per year, and `double` for the other inputs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use named variables to calculate these steps:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "1. `rate = percent / 100.0`\n2. `base = 1 + rate / n`\n3. `exponent = n * years`\n4. `amount = principal * Math.pow(base, exponent)`\n5. `interest = amount - principal`",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Print the starting amount, projected balance and interest earned. Format each monetary amount to two decimal places. Your program must read its own input, not contain fixed test values.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Assume the rate does not change, there are no extra deposits or fees, and all inputs are valid. Principal, rate and years must be nonnegative finite values; n must be a positive whole number. Choose ordinary values that produce finite results. You do not need loops, conditions or exception handling yet.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This is a classroom mathematics program, not a tool for real financial decisions or banking transactions.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-20",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Test the calculator",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Principal | Rate (%) | Periods/year | Years | Balance | Interest |\n| --- | --- | --- | --- | --- | --- |\n| 1000 | 5 | 1 | 2 | 1102.50 | 102.50 |\n| 1000 | 0 | 12 | 3 | 1000.00 | 0.00 |\n| 1000 | 12 | 12 | 1 | 1126.83 | 126.83 |\n| 0 | 5 | 1 | 2 | 0.00 | 0.00 |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Show your calculations for the first row by hand. Then run all four tests in Java and record the real output.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-23",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Submit your work",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-24",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submit `CompoundInterest.java`, actual run evidence and a short README (a text file describing your program). Explain the inputs your program expects, the formula and the tests you performed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Marking criterion | Points |\n| --- | --- |\n| Input and type choices | 4 |\n| Correct formula and units | 6 |\n| Formatted output | 3 |\n| Four test cases | 4 |\n| Clear names and explanation | 3 |\n| Total | 20 |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-assignment-evidence",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Submit the assignment",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Include actual run evidence for all four tests and the README explanation of assumptions, formula and tests.",
          "rubric": [
            "Compare your submission with the review criteria after submission."
          ],
          "evidence": true,
          "language": "Java 21",
          "filename": "CompoundInterest.java",
          "starter": "",
          "runInstructions": "Compile and run your source locally in Java 21. Record the actual results.",
          "showPrompt": false
        }
      ],
      "requiredActivityIds": [
        "java21-w02-assignment-evidence"
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w02-review",
      "contentVersion": "1.0",
      "title": "What you should be able to explain",
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "What you should be able to explain"
        }
      ],
      "blocks": [
        {
          "id": "java21-w02-review-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try explaining these ideas without looking back at the lessons. If you cannot explain one, review the matching section and try again.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-review-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- Variables let a program remember values of particular types. A declaration introduces a variable, initialization gives it a starting value, and assignment gives it a value. A `final` variable cannot be assigned again.\n- Java has eight primitive types. Reference types hold references to objects. Whole numbers have fixed ranges; floating-point numbers approximate many fractions.\n- Operators tell Java what calculation or comparison to do. Precedence and parentheses tell Java how to group the operations.\n- Integer division removes the fractional part. A conversion after division cannot recover it. Widening can lose precision, and narrowing can discard information.\n- Scanner reads input one token or line at a time. String represents text that cannot be changed in place. Math provides useful calculations. Wrapper classes represent primitive values as objects.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-review-clarity-3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Teach it back",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-review-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Explain to another person why `double answer = 5 / 2;` produces 2.0, why a `byte` cannot hold 200, and why formatting `0.1 + 0.2` to two decimal places does not change the stored value.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-teach-back",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Teach-back",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Teach-back: explain to a friend why `double answer = 5 / 2;` produces 2.0, why a byte cannot hold 200, and why formatting 0.1+0.2 to two places does not change its stored value.",
          "rubric": [
            "Compare your response with the review criteria after submission."
          ],
          "evidence": true,
          "showPrompt": false
        },
        {
          "id": "java21-w02-review-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "One final programming challenge",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-review-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Write a new program that asks for a length and a width. Print the area, the perimeter and whether the area is greater than 100. You can work out the last answer as a boolean without using a decision statement.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-review-program",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Review program",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "prompt": "Write a new program that asks for a length and width and prints area, perimeter and whether the area exceeds 100. You can compute a boolean without using a decision statement.",
          "rubric": [
            "Compare your response with the review criteria after submission."
          ],
          "evidence": true,
          "language": "Java 21",
          "filename": "RectangleReview.java",
          "starter": "",
          "runInstructions": "Compile and run this program locally in Java 21. Record your observed output.",
          "showPrompt": false
        },
        {
          "id": "java21-w02-review-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "To complete Week 02, finish the checkpoints and lab evidence, reach at least 8 out of 10 on the quiz, and submit the assignment (or an approved equivalent). The original course grading policy remains unchanged. Review freely and retry when needed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w02-review-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Next week, we will learn how to use boolean answers to decide which instructions Java runs.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [],
      "countsTowardMastery": false,
      "presentation": "guided-reading"
    }
  ],
  "groups": [
    {
      "id": "java21-w02-group-intro",
      "title": "Week introduction",
      "screenIds": [
        "java21-w02-intro"
      ]
    },
    {
      "id": "java21-w02-group-values",
      "title": "Values and types",
      "screenIds": [
        "java21-w02-l01-s01",
        "java21-w02-l01-s02",
        "java21-w02-l01-s03"
      ]
    },
    {
      "id": "java21-w02-group-operators",
      "title": "Expressions and operators",
      "screenIds": [
        "java21-w02-l02-s01",
        "java21-w02-l02-s02",
        "java21-w02-l02-s03"
      ]
    },
    {
      "id": "java21-w02-group-conversions",
      "title": "Conversions and accuracy",
      "screenIds": [
        "java21-w02-l03-s01",
        "java21-w02-l03-s02"
      ]
    },
    {
      "id": "java21-w02-group-input",
      "title": "Text, input and useful tools",
      "screenIds": [
        "java21-w02-l04-s01",
        "java21-w02-l04-s02"
      ]
    },
    {
      "id": "java21-w02-group-activities",
      "title": "Practice and review",
      "screenIds": [
        "java21-w02-lab",
        "java21-w02-practice",
        "java21-w02-quiz",
        "java21-w02-assignment",
        "java21-w02-review"
      ]
    }
  ]
};
