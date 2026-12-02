export const java21Week05 = {
  "id": "java21-w05",
  "contentVersion": "1.0",
  "title": "Arrays and ArrayList",
  "lessons": [
    {
      "id": "java21-w05-intro",
      "title": "Java 21 | Week 05 — Arrays and ArrayList",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-intro-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Serious Track • Java Foundations • Student edition"
        },
        {
          "id": "java21-w05-intro-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Prerequisites: Weeks 1–4. This week you will learn to store related values, access them by position, search and sort them, work with rows of data and build a contact book. Plan 3 hours for lessons, 2 hours for labs, 2 hours for practice, 30 minutes for the quiz, 90 minutes for the foundations exam, plus project work. The exam and project make this a heavier week than usual."
        },
        {
          "id": "java21-w05-intro-examples",
          "contentVersion": "1.0",
          "type": "heading",
          "text": "Download runnable Java examples"
        },
        {
          "id": "java21-w05-intro-algorithms",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "Algorithms.java",
          "href": "/img/courses/java21/week05/examples/Algorithms.java"
        },
        {
          "id": "java21-w05-intro-argsdemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "ArgsDemo.java",
          "href": "/img/courses/java21/week05/examples/ArgsDemo.java"
        },
        {
          "id": "java21-w05-intro-arraydemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "ArrayDemo.java",
          "href": "/img/courses/java21/week05/examples/ArrayDemo.java"
        },
        {
          "id": "java21-w05-intro-listdemo",
          "contentVersion": "1.0",
          "type": "resource",
          "text": "ListDemo.java",
          "href": "/img/courses/java21/week05/examples/ListDemo.java"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Java 21 | Week 05 — Arrays and ArrayList"
        }
      ],
      "countsTowardMastery": false
    },
    {
      "id": "java21-w05-l01-s01",
      "title": "Why arrays exist",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l01-s01-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Imagine a teacher recording five marks. Five separately named variables work, but what happens when there are 100 marks? We need a way to group values and use a loop to process them. An **array** is an object holding a fixed number of values of the same declared element type. An **element** is one value in that array. An **index** is the numbered position of an element. Java starts indexing at zero."
        },
        {
          "id": "java21-w05-l01-s01-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int[] marks = {85, 72, 96, 64, 90};\nSystem.out.println(marks[2]);"
        },
        {
          "id": "java21-w05-l01-s01-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: `96`. The square brackets after int declare an array type. The braces contain five initial values. The brackets after marks select a position. Index 2 is the third position, not the second. `marks.length` is 5; the last valid index is 4. Unlike String.length(), array length is accessed without parentheses."
        },
        {
          "id": "java21-w05-l01-s01-b4",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week05/index.png",
          "alt": "Five elements with indices 0 through 4.",
          "caption": "Five elements with indices 0 through 4.",
          "equivalent": "Five elements with indices 0 through 4."
        },
        {
          "id": "java21-w05-i01",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "java-collections",
          "simulation": "i01",
          "title": "Array index explorer",
          "instructions": "Predict the result, then step through the example.",
          "goal": "Predict how Java evaluates the example.",
          "accessibilityText": "Every step is shown as text and announced when it changes.",
          "actions": [
            "predict",
            "reset"
          ],
          "acceptanceTests": [
            "Reset returns to the initial state."
          ],
          "completionCondition": "review",
          "evidence": true
        },
        {
          "id": "java21-w05-l01-s01-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C01",
          "prompt": "For the array above, what are its length and last valid index?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w05-i01",
        "java21-w05-l01-s01-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Why arrays exist"
        }
      ]
    },
    {
      "id": "java21-w05-l01-s02",
      "title": "Creating, changing and traversing arrays",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l01-s02-b1",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int[] counts = new int[4];\ncounts[1] = 7;\nfor (int i = 0; i < counts.length; i++) {\n    System.out.println(counts[i]);\n}"
        },
        {
          "id": "java21-w05-l01-s02-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: 0, 7, 0, 0 on separate lines. `new int[4]` creates four elements. Java initializes numeric elements to zero, boolean elements to false, char elements to the zero character and reference elements (such as String) to null, meaning no object is referenced. This is different from an uninitialized local variable, which cannot be read. Assigning to counts[1] replaces one value, not the whole array. The loop condition uses `<`, not `<=`, because length itself is not a valid index. Accessing counts[4] throws ArrayIndexOutOfBoundsException at runtime. Empty arrays are legal and have no valid index."
        },
        {
          "id": "java21-w05-l01-s02-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "An enhanced for loop visits values without manually tracking positions:"
        },
        {
          "id": "java21-w05-l01-s02-b4",
          "contentVersion": "1.0",
          "type": "code",
          "text": "for (int value : counts) {\n    System.out.println(value);\n}"
        },
        {
          "id": "java21-w05-l01-s02-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Read the colon as “in”. Use an indexed loop when you need to change elements or know their positions. Assigning a new value to the enhanced-loop variable does not replace an int element."
        },
        {
          "id": "java21-w05-i02",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "java-collections",
          "simulation": "i02",
          "title": "Initialization and traversal",
          "instructions": "Predict the result, then step through the example.",
          "goal": "Predict how Java evaluates the example.",
          "accessibilityText": "Every step is shown as text and announced when it changes.",
          "actions": [
            "predict",
            "reset"
          ],
          "acceptanceTests": [
            "Reset returns to the initial state."
          ],
          "completionCondition": "review",
          "evidence": true
        },
        {
          "id": "java21-w05-l01-s02-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C02",
          "prompt": "What happens when an array of length 4 is accessed at index 4?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w05-i02",
        "java21-w05-l01-s02-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Creating, changing and traversing arrays"
        }
      ]
    },
    {
      "id": "java21-w05-l01-s03",
      "title": "References, copying and method arguments",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l01-s03-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A **reference** is a value that identifies an object. Array variables contain references, not all elements directly. Assigning one array variable to another copies the reference. Both variables now identify the same array. Java passes arguments by value, so a method receives a copy of the reference and can change the shared array's elements; assigning a different array to its local parameter does not change the caller's variable."
        },
        {
          "id": "java21-w05-l01-s03-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int[] a = {3, 5};\nint[] b = a;\nb[0] = 9;\nint[] c = java.util.Arrays.copyOf(a, a.length);\nc[0] = 2;\nSystem.out.println(a[0]); // 9\nSystem.out.println(c[0]); // 2"
        },
        {
          "id": "java21-w05-l01-s03-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "`Arrays` is a Java library class containing helpful array methods. `copyOf` creates a different array, copying elements. For arrays of references this is a shallow copy: the referenced objects are not duplicated. For int values the copy is independent. `Arrays.equals(a,c)` compares corresponding elements; `a == c` compares references. `Arrays.toString(a)` makes a readable representation such as `[9, 5]`. `Arrays.fill(a, 0)` replaces every element with zero."
        },
        {
          "id": "java21-w05-l01-s03-b4",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week05/copy.png",
          "alt": "Assignment shares an array; copyOf creates another array.",
          "caption": "Assignment shares an array; copyOf creates another array.",
          "equivalent": "Assignment shares an array; copyOf creates another array."
        },
        {
          "id": "java21-w05-i03",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "java-collections",
          "simulation": "i03",
          "title": "Reference copying",
          "instructions": "Predict the result, then step through the example.",
          "goal": "Predict how Java evaluates the example.",
          "accessibilityText": "Every step is shown as text and announced when it changes.",
          "actions": [
            "predict",
            "reset"
          ],
          "acceptanceTests": [
            "Reset returns to the initial state."
          ],
          "completionCondition": "review",
          "evidence": true
        },
        {
          "id": "java21-w05-l01-s03-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C03",
          "prompt": "If b = a and b[0] = 9, what is a[0], and why?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w05-i03",
        "java21-w05-l01-s03-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "References, copying and method arguments"
        }
      ]
    },
    {
      "id": "java21-w05-l02-s01",
      "title": "Linear search",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l02-s01-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A **search** finds a requested value (the target). An **algorithm** is a finite sequence of steps for solving a problem. Linear search examines elements from first to last. Return the matching index, or -1 if no match exists. -1 is a convention here, not a valid array index."
        },
        {
          "id": "java21-w05-l02-s01-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "static int linearSearch(int[] values, int target) {\n    for (int i = 0; i < values.length; i++) {\n        if (values[i] == target) return i;\n    }\n    return -1;\n}"
        },
        {
          "id": "java21-w05-l02-s01-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "For [8, 3, 7, 3] and target 3, index 0 fails, index 1 matches, and the method returns 1 immediately. The second 3 is never examined. A missing value requires inspecting every element. Empty input returns -1. Use this when data is unsorted or you need the first match in original order."
        },
        {
          "id": "java21-w05-i04",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "java-collections",
          "simulation": "i04",
          "title": "Linear search",
          "instructions": "Predict the result, then step through the example.",
          "goal": "Predict how Java evaluates the example.",
          "accessibilityText": "Every step is shown as text and announced when it changes.",
          "actions": [
            "predict",
            "reset"
          ],
          "acceptanceTests": [
            "Reset returns to the initial state."
          ],
          "completionCondition": "review",
          "evidence": true
        },
        {
          "id": "java21-w05-l02-s01-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C04",
          "prompt": "For [8, 3, 7, 3], what index does linearSearch return for 3?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w05-i04",
        "java21-w05-l02-s01-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Linear search"
        }
      ]
    },
    {
      "id": "java21-w05-l02-s02",
      "title": "Binary search",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l02-s02-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Binary search repeatedly discards half of a sorted search range. It requires ascending sorted data for this implementation. Maintain low and high as inclusive indices; inspect mid = low + (high - low) / 2, avoiding overflow that could occur with (low + high)/2. If the middle value is smaller than the target, discard the middle and everything before it. If larger, discard the middle and everything after it. If equal, return mid. The range becomes empty when low > high."
        },
        {
          "id": "java21-w05-l02-s02-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "static int binarySearch(int[] a, int target) {\n    int low = 0, high = a.length - 1;\n    while (low <= high) {\n        int mid = low + (high - low) / 2;\n        if (a[mid] == target) return mid;\n        if (a[mid] < target) low = mid + 1;\n        else high = mid - 1;\n    }\n    return -1;\n}"
        },
        {
          "id": "java21-w05-l02-s02-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "On [2, 4, 6, 8, 10, 12, 14] looking for 12: mid 3 gives 8; low becomes 4; mid 5 gives 12; return 5. With duplicates any matching index is acceptable unless the specification requests the first. `Arrays.binarySearch(a,target)` uses a different missing-value convention: -(insertion point)-1. The insertion point is the position where the missing value could be inserted while preserving order. For [2,4,6] and 5, the insertion point is 2 and the library returns -3. Never use a negative return as an index."
        },
        {
          "id": "java21-w05-l02-s02-b4",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week05/binary.png",
          "alt": "Binary search reduces the candidate range.",
          "caption": "Binary search reduces the candidate range.",
          "equivalent": "Binary search reduces the candidate range."
        },
        {
          "id": "java21-w05-i05",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "java-collections",
          "simulation": "i05",
          "title": "Binary search",
          "instructions": "Predict the result, then step through the example.",
          "goal": "Predict how Java evaluates the example.",
          "accessibilityText": "Every step is shown as text and announced when it changes.",
          "actions": [
            "predict",
            "reset"
          ],
          "acceptanceTests": [
            "Reset returns to the initial state."
          ],
          "completionCondition": "review",
          "evidence": true
        },
        {
          "id": "java21-w05-l02-s02-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C05",
          "prompt": "Why must the input to binary search be sorted?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w05-i05",
        "java21-w05-l02-s02-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Binary search"
        }
      ]
    },
    {
      "id": "java21-w05-l02-s03",
      "title": "Sorting by comparison",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l02-s03-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "**Sorting** arranges data in an order, such as ascending numbers. A **swap** exchanges two elements using a temporary variable, so neither original value is lost. Bubble sort compares adjacent pairs, swapping those in the wrong order; the largest remaining value moves to the end on each pass. Selection sort selects the smallest remaining element and swaps it into the next final position. Insertion sort builds a sorted prefix by shifting larger values right and inserting the next value into its place. A prefix is the portion at the beginning of a sequence."
        },
        {
          "id": "java21-w05-l02-s03-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "static void bubble(int[] a) {\n    for (int end = a.length - 1; end > 0; end--) {\n        for (int j = 0; j < end; j++) {\n            if (a[j] > a[j + 1]) {\n                int temp = a[j];\n                a[j] = a[j + 1];\n                a[j + 1] = temp;\n            }\n        }\n    }\n}"
        },
        {
          "id": "java21-w05-l02-s03-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Trace [5,2,4]: compare 5 and 2, swap to [2,5,4]; compare 5 and 4, swap to [2,4,5]. The second pass compares 2 and 4 and leaves the array unchanged. The loops perform no comparisons for empty or single-element arrays."
        },
        {
          "id": "java21-w05-l02-s03-b4",
          "contentVersion": "1.0",
          "type": "code",
          "text": "static void selection(int[] a) {\n    for (int i = 0; i < a.length - 1; i++) {\n        int min = i;\n        for (int j = i + 1; j < a.length; j++) {\n            if (a[j] < a[min]) min = j;\n        }\n        int temp = a[i]; a[i] = a[min]; a[min] = temp;\n    }\n}\nstatic void insertion(int[] a) {\n    for (int i = 1; i < a.length; i++) {\n        int key = a[i], j = i - 1;\n        while (j >= 0 && a[j] > key) {\n            a[j + 1] = a[j]; j--;\n        }\n        a[j + 1] = key;\n    }\n}"
        },
        {
          "id": "java21-w05-l02-s03-b5",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Selection's min stores an index, not the smallest value. Insertion's key is saved before shifting, and short-circuit && prevents reading a negative index. These simple sorts can require roughly n² comparisons or moves on large inputs; use `Arrays.sort(a)` for ordinary Java programs. It sorts the supplied array in place, meaning it changes that array. If the original order matters, copy first. Sorting before a single search may cost more than linear search; sorting can be worthwhile when performing many searches over unchanged data."
        },
        {
          "id": "java21-w05-l02-s03-b6",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week05/sort.png",
          "alt": "Three sorting approaches on the same initial values.",
          "caption": "Three sorting approaches on the same initial values.",
          "equivalent": "Three sorting approaches on the same initial values."
        },
        {
          "id": "java21-w05-i06",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "java-collections",
          "simulation": "i06",
          "title": "Sorting animator",
          "instructions": "Predict the result, then step through the example.",
          "goal": "Predict how Java evaluates the example.",
          "accessibilityText": "Every step is shown as text and announced when it changes.",
          "actions": [
            "predict",
            "reset"
          ],
          "acceptanceTests": [
            "Reset returns to the initial state."
          ],
          "completionCondition": "review",
          "evidence": true
        },
        {
          "id": "java21-w05-l02-s03-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C06",
          "prompt": "What is the array after the first full bubble pass on [5,2,4]?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w05-i06",
        "java21-w05-l02-s03-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Sorting by comparison"
        }
      ]
    },
    {
      "id": "java21-w05-l03-s01",
      "title": "Two-dimensional arrays",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l03-s01-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A **two-dimensional array** in Java is an array whose elements are references to other arrays. Think of a table: each row is an inner array and each column position is an index within that row."
        },
        {
          "id": "java21-w05-l03-s01-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int[][] grid = {{2, 4, 6}, {8, 10, 12}};\nSystem.out.println(grid[1][2]); // 12\nfor (int r = 0; r < grid.length; r++) {\n    for (int c = 0; c < grid[r].length; c++) {\n        System.out.print(grid[r][c] + \" \");\n    }\n    System.out.println();\n}"
        },
        {
          "id": "java21-w05-l03-s01-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "The outer loop chooses a row. The inner loop visits every element in that row. The output is two rows: 2 4 6 and 8 10 12. grid.length is 2, whereas grid[0].length is 3. Java's `new int[2][3]` creates two inner arrays of length three, all filled with zeros. A matrix is a rectangular arrangement of numbers. Add two matrices element by element only if they have matching dimensions."
        },
        {
          "id": "java21-w05-l03-s01-b4",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week05/grid.png",
          "alt": "Rows and columns use separate indices.",
          "caption": "Rows and columns use separate indices.",
          "equivalent": "Rows and columns use separate indices."
        },
        {
          "id": "java21-w05-i07",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "java-collections",
          "simulation": "i07",
          "title": "Matrix explorer",
          "instructions": "Predict the result, then step through the example.",
          "goal": "Predict how Java evaluates the example.",
          "accessibilityText": "Every step is shown as text and announced when it changes.",
          "actions": [
            "predict",
            "reset"
          ],
          "acceptanceTests": [
            "Reset returns to the initial state."
          ],
          "completionCondition": "review",
          "evidence": true
        },
        {
          "id": "java21-w05-l03-s01-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C07",
          "prompt": "What are grid.length and grid[1][2] for the example?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w05-i07",
        "java21-w05-l03-s01-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Two-dimensional arrays"
        }
      ]
    },
    {
      "id": "java21-w05-l03-s02",
      "title": "Jagged arrays",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l03-s02-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A **jagged array** has inner arrays of different lengths. A weekly schedule might have two appointments Monday and four on Tuesday. Java allows this naturally."
        },
        {
          "id": "java21-w05-l03-s02-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "int[][] schedule = {{1, 2}, {}, {3, 4, 5}};\nint count = 0;\nfor (int[] row : schedule) {\n    count += row.length;\n}\nSystem.out.println(count); // 5"
        },
        {
          "id": "java21-w05-l03-s02-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Never assume all rows have the length of row zero. Use the current row's length. An empty row is different from a null row: an empty row exists but contains zero elements; a null row has no inner array, and reading its length throws NullPointerException. `new int[3][]` creates an outer array with three null references; assign each inner array before accessing it. In this week's exercises assume non-null rows unless stated otherwise."
        },
        {
          "id": "java21-w05-l03-s02-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C08",
          "prompt": "How many elements are in {{1,2},{},{3,4,5}}?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w05-l03-s02-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Jagged arrays"
        }
      ]
    },
    {
      "id": "java21-w05-l04-s01",
      "title": "ArrayList",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l04-s01-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "An array has fixed length. An **ArrayList** is a library-provided ordered collection that can grow or shrink when elements are added or removed. It stores references, so use wrapper types such as Integer instead of int. The angle brackets specify the type of element the list accepts; this is a first encounter with generics, studied fully in Week 11."
        },
        {
          "id": "java21-w05-l04-s01-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "import java.util.ArrayList;\npublic class ListDemo {\n    public static void main(String[] args) {\n        ArrayList<String> names = new ArrayList<>();\n        names.add(\"Lerato\");\n        names.add(\"Mpho\");\n        names.add(1, \"Neo\");\n        names.set(0, \"Thabo\");\n        names.remove(2);\n        System.out.println(names);\n        System.out.println(names.size());\n    }\n}"
        },
        {
          "id": "java21-w05-l04-s01-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Output: `[Thabo, Neo]` followed by `2`. add appends or inserts; set replaces an existing element; remove deletes and shifts later elements left; get reads by index; size() counts elements. `contains` checks whether an equal element exists, `indexOf` returns the first matching index or -1. `isEmpty()` tests size zero, `clear()` removes all elements. Insertion permits index size(), whereas get, set and remove by index require index less than size(). A list can reserve extra internal storage, but capacity is not the same as size; never read reserved unused positions."
        },
        {
          "id": "java21-w05-l04-s01-b4",
          "contentVersion": "1.0",
          "type": "figure",
          "src": "/img/courses/java21/week05/list.png",
          "alt": "Insertion shifts following elements to the right.",
          "caption": "Insertion shifts following elements to the right.",
          "equivalent": "Insertion shifts following elements to the right."
        },
        {
          "id": "java21-w05-i08",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "java-collections",
          "simulation": "i08",
          "title": "List editor",
          "instructions": "Predict the result, then step through the example.",
          "goal": "Predict how Java evaluates the example.",
          "accessibilityText": "Every step is shown as text and announced when it changes.",
          "actions": [
            "predict",
            "reset"
          ],
          "acceptanceTests": [
            "Reset returns to the initial state."
          ],
          "completionCondition": "review",
          "evidence": true
        },
        {
          "id": "java21-w05-l04-s01-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C09",
          "prompt": "What is the list after adding A, B, C, then removing index 1?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w05-i08",
        "java21-w05-l04-s01-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "ArrayList"
        }
      ]
    },
    {
      "id": "java21-w05-l04-s02",
      "title": "Choosing arrays or lists",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l04-s02-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Use an array when the number of positions is fixed, such as a 3×3 game board. Use an ArrayList when records are added and removed, such as contacts. Both support indexed access. Arrays can hold primitive values directly; lists use wrapper objects with autoboxing. An ArrayList<Integer> has two remove overloads: remove(1) removes index 1, while remove(Integer.valueOf(1)) removes the first equal value 1. When removing while traversing, avoid a forward loop that skips shifted values. A reverse indexed loop can safely remove matching entries. Do not structurally modify a list inside an enhanced for loop; it may throw ConcurrentModificationException."
        },
        {
          "id": "java21-w05-l04-s02-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "ArrayList<Integer> values = new ArrayList<>();\nvalues.add(1); values.add(2); values.add(1);\nfor (int i = values.size() - 1; i >= 0; i--) {\n    if (values.get(i) == 1) values.remove(i);\n}"
        },
        {
          "id": "java21-w05-l04-s02-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "The result is [2]. Here get(i) is unboxed for comparison with int 1; the example assumes no null elements. For objects such as Strings use equals to compare contents."
        },
        {
          "id": "java21-w05-l04-s02-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C10",
          "prompt": "On [10,20,10], what does remove(Integer.valueOf(10)) leave?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w05-l04-s02-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Choosing arrays or lists"
        }
      ]
    },
    {
      "id": "java21-w05-l04-s03",
      "title": "Arrays as method inputs and command-line arguments",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l04-s03-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "The `String[] args` parameter of main holds command-line arguments. Running `java ArgsDemo Ada 42` supplies two Strings, not an int. Always check length before access. Parse numeric text with `Integer.parseInt` only after validating it or handling possible invalid input (exceptions receive deeper treatment in Week 9)."
        },
        {
          "id": "java21-w05-l04-s03-b2",
          "contentVersion": "1.0",
          "type": "code",
          "text": "public class ArgsDemo {\n    public static void main(String[] args) {\n        if (args.length == 0) {\n            System.out.println(\"Supply a name\");\n        } else {\n            System.out.println(\"Hello \" + args[0]);\n        }\n    }\n}"
        },
        {
          "id": "java21-w05-l04-s03-b3",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "A method receiving an array can compute a value without altering it, or deliberately modify elements. Document which behaviour it promises. For a contact book, parallel lists can store names and phone strings in matching positions. Keep their sizes equal and perform every insertion/deletion on both. Phone numbers are identifiers, not quantities to calculate with: use Strings to preserve leading zeros. This is a temporary design before classes and objects in Week 6."
        },
        {
          "id": "java21-w05-l04-s03-checkpoint",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Checkpoint C11",
          "prompt": "What does ArgsDemo print with no command-line arguments?",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w05-l04-s03-checkpoint"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Arrays as method inputs and command-line arguments"
        }
      ]
    },
    {
      "id": "java21-w05-lab01-screen",
      "title": "Grade statistics",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-lab01",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Grade statistics",
          "prompt": "Create `static double average(int[] marks)`, `static int min(int[] marks)` and `static int max(int[] marks)`. Assume nonempty arrays of integer marks from 0 to 100. Start min and max from the first element; starting min at zero would be wrong for all-positive marks. Loop over marks, update total and extrema. Convert the total to double before dividing. Test [70,80,90], [0], [100,0] and repeated values. Expected sample: average 80.0, min 70, max 90. For empty input, the console application should report that no marks were supplied rather than invoke these methods.",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "GradeStats.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        }
      ],
      "requiredActivityIds": [
        "java21-w05-lab01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Grade statistics"
        }
      ]
    },
    {
      "id": "java21-w05-lab02-screen",
      "title": "Matrix addition",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-lab02",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Matrix addition",
          "prompt": "Write `static int[][] add(int[][] a,int[][] b)` for non-null rectangular matrices of the same shape with small integer entries. Use a new result matrix (do not modify either input). For each row and column, add matching cells. The sample [[1,2],[3,4]] plus [[5,6],[7,8]] gives [[6,8],[10,12]]. Test rectangular 2×3, single cell and zero values. At the application boundary, report mismatched dimensions; empty outer matrices may be represented by an empty result.",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "MatrixAdd.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        }
      ],
      "requiredActivityIds": [
        "java21-w05-lab02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Matrix addition"
        }
      ]
    },
    {
      "id": "java21-w05-lab03-screen",
      "title": "Tic-tac-toe board",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-lab03",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Tic-tac-toe board",
          "prompt": "Build a 3×3 char array, initially filled with '.', meaning an empty position. Write `static boolean place(char[][] board,int row,int col,char mark)` that rejects out-of-range coordinates, occupied positions and marks other than X or O, without changing the board. Write a display method showing the rows. Test placing X at (0,0), attempting O at the same position, attempting (3,0), then placing O at (1,1). This is a board lab, not a full game; winning logic is an optional extension.",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Board.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        }
      ],
      "requiredActivityIds": [
        "java21-w05-lab03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Tic-tac-toe board"
        }
      ]
    },
    {
      "id": "java21-w05-practice",
      "title": "Practice set",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-p01",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Practice 01",
          "prompt": "Predict the value of `new int[3][2].length`.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true
        },
        {
          "id": "java21-w05-p02",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Practice 02",
          "prompt": "Write `static int sum(int[] a)` that returns the sum (zero for empty; assume sums fit in int).",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Practice.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        },
        {
          "id": "java21-w05-p03",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Practice 03",
          "prompt": "Write `static int count(int[] a,int target)` returning the number of equal elements.",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Practice.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        },
        {
          "id": "java21-w05-p04",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Practice 04",
          "prompt": "Write `static int[] reversed(int[] a)` returning an independent reversed array without modifying a.",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Practice.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        },
        {
          "id": "java21-w05-p05",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Practice 05",
          "prompt": "Trace linear search on [9,4,6] for target 6: list examined indices and returned index.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true
        },
        {
          "id": "java21-w05-p06",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Practice 06",
          "prompt": "What does Arrays.binarySearch(new int[]{2,4,6},5) return? Explain.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true
        },
        {
          "id": "java21-w05-p07",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Practice 07",
          "prompt": "Write `static int totalCells(int[][] a)` for non-null jagged rows.",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Practice.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        },
        {
          "id": "java21-w05-p08",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Practice 08",
          "prompt": "Write `static void removeZeros(ArrayList<Integer> a)` removing every zero, preserving other order (no null entries).",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Practice.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        },
        {
          "id": "java21-w05-p09",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Practice 09",
          "prompt": "Write `static int[] sortedCopy(int[] a)` using Arrays.copyOf and Arrays.sort, without changing a.",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Practice.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        }
      ],
      "requiredActivityIds": [
        "java21-w05-p01",
        "java21-w05-p02",
        "java21-w05-p03",
        "java21-w05-p04",
        "java21-w05-p05",
        "java21-w05-p06",
        "java21-w05-p07",
        "java21-w05-p08",
        "java21-w05-p09"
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
      "id": "java21-w05-quiz",
      "title": "Weekly quiz",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-weekly-quiz",
          "contentVersion": "1.0",
          "type": "checkpoint",
          "title": "Week 5 quiz",
          "grading": "server",
          "threshold": 0.8,
          "questions": [
            {
              "id": "q01",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which is the last valid index of an array of length 6?",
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
                  "text": "7"
                },
                {
                  "id": "d",
                  "text": "1"
                }
              ]
            },
            {
              "id": "q02",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is the default int array element?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "null"
                },
                {
                  "id": "b",
                  "text": "-1"
                },
                {
                  "id": "c",
                  "text": "0"
                },
                {
                  "id": "d",
                  "text": "undefined"
                }
              ]
            },
            {
              "id": "q03",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does b = a copy when a is an array variable?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "reference"
                },
                {
                  "id": "b",
                  "text": "all elements into a new array"
                },
                {
                  "id": "c",
                  "text": "array length only"
                },
                {
                  "id": "d",
                  "text": "nothing"
                }
              ]
            },
            {
              "id": "q04",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is required by ordinary ascending binary search?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "no duplicates"
                },
                {
                  "id": "b",
                  "text": "sorted input"
                },
                {
                  "id": "c",
                  "text": "odd length"
                },
                {
                  "id": "d",
                  "text": "nonempty input"
                }
              ]
            },
            {
              "id": "q05",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which sort selects the smallest remaining element?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "bubble"
                },
                {
                  "id": "b",
                  "text": "insertion"
                },
                {
                  "id": "c",
                  "text": "linear search"
                },
                {
                  "id": "d",
                  "text": "selection"
                }
              ]
            },
            {
              "id": "q06",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does grid[r].length represent?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "number of rows"
                },
                {
                  "id": "b",
                  "text": "number of columns in row r"
                },
                {
                  "id": "c",
                  "text": "total cells"
                },
                {
                  "id": "d",
                  "text": "byte size"
                }
              ]
            },
            {
              "id": "q07",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which method reads an ArrayList element?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "get"
                },
                {
                  "id": "b",
                  "text": "add"
                },
                {
                  "id": "c",
                  "text": "size"
                },
                {
                  "id": "d",
                  "text": "clear"
                }
              ]
            },
            {
              "id": "q08",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which declaration is valid?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "ArrayList<int>"
                },
                {
                  "id": "b",
                  "text": "ArrayList<Integer>"
                },
                {
                  "id": "c",
                  "text": "ArrayList<integer>"
                },
                {
                  "id": "d",
                  "text": "int<ArrayList>"
                }
              ]
            },
            {
              "id": "q09",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "On [A,B,C], what does remove(0) leave?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "[A,C]"
                },
                {
                  "id": "b",
                  "text": "[A,B]"
                },
                {
                  "id": "c",
                  "text": "[B,C]"
                },
                {
                  "id": "d",
                  "text": "[C]"
                }
              ]
            },
            {
              "id": "q10",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does Arrays.sort(intArray) do?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "always creates a new array"
                },
                {
                  "id": "b",
                  "text": "searches"
                },
                {
                  "id": "c",
                  "text": "returns the smallest number"
                },
                {
                  "id": "d",
                  "text": "changes the supplied array into ascending order"
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w05-weekly-quiz"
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
      "id": "java21-w05-assignment-screen",
      "title": "Project 1 | Console Contact Book",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-assignment-b1",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Build a console application with two parallel ArrayLists of Strings, one for names and one for phone numbers. Use methods, loops, Scanner and conditionals; do not introduce custom record classes yet. Use fictional contacts only. Store data in memory for this project; persistence arrives in Week 9. Menu: 1 add, 2 search, 3 edit, 4 delete, 5 list, 0 exit. Read complete lines. Reject blank names or phone strings; trim surrounding whitespace. Exact duplicate names are allowed; search case-insensitively by name substring and show numbered matches. Edit/delete by displayed one-based number, validating it before converting to index. List all contacts in insertion order; show an empty-state message. On invalid menu input or invalid number, report an error and continue. On end-of-input exit gracefully. Preserve paired-list size and alignment. Do not print real personal information in examples or screenshots."
        },
        {
          "id": "java21-w05-assignment-b2",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "Milestones: implement list/add first; then search; then edit/delete; then validate input and test empty lists, invalid choices, duplicate names and leading-zero phone numbers. Submit source and README with compile/run commands, design explanation, test evidence and known limitations. Rubric: correctness 50%, structure 20%, readability 15%, README/testing 15%. The project counts for 10% of the entire course grade. Alternate designs using arrays are acceptable if they provide equivalent behaviour."
        },
        {
          "id": "java21-w05-assignment",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Submit the contact book",
          "prompt": "Submit your source and README with compile and run commands, design explanation, fictional test evidence and known limitations.",
          "componentType": "coding",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "ContactBook.java",
          "starter": "",
          "runInstructions": "Compile locally in Java 21 and record your actual run results."
        }
      ],
      "requiredActivityIds": [
        "java21-w05-assignment"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Project 1 | Console Contact Book"
        }
      ]
    },
    {
      "id": "java21-w05-exam",
      "title": "Foundations checkpoint exam",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-exam-instructions",
          "contentVersion": "1.0",
          "type": "prose",
          "text": "30 questions, 90 minutes, one point each. Covers Weeks 1–5. Submit before viewing solutions. The proposed mastery target is 24/30; do not add a separate weighted component to the syllabus grading scheme. Review weaker topics and retry a fresh attempt. No requirement to complete faster than the allotted time."
        },
        {
          "id": "java21-w05-exam-assessment",
          "contentVersion": "1.0",
          "type": "checkpoint",
          "title": "Foundations exam",
          "grading": "server",
          "threshold": 0.8,
          "questions": [
            {
              "id": "e01",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which tool compiles Java source?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "JVM"
                },
                {
                  "id": "b",
                  "text": "javac"
                },
                {
                  "id": "c",
                  "text": "java"
                },
                {
                  "id": "d",
                  "text": "Scanner"
                }
              ]
            },
            {
              "id": "e02",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What executes bytecode?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "javac alone"
                },
                {
                  "id": "b",
                  "text": "Git"
                },
                {
                  "id": "c",
                  "text": "JVM"
                },
                {
                  "id": "d",
                  "text": "Text editor"
                }
              ]
            },
            {
              "id": "e03",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which file normally contains public class Main?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "main.txt"
                },
                {
                  "id": "b",
                  "text": "Main.class only"
                },
                {
                  "id": "c",
                  "text": "Java.java"
                },
                {
                  "id": "d",
                  "text": "Main.java"
                }
              ]
            },
            {
              "id": "e04",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which method is the conventional Java 21 entry point?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "public void start()"
                },
                {
                  "id": "b",
                  "text": "int main()"
                },
                {
                  "id": "c",
                  "text": "void print()"
                },
                {
                  "id": "d",
                  "text": "public static void main(String[] args)"
                }
              ]
            },
            {
              "id": "e05",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does print do differently from println?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "Does not append a line separator"
                },
                {
                  "id": "b",
                  "text": "Always prints integers"
                },
                {
                  "id": "c",
                  "text": "Compiles code"
                },
                {
                  "id": "d",
                  "text": "Adds two newlines"
                }
              ]
            },
            {
              "id": "e06",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is 7 / 2 with int operands?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "2"
                },
                {
                  "id": "b",
                  "text": "3"
                },
                {
                  "id": "c",
                  "text": "3.5"
                },
                {
                  "id": "d",
                  "text": "4"
                }
              ]
            },
            {
              "id": "e07",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which type represents true or false?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "double"
                },
                {
                  "id": "b",
                  "text": "String"
                },
                {
                  "id": "c",
                  "text": "boolean"
                },
                {
                  "id": "d",
                  "text": "char"
                }
              ]
            },
            {
              "id": "e08",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is the result of 2 + 3 * 4?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "24"
                },
                {
                  "id": "b",
                  "text": "9"
                },
                {
                  "id": "c",
                  "text": "14"
                },
                {
                  "id": "d",
                  "text": "20"
                }
              ]
            },
            {
              "id": "e09",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is the value of int x=5; x+=2;?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "5"
                },
                {
                  "id": "b",
                  "text": "2"
                },
                {
                  "id": "c",
                  "text": "10"
                },
                {
                  "id": "d",
                  "text": "7"
                }
              ]
            },
            {
              "id": "e10",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does final int x=3 prevent?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "Reassignment of x"
                },
                {
                  "id": "b",
                  "text": "Reading x"
                },
                {
                  "id": "c",
                  "text": "Printing x"
                },
                {
                  "id": "d",
                  "text": "Declaring another variable"
                }
              ]
            },
            {
              "id": "e11",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which expression is true for x=5?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "x != 5"
                },
                {
                  "id": "b",
                  "text": "x >= 5"
                },
                {
                  "id": "c",
                  "text": "x > 5"
                },
                {
                  "id": "d",
                  "text": "x < 5"
                }
              ]
            },
            {
              "id": "e12",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "How often does a do-while body execute at minimum?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "Forever"
                },
                {
                  "id": "b",
                  "text": "Once"
                },
                {
                  "id": "c",
                  "text": "Zero times"
                },
                {
                  "id": "d",
                  "text": "Twice"
                }
              ]
            },
            {
              "id": "e13",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does break do in an ordinary loop?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "Skips only current iteration"
                },
                {
                  "id": "b",
                  "text": "Ends the JVM"
                },
                {
                  "id": "c",
                  "text": "Exits the loop"
                },
                {
                  "id": "d",
                  "text": "Restarts the loop"
                }
              ]
            },
            {
              "id": "e14",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "How many times does for(int i=0;i<4;i++) run?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "3"
                },
                {
                  "id": "b",
                  "text": "5"
                },
                {
                  "id": "c",
                  "text": "0"
                },
                {
                  "id": "d",
                  "text": "4"
                }
              ]
            },
            {
              "id": "e15",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does continue do in a for loop?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "Skips rest of current iteration and proceeds to update"
                },
                {
                  "id": "b",
                  "text": "Exits the program"
                },
                {
                  "id": "c",
                  "text": "Repeats initialization"
                },
                {
                  "id": "d",
                  "text": "Deletes the counter"
                }
              ]
            },
            {
              "id": "e16",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is a parameter?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "Named input in method declaration"
                },
                {
                  "id": "b",
                  "text": "Value always returned"
                },
                {
                  "id": "c",
                  "text": "Class filename"
                },
                {
                  "id": "d",
                  "text": "Console output"
                }
              ]
            },
            {
              "id": "e17",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does void indicate?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "A null result"
                },
                {
                  "id": "b",
                  "text": "No return value"
                },
                {
                  "id": "c",
                  "text": "Zero result"
                },
                {
                  "id": "d",
                  "text": "An empty String"
                }
              ]
            },
            {
              "id": "e18",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is a recursion base case?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "A constructor"
                },
                {
                  "id": "b",
                  "text": "An array index"
                },
                {
                  "id": "c",
                  "text": "A case that returns without further recursion"
                },
                {
                  "id": "d",
                  "text": "A loop counter"
                }
              ]
            },
            {
              "id": "e19",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does \"Java\".substring(1,3) produce?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "ava"
                },
                {
                  "id": "b",
                  "text": "Ja"
                },
                {
                  "id": "c",
                  "text": "jav"
                },
                {
                  "id": "d",
                  "text": "av"
                }
              ]
            },
            {
              "id": "e20",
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
                  "text": "++"
                },
                {
                  "id": "c",
                  "text": "length"
                },
                {
                  "id": "d",
                  "text": "equals"
                }
              ]
            },
            {
              "id": "e21",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does new int[5].length return?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "5"
                },
                {
                  "id": "b",
                  "text": "4"
                },
                {
                  "id": "c",
                  "text": "0"
                },
                {
                  "id": "d",
                  "text": "6"
                }
              ]
            },
            {
              "id": "e22",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is the first index of a nonempty array?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "length"
                },
                {
                  "id": "b",
                  "text": "0"
                },
                {
                  "id": "c",
                  "text": "1"
                },
                {
                  "id": "d",
                  "text": "-1"
                }
              ]
            },
            {
              "id": "e23",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is the default boolean array element?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "null"
                },
                {
                  "id": "b",
                  "text": "1"
                },
                {
                  "id": "c",
                  "text": "false"
                },
                {
                  "id": "d",
                  "text": "true"
                }
              ]
            },
            {
              "id": "e24",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What happens at index equal to array length?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "Returns last element"
                },
                {
                  "id": "b",
                  "text": "Array grows"
                },
                {
                  "id": "c",
                  "text": "ArrayIndexOutOfBoundsException"
                },
                {
                  "id": "d",
                  "text": "Returns zero"
                }
              ]
            },
            {
              "id": "e25",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which search works on unsorted input?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "Ascending binary search"
                },
                {
                  "id": "b",
                  "text": "Neither"
                },
                {
                  "id": "c",
                  "text": "Arrays.sort"
                },
                {
                  "id": "d",
                  "text": "Linear search"
                }
              ]
            },
            {
              "id": "e26",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does Arrays.copyOf(a,a.length) create?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "A distinct array containing copied elements"
                },
                {
                  "id": "b",
                  "text": "An alias only"
                },
                {
                  "id": "c",
                  "text": "A sorted array"
                },
                {
                  "id": "d",
                  "text": "A list"
                }
              ]
            },
            {
              "id": "e27",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does grid.length count for int[][] grid?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "Bytes"
                },
                {
                  "id": "b",
                  "text": "Outer array elements (rows)"
                },
                {
                  "id": "c",
                  "text": "All cells"
                },
                {
                  "id": "d",
                  "text": "Columns in first row"
                }
              ]
            },
            {
              "id": "e28",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "Which ArrayList method counts elements?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "capacity()"
                },
                {
                  "id": "b",
                  "text": "size()"
                },
                {
                  "id": "c",
                  "text": "length"
                },
                {
                  "id": "d",
                  "text": "length()"
                }
              ]
            },
            {
              "id": "e29",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What does remove(0) do to [A,B,C]?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "Leaves [A,B]"
                },
                {
                  "id": "b",
                  "text": "Leaves []"
                },
                {
                  "id": "c",
                  "text": "Leaves [B,C]"
                },
                {
                  "id": "d",
                  "text": "Leaves [A,C]"
                }
              ]
            },
            {
              "id": "e30",
              "objectiveId": "objective",
              "type": "single-choice",
              "prompt": "What is the type of args[0] in main(String[] args)?",
              "points": 1,
              "options": [
                {
                  "id": "a",
                  "text": "int"
                },
                {
                  "id": "b",
                  "text": "char"
                },
                {
                  "id": "c",
                  "text": "boolean"
                },
                {
                  "id": "d",
                  "text": "String"
                }
              ]
            }
          ],
          "durationMinutes": 90
        }
      ],
      "requiredActivityIds": [
        "java21-w05-exam-assessment"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Foundations checkpoint exam"
        }
      ]
    },
    {
      "id": "java21-w05-teachback-screen",
      "title": "Teach-back T01",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-teachback",
          "contentVersion": "1.0",
          "type": "practice",
          "title": "Teach-back",
          "prompt": "Explain arrays versus ArrayList, zero-based indexing, and a suitable use case for each.",
          "componentType": "rubric",
          "grading": "formative",
          "objectiveId": "objective",
          "rubric": [
            "Use the supplied model and criteria to review your response."
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w05-teachback"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Teach-back T01"
        }
      ]
    }
  ],
  "groups": [
    {
      "id": "java21-w05-group-1",
      "title": "Week introduction",
      "screenIds": [
        "java21-w05-intro"
      ]
    },
    {
      "id": "java21-w05-group-2",
      "title": "Lesson 5.1 — Storing collections of values",
      "screenIds": [
        "java21-w05-l01-s01",
        "java21-w05-l01-s02",
        "java21-w05-l01-s03"
      ]
    },
    {
      "id": "java21-w05-group-3",
      "title": "Lesson 5.2 — Searching and sorting",
      "screenIds": [
        "java21-w05-l02-s01",
        "java21-w05-l02-s02",
        "java21-w05-l02-s03"
      ]
    },
    {
      "id": "java21-w05-group-4",
      "title": "Lesson 5.3 — Rows, columns and nested arrays",
      "screenIds": [
        "java21-w05-l03-s01",
        "java21-w05-l03-s02"
      ]
    },
    {
      "id": "java21-w05-group-5",
      "title": "Lesson 5.4 — Resizable lists and application design",
      "screenIds": [
        "java21-w05-l04-s01",
        "java21-w05-l04-s02",
        "java21-w05-l04-s03"
      ]
    },
    {
      "id": "java21-w05-group-6",
      "title": "Guided laboratories",
      "screenIds": [
        "java21-w05-lab01-screen",
        "java21-w05-lab02-screen",
        "java21-w05-lab03-screen"
      ]
    },
    {
      "id": "java21-w05-group-7",
      "title": "Practice set",
      "screenIds": [
        "java21-w05-practice"
      ]
    },
    {
      "id": "java21-w05-group-8",
      "title": "Weekly quiz",
      "screenIds": [
        "java21-w05-quiz"
      ]
    },
    {
      "id": "java21-w05-group-9",
      "title": "Project 1 | Console Contact Book",
      "screenIds": [
        "java21-w05-assignment-screen"
      ]
    },
    {
      "id": "java21-w05-group-10",
      "title": "Foundations checkpoint exam",
      "screenIds": [
        "java21-w05-exam"
      ]
    },
    {
      "id": "java21-w05-group-11",
      "title": "Teach-back T01",
      "screenIds": [
        "java21-w05-teachback-screen"
      ]
    }
  ]
};
