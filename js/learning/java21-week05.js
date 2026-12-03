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
          "id": "java21-w05-intro-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "MORE Education • Java Foundations • Clarity-First Edition",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-intro-clarity-2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Welcome to Week 05",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-intro-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a school with hundreds of students. Each student has a mark, a name and other information. Writing one variable for every mark would quickly become difficult to manage.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-intro-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This week you will learn how Java helps us keep related values together. You will also learn how to find a value, put values in order and build a small contact book. These skills will help you write larger programs without repeating hundreds of instructions.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-intro-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You need the knowledge from Weeks 01–04: variables, data types, conditions, loops, methods and Strings. If you cannot remember how a loop works, revisit Week 03 before starting the searching lessons.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-intro-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Plan about three hours for lessons, two for labs, two for practice, 30 minutes for the quiz, 90 minutes for the Foundations exam, plus project work. Take breaks and repeat experiments when needed. Understanding matters more than speed.",
          "format": "lesson-markdown"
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
      "countsTowardMastery": false,
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-l01-s01",
      "title": "Why arrays exist",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l01-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why do we need more than one value?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine you are a teacher recording marks for five students. You could create five variables called mark1, mark2, and so on. But what would happen if you had 100 students? You would need 100 names. You would also need a way to calculate their total without writing the same instruction 100 times.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java has a better way to keep related values together. An **array** is an object that holds a fixed number of values of the same declared type. For now, think of an object as a piece of information that Java creates and manages. We will study objects properly in Week 06.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s01-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Each value in an array is called an **element**. The numbered position of an element is called an **index**. Java starts counting positions from 0, not 1. The first value is at index 0, the second at index 1, and the third at index 2.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s01-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Create an array of marks",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s01-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int[] marks = {85, 72, 96, 64, 90};\nSystem.out.println(marks[2]);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w05-l01-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first line tells Java to create an array of five whole numbers. The `int` tells us the type of each element. The `[]` after `int` tells us that this is an array type, not a single integer. `marks` is the name. The braces contain the five starting values, separated by commas.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s01-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The second line asks Java for the value at index 2. Count from zero: 85 is index 0, 72 is index 1, and 96 is index 2. The result printed on screen is `96`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s01-clarity-9",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week05-clarity/index.svg",
          "fallbackSrc": "/img/courses/java21/week05-clarity/index.png",
          "alt": "Five elements with indices 0 through 4.",
          "caption": "Five elements with indices 0 through 4.",
          "equivalent": "Five elements with indices 0 through 4.",
          "showEquivalent": false
        },
        {
          "id": "java21-w05-l01-s01-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How many positions are there?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s01-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The **length** of an array is the number of elements it contains. `marks.length` gives 5. The last valid index is 4, because we started counting from zero. In general, a nonempty array has valid indices from 0 through length minus 1. An empty array has no valid indices at all.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s01-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Notice the difference between `marks.length` and the String method `text.length()` from Week 04. Array length is read without parentheses. String length uses a method call with parentheses.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s01-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose index 2 in the experiment and predict the value before checking it. Then try the first position, the last position and a position outside the array. Watch how the highlighted cell changes. The index is a position, not the number stored in it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-i01",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week05-lab",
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
          "id": "java21-w05-l01-s01-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C01:** For the array above, what are its length and last valid index?",
          "format": "lesson-markdown"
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
          "reviewRequired": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-l01-s02",
      "title": "Creating, changing and traversing arrays",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l01-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if we do not know the starting values yet?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose we want to count how many books were borrowed on each of four days. At the start, there are no recorded loans. We can create four positions now and change their values later.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s02-clarity-3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int[] counts = new int[4];\ncounts[1] = 7;\nfor (int i = 0; i < counts.length; i++) {\n    System.out.println(counts[i]);\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w05-l01-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read the first instruction carefully. `new` asks Java to create an array. `int[4]` tells it to create four positions for integers. Java gives those four positions a starting value of zero. A starting value Java supplies automatically is called a **default value**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s02-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The second instruction changes the value at index 1 to 7. It does not change index 0 or any other element. The array now contains `[0, 7, 0, 0]`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s02-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Other element types have their own defaults. Numeric types start at zero. A boolean starts at `false`. A `char` starts at the zero character (not the printed digit '0'). A reference is a value that identifies an object; reference elements such as Strings start at `null`, meaning they do not identify an object yet. An uninitialized local variable is different: Java will not let you read it before assigning a value.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s02-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Visit every position using a loop",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We use a loop because there are four elements and we want to print each one. Visiting elements in order is called **traversal**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The loop starts with i = 0. Each time it runs, it checks whether i is smaller than the length. It prints counts[i], then increases i by one. When i reaches 4, the condition is false and the loop stops.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s02-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The output is four separate lines: `0`, `7`, `0`, `0`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Why did we use `<` rather than `<=`? The length is 4 but the final index is 3. Trying to read counts[4] causes Java to report an error while the program is running. This particular error is called **ArrayIndexOutOfBoundsException**. It tells us that the requested index lies outside the array. We will study exceptions in Week 09.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s02-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A shorter loop when we only need values",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s02-clarity-13",
          "type": "code",
          "contentVersion": "1.0",
          "text": "for (int value : counts) {\n    System.out.println(value);\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w05-l01-s02-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This is an **enhanced for loop**. Read the colon as “in”: for each integer value in counts, print it. Java handles the positions for us. It visits the same values, in the same order, and prints the same result.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use the first kind of loop when you need the index itself, or when you need to replace an element. Changing the local variable `value` in the enhanced loop does not replace an integer element in the array. The loop variable receives a copy of each integer.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s02-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An array of length zero is legal. Both loops run zero times for it. Do not try to read its first element.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s02-clarity-17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Watch the array change",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Predict the four printed values. Then step through creation, assignment and each loop visit. Notice that the loop stops before index 4.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-i02",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week05-lab",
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
          "id": "java21-w05-l01-s02-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C02:** What happens when an array of length 4 is accessed at index 4?",
          "format": "lesson-markdown"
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
          "reviewRequired": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-l01-s03",
      "title": "References, copying and method arguments",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l01-s03-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Does giving an array a second name make a second array?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s03-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Week 02, you saw that assigning an integer to another variable copies the number. Arrays behave differently. A variable that holds an array does not hold every element inside itself. It holds a **reference**: a value that identifies the array object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s03-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine two labels pointing to the same box. Making another label does not create another box. This is only a mental model; a Java reference is not a physical address you can read or use directly.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s03-clarity-4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int[] a = {3, 5};\nint[] b = a;\nb[0] = 9;\nint[] c = java.util.Arrays.copyOf(a, a.length);\nc[0] = 2;\nSystem.out.println(a[0]); // 9\nSystem.out.println(c[0]); // 2",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w05-l01-s03-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the three names",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s03-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first line creates an array containing 3 and 5. The reference to this array is placed in `a`. The second line copies that reference into `b`. There is still only one array. Two variables identifying the same object are sometimes called **aliases**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s03-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The third line sets the first element through `b` to 9. Since both names identify the same array, `a[0]` is now also 9.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s03-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "But what if we really want another array? Java supplies a library, meaning a collection of ready-made code we can use. `java.util.Arrays` is a class in that library that provides helpful methods for arrays. `copyOf(a, a.length)` creates a new array of the requested length and copies the elements from a.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s03-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Now c identifies a separate array containing 9 and 5. Setting c[0] to 2 changes only the new array. The program prints 9, then 2 on another line.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s03-clarity-10",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week05-clarity/copy.svg",
          "fallbackSrc": "/img/courses/java21/week05-clarity/copy.png",
          "alt": "Assignment shares an array; copyOf creates another array.",
          "caption": "Assignment shares an array; copyOf creates another array.",
          "equivalent": "Assignment shares an array; copyOf creates another array.",
          "showEquivalent": false
        },
        {
          "id": "java21-w05-l01-s03-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Compare, display and fill arrays",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s03-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`a == c` asks whether the references identify the same array. `Arrays.equals(a, c)` asks whether the two arrays contain equal corresponding elements. They are different questions. `Arrays.toString(a)` produces readable text such as `[9, 5]`. `Arrays.fill(a, 0)` writes zero into every element of a.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s03-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For primitive values such as int, copying creates independent elements. For an array of references, the new array contains copies of those references. It does not create new copies of the objects they identify. This is called a **shallow copy**. We will revisit this in Week 06.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s03-clarity-14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What happens when we give an array to a method?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s03-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java passes arguments by value, as you learned last week. For an array argument, the value being copied is the reference. The method can use its copy to change shared elements. If the method assigns a completely different array to its parameter, the caller's variable still holds its original reference.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s03-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When writing a method, tell its users whether it changes the input array or leaves it alone.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s03-clarity-17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try the two kinds of copying",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l01-s03-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Predict the final values of a[0] and c[0]. Step through the experiment. Count the array objects as well as the variables. Use Previous at the copy step to see when the second array appears.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-i03",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week05-lab",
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
          "id": "java21-w05-l01-s03-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C03:** If b = a and b[0] = 9, what is a[0], and why?",
          "format": "lesson-markdown"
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
          "reviewRequired": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-l02-s01",
      "title": "Linear search",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l02-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How would you find a number in a list?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine checking a row of numbered boxes to find a particular number. You can look inside each box, starting with the first, until you find it. The value you are looking for is called the **target**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A set of steps for solving a problem is called an **algorithm**. An algorithm should have a clear stopping point. The following algorithm checks the elements one by one, from the first to the last. It is called **linear search**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s01-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Write a search method",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s01-clarity-5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int linearSearch(int[] values, int target) {\n    for (int i = 0; i < values.length; i++) {\n        if (values[i] == target) return i;\n    }\n    return -1;\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w05-l02-s01-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The method receives an array called values and the number to find, called target. The loop starts at index 0 and moves one position forward at a time. The condition `values[i] == target` compares the current element with the requested number. If they match, `return i` sends its index back immediately. The method ends there.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If the loop reaches the end without a match, the method returns -1. We chose -1 to mean “not found.” It is not a valid array index. Never use this result to access an array unless you first check that the search succeeded.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s01-clarity-8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow a search by hand",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Take the array `[8, 3, 7, 3]` and search for 3. At index 0, 8 does not match. At index 1, 3 matches. The method returns 1. It does not continue to the second 3 at index 3.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If we search for 99, none of the values match, so the method examines every element and returns -1. An empty array returns -1 without checking any element.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s01-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Linear search works even if the values are not arranged in order. It is also useful when we need the first matching position in the original order. For a very long array, checking every element can take more work than we would like. The next screen shows how ordering the values can help.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s01-clarity-12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try different targets",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s01-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Predict the returned index, then step through the comparisons. Try 3, 7, 8 and 99. Pay attention to when the search stops.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-i04",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week05-lab",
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
          "id": "java21-w05-l02-s01-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C04:** For [8, 3, 7, 3], what index does linearSearch return for 3?",
          "format": "lesson-markdown"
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
          "reviewRequired": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-l02-s02",
      "title": "Binary search",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l02-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Can we skip some of the work?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose you are looking for page 120 in a book. You do not need to start at page 1. You can open near the middle. If you see page 80, you know the wanted page must be later. If you see page 160, you know it must be earlier.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This works because the pages are in order. We can use a similar idea with an array of numbers arranged from smallest to largest. This is called **ascending order**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s02-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Binary search** is a search algorithm that repeatedly removes about half of the remaining positions from consideration. Our version requires an array sorted in ascending order.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s02-clarity-5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Keep track of the remaining positions",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s02-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We use three index variables. `low` is the first position still being considered. `high` is the last position still being considered. Both endpoints are included. `mid` is the position near the middle.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s02-clarity-7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int binarySearch(int[] a, int target) {\n    int low = 0, high = a.length - 1;\n    while (low <= high) {\n        int mid = low + (high - low) / 2;\n        if (a[mid] == target) return mid;\n        if (a[mid] < target) low = mid + 1;\n        else high = mid - 1;\n    }\n    return -1;\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w05-l02-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The method begins with low at 0 and high at length minus 1. As long as low is no greater than high, at least one position remains. Calculate mid using `low + (high - low) / 2`. Integer division discards the fractional part, so we obtain a valid whole-number index. This formula also avoids a possible integer overflow from adding two large indices directly.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Compare the value at mid with the target. If they are equal, return mid. If the middle value is too small, no earlier value can be the target, so set low to mid + 1. If the middle value is too large, no later value can be the target, so set high to mid - 1. If low becomes greater than high, the range is empty. Return -1.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s02-clarity-10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Walk through an example",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Search for 12 in `[2, 4, 6, 8, 10, 12, 14]`. Initially low is 0 and high is 6. The middle index is 3, containing 8. Because 8 is smaller than 12, we can remove indices 0 through 3 from consideration. Now low is 4 and high is 6. The new middle index is 5, containing 12. Return 5.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s02-clarity-12",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week05-clarity/binary.svg",
          "fallbackSrc": "/img/courses/java21/week05-clarity/binary.png",
          "alt": "Binary search reduces the candidate range.",
          "caption": "Binary search reduces the candidate range.",
          "equivalent": "Binary search reduces the candidate range.",
          "showEquivalent": false
        },
        {
          "id": "java21-w05-l02-s02-clarity-13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "What if the target appears more than once? This version can return any matching index. It does not promise the first occurrence. If the array is empty, high begins at -1 and the loop is skipped.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s02-clarity-14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Java's built-in binary search",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s02-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`Arrays.binarySearch(a, target)` follows a different rule when the value is missing. It returns a negative number based on where the value would fit. The **insertion point** is the position where we could insert the missing value while keeping the array sorted.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s02-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For `[2,4,6]` and target 5, the insertion point is 2, just before 6. The library returns `-2 - 1`, which is -3. Our own method would return -1. Both indicate a missing target, but their meanings are not identical. Never use the negative number as an index.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s02-clarity-17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Experiment with the search range",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s02-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose a target and predict the index returned by our method. Step through the search, watching low, mid and high. Try a missing value and compare the custom result with the library result. Ask yourself why the same decisions would not be safe if the array were unsorted.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-i05",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week05-lab",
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
          "id": "java21-w05-l02-s02-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C05:** Why must the input to binary search be sorted?",
          "format": "lesson-markdown"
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
          "reviewRequired": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-l02-s03",
      "title": "Sorting by comparison",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l02-s03-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why put values in order?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine exam marks arriving as `[5, 2, 4]`. We want to arrange them from smallest to largest, which gives `[2, 4, 5]`. **Sorting** means arranging values in a chosen order.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Before learning three sorting algorithms, we need one small technique. A **swap** exchanges two elements. If we write a[0] = a[1] first, the original value at a[0] is lost unless we save it. A temporary variable is a variable used for a short time to hold a value. Save the first value, copy the second into the first position, then copy the saved value into the second position.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Bubble sort: compare neighbors",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Bubble sort compares neighboring values and swaps them when the left one is larger. A **pass** is one trip through the relevant part of the array. During a full pass, the largest remaining value moves to the end of that part.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static void bubble(int[] a) {\n    for (int end = a.length - 1; end > 0; end--) {\n        for (int j = 0; j < end; j++) {\n            if (a[j] > a[j + 1]) {\n                int temp = a[j];\n                a[j] = a[j + 1];\n                a[j + 1] = temp;\n            }\n        }\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w05-l02-s03-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The outer loop controls end, the last index of the portion we still need to sort. The inner loop compares a[j] with a[j+1]. If they are in the wrong order, the three instructions using temp exchange them. Once a pass ends, the largest remaining value is in its final position. Decrease end so the next pass does not need to visit that position.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try `[5,2,4]` by hand. Compare 5 and 2 and swap: `[2,5,4]`. Compare 5 and 4 and swap: `[2,4,5]`. The first pass is complete. The second pass compares 2 and 4 and needs no swap. Empty and single-element arrays need no comparisons.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Selection sort: choose the smallest remaining value",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine arranging books on a shelf by height. Look through the unsorted books, find the shortest one, and place it at the next position. Repeat with the books that remain. This is **selection sort**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static void selection(int[] a) {\n    for (int i = 0; i < a.length - 1; i++) {\n        int min = i;\n        for (int j = i + 1; j < a.length; j++) {\n            if (a[j] < a[min]) min = j;\n        }\n        int temp = a[i]; a[i] = a[min]; a[min] = temp;\n    }\n}\nstatic void insertion(int[] a) {\n    for (int i = 1; i < a.length; i++) {\n        int key = a[i], j = i - 1;\n        while (j >= 0 && a[j] > key) {\n            a[j + 1] = a[j]; j--;\n        }\n        a[j + 1] = key;\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w05-l02-s03-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In the selection method, i is the next position to fill. min holds the index of the smallest value found so far, not the value itself. The inner loop checks the remaining positions. Once it finishes, swap the smallest value into position i. Starting at `[5,2,4]`, the first pass finds 2 at index 1 and swaps it into index 0. The result is `[2,5,4]`. The next pass selects 4 and swaps it into index 1.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Insertion sort: grow a sorted beginning",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Think of arranging cards in your hand. Keep the cards already arranged on the left. Pick up the next card and move it into the right place among those cards. The sorted portion at the beginning of an array is called a **sorted prefix**. This is how **insertion sort** works.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Look at the insertion method in the code above. Save a[i] in `key` before shifting any values. Start j immediately to the left. While j is a valid index and its value is larger than key, move that value one place to the right. Decrease j. When the loop stops, place the saved key at j+1.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For `[5,2,4]`, save 2. Shift 5 right: the array temporarily looks like `[5,5,4]`. The 2 has not been lost because it is held in key. Insert it at index 0: `[2,5,4]`. Now save 4, shift 5 and insert 4: `[2,4,5]`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The order of `j >= 0 && a[j] > key` matters. Java checks the left side first and skips the right side when the left side is false. This is short-circuit evaluation from Week 02. It prevents a read at index -1.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-18",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week05-clarity/sort.svg",
          "fallbackSrc": "/img/courses/java21/week05-clarity/sort.png",
          "alt": "Three sorting approaches on the same initial values.",
          "caption": "Three sorting approaches on the same initial values.",
          "equivalent": "Three sorting approaches on the same initial values.",
          "showEquivalent": false
        },
        {
          "id": "java21-w05-l02-s03-clarity-19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Which sort should you use?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "These three algorithms are useful for learning how sorting works. With n elements, their work can grow roughly as n squared for difficult inputs. For example, doubling n can roughly quadruple the number of comparisons or moves. This is why we usually use Java's `Arrays.sort(a)` in everyday programs. It sorts the supplied array **in place**, meaning it changes that same array. If you need the old order, make a copy first.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sorting before one search might take more work than a linear search. If you need to perform many searches on unchanged data, sorting once and then using binary search may be worthwhile. We will study algorithm efficiency in more depth later.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-22",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Compare the algorithms yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l02-s03-clarity-23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use the animation to predict the first pass of each algorithm. Step through comparisons and swaps. In insertion sort, watch the separate key box. Do not assume each algorithm moves equal elements in the same way. The final values can match even when their paths differ.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-i06",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week05-lab",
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
          "id": "java21-w05-l02-s03-clarity-25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C06:** What is the array after the first full bubble pass on [5,2,4]?",
          "format": "lesson-markdown"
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
          "reviewRequired": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-l03-s01",
      "title": "Two-dimensional arrays",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l03-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if our information needs rows and columns?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Think of a classroom with two rows of three desks. To locate a desk, we need to know its row and its position in that row. One index is no longer enough.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java lets us create an array whose elements are references to other arrays. We call it a **two-dimensional array**. The outside array is called the outer array; each array inside it is an inner array. We can imagine the inner arrays as rows, and the positions within a row as columns.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s01-clarity-4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int[][] grid = {{2, 4, 6}, {8, 10, 12}};\nSystem.out.println(grid[1][2]); // 12\nfor (int r = 0; r < grid.length; r++) {\n    for (int c = 0; c < grid[r].length; c++) {\n        System.out.print(grid[r][c] + \" \");\n    }\n    System.out.println();\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w05-l03-s01-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The two pairs of square brackets in `int[][]` tell Java that we are working with arrays inside an array. The outside braces group the rows. Each inside pair of braces creates one row. Row 0 contains 2, 4 and 6. Row 1 contains 8, 10 and 12.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s01-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The expression `grid[1][2]` first selects row 1, then selects index 2 in that row. It prints 12. Remember that both indices start at zero.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s01-clarity-7",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week05-clarity/grid.svg",
          "fallbackSrc": "/img/courses/java21/week05-clarity/grid.png",
          "alt": "Rows and columns use separate indices.",
          "caption": "Rows and columns use separate indices.",
          "equivalent": "Rows and columns use separate indices.",
          "showEquivalent": false
        },
        {
          "id": "java21-w05-l03-s01-clarity-8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Count the rows and columns",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s01-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`grid.length` counts the elements of the outer array, so it gives 2. `grid[0].length` counts the elements in row 0, so it gives 3. `new int[2][3]` creates two rows, each containing three integer positions filled with zeros.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **matrix** is a rectangular arrangement of numbers. We can represent it with a two-dimensional array. To add two matrices, their number of rows and columns must match. Add values in matching positions and put each result in a new matrix.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s01-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Visit every cell",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s01-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The outer loop selects a row using r. The inner loop visits each position in that row using c. The inner loop must use grid[r].length, which is the length of the selected row. The call to println() after the inner loop starts a new line. The output first contains 12, then the rows `2 4 6` and `8 10 12` (with spaces after values).",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s01-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Explore the grid",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Select a row and column, predict the selected value and follow the highlighting. Change the row and notice that the row length belongs to that specific inner array. The next screen explains why different rows can have different lengths.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-i07",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week05-lab",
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
          "id": "java21-w05-l03-s01-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C07:** What are grid.length and grid[1][2] for the example?",
          "format": "lesson-markdown"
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
          "reviewRequired": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-l03-s02",
      "title": "Jagged arrays",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l03-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Must all rows have the same length?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a weekly schedule. Monday has two appointments, Tuesday has none, and Wednesday has three. Making every row three positions long would leave unused places. Java allows us to make inner arrays of different lengths.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **jagged array** is a two-dimensional array whose rows have different lengths.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s02-clarity-4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int[][] schedule = {{1, 2}, {}, {3, 4, 5}};\nint count = 0;\nfor (int[] row : schedule) {\n    count += row.length;\n}\nSystem.out.println(count); // 5",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w05-l03-s02-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In this example the outer array contains three rows. The first contains 1 and 2. The second is empty. The third contains 3, 4 and 5. The length of the whole outer array is 3, but there are five integer values across the rows.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s02-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The enhanced for loop visits each inner array. The variable row receives a reference to that inner array. We add row.length to count. The total changes from 0 to 2, then stays 2, then becomes 5. The output is `5`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s02-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "An empty row is not a missing row",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s02-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An empty array exists and has length zero. A null reference does not identify any array at all. If you try to read the length of a null row, Java reports a `NullPointerException`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`new int[3][]` creates an outer array with space for three references, all initially null. It does not create the inner arrays. Assign an array to each position before using it. For this week's exercises, assume rows are not null unless the question says otherwise.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s02-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Never assume every row has the same length as row 0. When visiting a jagged array, use the length of the row you are currently visiting.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l03-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C08:** How many elements are in {{1,2},{},{3,4,5}}?",
          "format": "lesson-markdown"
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
          "reviewRequired": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-l04-s01",
      "title": "ArrayList",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l04-s01-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if the number of values changes?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s01-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose we keep a list of students in a club. Three students join today, but five more might join next week. An array has a fixed length. We could make a larger array and copy values into it whenever we need more room. Java already provides a tool that handles this work for us.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s01-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **ArrayList** is a ready-made Java collection that keeps elements in order and can grow or shrink as we add and remove them. A collection is a group of values that we manage together. An ArrayList uses references to objects. For primitive values like int, we use a wrapper type such as Integer, which represents the number as an object. Java can perform the conversion automatically, as you saw in Week 02.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s01-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Create and change a list",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s01-clarity-5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "import java.util.ArrayList;\npublic class ListDemo {\n    public static void main(String[] args) {\n        ArrayList<String> names = new ArrayList<>();\n        names.add(\"Lerato\");\n        names.add(\"Mpho\");\n        names.add(1, \"Neo\");\n        names.set(0, \"Thabo\");\n        names.remove(2);\n        System.out.println(names);\n        System.out.println(names.size());\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w05-l04-s01-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The import line tells Java where to find the ArrayList class. `ArrayList<String>` describes a list whose elements are Strings. The angle brackets specify the type of element we want to store. This feature is called **generics**; we will study it fully in Week 11. `new ArrayList<>()` creates an empty list.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s01-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Follow the instructions in order. Add Lerato: `[Lerato]`. Add Mpho: `[Lerato, Mpho]`. Insert Neo at index 1: `[Lerato, Neo, Mpho]`. Replace the element at index 0 with Thabo: `[Thabo, Neo, Mpho]`. Remove index 2: `[Thabo, Neo]`. Java prints that list and then prints 2 on the next line.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s01-clarity-8",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week05-clarity/list.svg",
          "fallbackSrc": "/img/courses/java21/week05-clarity/list.png",
          "alt": "Insertion shifts following elements to the right.",
          "caption": "Insertion shifts following elements to the right.",
          "equivalent": "Insertion shifts following elements to the right.",
          "showEquivalent": false
        },
        {
          "id": "java21-w05-l04-s01-clarity-9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Learn the methods one at a time",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s01-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`add(value)` appends a value to the end. `add(index, value)` inserts it at a particular position, moving later elements to the right. `set(index, value)` replaces a value without increasing the size. `remove(index)` removes a value and moves later elements left. `get(index)` reads a value without removing it. `size()` gives the number of elements currently stored.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s01-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`contains(value)` checks whether an equal element exists. `indexOf(value)` gives the first matching index, or -1 if there is no match. `isEmpty()` asks whether the list contains zero elements. `clear()` removes all elements.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s01-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A list with size 3 has valid read, replace and remove positions 0, 1 and 2. Inserting at position 3 is also allowed because it adds a new final element. Inserting beyond 3 is not allowed. A list may keep extra internal storage for future additions; this reserved space is called its capacity. Capacity is not the same as size, and unused positions are not valid elements to read.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s01-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try the list editor",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s01-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Predict what happens when X is inserted at index 1 of `[A,B,C]`. Step through the shifts. Then try append, replace and remove. Compare the size before and after each operation. Try an invalid index and notice that the list does not change.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-i08",
          "contentVersion": "1.0",
          "type": "interaction",
          "componentType": "week05-lab",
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
          "id": "java21-w05-l04-s01-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C09:** What is the list after adding A, B, C, then removing index 1?",
          "format": "lesson-markdown"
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
          "reviewRequired": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-l04-s02",
      "title": "Choosing arrays or lists",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l04-s02-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Which tool should we choose?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s02-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Think about a 3×3 game board. It always has nine positions, even when the board is empty. An array fits that problem because its length is fixed. A contact book is different: people can be added or removed. An ArrayList is a natural fit.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s02-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Both use zero-based indexing. Arrays can store primitive values directly. An ArrayList uses references, so a list of whole numbers uses `ArrayList<Integer>`, not `ArrayList<int>`. Autoboxing is Java's automatic conversion of an int to an Integer object. Unboxing is the conversion back to an int.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s02-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Two ways to remove a number",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s02-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java offers two methods with the same name but different parameter types, called overloads (Week 04). In a list of Integer objects, `remove(1)` removes the element at index 1, because the argument is an int. `remove(Integer.valueOf(1))` removes the first element equal to the Integer value 1. `Integer.valueOf(1)` supplies an Integer object, not a position.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s02-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why can a forward loop miss a value?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s02-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Consider `[1,1,2]`. Remove the element at index 0, and the second 1 moves to index 0. If the loop immediately moves to index 1, it misses the remaining 1. To avoid that, we can go from right to left.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s02-clarity-8",
          "type": "code",
          "contentVersion": "1.0",
          "text": "ArrayList<Integer> values = new ArrayList<>();\nvalues.add(1); values.add(2); values.add(1);\nfor (int i = values.size() - 1; i >= 0; i--) {\n    if (values.get(i) == 1) values.remove(i);\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w05-l04-s02-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The list starts with 1, 2 and 1. The loop begins at the last index, 2. It removes the 1 there. Next it checks index 1, where 2 remains. Finally it checks index 0 and removes 1. The result is `[2]`. When we remove an element, only positions to its right move, and those have already been visited.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s02-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The expression values.get(i) == 1 unboxes the Integer so Java compares it with an int. This example assumes the list contains no null elements. For objects such as Strings, use equals to compare their text contents.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s02-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Avoid adding or removing elements directly from an ArrayList while using an enhanced for loop over it. Changing the number of elements during that kind of traversal may cause `ConcurrentModificationException`. Use a suitable indexed loop for this week's task.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s02-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C10:** On [10,20,10], what does remove(Integer.valueOf(10)) leave?",
          "format": "lesson-markdown"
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
          "reviewRequired": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-l04-s03",
      "title": "Arrays as method inputs and command-line arguments",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-l04-s03-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Can we give a program information before it starts?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s03-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We have used Scanner to read text after a program starts. We can also provide values in the command used to start a program. These are called **command-line arguments**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s03-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In `public static void main(String[] args)`, args is an array of Strings. For example, the command `java ArgsDemo Ada 42` supplies two pieces of text: Ada and 42. Even though 42 looks like a number, args[1] is still a String.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s03-clarity-4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "public class ArgsDemo {\n    public static void main(String[] args) {\n        if (args.length == 0) {\n            System.out.println(\"Supply a name\");\n        } else {\n            System.out.println(\"Hello \" + args[0]);\n        }\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w05-l04-s03-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The method first checks whether args.length is zero. If so, it prints a message asking for a name. Otherwise, it prints Hello followed by the first argument. Why check the length first? If the array is empty, trying to read args[0] would cause an invalid-index error.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s03-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Compile the file with `javac ArgsDemo.java`. Try running `java ArgsDemo Ada 42`, then run `java ArgsDemo` with no extra values. If you need to convert numeric text, `Integer.parseInt` can do it after you validate the input or handle possible invalid input. We will study exception handling in Week 09.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s03-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Prepare for the Contact Book project",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s03-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A method can receive an array, calculate a result and leave the original values untouched. It can also change the array's elements on purpose. Tell users of the method which behavior to expect.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s03-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For this week's contact book, use two lists that work together. One stores names, the other stores phone numbers. A pair of lists arranged this way is called **parallel lists**. The name at index 0 belongs to the phone number at index 0. Whenever you add or remove a contact, both lists must change together. Their sizes and matching positions must stay the same.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s03-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Store phone numbers as Strings, not integers. We do not do arithmetic on phone numbers, and a String can preserve a leading zero. Use fictional names and numbers during practice. This approach is useful for now. In Week 06 we will learn to group related data in our own objects.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-l04-s03-clarity-11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C11:** What does ArgsDemo print with no command-line arguments?",
          "format": "lesson-markdown"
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
          "reviewRequired": true,
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-lab01-screen",
      "title": "Grade statistics",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-lab01-screen-clarity-1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Guided laboratories",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab01-screen-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You have seen how to use arrays and lists. Now you will write your own methods. Start with the sample inputs. Once the method works, try the other cases. A test case is an input together with the result you expect. Compare your actual result with the expected one.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab01-screen-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a teacher who needs the average, lowest and highest mark in a class. Build three methods: `static double average(int[] marks)`, `static int min(int[] marks)` and `static int max(int[] marks)`. Assume the array contains at least one integer mark and each mark is between 0 and 100.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab01-screen-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 1 — Calculate the average",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab01-screen-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start a total at zero. Visit every mark and add it to the total. Divide by the number of marks. Convert the total to double before division so that Java does not discard the fractional part. For `[70,80,90]`, the total is 240 and the average is 80.0.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab01-screen-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 2 — Find the smallest and largest marks",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab01-screen-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start both candidates from the first value in the array. Visit the other values and replace the smallest or largest candidate when you find a better one. If you started the minimum at zero, all-positive marks could incorrectly produce zero.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab01-screen-clarity-8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 3 — Test the methods",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab01-screen-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For `[70,80,90]`, expect average 80.0, min 70, max 90. Try `[0]`, `[100,0]` and repeated values. The console application must report that no marks were supplied if the array is empty rather than calling these methods. Submit the methods and test evidence.",
          "format": "lesson-markdown"
        },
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-lab02-screen",
      "title": "Matrix addition",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-lab02-screen-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine two tables that record the number of books borrowed by the same classes on two days. Adding the matching positions produces a table of totals. Write `static int[][] add(int[][] a,int[][] b)` for non-null rectangular matrices with the same dimensions and small integer entries.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab02-screen-clarity-2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 1 — Prepare the result",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab02-screen-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Check the number of rows and columns at the application boundary. If the shapes do not match, report the problem instead of trying to add the arrays. Create a new result matrix, not a second reference to an input matrix. An empty outer matrix may be represented by an empty result.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab02-screen-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 2 — Visit matching positions",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab02-screen-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use an outer loop for rows and an inner loop for columns. At each position, add the values from a and b and store the sum in the result. Do not change either input.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab02-screen-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For `[[1,2],[3,4]]` and `[[5,6],[7,8]]`, the four sums are 1+5, 2+6, 3+7 and 4+8. The result is `[[6,8],[10,12]]`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab02-screen-clarity-7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 3 — Test your result",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab02-screen-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try a 2×3 matrix, a single cell and matrices containing zeros. Also test the application with mismatched dimensions. Check that both original inputs still contain their original values.",
          "format": "lesson-markdown"
        },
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-lab03-screen",
      "title": "Tic-tac-toe board",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-lab03-screen-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A tic-tac-toe board always has three rows and three columns. An array is a good choice because the number of positions does not change. This lab focuses on storing and updating the board, not deciding who wins.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab03-screen-clarity-2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 1 — Create the board",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab03-screen-clarity-3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create a 3×3 char array. Fill each position with '.', which will represent an empty position. Write a method that displays the three rows.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab03-screen-clarity-4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 2 — Place a mark safely",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab03-screen-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Write `static boolean place(char[][] board,int row,int col,char mark)`. First check that the requested row and column are within the board. Then check that the mark is X or O and that the chosen position is empty. If any check fails, return false without changing the board. Otherwise store the mark and return true.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab03-screen-clarity-6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 3 — Test one operation at a time",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-lab03-screen-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Place X at (0,0). It should succeed. Try O at the same position; it should be rejected. Try (3,0); it is outside the board. Then place O at (1,1); it should succeed. Display the board after the tests. Try an invalid mark too. Winning logic is an optional extension after the required tests pass.",
          "format": "lesson-markdown"
        },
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-practice",
      "title": "Practice set",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-practice-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Attempt these problems without looking at the model solutions. For code exercises, write the method, try a small input by hand and compare it with the result of your program. You may use a different correct implementation from the instructor's solution.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-practice-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "P01. Predict the value of `new int[3][2].length`.",
          "format": "lesson-markdown"
        },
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
          "reviewRequired": true,
          "showPrompt": false
        },
        {
          "id": "java21-w05-practice-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "P02. Write `static int sum(int[] a)` that returns the sum (zero for empty; assume sums fit in int).",
          "format": "lesson-markdown"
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
        },
        {
          "id": "java21-w05-practice-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "P03. Write `static int count(int[] a,int target)` returning the number of equal elements.",
          "format": "lesson-markdown"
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
        },
        {
          "id": "java21-w05-practice-clarity-8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "P04. Write `static int[] reversed(int[] a)` returning an independent reversed array without modifying a.",
          "format": "lesson-markdown"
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
        },
        {
          "id": "java21-w05-practice-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "P05. Trace linear search on [9,4,6] for target 6: list examined indices and returned index.",
          "format": "lesson-markdown"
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
          "reviewRequired": true,
          "showPrompt": false
        },
        {
          "id": "java21-w05-practice-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "P06. What does Arrays.binarySearch(new int[]{2,4,6},5) return? Explain.",
          "format": "lesson-markdown"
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
          "reviewRequired": true,
          "showPrompt": false
        },
        {
          "id": "java21-w05-practice-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "P07. Write `static int totalCells(int[][] a)` for non-null jagged rows.",
          "format": "lesson-markdown"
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
        },
        {
          "id": "java21-w05-practice-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "P08. Write `static void removeZeros(ArrayList<Integer> a)` removing every zero, preserving other order (no null entries).",
          "format": "lesson-markdown"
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
        },
        {
          "id": "java21-w05-practice-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "P09. Write `static int[] sortedCopy(int[] a)` using Arrays.copyOf and Arrays.sort, without changing a.",
          "format": "lesson-markdown"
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-quiz",
      "title": "Weekly quiz",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-quiz-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Answer these ten questions to check what you remember. Submit your answers to see your result and explanations. The target is at least 8 correct answers out of 10.",
          "format": "lesson-markdown"
        },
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-assignment-screen",
      "title": "Project 1 | Console Contact Book",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-assignment-screen-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You are going to build an application that someone could use to keep a small list of contacts. A console application is a program that communicates with the user through text. You have already learned the pieces you need: methods, Scanner, loops, conditions and ArrayList.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use fictional contacts only. Do not include real personal details in your tests, examples or screenshots. Keep information in memory for now, so it disappears when the program ends. Saving data permanently is covered in Week 09. Do not introduce custom record classes yet; we will study classes next week.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 1 — Plan your data and menu",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create two ArrayLists of Strings: one for names, one for phone numbers. A contact's name and phone number must always share the same position. You may use arrays instead if the application provides equivalent behavior.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Display a menu with these choices:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- 1: Add a contact\n- 2: Search contacts\n- 3: Edit a contact\n- 4: Delete a contact\n- 5: List contacts\n- 0: Exit",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use a loop to display the menu again after each operation, until the user chooses to exit or the input ends. Read complete lines with Scanner. Report invalid choices without stopping the application.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 2 — Add and list contacts",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Ask for a name and phone string. Remove surrounding whitespace and reject empty values. Store the name and phone in matching positions. Allow duplicate names because different people can have the same name. Keep phone numbers as text to preserve leading zeros.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When listing, display all contacts in the order in which they were added. Give each contact a number beginning at 1. If there are no contacts, show a clear message.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 3 — Search",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Ask for part or all of a name. Search by substring without requiring the same capitalization. Show all matching contacts with their displayed numbers. If nothing matches, tell the user.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 4 — Edit and delete",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Ask for the displayed contact number. Check that it is a valid whole number between 1 and the number of contacts. Only then subtract one to get the list index. Edit both fields as needed, checking that neither is blank. When deleting, remove the element at that index from both lists. Keep the lists aligned at all times.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 5 — Test and submit",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Test an empty contact book, invalid menu choices and invalid contact numbers. Add two contacts with the same name. Search using different capitalization. Check that a leading zero is kept in a phone string. Edit and delete a contact, then list again to confirm that each name still matches its phone. If the input ends at any prompt, exit gracefully.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submit the Java source and a README (a text file that explains how to use the program). Include compile/run commands, an explanation of your design, test evidence and known limitations.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-assignment-screen-clarity-18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Your project is worth 10% of the final course grade. The marking rubric is correctness 50%, structure 20%, readability 15%, README and testing 15%. The original instructor solution and rubric are separate from this student document.",
          "format": "lesson-markdown"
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
          "runInstructions": "Compile locally in Java 21 and record your actual run results.",
          "showPrompt": false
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-exam",
      "title": "Foundations checkpoint exam",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-exam-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This exam covers Weeks 01–05. There are 30 questions, worth one point each. You have 90 minutes. The proposed mastery target is 24 out of 30. The purpose is to find out what you understand and what you need to review; it does not introduce a new weighted course-grade component. You do not need to finish faster than the allotted time.\n\nSubmit the whole exam before seeing any answers or explanations. After receiving your results, review the topics you found difficult and retry a fresh attempt if needed. The student-safe bank is in exam.json; the grading key is private.",
          "format": "lesson-markdown"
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
      ],
      "presentation": "guided-reading"
    },
    {
      "id": "java21-w05-teachback-screen",
      "title": "Teach-back T01",
      "contentVersion": "1.0",
      "blocks": [
        {
          "id": "java21-w05-teachback-screen-clarity-1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Without reading your notes, explain the difference between arrays and ArrayList. Explain why the first index is zero and how to find the last valid index of a nonempty array. Give a realistic example where an array is a good choice and another where an ArrayList is a good choice. You do not need to repeat the lesson word for word. Your explanation should show that you understand the ideas.",
          "format": "lesson-markdown"
        },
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
          "reviewRequired": true,
          "showPrompt": false
        },
        {
          "id": "java21-w05-teachback-screen-clarity-3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What you can now do",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w05-teachback-screen-clarity-4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You can store groups of related values, use their positions, visit them with loops, search for particular values and arrange them in order. You can work with rows and columns, choose between fixed arrays and resizable lists, and build a small program that manages related information. Review any checkpoint you missed before starting Week 06, where we will learn how to group information and behavior into our own objects.",
          "format": "lesson-markdown"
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
      ],
      "presentation": "guided-reading"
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
