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
          "id": "java21-w02-intro-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Welcome back. Last week you learned to turn source code into a running Java program. This week you will learn how programs remember information, calculate results and accept information from people. Imagine a shop receipt: the program must remember a price, a quantity and a total. Each requires a value, a way to represent it and instructions for calculating with it."
        },
        {
          "id": "java21-w02-intro-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Prerequisites: compile and run a Java 21 class with a main method, print output and read basic compiler errors. Use your Week 1 setup. Every fragment in this chapter belongs inside main unless a complete class is shown. The examples directory contains complete runnable versions. A fragment is not a complete Java file."
        },
        {
          "id": "java21-w02-intro-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Learning route: L01 values and types (50 min); L02 expressions and operators (70 min); L03 conversions and accuracy (35 min); L04 text, input and useful tools (55 min); guided lab (120 min); practice (120 min); quiz (30 min); assignment (90 min). Total 9 hours 30 minutes. By the end, explain variable state, select suitable types, trace operators, anticipate conversion errors, read input and calculate compound interest."
        },
        {
          "id": "java21-w02-examples",
          "contentVersion": "1.0",
          "type": "heading",
          "text": "Download runnable Java examples"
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
      "countsTowardMastery": false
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
          "id": "java21-w02-l01-s01-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A value is a piece of information, such as the number 12 or the text \"Maseru\". A data type is a category that determines what values are allowed and what operations can be performed. A variable is a named storage location in the program's abstract execution model; it holds a value of a particular type. Do not imagine that every variable necessarily occupies a physical box in RAM: the diagrams are conceptual models."
        },
        {
          "id": "java21-w02-l01-s01-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A declaration introduces a variable with a type and name. Initialization gives it its first value as part of the declaration. Assignment places a value into an already declared variable. In Java, the equals sign means assignment in this context, not mathematical equality."
        },
        {
          "id": "java21-w02-l01-s01-b3",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int quantity = 3;\nint price = 20;\nint total = quantity * price;\nquantity = 5;\nSystem.out.println(total);"
        },
        {
          "id": "java21-w02-l01-s01-b4",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: 60. The third line calculates 3 × 20 and stores the result. The fourth line changes quantity, not total. Java does not automatically recalculate ordinary variables when their inputs change. To update total, assign quantity * price again. A name is an identifier: choose meaningful names such as itemCount; Java names are case-sensitive. Names cannot start with a digit or be reserved words such as int. Use lower camel case for ordinary variables: first word lowercase, later words begin uppercase."
        },
        {
          "id": "java21-w02-l01-s01-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A local variable is declared inside a method. Java requires it to have a definitely assigned value before reading it. `int count;` is legal, but printing count before assigning a value is a compilation error. A constant in this lesson is a named value you intend not to reassign. The keyword final prevents reassignment after initialization: `final int DAYS_PER_WEEK = 7;`. Use uppercase words separated by underscores for named constants. A final variable need not be initialized with a literal; it can receive a value once later."
        },
        {
          "id": "java21-w02-l01-s01-b6",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week02/assignment.png",
          "alt": "Quantity starts at 3, price at 20 and total at 60. Changing quantity to 5 leaves total at 60.",
          "equivalent": "Quantity starts at 3, price at 20 and total at 60. Changing quantity to 5 leaves total at 60.",
          "caption": "Assignment copies a calculated value"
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
          "evidence": true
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
      ]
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
          "id": "java21-w02-l01-s02-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A bit is a binary digit, either 0 or 1. Binary is a number system using powers of two. For four bits, the place values are 8, 4, 2, 1. The pattern 0101 represents 0×8 + 1×4 + 0×2 + 1×1 = 5. With n bits there are 2^n possible patterns. A byte consists of eight bits. A primitive type is one of Java's eight built-in value types. A reference type instead holds a reference to an object, a concept explored fully in Week 6."
        },
        {
          "id": "java21-w02-l01-s02-b2",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week02/bits.png",
          "alt": "Four positions have weights 8, 4, 2 and 1. The pattern 0101 represents 5.",
          "equivalent": "Four positions have weights 8, 4, 2 and 1. The pattern 0101 represents 5.",
          "caption": "Four binary place values"
        },
        {
          "id": "java21-w02-l01-s02-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "The signed whole-number types use two's complement representation: the leftmost bit has a negative place value, and all other bits have positive place values. In an eight-bit example, 11111111 means -128+64+32+16+8+4+2+1 = -1; 10000000 means -128. Thus eight signed bits represent -128 through 127, not 0 through 255."
        },
        {
          "id": "java21-w02-l01-s02-b4",
          "contentVersion": "1.0",
          "type": "table",
          "caption": "Reference table",
          "headers": [
            "Type",
            "Meaning and range",
            "Example"
          ],
          "rows": [
            [
              "byte",
              "signed 8-bit: -128 to 127",
              "byte level = 12;"
            ],
            [
              "short",
              "signed 16-bit: -32768 to 32767",
              "short year = 2026;"
            ],
            [
              "int",
              "signed 32-bit: -2147483648 to 2147483647",
              "int people = 500;"
            ],
            [
              "long",
              "signed 64-bit: -9223372036854775808 to 9223372036854775807",
              "long views = 3_000_000_000L;"
            ],
            [
              "float",
              "32-bit floating-point, about 7 significant decimal digits",
              "float temp = 23.5F;"
            ],
            [
              "double",
              "64-bit floating-point, about 15–16 significant decimal digits",
              "double mass = 3.75;"
            ],
            [
              "char",
              "unsigned 16-bit UTF-16 code unit: 0 to 65535",
              "char grade = 'A';"
            ],
            [
              "boolean",
              "true or false; storage size not specified by Java language",
              "boolean ready = true;"
            ]
          ]
        },
        {
          "id": "java21-w02-l01-s02-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Floating-point is a representation that uses a limited number of binary digits and a scale, allowing very small and very large magnitudes. Finite nonzero float magnitudes range from about 1.4e-45 to 3.4e38; double from about 4.9e-324 to 1.8e308 (including subnormal values). Both also represent positive/negative zero, infinities and NaN (not a number). These ranges do not mean all real numbers in between are representable. A char is one UTF-16 code unit, not necessarily a complete human-visible character; some Unicode characters require two code units. Use single quotes for char and double quotes for text."
        },
        {
          "id": "java21-w02-l01-s02-b6",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Choose int for ordinary whole numbers, long for very large counts, double for general approximate calculations, boolean for a yes/no fact and char for a single code unit. byte and short can be useful for compact data formats but arithmetic usually promotes them to int."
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
          "evidence": true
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
      ]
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
          "id": "java21-w02-l01-s03-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Overflow happens when a mathematical result exceeds the representable range of a numeric type. Java int and long arithmetic wraps around rather than automatically reporting an error. For example:"
        },
        {
          "id": "java21-w02-l01-s03-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int max = Integer.MAX_VALUE;\nSystem.out.println(max + 1);\nbyte small = 127;\nsmall++;\nSystem.out.println(small);"
        },
        {
          "id": "java21-w02-l01-s03-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: -2147483648 and -128 on separate lines. Integer is a utility/wrapper class for int, introduced fully in L04; MAX_VALUE is its largest int constant. The `++` operator increases a variable by one (explained next lesson); on byte it includes a narrowing conversion. `byte small = 128;` fails at compilation, because this literal cannot fit. `small + 1` is an int expression, so `small = small + 1;` fails without conversion. Do not confuse rejected assignments with wraparound during arithmetic."
        },
        {
          "id": "java21-w02-l01-s03-b4",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week02/overflow.png",
          "alt": "A signed byte wraps from 127 to −128 on increment.",
          "equivalent": "A signed byte wraps from 127 to −128 on increment.",
          "caption": "Signed byte wraparound"
        },
        {
          "id": "java21-w02-l01-s03-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A larger destination alone does not prevent overflow: `long wrong = 2_000_000_000 * 2;` multiplies two ints before storing the wrapped result. Use a long operand: `long right = 2_000_000_000L * 2;` yields 4000000000. For operations where overflow must be detected, `Math.addExact` and `Math.multiplyExact` report an arithmetic exception rather than silently wrapping. Exceptions are runtime problem reports, studied in Week 9."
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
          "evidence": true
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
      ]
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
          "id": "java21-w02-l02-s01-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A literal is a value written directly in source code: 42, 3.5, 'A', true and \"Hello\" are examples. Whole-number literals are usually int; add L for long, and F for float decimal literals. Decimal literals such as 3.5 are double by default. Underscores may separate digits for readability: 1_000_000 equals 1000000. They cannot begin/end a number or sit directly beside a decimal point or type suffix. Binary literals begin 0b, hexadecimal (base 16) begin 0x, and a leading zero on a whole-number literal denotes octal (base 8): 0b1010, 0xA and 012 all represent ten. Avoid accidental leading zeros."
        },
        {
          "id": "java21-w02-l02-s01-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "The keyword var asks Java to infer a local variable's static type from its initializer: `var quantity = 3;` is int; `var cost = 12.5;` is double. It does not make Java dynamically typed: quantity cannot later hold text. var needs an initializer from which a type can be inferred; `var x;` and `var x = null;` are invalid. null represents no object reference. var is not used for fields or ordinary method parameters."
        },
        {
          "id": "java21-w02-l02-s01-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "An operator is a symbol that performs an operation; operands are the values it works on. An expression is code that evaluates to a value. Arithmetic operators: + addition, - subtraction, * multiplication, / division, % remainder. For whole numbers division truncates toward zero: 7/2 = 3, -7/2 = -3; 7%2 = 1, -7%2 = -1. Remainder is not always nonnegative. Integer division by zero reports an ArithmeticException at runtime when evaluated; floating-point division by zero can yield infinity or NaN."
        },
        {
          "id": "java21-w02-l02-s01-b4",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int boxes = 17;\nSystem.out.println(boxes / 5);\nSystem.out.println(boxes % 5);\nSystem.out.println(2 + 3 * 4);\nSystem.out.println((2 + 3) * 4);"
        },
        {
          "id": "java21-w02-l02-s01-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: 3, 2, 14, 20 (one per line). The first two lines model three full groups and two items left over. The last two illustrate precedence, rules that decide which operations bind together. Multiplication, division and remainder bind more tightly than addition and subtraction. Parentheses explicitly group expressions. Operators at the same arithmetic precedence group left to right: 20/5*2 = 8. Java evaluates operands left to right; grouping and evaluation order are distinct concepts."
        },
        {
          "id": "java21-w02-l02-s01-b6",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week02/precedence.png",
          "alt": "2 + 3 × 4 is 14. Grouping 2 + 3 first gives 20.",
          "equivalent": "2 + 3 × 4 is 14. Grouping 2 + 3 first gives 20.",
          "caption": "Grouping changes the answer"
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
          "evidence": true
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
      ]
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
          "id": "java21-w02-l02-s02-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Compound assignment combines an operation with assignment: `score += 5;` increases score by five. -=, *=, /= and %= work similarly. For an int variable this is equivalent to score = score + 5. For a narrower type, compound assignment includes an implicit cast back to the variable type, so beware of overflow. `++` increments by one, `--` decrements by one. Prefix (++x) updates then produces the new value; postfix (x++) produces the old value then updates."
        },
        {
          "id": "java21-w02-l02-s02-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int x = 5;\nSystem.out.println(x++);\nSystem.out.println(x);\nSystem.out.println(++x);"
        },
        {
          "id": "java21-w02-l02-s02-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: 5, 6, 7. Keep updates on separate statements in real code when that improves readability."
        },
        {
          "id": "java21-w02-l02-s02-b4",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Comparison operators produce boolean results: == equal, != not equal, < less than, <= less than or equal, > greater than, >= greater than or equal. `int age = 18; boolean adult = age >= 18;` stores true. Assignment (=) changes a variable; comparison (==) tests equality. Java does not allow mathematical chained comparisons such as 1 < x < 10: the first comparison produces a boolean, which cannot be compared numerically with 10."
        },
        {
          "id": "java21-w02-l02-s02-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Logical operators combine boolean expressions: && means both true; || means at least one true; ! reverses truth. Example `boolean valid = age >= 0 && age <= 120;`. Short-circuit evaluation means && skips its right operand if the left is false and || skips it if the left is true. Thus `divisor != 0 && 20 / divisor > 2` avoids division by zero when divisor is zero. The operators & and | also work on booleans but evaluate both operands; ^ is true exactly when the booleans differ."
        },
        {
          "id": "java21-w02-l02-s02-b6",
          "contentVersion": "1.0",
          "type": "table",
          "caption": "Reference table",
          "headers": [
            "A",
            "B",
            "A && B",
            "A OR B",
            "A ^ B"
          ],
          "rows": [
            [
              "false",
              "false",
              "false",
              "false",
              "false"
            ],
            [
              "false",
              "true",
              "false",
              "true",
              "true"
            ],
            [
              "true",
              "false",
              "false",
              "true",
              "true"
            ],
            [
              "true",
              "true",
              "true",
              "true",
              "false"
            ]
          ]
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
          "evidence": true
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
      ]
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
          "id": "java21-w02-l02-s03-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Bitwise operators act on individual bits of whole-number operands. For teaching, compare only the lowest four bits of two nonnegative ints; Java actually works with promoted 32-bit ints here. AND (&) keeps a 1 only when both bits are 1; OR (|) keeps a 1 when either is 1; XOR (^) keeps a 1 when they differ; complement (~) flips every bit. For 5 (0101) and 3 (0011), 5 & 3 = 1 (0001), 5 | 3 = 7 (0111), 5 ^ 3 = 6 (0110). ~5 is -6 as an int, not 10: all 32 bits are flipped."
        },
        {
          "id": "java21-w02-l02-s03-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A shift moves bits left or right. `5 << 1` is 10; `5 >> 1` is 2. Signed right shift >> copies the sign bit; unsigned right shift >>> fills from the left with zeros. `-8 >> 1` is -4; `-8 >>> 1` is 2147483644. Left shift discards bits that leave the fixed width. Java masks shift distances: int uses the lowest five bits, long the lowest six, so 1 << 32 is 1. Do not assume shifting always multiplies without overflow. Use parentheses when mixing bitwise and comparison operators."
        },
        {
          "id": "java21-w02-l02-s03-b3",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week02/bitwise.png",
          "alt": "Bitwise AND of 0101 and 0011 gives 0001.",
          "equivalent": "Bitwise AND of 0101 and 0011 gives 0001.",
          "caption": "Bitwise AND: 5 & 3"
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
          "evidence": true
        },
        {
          "id": "java21-w02-l02-s03-b6",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Precedence reference (highest to lowest among operators taught): postfix ++ --; prefix ++ -- + - ! ~ and casts; * / %; + -; << >> >>>; < <= > >=; == !=; &; ^; |; &&; ||; assignment = and compound assignments. Assignment groups right to left; most other binary operators here group left to right. Parentheses are the clearest way to express intent. The conditional operator is taught in Week 3. For now, avoid packing many changes into one expression."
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
      ]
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
          "id": "java21-w02-l03-s01-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Conversion changes a value's representation from one type to another. Widening is a conversion Java permits implicitly between compatible numeric types, such as int to long or int to double. It does not always preserve precision: int to float and long to float/double may lose low-order digits. The ordinary widening routes are byte → short → int → long → float → double, and char → int → long → float → double (with valid skips). boolean never converts numerically."
        },
        {
          "id": "java21-w02-l03-s01-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Narrowing is a conversion to a type with a more restricted representation. A cast explicitly requests a conversion by writing the destination type in parentheses. `int whole = (int) 9.8;` yields 9, not 10. Casting a finite floating-point value to int truncates toward zero, saturates at int limits if outside range, and maps NaN to zero. Casting a large int to byte keeps the low eight bits: `(byte) 130` is -126. A fitting compile-time integer constant may be assigned directly to byte, short or char without a cast, but ordinary int variables cannot."
        },
        {
          "id": "java21-w02-l03-s01-b3",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week02/conversion.png",
          "alt": "Converting before integer division preserves the fraction. Converting after it gives 3.0.",
          "equivalent": "Converting before integer division preserves the fraction. Converting after it gives 3.0.",
          "caption": "Conversion before or after division"
        },
        {
          "id": "java21-w02-l03-s01-b4",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int count = 7;\ndouble widened = count;\nint truncated = (int) -9.8;\nbyte wrapped = (byte) 130;\nSystem.out.println(widened);\nSystem.out.println(truncated);\nSystem.out.println(wrapped);"
        },
        {
          "id": "java21-w02-l03-s01-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: 7.0, -9, -126. Java promotes byte, short and char to int for most arithmetic. When mixing numeric operands, double takes priority, then float, then long, otherwise int. Therefore `double result = 7 / 2;` is 3.0, but `double result = (double) 7 / 2;` is 3.5. Casting after the division cannot recover the discarded fraction."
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
          "evidence": true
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
      ]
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
          "id": "java21-w02-l03-s02-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A fraction such as 1/3 cannot be written exactly with a finite number of decimal digits. Similarly, many decimal fractions cannot be written exactly using finite binary digits. Java double approximates them using the nearest representable binary value. This is why the following result can look surprising:"
        },
        {
          "id": "java21-w02-l03-s02-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "System.out.println(0.1 + 0.2);\nSystem.out.println(0.1 + 0.2 == 0.3);\nSystem.out.printf(\"%.2f%n\", 0.1 + 0.2);"
        },
        {
          "id": "java21-w02-l03-s02-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Typical Java output with a dot-decimal locale: 0.30000000000000004, false, 0.30. printf prints formatted text: %.2f displays two decimal places, %n creates a platform-appropriate newline. It changes display, not the stored value. To compare approximate results, a tolerance is an allowed difference. `Math.abs(a - b) < 1e-9` works for small values on a suitable scale, but one fixed tolerance is not appropriate for every magnitude or for NaN/infinity. For exact money calculations, store integer minor units where appropriate or use BigDecimal with explicit rounding rules, taught as an optional later extension. This week's financial exercises are educational approximations, not banking software."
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
          "evidence": true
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
      ]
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
          "id": "java21-w02-l04-s01-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A String is an object representing text. An object is a value with associated operations; Week 6 explores object design in depth. A String is immutable: its text cannot be modified in place. A variable can instead be assigned a different String. Concatenation means joining text with +. If either operand of + is a String, Java joins their text representations. Group numeric arithmetic first when needed."
        },
        {
          "id": "java21-w02-l04-s01-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "String name = \"Lerato\";\nint points = 4;\nSystem.out.println(name + \": \" + points);\nSystem.out.println(\"Total: \" + 2 + 3);\nSystem.out.println(\"Total: \" + (2 + 3));"
        },
        {
          "id": "java21-w02-l04-s01-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: Lerato: 4; Total: 23; Total: 5 (separate lines). To compare text content use `name.equals(\"Lerato\")`; == on String references tests whether the references refer to the same object, not whether their text matches. Week 4 explains this in depth."
        },
        {
          "id": "java21-w02-l04-s01-b4",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Input is information entering a program. Scanner is a library class that can read text from an input source. A library is reusable code provided for a program. An import lets us refer to a class by its short name. `new Scanner(System.in)` creates a Scanner reading standard input, usually the keyboard. A method is a named operation; nextInt reads the next whole-number token, nextDouble reads a decimal token, nextLine reads the rest of a line. A token is a piece of input separated by whitespace by default. Locale controls conventions such as decimal separators; set Locale.US in examples for reproducible dot-decimal input and output."
        },
        {
          "id": "java21-w02-l04-s01-b5",
          "contentVersion": "1.0",
          "type": "code",
          "text": "import java.util.Scanner;\nimport java.util.Locale;\npublic class InputDemo {\n    public static void main(String[] args) {\n        Scanner input = new Scanner(System.in).useLocale(Locale.US);\n        System.out.print(\"Age: \");\n        int age = input.nextInt();\n        input.nextLine();\n        System.out.print(\"Name: \");\n        String name = input.nextLine();\n        System.out.println(name + \" is \" + age);\n    }\n}"
        },
        {
          "id": "java21-w02-l04-s01-b6",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Sample input: 18 then Lerato on the next line. Final output: Lerato is 18. The extra nextLine consumes the remainder of the age line, including its newline. Without it, the following nextLine can return an empty string. Invalid numeric tokens cause an InputMismatchException; handling and repeated validation are taught in Weeks 3 and 9. For now, supply valid inputs, and document input assumptions. Closing a Scanner over System.in also closes standard input; these short standalone examples leave it open so shared input remains usable."
        },
        {
          "id": "java21-w02-l04-s01-b7",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week02/scanner.png",
          "alt": "nextInt leaves the cursor before the newline. A nextLine call can consume the remainder before reading the name.",
          "equivalent": "nextInt leaves the cursor before the newline. A nextLine call can consume the remainder before reading the name.",
          "caption": "Scanner consumes tokens and lines"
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
          "evidence": true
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
      ]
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
          "id": "java21-w02-l04-s02-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Math is a standard class providing mathematical operations. Its static methods can be called using the class name without creating an instance. An instance is a particular object created from a class; static members belong to the class, rather than an individual object. Detailed treatment comes in Week 6. Useful operations: Math.abs(-7) = 7; Math.max(4,9) = 9; Math.min(4,9) = 4; Math.sqrt(81) = 9.0; Math.pow(2,3) = 8.0; Math.round(2.6) = 3L when the argument is double. Math.PI approximates pi. Math.sqrt of a negative number returns NaN; Math.abs(Integer.MIN_VALUE) still returns a negative value because the positive counterpart cannot fit in int."
        },
        {
          "id": "java21-w02-l04-s02-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A wrapper class represents a primitive value as an object. Integer wraps int, Double wraps double; Byte, Short, Long, Float, Character and Boolean correspond to the other primitive types. Autoboxing is automatic conversion from a primitive to its wrapper; unboxing converts back. Wrappers are useful when an API needs objects, for example ArrayList in Week 5. They also provide parsing methods: parsing converts text into a value."
        },
        {
          "id": "java21-w02-l04-s02-b3",
          "contentVersion": "1.0",
          "type": "code",
          "text": "Integer boxed = 42;\nint ordinary = boxed;\nint parsed = Integer.parseInt(\"120\");\ndouble decimal = Double.parseDouble(\"3.5\");\nSystem.out.println(ordinary + parsed);\nSystem.out.println(decimal);\nSystem.out.println(Math.pow(2, 3));"
        },
        {
          "id": "java21-w02-l04-s02-b4",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: 162, 3.5, 8.0. Invalid numeric text causes NumberFormatException. An Integer variable can hold null; unboxing null causes NullPointerException. Do not rely on == for wrapper value equality because it may compare references; use equals for non-null wrappers of the same type or compare safely unboxed values. Integer and Double are in java.lang, imported automatically."
        },
        {
          "id": "java21-w02-l04-s02-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Formatted output helps a person read a result. `System.out.printf(java.util.Locale.US, \"Quantity: %d, price: %.2f%n\", 3, 12.5);` prints Quantity: 3, price: 12.50. %d expects an integer, %.2f a floating-point number, %s text, %n a newline. The format string is a template. Incorrect argument types can cause runtime formatting errors."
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
          "evidence": true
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
      ]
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
          "id": "java21-w02-lab-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Time: 120 minutes. Work locally in Java 21 or in an approved isolated real runner. A simulation is not execution evidence. Use fictional amounts. Save each program in a file matching its public class name."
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
          "evidence": true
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
          "runInstructions": "Compile and run your source locally in Java 21. Record the actual results."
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
          "runInstructions": "Compile and run your source locally in Java 21. Record the actual results."
        },
        {
          "id": "java21-w02-lab-b4",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Review (20 min): submit both source files, a table of predicted and observed results, and a short explanation of any discrepancy. Rubric: each task 8 points (correct input/type 2, calculation 3, output 1, tests 2); explanations 4 points. Reference implementations are instructor-only until submission."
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
          "evidence": true
        }
      ],
      "requiredActivityIds": [
        "java21-w02-lab-a",
        "java21-w02-lab-b",
        "java21-w02-lab-evidence"
      ]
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
          "evidence": true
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
          "evidence": true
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
          "evidence": true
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
          "evidence": true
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
          "evidence": true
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
          "evidence": true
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
          "evidence": true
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
          "evidence": true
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
          "evidence": true
        }
      ],
      "requiredActivityIds": [],
      "countsTowardMastery": false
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
              "prompt": "Which statement declares and initializes an int?",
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
              "prompt": "What type does var x = 2.5; infer?",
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
              "prompt": "What is 17 / 4 with int operands?",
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
              "prompt": "Which expression tests a number n between 1 and 10 inclusive?",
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
              "prompt": "Why can nextLine return empty after nextInt?",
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
      ]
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
          "id": "java21-w02-assignment-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Time: 90 minutes. Build a standalone Java program for a fictional savings projection. Principal P is the starting amount. Annual percentage rate r is the percentage earned in one year; divide by 100 to express it as a decimal. Compounding means interest is added to the balance and can earn interest in later periods. If interest compounds n times per year for t years, the projected balance is A = P × (1 + r/n)^(n×t). Interest earned is A - P. Assume a constant rate, no deposits or fees, nonnegative finite principal/rate/years, and positive whole-number n. Inputs are valid and modest enough to produce finite results. This is a mathematical exercise, not financial advice."
        },
        {
          "id": "java21-w02-assignment-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Read principal, annual rate as a percentage, compounds per year (int) and years (double). Compute rate = percent / 100.0, base = 1 + rate / n, exponent = n * years, and amount = principal * Math.pow(base, exponent). Use named variables and formatted output. Do not hardcode the test inputs. Print original amount, projected balance and interest earned. No loops, conditionals or exception handling required yet."
        },
        {
          "id": "java21-w02-assignment-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Test A: 1000, 5, 1, 2 → balance 1102.50, interest 102.50. Test B: 1000, 0, 12, 3 → balance 1000.00, interest 0.00. Test C: 1000, 12, 12, 1 → balance 1126.83, interest 126.83. Test D: 0, 5, 1, 2 → zero balance and interest. Show calculations for A by hand. Submit CompoundInterest.java, actual run evidence and a brief README describing input assumptions, formula and tests."
        },
        {
          "id": "java21-w02-assignment-b4",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Rubric (20): input/type selection 4; correct formula and units 6; formatted output 3; four test cases 4; clear naming and explanation 3. Do not claim this program is suitable for real financial transactions. Week completion requires lesson checkpoints, lab evidence, quiz mastery and assignment submission or approved equivalent."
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
          "runInstructions": "Compile and run your source locally in Java 21. Record the actual results."
        }
      ],
      "requiredActivityIds": [
        "java21-w02-assignment-evidence"
      ]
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
          "id": "java21-w02-review-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A variable holds a typed value; a declaration introduces it, initialization provides its first value and assignment can change it. A final variable cannot be reassigned. Java has eight primitive types and also reference types. Fixed-width integers wrap when arithmetic exceeds their range; floating-point values approximate many fractions. Expressions have grouping rules; parentheses improve clarity. Integer division discards the fractional part. Widening may lose precision; narrowing may discard information. Scanner reads tokens or lines, String holds immutable text, Math provides calculations and wrapper classes bridge primitive values and objects."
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
          "evidence": true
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
          "runInstructions": "Compile and run this program locally in Java 21. Record your observed output."
        },
        {
          "id": "java21-w02-review-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Next week you will use those boolean values to decide which instructions run."
        }
      ],
      "requiredActivityIds": [],
      "countsTowardMastery": false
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
