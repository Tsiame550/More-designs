export const java21Week10 = {
  "id": "java21-w10",
  "title": "Collections Framework",
  "contentVersion": "1.0",
  "lessons": [
    {
      "id": "java21-w10-intro",
      "title": "Java Programming — Week 10: Collections Framework",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-intro-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Volume III | Java 21 | Clarity-First Edition | Suggested study time: 10–12 hours, plus the assignment**",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-intro-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine you are building an inventory program for a shop. You need to keep products in a list, prevent duplicate product codes, find prices by product code and decide which orders to serve first. These jobs look similar, but they need different ways of organizing information.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-intro-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Week 05 we used arrays and ArrayList. In Weeks 06–08 we learned about objects and interfaces. This week brings those ideas together. By the end, you should be able to choose a suitable collection, explain how it works, sort your own objects, remove elements safely and build a small inventory system.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-intro-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use Java 21. Each short code fragment belongs inside `main` unless it defines a method or class. Add `import java.util.*;` at the top of your practice file. The runnable companion example is in `examples/`; it combines the main operations. Other snippets are short practice fragments. Work through each experiment before moving to its checkpoint. Aim for at least 80% mastery; review and retry if you need to.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-intro-b5",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download CollectionsDemo.java",
          "href": "/img/courses/java21/week10/examples/CollectionsDemo.java"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Java Programming — Week 10: Collections Framework"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w10-l01-s01",
      "title": "Why collections exist",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-l01-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "One shop, several problems",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine you have three product names: Pen, Book and Bag. You want to remember the order in which you received them. An ArrayList can do that. But suppose a customer signs up twice for a discount. You may want to keep their name only once. What if you need to find a price using a product code, such as P01? A list of names alone does not solve that problem well.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **collection** is a group of values or objects that a program manages together. A **data structure** is a way of organizing information so we can perform useful operations on it. The **Java Collections Framework** is a set of interfaces, classes and tools that provide common ways of organizing objects. ",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The word framework here means a group of related tools, not a separate application you must install.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s01-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Meet the different families",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **List** keeps elements in a numbered order. It can contain duplicates. ",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **Set** keeps unique elements, according to its rules for deciding which values count as equal. ",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **Queue** organizes elements for processing; its removal order depends on the implementation. A **Deque** (say “deck”) is a queue that allows operations at both ends. ",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s01-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **Map** connects unique keys to values. A key is the piece of information you use to find a value, like a product code used to find a price.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s01-b10",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week10/hierarchy.svg",
          "alt": "Collections family tree: Collection leads to List, Set and Queue, while Map is a separate interface.",
          "caption": "Collections family tree: Collection leads to List, Set and Queue, while Map is a separate interface.",
          "equivalent": "Collections family tree: Collection leads to List, Set and Queue, while Map is a separate interface.",
          "showEquivalent": false
        },
        {
          "id": "java21-w10-l01-s01-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`Collection` with a capital C is a Java interface. It describes operations such as `add`, `remove`, `contains` and `size`. List, Set and Queue extend it; Deque extends Queue. Map is part of the framework but does not extend Collection. In Java 21 there are also interfaces describing collections with a defined sequence of elements, such as SequencedCollection; this drawing focuses on the main families we use this week.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s01-b12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read a declaration",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s01-b13",
          "type": "code",
          "contentVersion": "1.0",
          "text": "List<String> names = new ArrayList<>();\nnames.add(\"Pen\");\nnames.add(\"Pen\");\nSystem.out.println(names);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-l01-s01-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`List` is the interface: it describes what we can do with the object through this variable. `ArrayList` is the class that provides those operations. `<String>` tells Java that this list is intended to hold Strings. The angle brackets are part of **generics**, Java's way to let types work with other types while checking which values are allowed. We will explore generics deeply next week. `<>` asks Java to work out the type argument from the surrounding declaration. The output is `[Pen, Pen]` because lists allow repeated values.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s01-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If we use `Set<String> names = new HashSet<>();` instead, adding Pen twice keeps just one Pen. We will learn why later in this lesson.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s01-b16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s01-b17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose List, Set or Map. Step through the same three incoming product records. Look at how each structure treats a repeated product code. The set example uses the code alone; the map uses the code and its price. The list stores the codes in arrival order.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-i01",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Collection family explorer",
          "componentType": "week10-lab",
          "simulation": "i01",
          "evidence": true,
          "instructions": "Submit a prediction and step through the simulation.",
          "goal": "Explain the result.",
          "accessibilityText": "Read the execution state and simulated console.",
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
          "id": "java21-w10-l01-s01-b19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C01:** Which interface connects unique keys to values?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-c01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C01",
          "prompt": "Which interface connects unique keys to values?",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false
        }
      ],
      "requiredActivityIds": [
        "java21-w10-i01",
        "java21-w10-c01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Why collections exist"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w10-l01-s02",
      "title": "ArrayList and LinkedList",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-l01-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Two ways to keep a list",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Think of five seats in a row. Each seat has a number. If you know the number of the seat you need, you can go directly to it. An ArrayList is similar: it uses an internal array to hold references to its elements. A reference is a value that identifies an object, as we learned in Week 06. When the array becomes full, the ArrayList can allocate a larger array and copy the references. Its size counts the elements, while its capacity describes how much room the internal array currently has.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Now imagine five cards joined by arrows. Each card knows the card before and after it. We call each such piece a **node**, and the arrangement a **linked list**. Java's LinkedList uses a doubly linked structure, meaning each node links in both directions. It implements both List and Deque.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s02-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week10/lists.svg",
          "alt": "Array-backed list and linked nodes.",
          "caption": "Array-backed list and linked nodes.",
          "equivalent": "Array-backed list and linked nodes.",
          "showEquivalent": false
        },
        {
          "id": "java21-w10-l01-s02-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read, insert and remove",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s02-b6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "List<String> names = new ArrayList<>();\nnames.add(\"Ada\");\nnames.add(\"Neo\");\nnames.add(\"Sam\");\nnames.add(1, \"Lerato\");\nSystem.out.println(names.get(2));\nnames.remove(0);\nSystem.out.println(names);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-l01-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s02-b8",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Neo\n[Lerato, Neo, Sam]",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w10-l01-s02-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Adding Lerato at index 1 shifts Neo and Sam right. Reading index 2 then gives Neo. Removing index 0 shifts the remaining elements left. In a linked list, the links near the insertion point change instead. However, Java must first find that position. Getting to an arbitrary numbered position takes time because Java follows links rather than jumping straight there.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "ArrayList is usually a good starting choice for a list. Reading by index is quick, and adding at the end is usually quick. Inserting or removing near the front may require moving many references. LinkedList can add or remove at either end efficiently, and can change links efficiently once an iterator is at the right position. It does not make arbitrary indexed insertion automatically fast. ",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s02-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "It also needs additional space for links. We will compare operation costs in Lesson 10.4.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s02-b12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A common surprise with numbers",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s02-b13",
          "type": "code",
          "contentVersion": "1.0",
          "text": "List<Integer> numbers = new ArrayList<>(List.of(10, 20, 30));\nnumbers.remove(1);\nnumbers.remove(Integer.valueOf(10));\nSystem.out.println(numbers);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-l01-s02-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first `remove` uses an `int` index, so it removes 20. The second receives an Integer object and removes the first element equal to 10. The output is `[30]`. Integer is the object form of `int` from Week 02. The `List.of` method creates a list that cannot be changed; wrapping it in a new ArrayList makes a separate, changeable list.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s02-b15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s02-b16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Select a list type and an operation. Watch the cells or links change one step at a time. Count the modeled moves or link visits, not elapsed time on your computer.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-i02",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "List operations",
          "componentType": "week10-lab",
          "simulation": "i02",
          "evidence": true,
          "instructions": "Submit a prediction and step through the simulation.",
          "goal": "Explain the result.",
          "accessibilityText": "Read the execution state and simulated console.",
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
          "id": "java21-w10-l01-s02-b18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C02:** In `[Ada, Neo, Sam]`, what is at index 2 after inserting Lerato at index 1?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-c02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C02",
          "prompt": "In [Ada, Neo, Sam], what is at index 2 after inserting Lerato at index 1?",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false
        }
      ],
      "requiredActivityIds": [
        "java21-w10-i02",
        "java21-w10-c02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "ArrayList and LinkedList"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w10-l01-s03",
      "title": "Sets: keep each value once",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-l01-s03-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why a list is not always the best choice",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A school club records the names of people who register. Ada registers, Neo registers, then Ada registers again. If the goal is to count distinct names, the repeated Ada should not increase the count. A Set is designed for this job. `add` returns true when the set changes and false when the element was already present.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s03-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Set<String> names = new LinkedHashSet<>();\nSystem.out.println(names.add(\"Ada\"));\nSystem.out.println(names.add(\"Neo\"));\nSystem.out.println(names.add(\"Ada\"));\nSystem.out.println(names);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-l01-s03-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s03-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "true\ntrue\nfalse\n[Ada, Neo]",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w10-l01-s03-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Three useful implementations",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s03-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "HashSet uses a process called hashing (explained in Lesson 10.2) to find elements quickly in typical cases. It does not promise an iteration order, so never depend on the order you happen to see. **Iteration order** means the order in which values are visited when you go through them.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s03-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "LinkedHashSet also uses hashing and keeps a defined encounter order, normally insertion order. TreeSet keeps its elements sorted by their natural order or a rule you give it. It uses a balanced tree, a structure of connected nodes kept in a shape that makes searching efficient. For Strings the natural order is case-sensitive and follows Java's String comparison rules, not every human language's dictionary rules.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s03-b9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Set<String> ordered = new LinkedHashSet<>();\nSet<String> sorted = new TreeSet<>();\nfor (String name : List.of(\"Neo\", \"Ada\", \"Neo\")) {\n    ordered.add(name);\n    sorted.add(name);\n}\nSystem.out.println(ordered);\nSystem.out.println(sorted);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-l01-s03-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The two lines are `[Neo, Ada]` and `[Ada, Neo]`. Both contain two names, but they choose different orders. TreeSet treats values as duplicates when its comparison returns zero, which is why a comparison rule should agree with equality when a normal Set contract is intended. We will learn comparison rules in Lesson 10.3.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s03-b11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l01-s03-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Step through Neo, Ada, Neo, Sam in each kind of set. In HashSet mode the diagram uses a teaching display order, not a promise about Java's actual iteration order. Watch `add` return false for the repeated Neo.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-i03",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Set ordering explorer",
          "componentType": "week10-lab",
          "simulation": "i03",
          "evidence": true,
          "instructions": "Submit a prediction and step through the simulation.",
          "goal": "Explain the result.",
          "accessibilityText": "Read the execution state and simulated console.",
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
          "id": "java21-w10-l01-s03-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C03:** Which set normally keeps the order in which new elements are added: HashSet, LinkedHashSet or TreeSet?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-c03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C03",
          "prompt": "Which set normally keeps the order in which new elements are added: HashSet, LinkedHashSet or TreeSet?",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false
        }
      ],
      "requiredActivityIds": [
        "java21-w10-i03",
        "java21-w10-c03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Sets: keep each value once"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w10-l02-s01",
      "title": "Maps: find a value by its key",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-l02-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A small price lookup",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose your shop has product codes P01 and P02. You need to find the price of a product without searching a long list of names. A Map stores a pair of values: a key and the value linked to that key. We call the pair an **entry**. A map cannot hold two separate entries for the same key, but different keys can have the same value.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s01-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Map<String, Integer> prices = new LinkedHashMap<>();\nprices.put(\"P01\", 20);\nprices.put(\"P02\", 50);\nprices.put(\"P01\", 25);\nSystem.out.println(prices.get(\"P01\"));\nSystem.out.println(prices.get(\"P03\"));\nSystem.out.println(prices.getOrDefault(\"P03\", 0));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-l02-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s01-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "25\nnull\n0",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w10-l02-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`put` adds a new entry or changes the value for an existing key. It returns the previous value, or null when there was no previous mapping (also possible when the previous value was null). ",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`get` finds the value, or returns null if the key is absent. In a map that permits null values, a null result alone does not prove that the key is absent. Use `containsKey` to check that. `getOrDefault` gives the default only if no mapping exists. Zero in this example is a classroom default, not a suitable way to silently guess a real price.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "HashMap offers expected constant-time lookup with well-distributed hashes. It makes no order promise. ",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s01-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "LinkedHashMap normally keeps insertion order; an optional constructor makes it keep access order instead. ",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "TreeMap keeps its keys sorted using natural order or a comparison rule and provides logarithmic-time main lookup and update operations.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s01-b11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Walk through each entry",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s01-b12",
          "type": "code",
          "contentVersion": "1.0",
          "text": "for (Map.Entry<String, Integer> entry : prices.entrySet()) {\n    System.out.println(entry.getKey() + \": \" + entry.getValue());\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-l02-s01-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The entry set lets you visit each key and its linked value together. `keySet()` gives a view of the keys; `values()` gives a view of the values. A **view** is a way to access information in another structure rather than necessarily making a separate copy. Removing from a supported map view can change the original map. A HashMap's entries do not have a promised order; use a LinkedHashMap here when order matters.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s01-b14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s01-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Step through three price updates and a missing-key lookup. Watch a repeated key replace its old value rather than create a new entry.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-i04",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Map update explorer",
          "componentType": "week10-lab",
          "simulation": "i04",
          "evidence": true,
          "instructions": "Submit a prediction and step through the simulation.",
          "goal": "Explain the result.",
          "accessibilityText": "Read the execution state and simulated console.",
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
          "id": "java21-w10-l02-s01-b17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C04:** After putting P01 → 20 and then P01 → 25, how many entries for P01 exist?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-c04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C04",
          "prompt": "After putting P01 → 20 and then P01 → 25, how many entries for P01 exist?",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false
        }
      ],
      "requiredActivityIds": [
        "java21-w10-i04",
        "java21-w10-c04"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Maps: find a value by its key"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w10-l02-s02",
      "title": "How hashing finds information",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-l02-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why not check every box?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a store has eight numbered shelves. If every item has a number that tells you which shelf to check, you do not need to look at every shelf. Hashing uses a similar idea, but with numbers calculated from objects. The earlier shelf example is only an analogy; a hash does not have to be a unique address.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **hash code** is an integer returned by an object's `hashCode()` method. A hash-based structure uses a hash to help decide where to store or look for an entry. A **bucket** is a group or location used to hold candidates for a hash lookup. Our classroom model uses `Math.floorMod(hash, 4)` to choose one of four buckets. Actual HashMap implementations use their own table size, hash mixing and collision handling; the model is not an exact drawing of the JVM.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s02-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week10/hash.svg",
          "alt": "Two distinct keys can share a bucket.",
          "caption": "Two distinct keys can share a bucket.",
          "equivalent": "Two distinct keys can share a bucket.",
          "showEquivalent": false
        },
        {
          "id": "java21-w10-l02-s02-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if two objects lead to the same bucket?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose our keys have hash codes 1 and 5. Both give remainder 1 when divided by 4. This is a **collision**, when different candidates are directed to the same location. The map must still check equality to identify the correct key. A matching hash is not proof of equality.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Week 06 we learned `equals` and `hashCode`. ",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s02-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Their contract says that if two objects are equal, they must have equal hash codes. Unequal objects may share a hash code. Also, while relevant object information stays unchanged, repeated hash calls must be consistent during a run. Overriding equals without a matching hashCode can make a hash-based lookup fail to find a logically equal key.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s02-b9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "record ProductCode(int number) {}\nMap<ProductCode, String> titles = new HashMap<>();\ntitles.put(new ProductCode(7), \"Pen\");\nSystem.out.println(titles.get(new ProductCode(7)));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-l02-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The output is `Pen`. The record provides equality and hashing based on its component. The two new objects have equal component values. A record with a mutable component is not automatically safe as a key: changing information used for equality and hashing can make existing entries hard to find. Prefer stable keys, such as Strings or records containing immutable values.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s02-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Hashing is usually efficient, but a poor hash distribution can cause many collisions. Resizing and collision handling also cost work. Do not promise that every HashMap operation takes the same amount of time.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s02-b12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s02-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Insert keys 1 and 5, then look up one key. Watch the bucket selection and the equality checks. Try looking for key 9, which shares the bucket but is absent.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-i05",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Hash bucket laboratory",
          "componentType": "week10-lab",
          "simulation": "i05",
          "evidence": true,
          "instructions": "Submit a prediction and step through the simulation.",
          "goal": "Explain the result.",
          "accessibilityText": "Read the execution state and simulated console.",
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
          "id": "java21-w10-l02-s02-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C05:** If two unequal keys have the same hash code, must a HashMap treat them as the same key? Answer yes or no.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-c05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C05",
          "prompt": "If two unequal keys have the same hash code, must a HashMap treat them as the same key? Answer yes or no.",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false
        }
      ],
      "requiredActivityIds": [
        "java21-w10-i05",
        "java21-w10-c05"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "How hashing finds information"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w10-l02-s03",
      "title": "Queues, deques and priority",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-l02-s03-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Who should be served next?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine people waiting at a school office. Usually the person who arrived first is served first. This rule is called **FIFO**: first in, first out. A queue can follow that rule, but not every Java Queue does. A PriorityQueue chooses the next element using a comparison rule instead of arrival order.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s03-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Queue<String> line = new ArrayDeque<>();\nline.offer(\"Ada\");\nline.offer(\"Neo\");\nSystem.out.println(line.peek());\nSystem.out.println(line.poll());\nSystem.out.println(line.poll());\nSystem.out.println(line.poll());",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-l02-s03-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s03-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Ada\nAda\nNeo\nnull",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w10-l02-s03-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`offer` attempts to add an item. `peek` looks at the next item without removing it. `poll` removes and returns the next item, or null if empty. In contrast, `element` and `remove` without arguments throw an exception when empty. ArrayDeque does not allow null elements, which makes null a useful empty signal. It is a resizable array-based deque and can work as a queue or a stack.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s03-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **stack** follows LIFO: last in, first out. Think of a pile of plates. Deque has `addFirst`, `addLast`, `pollFirst` and `pollLast` to choose the ends explicitly. Its `push` and `pop` stack operations use the front; pop throws when empty. Do not confuse a classroom stack of values with the JVM's method call stack.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s03-b8",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Queue<Integer> tasks = new PriorityQueue<>();\ntasks.offer(4);\ntasks.offer(1);\ntasks.offer(3);\nwhile (!tasks.isEmpty()) {\n    System.out.println(tasks.poll());\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-l02-s03-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The output is 1, 3, 4 on separate lines. Here smaller numbers have higher processing priority. PriorityQueue normally keeps its elements in a **heap**, a structure arranged so the next priority element is easy to access. Iterating through the queue does not guarantee sorted order. Repeated poll gives the priority order and removes elements. Tied priority elements do not have a guaranteed FIFO order.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s03-b10",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week10/queues.svg",
          "alt": "Queue, deque and priority removal.",
          "caption": "Queue, deque and priority removal.",
          "equivalent": "Queue, deque and priority removal.",
          "showEquivalent": false
        },
        {
          "id": "java21-w10-l02-s03-b11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l02-s03-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Add 4, 1 and 3, then remove items. Compare FIFO, LIFO and priority. The priority display shows pending items in arrival order for teaching, not the actual heap layout.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-i06",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Queue and priority explorer",
          "componentType": "week10-lab",
          "simulation": "i06",
          "evidence": true,
          "instructions": "Submit a prediction and step through the simulation.",
          "goal": "Explain the result.",
          "accessibilityText": "Read the execution state and simulated console.",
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
          "id": "java21-w10-l02-s03-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C06:** A natural-order PriorityQueue holds 4, 1 and 3. What does its first poll return?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-c06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C06",
          "prompt": "A natural-order PriorityQueue holds 4, 1 and 3. What does its first poll return?",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false
        }
      ],
      "requiredActivityIds": [
        "java21-w10-i06",
        "java21-w10-c06"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Queues, deques and priority"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w10-l03-s01",
      "title": "Comparable and Comparator",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-l03-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How does Java know which product comes first?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Numbers have a natural order. Product objects are more complicated. Should a Pen come before a Book because of its price, its name or its code? We have to decide what ordering means.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **comparison** tells us which of two values should come first. Java uses a negative integer for “first comes before second”, zero for “equal in this ordering”, and a positive integer for “first comes after second”. Only the sign matters, not the exact number.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`Comparable<T>` lets a class describe its usual, or natural, order through `compareTo`. `Comparator<T>` describes an ordering separately from the class through `compare`. This is useful when we want several sorting rules for the same objects.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s01-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "record Product(String code, String name, int price)\n        implements Comparable<Product> {\n    public int compareTo(Product other) {\n        int c = code.compareTo(other.code());\n        if (c != 0) return c;\n        c = name.compareTo(other.name());\n        return c != 0 ? c : Integer.compare(price, other.price());\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-l03-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The natural order compares codes first. If they match, it compares names, then prices. A record provides its accessors, such as `code()`. Comparing all three fields makes this natural ordering consistent with record equality. Do not assume a TreeSet can keep two objects whose comparison returns zero.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s01-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Comparator<Product> byPrice = new Comparator<Product>() {\n    public int compare(Product a, Product b) {\n        int result = Integer.compare(a.price(), b.price());\n        if (result != 0) return result;\n        return a.code().compareTo(b.code());\n    }\n};\nproducts.sort(byPrice);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-l03-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Here `products` is a changeable List<Product> containing Product objects. The code creates an anonymous class, a class with no separate name, introduced in Week 08. It compares prices first and codes when prices match. ",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s01-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use `Integer.compare` rather than subtracting prices: subtraction can overflow for large opposite-signed integers. The comparison rule must behave consistently, including when the argument order is reversed and when three values are compared. Java's list sort is stable, meaning equal-in-order elements keep their previous relative order. A comparator used for sorting need not match object equality, but sorted sets and maps need particular care.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Next week we will write shorter comparison rules using lambdas. For now, focus on how the two objects are compared.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s01-b11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s01-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Select price or name sorting. Follow a small teaching insertion sort that uses the chosen comparison rule. Java's `List.sort` need not use this exact algorithm. Watch what happens when two prices match.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-i07",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Comparator visualizer",
          "componentType": "week10-lab",
          "simulation": "i07",
          "evidence": true,
          "instructions": "Submit a prediction and step through the simulation.",
          "goal": "Explain the result.",
          "accessibilityText": "Read the execution state and simulated console.",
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
          "id": "java21-w10-l03-s01-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C07:** What does a negative comparison result mean: first before second, first after second, or equal in order?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-c07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C07",
          "prompt": "What does a negative comparison result mean: first before second, first after second, or equal in order?",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false
        }
      ],
      "requiredActivityIds": [
        "java21-w10-i07",
        "java21-w10-c07"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Comparable and Comparator"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w10-l03-s02",
      "title": "Iterators and safe removal",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-l03-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Go through a collection one element at a time",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sometimes we need to visit every item and decide whether to keep it. An **iterator** is an object that lets us move through a group of elements one at a time. `hasNext()` checks whether another element exists. `next()` gives that element and moves the iterator forward.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s02-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "List<String> names = new ArrayList<>(List.of(\"Ada\", \"\", \"Neo\"));\nIterator<String> it = names.iterator();\nwhile (it.hasNext()) {\n    String name = it.next();\n    if (name.isEmpty()) {\n        it.remove();\n    }\n}\nSystem.out.println(names);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-l03-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: `[Ada, Neo]`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s02-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The iterator remembers its position. `it.remove()` removes the last element returned by `next`, once per call to next, if the iterator supports removal. You cannot call remove before next or twice after the same next. Some iterators do not support removal at all.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s02-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if we change the list directly?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s02-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "List<String> names = new ArrayList<>(List.of(\"Ada\", \"Neo\", \"Sam\"));\nIterator<String> it = names.iterator();\nit.next();\nnames.add(\"Lerato\");\nit.next(); // ArrayList iterator detects the change here",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-l03-s02-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This example throws `ConcurrentModificationException` on the second next. A **structural modification** changes the structure of the collection, such as adding or removing an element. ",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s02-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **fail-fast iterator** tries to detect unexpected structural changes and report a problem. The exception can happen even when there is only one thread. It does not mean two people are editing the program at once. Detection is best effort, not a guarantee or a method for coordinating threads.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When a collection supports iterator removal, use it while visiting the collection. Another approach is to collect the elements you intend to remove and remove them after the loop finishes. An enhanced for loop normally uses an iterator when visiting a collection, so direct structural changes during that loop can have the same problem.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s02-b11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l03-s02-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Compare removing the blank entry through the iterator with removing it directly from the list. Step through the next call and see where the modeled iterator detects the change. The direct-removal example deliberately calls next after the change rather than relying on hasNext to detect it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-i08",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Iterator removal trace",
          "componentType": "week10-lab",
          "simulation": "i08",
          "evidence": true,
          "instructions": "Submit a prediction and step through the simulation.",
          "goal": "Explain the result.",
          "accessibilityText": "Read the execution state and simulated console.",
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
          "id": "java21-w10-l03-s02-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C08:** Which method should a supported iterator use to remove the element returned by its last next call?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-c08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C08",
          "prompt": "Which method should a supported iterator use to remove the element returned by its last next call?",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false
        }
      ],
      "requiredActivityIds": [
        "java21-w10-i08",
        "java21-w10-c08"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Iterators and safe removal"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w10-l04-s01",
      "title": "Collections that cannot be changed",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-l04-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Protect a list of choices",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A school program may have a fixed list of grades: A, B, C. If another part of the program adds an unexpected grade, our rules may break. Java provides convenient ways to create collections that do not allow their contents to be added, removed or replaced.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s01-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "List<String> grades = List.of(\"A\", \"B\", \"C\");\nMap<String, Integer> points = Map.of(\"A\", 3, \"B\", 2);\nSystem.out.println(grades.get(0));\nSystem.out.println(points.get(\"B\"));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-l04-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: A then 2. Calling `grades.add(\"D\")` throws `UnsupportedOperationException`. ",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s01-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`List.of`, `Set.of` and `Map.of` create **unmodifiable** collections: the collection itself does not support these changes. They reject null elements, keys or values; Set.of rejects duplicate elements and Map.of rejects duplicate keys. Map.of and Set.of do not promise iteration order.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Unmodifiable is not the same as deeply immutable. If a list holds a mutable object, the object's fields can still change. ",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Also `Collections.unmodifiableList(original)` provides an unmodifiable view of the original list: if the original changes, the view reflects those changes. `List.copyOf(original)` gives an unmodifiable snapshot of the element references, not copies of the objects themselves. If you need a changeable list, create `new ArrayList<>(grades)`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s01-b8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Useful tools in Collections",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s01-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`Collections` with an s is a utility class containing static methods that work with collections. It is different from the `Collection` interface.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s01-b10",
          "type": "code",
          "contentVersion": "1.0",
          "text": "List<Integer> values = new ArrayList<>(List.of(5, 2, 4));\nCollections.sort(values);\nSystem.out.println(values);\nSystem.out.println(Collections.binarySearch(values, 4));\nCollections.reverse(values);\nSystem.out.println(values);\nSystem.out.println(Collections.frequency(values, 4));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-l04-s01-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s01-b12",
          "type": "code",
          "contentVersion": "1.0",
          "text": "[2, 4, 5]\n1\n[5, 4, 2]\n1",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w10-l04-s01-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The search needs the list to be sorted according to the same ordering used by the search. If the value is missing, binarySearch returns `-(insertion point) - 1`, where the insertion point is where the value could be placed in sorted order. The sort and reverse methods change the supplied list, so it must support the required updates. `Collections.min` and `max` find extremes and require a nonempty collection; `shuffle` rearranges a changeable list. `frequency` counts equal elements. Practice these methods rather than rewriting their implementations in every program.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s01-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C09:** What exception does `List.of(\"A\").add(\"B\")` throw?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-c09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C09",
          "prompt": "What exception does List.of(\"A\").add(\"B\") throw?",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false
        }
      ],
      "requiredActivityIds": [
        "java21-w10-c09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Collections that cannot be changed"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w10-l04-s02",
      "title": "Big-O: how work grows",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-l04-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why does the number of items matter?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine checking a list of 10 product names to find one name. In the worst case you check all 10. If the list grows to 1,000 names, you may need to check 1,000. We want a way to describe how the amount of work grows as the number of items grows. We use **Big-O notation**. It describes an upper bound on growth, not a promise about exact seconds. Here n means the number of elements. When we say expected or amortized, we are describing a particular kind of cost, not a worst-case guarantee.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`O(1)` means the amount of work is bounded independently of n. Getting an ArrayList element by index is an example. `O(n)` means work grows at most proportionally to n, such as searching an unsorted list. `O(log n)` means work grows roughly by a constant amount each time n doubles, as in a balanced tree search. `O(n log n)` is a common comparison-sorting bound. We ignore constant factors and smaller terms in this model, but they matter when measuring real programs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s02-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week10/cost.svg",
          "alt": "Growth comparison for constant, logarithmic and linear models.",
          "caption": "Growth comparison for constant, logarithmic and linear models.",
          "equivalent": "Growth comparison for constant, logarithmic and linear models.",
          "showEquivalent": false
        },
        {
          "id": "java21-w10-l04-s02-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Compare common operations",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Structure | Operation | Typical or guaranteed growth |\n|---|---|---|\n| ArrayList | get(index) | O(1) |\n| ArrayList | add at end | O(1) amortized; a resize can take O(n) |\n| ArrayList | insert/remove near front | O(n) |\n| LinkedList | get(index) | O(n) worst case |\n| LinkedList | add/remove at either end | O(1) |\n| HashMap / HashSet | get/put or contains/add | O(1) expected with suitable hashing; not a universal worst-case promise |\n| LinkedHashMap / LinkedHashSet | lookup/update | O(1) expected with suitable hashing |\n| TreeMap / TreeSet | lookup/add/remove | O(log n) |\n| ArrayDeque | add/remove at either end | O(1) amortized |\n| PriorityQueue | peek | O(1) |\n| PriorityQueue | offer/poll | O(log n) typical heap work; resizing can cost more |\n| PriorityQueue | contains/remove a specified object | O(n) |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Amortized** means we spread the cost of occasional expensive operations across a sequence of operations. For example, adding many elements to an ArrayList sometimes causes a larger internal array to be made. Across many additions, the average cost per addition remains bounded. **Expected** refers to assumptions about the distribution of inputs or hashes. These are different ideas.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s02-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Do not choose a structure using Big-O alone. Consider order, duplicates, memory usage and which operations your program actually performs. For an inventory, a Map can find products by code, and a List can hold a sorted view for display. One program can use more than one collection. A sorted tree is helpful when you often need sorted keys. A priority queue is helpful when you repeatedly need the next task, not when you need to display every task in sorted order without removing it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s02-b9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A small thought experiment",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For n = 8, a simplified linear search may check eight items while a binary search may check up to four. For n = 1,024, binary search on an indexed sorted array needs at most eleven comparisons. These are modeled bounds, not timing measurements. If you use a LinkedList with binary search, the cost of visiting positions can be different from the cost on an ArrayList. Always consider the actual structure.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-l04-s02-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C10:** Which structure is the better default for repeated get(index) calls: ArrayList or LinkedList?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-c10",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C10",
          "prompt": "Which structure is the better default for repeated get(index) calls: ArrayList or LinkedList?",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false
        }
      ],
      "requiredActivityIds": [
        "java21-w10-c10"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Big-O: how work grows"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w10-lab01-brief",
      "title": "Practical laboratory 1 — Word-frequency counter",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-lab01-brief-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a teacher wants to know how often each word appears in a short piece of classroom text. A frequency is the number of times something appears. Write a method that returns a Map<String, Integer> of word counts.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-lab01-brief-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use the text `Java java, code!` first. Our classroom rule is to lowercase with `Locale.ROOT`, split on one or more characters that are not ASCII letters (`[^a-z]+`), and skip empty pieces. This simple rule deliberately does not support all languages or punctuation conventions. Use a LinkedHashMap to keep the order in which each distinct word first appears. For each word, read its count using getOrDefault(word, 0), add one and put the new count back.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-lab01-brief-b3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build the counter in small steps",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-lab01-brief-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start with a changeable map and a loop. The method below is a starter, not the finished solution.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-lab01-brief-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static Map<String, Integer> countWords(String text) {\n    Map<String, Integer> counts = new LinkedHashMap<>();\n    String[] words = text.toLowerCase(Locale.ROOT)\n                         .split(\"[^a-z]+\");\n    for (String word : words) {\n        // Skip empty words, then update the count.\n    }\n    return counts;\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w10-lab01-brief-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Follow the example on paper first: after the first Java, the map is `{java=1}`. After the second java, it is `{java=2}`. After code, it contains two different keys. Notice that case conversion happens before splitting, so Java and java count as the same word.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-lab01-brief-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected map: `{java=2, code=1}`. Test `\"\"`, `\"...\"`, `\"One one TWO\"` and `\"a-b a\"`. Explain why a Set alone is insufficient: it remembers unique words but not their counts. Do not use real private text for the laboratory. Submit your method and tests.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-lab01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Build the word-frequency counter using the classroom token rule.",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "WordFrequency.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit your source and test evidence for instructor review."
        }
      ],
      "requiredActivityIds": [
        "java21-w10-lab01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Practical laboratory 1 — Word-frequency counter"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w10-lab02-brief",
      "title": "Practical laboratory 2 — A small LRU cache",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-lab02-brief-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine an app keeps a few recently viewed product descriptions so it does not have to fetch them again. A **cache** is temporary storage used to reuse information. A cache with limited space must decide what to remove when it fills. **LRU** means least recently used: remove the entry that has gone longest without being used.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-lab02-brief-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A LinkedHashMap can track access order using `new LinkedHashMap<>(16, 0.75f, true)`. The first argument is initial capacity (not a limit); the second controls when the hash table grows, and true selects access order. The least recently accessed entry is first. For this lab, implement `get` and `put` in a class holding this map. After put, if size exceeds the chosen positive capacity, remove the first entry using the iterator from `keySet()`. A successful get moves the entry to the most-recent end. A missing get does not change the order. Updating an existing key also counts as an access. Use non-null String keys and values, reject nonpositive capacity and return null for a missing key.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-lab02-brief-b3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the order before coding",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-lab02-brief-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Action | Keys, oldest to newest |\n|---|---|\n| put A | A |\n| put B | A, B |\n| get A | B, A |\n| put C | B, A, C temporarily |\n| Remove oldest | A, C |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-lab02-brief-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The limit is two, so B must go. The word oldest refers to the most recent access, not the time the key was first created. The capacity parameter in your class must be stored separately from the map's initial capacity.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-lab02-brief-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Begin with a class containing the map and the positive limit. Write `get` first, then `put`. Test without eviction, then add the check that removes the oldest key. Expose a `keys()` method returning a new list so you can test order without allowing callers to modify your map.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-lab02-brief-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Test capacity 2: put A, put B, get A, put C. The keys should now be `[A, C]` from oldest to newest; B has been removed. Test missing get, updating A, capacity 1 and rejected capacity 0. The cache is single-threaded; concurrency is a later lesson. Submit the class and tests.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-lab02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Build the bounded access-order LRU cache.",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "LruCache.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit your source and test evidence for instructor review."
        }
      ],
      "requiredActivityIds": [
        "java21-w10-lab02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Practical laboratory 2 — A small LRU cache"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w10-assignment",
      "title": "Weekly assignment — Inventory system",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-assignment-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Build an application that keeps fictional products and helps a shop worker find and display them. Your product record contains a unique nonblank code, a nonblank name, a nonnegative price in integer cents and a nonnegative quantity. Keep the authoritative records in a Map<String, Product>. Use a list of values when sorting or filtering. Do not store actual customer information.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-assignment-b2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Milestone 1 — Model the product",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-assignment-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create a record or immutable class. Reject invalid fields and document why the code must stay stable. Decide how to handle duplicate codes: for this assignment, adding an existing code must return false without replacing the existing product. Updating is a separate operation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-assignment-b4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Milestone 2 — Manage inventory",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-assignment-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Implement `add(Product)`, `find(String)`, `updateQuantity(String, int)` and `remove(String)`. Missing find returns null. Missing update or remove returns false. Reject negative quantity before changing any record. Updating must preserve name and price. Do not allow null product objects.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-assignment-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Milestone 3 — Display information",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-assignment-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Implement `sortedByPrice()` (price ascending, then code), `sortedByName()` (case-sensitive name, then code) and `lowStock(int threshold)` (quantity strictly below the nonnegative threshold, sorted by code). Return independent lists so sorting or clearing a returned list cannot change the map. Keep the methods usable without a console menu. You may add a menu as an extension.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-assignment-b8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Milestone 4 — Test your program",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-assignment-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start with P02 Book 5000 cents quantity 2, P01 Pen 2000 cents quantity 5, and P03 Bag 5000 cents quantity 0. Price order must be P01, P02, P03. Name order is P03, P02, P01. Low stock threshold 3 gives P02, P03. Adding another P01 returns false. Updating P03 to quantity 4 makes low-stock threshold 3 return only P02. Missing find returns null. Test empty inventory, negative values, missing codes, duplicate codes and equal prices. Include a short explanation of your collection choices and their operation costs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-assignment-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The project is marked out of 100: correct operations and validation (40), sorting and filtering (25), collection design (20), readability and tests (15). Alternative implementations are welcome if they follow the contract. Submit source code and tests; do not submit a copy of the model solution.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-a01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Build the Inventory system described in the assignment.",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Inventory.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit your source and test evidence for instructor review."
        }
      ],
      "requiredActivityIds": [
        "java21-w10-a01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Weekly assignment — Inventory system"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w10-practice",
      "title": "Practice exercises",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-practice-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P01.** A list contains [A, B, A]. What is its size?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-p01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P01",
          "prompt": "A list contains [A, B, A]. What is its size?",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false
        },
        {
          "id": "java21-w10-practice-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P02.** Insert Neo, Ada and Neo into a TreeSet<String>. Give the resulting order.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-p02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P02",
          "prompt": "Insert Neo, Ada and Neo into a TreeSet<String>. Give the resulting order.",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false
        },
        {
          "id": "java21-w10-practice-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P03.** Write a statement that increases the count for word in Map<String,Integer> counts.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-p03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P03",
          "prompt": "Write a statement that increases the count for word in Map<String,Integer> counts.",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Practice.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit your source and test evidence for instructor review."
        },
        {
          "id": "java21-w10-practice-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P04.** After inserting A, B and C into a deque using addLast, what does pollLast return?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-p04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P04",
          "prompt": "After inserting A, B and C into a deque using addLast, what does pollLast return?",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false
        },
        {
          "id": "java21-w10-practice-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P05.** Can two unequal objects have the same hash code? Explain.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-p05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P05",
          "prompt": "Can two unequal objects have the same hash code? Explain.",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": true
        },
        {
          "id": "java21-w10-practice-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P06.** Write a comparison method body for ascending quantity with code as the tie-breaker, using Product a and Product b.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-p06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P06",
          "prompt": "Write a comparison method body for ascending quantity with code as the tie-breaker, using Product a and Product b.",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "coding",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "language": "Java 21",
          "filename": "Practice.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit your source and test evidence for instructor review."
        },
        {
          "id": "java21-w10-practice-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P07.** Why can directly adding to an ArrayList during iterator traversal cause a problem?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-p07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P07",
          "prompt": "Why can directly adding to an ArrayList during iterator traversal cause a problem?",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": true
        },
        {
          "id": "java21-w10-practice-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P08.** What is the expected output of Collections.frequency(List.of(2, 3, 2), 2)?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-p08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P08",
          "prompt": "What is the expected output of Collections.frequency(List.of(2, 3, 2), 2)?",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false
        },
        {
          "id": "java21-w10-practice-b17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P09.** Choose a structure for unique product codes that must be visited in sorted order.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-p09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P09",
          "prompt": "Choose a structure for unique product codes that must be visited in sorted order.",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false
        }
      ],
      "requiredActivityIds": [
        "java21-w10-p01",
        "java21-w10-p02",
        "java21-w10-p03",
        "java21-w10-p04",
        "java21-w10-p05",
        "java21-w10-p06",
        "java21-w10-p07",
        "java21-w10-p08",
        "java21-w10-p09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Practice exercises"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w10-quiz",
      "title": "Weekly quiz",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-quiz-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Answer without looking at the examples. After submitting, read the feedback and retry missed concepts.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-weekly-quiz",
          "type": "checkpoint",
          "contentVersion": "1.0",
          "title": "Weekly quiz",
          "grading": "server",
          "threshold": 0.8,
          "questions": [
            {
              "id": "q01",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which interface can contain duplicates and provides indexed positions?"
            },
            {
              "id": "q02",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Does Map extend Collection?"
            },
            {
              "id": "q03",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which list usually gives constant-time indexed access?"
            },
            {
              "id": "q04",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What does HashSet promise about iteration order?"
            },
            {
              "id": "q05",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "If a map already has a key, what does put with that key do?"
            },
            {
              "id": "q06",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Equal objects must have equal what?"
            },
            {
              "id": "q07",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What is the head of a natural-order PriorityQueue of 8, 2, 5?"
            },
            {
              "id": "q08",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which interface provides a separate ordering rule for a class?"
            },
            {
              "id": "q09",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Can a mutable element inside an unmodifiable list still change?"
            },
            {
              "id": "q10",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What is the worst-case growth of searching an unsorted list by scanning every element?"
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w10-weekly-quiz"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Weekly quiz"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w10-review",
      "title": "Teach-back and review",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w10-review-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Explain to a friend how you would choose between a List, Set, Map and Queue for a school application. Give a concrete example for each and explain why another structure may be less useful.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-t01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "T01",
          "prompt": "Explain List, Set, Map and Queue using a school application.",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": true
        },
        {
          "id": "java21-w10-review-b3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What you should remember",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-review-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A collection helps organize objects. Choose based on the job, not the collection name.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-review-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| If you need... | Start with... | Why |\n|---|---|---|\n| A numbered sequence | ArrayList | Read positions directly |\n| Unique values | HashSet | Keep one of each value; no promised order |\n| A unique set in sorted order | TreeSet | Visit values in comparison order |\n| Look up a product by its code | HashMap | Find the value under a key |\n| Process tasks in arrival order | ArrayDeque | Add at the back, remove at the front |\n| Repeatedly take the highest-priority task | PriorityQueue | Remove the next priority element |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-review-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Hashing is not equality. A comparator defines order. An iterator has rules about removal. Unmodifiable collections do not make every object immutable. Big-O describes growth, not measured speed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w10-review-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Next week, we will learn how generics, lambdas and Streams make many of these operations easier to write.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w10-t01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Teach-back and review"
        }
      ],
      "contentVersion": "1.0"
    }
  ],
  "groups": [
    {
      "id": "java21-w10-group-1",
      "title": "Week introduction",
      "screenIds": [
        "java21-w10-intro"
      ]
    },
    {
      "id": "java21-w10-group-2",
      "title": "Lesson 10.1 — Different ways to organize information",
      "screenIds": [
        "java21-w10-l01-s01",
        "java21-w10-l01-s02",
        "java21-w10-l01-s03"
      ]
    },
    {
      "id": "java21-w10-group-3",
      "title": "Lesson 10.2 — Finding and processing information",
      "screenIds": [
        "java21-w10-l02-s01",
        "java21-w10-l02-s02",
        "java21-w10-l02-s03"
      ]
    },
    {
      "id": "java21-w10-group-4",
      "title": "Lesson 10.3 — Sorting and visiting objects",
      "screenIds": [
        "java21-w10-l03-s01",
        "java21-w10-l03-s02"
      ]
    },
    {
      "id": "java21-w10-group-5",
      "title": "Lesson 10.4 — Choosing tools that fit the job",
      "screenIds": [
        "java21-w10-l04-s01",
        "java21-w10-l04-s02"
      ]
    },
    {
      "id": "java21-w10-group-6",
      "title": "Practical laboratory 1 — Word-frequency counter",
      "screenIds": [
        "java21-w10-lab01-brief"
      ]
    },
    {
      "id": "java21-w10-group-7",
      "title": "Practical laboratory 2 — A small LRU cache",
      "screenIds": [
        "java21-w10-lab02-brief"
      ]
    },
    {
      "id": "java21-w10-group-8",
      "title": "Weekly assignment — Inventory system",
      "screenIds": [
        "java21-w10-assignment"
      ]
    },
    {
      "id": "java21-w10-group-9",
      "title": "Practice exercises",
      "screenIds": [
        "java21-w10-practice"
      ]
    },
    {
      "id": "java21-w10-group-10",
      "title": "Weekly quiz",
      "screenIds": [
        "java21-w10-quiz"
      ]
    },
    {
      "id": "java21-w10-group-11",
      "title": "Teach-back and review",
      "screenIds": [
        "java21-w10-review"
      ]
    }
  ]
};
