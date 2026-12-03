export const java21Week11 = {
  "id": "java21-w11",
  "title": "Generics, Lambdas and Streams",
  "contentVersion": "1.0",
  "lessons": [
    {
      "id": "java21-w11-intro",
      "title": "Java Programming — Week 11: Generics, Lambdas and Streams",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w11-intro-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Volume III | Java 21 | Clarity-First Edition | Suggested study time: 10–12 hours, plus assignment**",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-intro-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a shop with hundreds of sales records. Some contain names, others contain prices, and others describe the products sold. We need tools that help us reuse code safely and ask questions about groups of information. How many books were sold? Which sales were worth at least 100 maloti? How much did each category earn?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-intro-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Last week you learned how to organize objects using collections. This week you will learn how to tell Java which types your reusable tools accept, how to pass small pieces of behavior to methods, and how to process collections in a series of steps.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-intro-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "By the end, you should be able to write type-safe generic classes and methods, use functional interfaces and lambdas, build and explain stream pipelines, handle missing results and analyze sales records. Use Java 21. Unless a code fragment defines a class or method, place it inside `main`. Import `java.util.*`, `java.util.function.*`, and `java.util.stream.*` as needed. Complete the experiments and checkpoints before moving on. The companion Java file combines runnable examples.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-intro-b5",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download GenericsStreamsDemo.java",
          "href": "/img/courses/java21/week11/examples/GenericsStreamsDemo.java"
        },
        {
          "id": "java21-w11-runnable-example",
          "type": "code",
          "contentVersion": "1.0",
          "language": "Java",
          "highlight": true,
          "runnableJava": true,
          "text": "import java.util.*;\nimport java.util.function.*;\nimport java.util.stream.*;\npublic class Main {\n    static class Box<T> {\n        private final T value;\n        Box(T value) { this.value = value; }\n        T get() { return value; }\n    }\n    interface Source<T> { T read(); }\n    static class NameSource implements Source<String> {\n        public String read() { return \"Ada\"; }\n    }\n    static <T> T first(List<T> items) {\n        if (items.isEmpty()) throw new IllegalArgumentException(\"Empty list\");\n        return items.get(0);\n    }\n    static <T extends Number> double asDouble(T value) { return value.doubleValue(); }\n    static double sum(List<? extends Number> values) {\n        double total = 0;\n        for (Number value : values) total += value.doubleValue();\n        return total;\n    }\n    static void addScore(List<? super Integer> values) { values.add(85); }\n    public static void main(String[] args) {\n        Box<String> name = new Box<>(\"Ada\");\n        Box<Integer> score = new Box<>(85);\n        System.out.println(name.get() + \": \" + score.get());\n        System.out.println(first(List.of(\"Ada\", \"Neo\")));\n        System.out.println(first(List.of(85, 90)));\n        System.out.println(asDouble(7));\n        System.out.println(sum(List.of(2, 3)));\n        List<Number> scores = new ArrayList<>(); addScore(scores);\n        System.out.println(scores);\n        Predicate<Integer> passes = mark -> mark >= 50;\n        System.out.println(passes.test(63)); System.out.println(passes.test(42));\n        Function<String, Integer> length = String::length;\n        Consumer<String> display = System.out::println;\n        Supplier<String> greeting = () -> \"Hello\";\n        Comparator<String> byLength = (a,b) -> Integer.compare(a.length(),b.length());\n        System.out.println(length.apply(\"Java\")); display.accept(greeting.get());\n        System.out.println(byLength.compare(\"A\", \"Java\"));\n        Function<String, Integer> parse = Integer::parseInt;\n        Supplier<ArrayList<String>> create = ArrayList::new;\n        System.out.println(parse.apply(\"42\")); System.out.println(create.get().size());\n        List<Integer> marks = List.of(40,65,80,50);\n        System.out.println(marks.stream().filter(passes).map(n->n+5).toList());\n        List<List<String>> clubs = List.of(List.of(\"Ada\",\"Neo\"),List.of(\"Neo\",\"Sam\"));\n        System.out.println(clubs.stream().flatMap(List::stream).distinct().sorted().toList());\n        System.out.println(List.of(60,90,60,75).stream().distinct().sorted(Comparator.reverseOrder()).limit(2).toList());\n        System.out.println(List.of(20,50,30).stream().reduce(0,Integer::sum));\n        System.out.println(List.of(\"Book\",\"Pen\",\"Book\").stream().collect(Collectors.groupingBy(s->s,Collectors.counting())).get(\"Book\"));\n        var groups = List.of(40,65,80).stream().collect(Collectors.partitioningBy(passes));\n        System.out.println(groups.get(true)); System.out.println(groups.get(false));\n        System.out.println(IntStream.rangeClosed(1,5).sum());\n        System.out.println(List.of(\"Ada\",\"Neo\",\"Java\").stream().mapToInt(String::length).sum());\n        System.out.println(List.of(1,2,3,4).parallelStream().reduce(0,Integer::sum));\n        System.out.println(List.of(40,45).stream().filter(passes).findFirst().orElse(-1));\n        Optional<String> opt = Optional.of(\"Ada\"); opt.ifPresent(display);\n        System.out.println(opt.map(String::length).orElse(0));\n    }\n}"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Java Programming — Week 11: Generics, Lambdas and Streams"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w11-l01-s01",
      "title": "Why generics exist",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w11-l01-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "One box for many kinds of things",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a library needs a small container to keep one book. A shop needs a similar container to keep a price. We could write a separate class for each type of information. But the two classes would do almost exactly the same job: save a value and give it back.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Week 06 we learned that an object can hold information in fields. We could make a field of type `Object`, which is the common superclass of Java classes. But then Java would not know whether the value we read is a String or an Integer. We would need to cast it back to the type we expect, and a wrong cast might fail at runtime.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Generics** let us write classes, interfaces and methods that work with types supplied later. Java checks the types when we compile our program. A **type parameter** is a placeholder for a type. A **type argument** is the actual type we supply to that placeholder.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s01-b5",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week11/generic.svg",
          "alt": "One Box definition used with two different type arguments.",
          "caption": "One Box definition used with two different type arguments.",
          "equivalent": "One Box definition used with two different type arguments.",
          "showEquivalent": false
        },
        {
          "id": "java21-w11-l01-s01-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build a reusable box",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s01-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Box<T> {\n    private final T value;\n\n    Box(T value) {\n        this.value = value;\n    }\n\n    T get() {\n        return value;\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l01-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read the first line as “Box works with a type called T.” The letter T is a name chosen for the type parameter; it is not a new Java keyword. `private final T value` is a field whose type is T. The constructor receives a value of that type. The get method promises to return the same type.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s01-b9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Box<String> name = new Box<>(\"Ada\");\nBox<Integer> score = new Box<>(85);\nString student = name.get();\nint mark = score.get();\nSystem.out.println(student + \": \" + mark);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l01-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: `Ada: 85`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s01-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first box uses String as its type argument. The second uses Integer. Java can check both method calls without requiring you to write a cast. The empty angle brackets `<>` ask Java to infer the type from the surrounding code. **Type inference** means the compiler works out a type using information already available.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s01-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Why Integer instead of int? Java generics use reference types, not primitive types such as int. Integer is a **wrapper class**, a class that represents an int value as an object. Java can automatically convert between int and Integer in many contexts. This is called boxing and unboxing. Be careful: unboxing a null Integer throws NullPointerException.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s01-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try to create `Box<String> wrong = new Box<>(42);`. It fails to compile because 42 does not fit the promised String type. Catching a problem before running the program is one reason generics are useful.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s01-b14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s01-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose a type and a value. Predict whether the compiler accepts the declaration, then step through the check. The experiment does not actually compile Java.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-i01",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Generic box explorer",
          "componentType": "week11-lab",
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
          "id": "java21-w11-l01-s01-b17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C01:** In `Box<String>`, what is the type argument?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-c01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C01",
          "prompt": "In `Box<String>`, what is the type argument?",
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
        "java21-w11-i01",
        "java21-w11-c01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Why generics exist"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w11-l01-s02",
      "title": "Generic methods and interfaces",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w11-l01-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Reuse an operation, not just a class",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose we need a method that returns the first value in a list. The method should work with names or marks. We do not need a separate class to make this possible. A **generic method** declares its own type parameter before its return type.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s02-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static <T> T first(List<T> items) {\n    if (items.isEmpty()) {\n        throw new IllegalArgumentException(\"Empty list\");\n    }\n    return items.get(0);\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l01-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first `<T>` introduces the type parameter. The second T is the return type. `List<T>` says the input is a list of that same type. We check for an empty list because no first element exists in that case.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s02-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "String name = first(List.of(\"Ada\", \"Neo\"));\nint mark = first(List.of(85, 90));\nSystem.out.println(name);\nSystem.out.println(mark);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l01-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s02-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Ada\n85",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w11-l01-s02-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The compiler works out a suitable T for each call. It does not mean that the method accepts every possible argument in one call: the types must still satisfy its declaration. You can explicitly supply a type argument, for example `Main.<String>first(List.of(\"Ada\"))` if the method is in a class named Main.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s02-b9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A contract that works with different types",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An interface describes operations a class promises to provide. A generic interface can describe operations involving a type parameter.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s02-b11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "interface Source<T> {\n    T read();\n}\n\nclass NameSource implements Source<String> {\n    public String read() {\n        return \"Ada\";\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l01-s02-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "NameSource promises to implement Source using String. Its read method therefore returns String. Another class could implement Source<Integer> to return a number. The caller can use the contract rather than depending on a particular implementation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s02-b13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "When T needs to support an operation",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s02-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine we want to turn a number into a double. If we use an unrestricted T, Java cannot assume that T is a number. A String, for example, has no `doubleValue()` method.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s02-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **bound** is a restriction on the types allowed for a type parameter.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s02-b16",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static <T extends Number> double asDouble(T value) {\n    return value.doubleValue();\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l01-s02-b17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`extends Number` means T must be Number or a subtype of Number. Integer and Double are allowed. String is not. The compiler knows that every allowed T has the `doubleValue()` method declared by Number. In a type parameter bound, `extends` is also used for interfaces, for example `<T extends Comparable<T>>`. Multiple bounds use `&`; a class bound, if present, must come first.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s02-b18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Do not confuse the value returned with its type. `asDouble(7)` returns the double value 7.0. It does not change the original Integer into a Double object. Also remember that large or precise numbers may lose information when converted to double.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-i02",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Bounded type explorer",
          "componentType": "week11-lab",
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
          "id": "java21-w11-l01-s02-b20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C02:** Can `<T extends Number>` accept String? Answer yes or no.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-c02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C02",
          "prompt": "Can `<T extends Number>` accept String? Answer yes or no.",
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
        "java21-w11-i02",
        "java21-w11-c02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Generic methods and interfaces"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w11-l01-s03",
      "title": "Wildcards and type erasure",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w11-l01-s03-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A list of integers is not a list of numbers",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Integer is a subtype of Number. It is tempting to think that `List<Integer>` is a subtype of `List<Number>`. Java does not allow that assignment. Why?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s03-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine Java allowed us to treat a list of Integer objects as a List<Number>. We could then add a Double through the second reference. Now the original list would contain a value that does not match its promised Integer type. Java prevents this. Generic types such as List are **invariant** in their type argument: a subtype relationship between the arguments does not automatically create the same relationship between the parameterized types.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s03-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sometimes we do not need to know the exact type argument. A **wildcard** is a question mark `?` used to represent an unknown type argument.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s03-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static double sum(List<? extends Number> values) {\n    double total = 0;\n    for (Number value : values) {\n        total += value.doubleValue();\n    }\n    return total;\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l01-s03-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`? extends Number` means a list of some unknown type that is Number or a subtype. We can read each value as Number, but we cannot safely add a particular non-null number to the list. It might be a list of Double or Integer. This does not make the list immutable; removing elements or adding null may still be permitted by the list implementation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s03-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static void addScore(List<? super Integer> values) {\n    values.add(85);\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l01-s03-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`? super Integer` means the unknown type is Integer or one of its supertypes, such as Number or Object. Adding an Integer is safe. When we read a value, however, we can only rely on Object as its type. The list might also contain Strings if it is a List<Object>.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s03-b9",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week11/wildcards.svg",
          "alt": "Reading with an upper wildcard bound and writing with a lower wildcard bound.",
          "caption": "Reading with an upper wildcard bound and writing with a lower wildcard bound.",
          "equivalent": "Reading with an upper wildcard bound and writing with a lower wildcard bound.",
          "showEquivalent": false
        },
        {
          "id": "java21-w11-l01-s03-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A useful memory aid is **PECS**: Producer Extends, Consumer Super. If a list produces numbers for your method to read, use extends when appropriate. If a list consumes Integer values that you add, use super. If you need to both read and write values of the same known type, a type parameter or exact type may be clearer. `List<?>` can represent a list of any type; read elements as Object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s03-b11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What happens to generic types at runtime?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s03-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The compiler checks type arguments, then translates generic code into a form that uses the erased type (usually Object for an unbounded parameter, or its first bound). It may insert casts where necessary. This is called **type erasure**. Some generic declaration information can remain in class metadata, but ordinary `Box<String>` and `Box<Integer>` objects do not carry separate runtime classes for each type argument.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l01-s03-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This explains several restrictions: you cannot normally write `new T()`, `new T[10]`, or `obj instanceof List<String>`. You can check `obj instanceof List<?>`. Avoid raw types such as `List names = ...`: a raw type leaves out type arguments and can bypass type checks, causing problems later.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-i03",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Wildcard read and write gate",
          "componentType": "week11-lab",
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
          "id": "java21-w11-l01-s03-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C03:** What is the safest general type when reading from `List<? super Integer>`?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-c03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C03",
          "prompt": "What is the safest general type when reading from `List<? super Integer>`?",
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
        "java21-w11-i03",
        "java21-w11-c03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Wildcards and type erasure"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w11-l02-s01",
      "title": "Functional interfaces and lambdas",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w11-l02-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if the rule changes?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a teacher wants to find all marks of 50 or more. Tomorrow they want to find all marks of 80 or more. The loop that visits each mark stays the same. Only the rule changes. It would be useful to give the loop a rule as an argument.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **functional interface** is an interface with exactly one abstract method, after the Java rules for inherited methods are applied. Default and static methods do not stop an interface from being functional. `@FunctionalInterface` asks the compiler to check that an interface follows this rule.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java provides several useful functional interfaces. A Predicate receives a value and returns a boolean. Function receives a value and returns a result. Consumer receives a value and returns nothing. Supplier receives no input and supplies a value. Comparator receives two values and returns an int that describes their relative order.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s01-b5",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week11/functions.svg",
          "alt": "Input and output shapes of five functional interfaces.",
          "caption": "Input and output shapes of five functional interfaces.",
          "equivalent": "Input and output shapes of five functional interfaces.",
          "showEquivalent": false
        },
        {
          "id": "java21-w11-l02-s01-b6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Predicate<Integer> passes = mark -> mark >= 50;\nSystem.out.println(passes.test(63));\nSystem.out.println(passes.test(42));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l02-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: true, then false.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **lambda expression** is a short way to provide the behavior required by a functional interface. Read `mark -> mark >= 50` as “receive mark, then return whether mark is at least 50.” The arrow separates the parameter from the behavior. The target interface tells Java that mark is an Integer and that the result must be boolean.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s01-b9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Use the five tools",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s01-b10",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Function<String, Integer> length = s -> s.length();\nConsumer<String> display = s -> System.out.println(s);\nSupplier<String> greeting = () -> \"Hello\";\nComparator<String> byLength = (a, b) -> Integer.compare(a.length(), b.length());\nSystem.out.println(length.apply(\"Java\"));\ndisplay.accept(greeting.get());\nSystem.out.println(byLength.compare(\"A\", \"Java\"));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l02-s01-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first result is 4. The display instruction prints Hello. The last result is -1 because the first word is shorter. Notice that Comparator's negative result only means the first value comes before the second, not necessarily that its length differs by one.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s01-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A lambda can have multiple instructions inside braces. Use `return` when returning a value from a block body.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s01-b13",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Function<Integer, Integer> doubleIt = n -> {\n    int result = n * 2;\n    return result;\n};",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l02-s01-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A lambda can read a local variable from its surrounding method if that variable is final or **effectively final**, meaning its value is assigned once and never reassigned. This does not make objects reached through that variable immutable. Avoid changing shared data inside lambdas used for stream processing.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-i04",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Functional interface workbench",
          "componentType": "week11-lab",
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
          "id": "java21-w11-l02-s01-b16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C04:** Which functional interface receives a value and returns true or false?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-c04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C04",
          "prompt": "Which functional interface receives a value and returns true or false?",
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
        "java21-w11-i04",
        "java21-w11-c04"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Functional interfaces and lambdas"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w11-l02-s02",
      "title": "Method references",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w11-l02-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "When the work already has a name",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Consider `s -> s.length()`. The lambda receives a String and calls its length method. Since that method already exists, Java offers a shorter way to describe the same behavior.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **method reference** uses `::` to refer to a method or constructor as the behavior for a functional interface. It does not call the method immediately. The functional interface determines when and with which arguments it will be called.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s02-b4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Function<String, Integer> a = s -> s.length();\nFunction<String, Integer> b = String::length;\nSystem.out.println(a.apply(\"Java\"));\nSystem.out.println(b.apply(\"Java\"));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l02-s02-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Both lines print 4. String::length uses the first argument as the object on which length is called. Here it is a String.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "There are four common forms:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Form | Example | Meaning |\n|---|---|---|\n| Static method | `Integer::parseInt` | Call a static method with the supplied argument |\n| Method on a known object | `System.out::println` | Call a method on that particular object |\n| Method on an argument | `String::length` | Use an incoming object as the receiver |\n| Constructor | `ArrayList::new` | Create a new object when called |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s02-b8",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Function<String, Integer> parse = Integer::parseInt;\nConsumer<String> show = System.out::println;\nSupplier<ArrayList<String>> create = ArrayList::new;\nshow.accept(\"Java\");\nSystem.out.println(parse.apply(\"42\"));\nSystem.out.println(create.get().size());",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l02-s02-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The outputs are Java, 42 and 0. `create.get()` constructs a new empty ArrayList each time it is called. The method reference must match the functional interface's input and output types. If you need to add extra steps, a lambda is often easier to read.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For example, `s -> s.trim().length()` has two calls. A single `String::length` reference does not trim the text first. The compiler may resolve overloaded methods from the target type. If a reference is ambiguous or difficult to understand, use an explicit lambda.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l02-s02-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C05:** What does `String::length` return when used as a Function on the String `Java`?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-c05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C05",
          "prompt": "What does `String::length` return when used as a Function on the String `Java`?",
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
        "java21-w11-c05"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Method references"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w11-l03-s01",
      "title": "Your first stream pipeline",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w11-l03-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "From a list to a result",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a list of marks: 40, 65, 80 and 50. We want to keep the marks that pass, add five bonus marks to each, and build a new list. We can already do this with a loop.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s01-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "List<Integer> marks = List.of(40, 65, 80, 50);\nList<Integer> result = new ArrayList<>();\nfor (int mark : marks) {\n    if (mark >= 50) {\n        result.add(mark + 5);\n    }\n}\nSystem.out.println(result);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l03-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The result is `[70, 85, 55]`. We do not change the original list. We visit each mark and decide whether to keep it before calculating the bonus.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s01-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **stream** is a sequence of elements that supports operations for processing them. It is not a collection that stores elements. A **pipeline** is a chain of processing steps, beginning with a source and ending with an operation that produces a result or performs a task.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s01-b6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "List<Integer> result = marks.stream()\n    .filter(mark -> mark >= 50)\n    .map(mark -> mark + 5)\n    .toList();",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l03-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read the chain one line at a time. `stream()` creates a stream from marks. `filter` keeps elements that pass a test. `map` transforms each retained element into a new value. `toList()` gathers the results into a list. In Java 21, Stream.toList() returns an unmodifiable list. If you need a list you can change, collect into a new ArrayList using `Collectors.toCollection(ArrayList::new)`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s01-b8",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week11/pipeline.svg",
          "alt": "A stream pipeline that filters passing marks, adds a bonus and creates a new list.",
          "caption": "A stream pipeline that filters passing marks, adds a bonus and creates a new list.",
          "equivalent": "A stream pipeline that filters passing marks, adds a bonus and creates a new list.",
          "showEquivalent": false
        },
        {
          "id": "java21-w11-l03-s01-b9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why the order matters",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If we add five before filtering, the mark 45 would become 50 and pass. If we filter first, it would be removed. The order of operations expresses the rule we are applying. Do not change it casually.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s01-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`filter` and `map` are **intermediate operations**: they return a stream for further processing. `toList` is a **terminal operation**: it finishes the pipeline. Intermediate operations are usually lazy, meaning they describe work that happens when the terminal operation needs it. A sequential stream often moves each element through several stages before visiting the next one. Our experiment shows whole stages for clarity; it is not a literal trace of every internal JVM action.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s01-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A stream is normally used once. After a terminal operation, create a new stream if you want to process the original data again. Reusing a consumed stream is not supported and may throw IllegalStateException.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-i05",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Filter and map pipeline",
          "componentType": "week11-lab",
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
          "id": "java21-w11-l03-s01-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C06:** Which operation keeps only elements that pass a test: filter or map?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-c06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C06",
          "prompt": "Which operation keeps only elements that pass a test: filter or map?",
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
        "java21-w11-i05",
        "java21-w11-c06"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Your first stream pipeline"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w11-l03-s02",
      "title": "Flatten, sort and take only what you need",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w11-l03-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Groups inside groups",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a school stores the names of students in two clubs. The first club contains Ada and Neo. The second contains Neo and Sam. We want one list containing every name from both clubs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s02-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "List<List<String>> clubs = List.of(\n    List.of(\"Ada\", \"Neo\"), List.of(\"Neo\", \"Sam\"));\nList<String> names = clubs.stream()\n    .flatMap(List::stream)\n    .distinct()\n    .sorted()\n    .toList();\nSystem.out.println(names);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l03-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: `[Ada, Neo, Sam]`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s02-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`map` produces one result per input element. If we used `map(List::stream)`, we would have a stream whose elements are themselves streams. **flatMap** maps each input to a stream and joins the resulting elements into one stream. Empty inner lists contribute no elements.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`distinct()` keeps one occurrence of each equal element (using equals for objects). For ordered streams, it keeps the first occurrence. `sorted()` puts elements in their natural order or in an order supplied by a Comparator. `limit(n)` keeps at most n elements. These operations return streams, so we can combine them.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s02-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "List<Integer> top = List.of(60, 90, 60, 75).stream()\n    .distinct()\n    .sorted(Comparator.reverseOrder())\n    .limit(2)\n    .toList();\nSystem.out.println(top);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l03-s02-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: `[90, 75]`. The first step removes repeated 60. The second sorts the values from largest to smallest. The third keeps the first two. If we limit before sorting, we might discard a high mark before Java has a chance to find it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s02-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sorting may need to see all the data before producing the first sorted result. `limit` can stop a pipeline early, but it cannot make sorting a large input free. Keep the order that matches your question.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-i06",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Flatten and rank explorer",
          "componentType": "week11-lab",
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
          "id": "java21-w11-l03-s02-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C07:** Which operation combines the contents of several inner streams into one stream?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-c07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C07",
          "prompt": "Which operation combines the contents of several inner streams into one stream?",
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
        "java21-w11-i06",
        "java21-w11-c07"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Flatten, sort and take only what you need"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w11-l03-s03",
      "title": "Combining results: reduce and collect",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w11-l03-s03-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Turn many numbers into one",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine the shop has three sales, worth 20, 50 and 30 maloti. We need one number: the total. A loop would keep a running total and add each value.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s03-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **reduction** combines many elements into a smaller result, often one value. The `reduce` method lets us describe the starting value and the combining rule.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s03-b4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int total = List.of(20, 50, 30).stream()\n    .reduce(0, (sum, value) -> sum + value);\nSystem.out.println(total);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l03-s03-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: 100. The starting value 0 is the **identity** for addition, because adding zero does not change a number. The lambda combines the running total and the next value. A reduction must use an appropriate identity and an associative combining operation, meaning changing the grouping of operations does not change the result. Addition of these small integers has that property; subtraction does not.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s03-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build a result container",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s03-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sometimes we want more than a single total. We might want a map that connects each product category to its sales count. `collect` gathers elements into a result using a **collector**, a tool describing how to build and combine result containers.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s03-b8",
          "type": "code",
          "contentVersion": "1.0",
          "text": "List<String> categories = List.of(\"Book\", \"Pen\", \"Book\");\nMap<String, Long> counts = categories.stream()\n    .collect(Collectors.groupingBy(s -> s, Collectors.counting()));\nSystem.out.println(counts.get(\"Book\"));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l03-s03-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: 2. `groupingBy` creates groups using a rule that selects a key. The counting collector counts the elements in each group. The returned Map's iteration order is not guaranteed by this call. Do not write a test that expects a particular printed order for a HashMap.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s03-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A related tool is `partitioningBy`, which separates the elements according to a true-or-false test. It returns a map with Boolean keys true and false, including an empty list for a partition with no elements.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s03-b11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Map<Boolean, List<Integer>> groups = List.of(40, 65, 80).stream()\n    .collect(Collectors.partitioningBy(n -> n >= 50));\nSystem.out.println(groups.get(true));\nSystem.out.println(groups.get(false));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l03-s03-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: `[65, 80]` followed by `[40]`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l03-s03-b13",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week11/grouping.svg",
          "alt": "Group sales by category, or split them into two groups using a predicate.",
          "caption": "Group sales by category, or split them into two groups using a predicate.",
          "equivalent": "Group sales by category, or split them into two groups using a predicate.",
          "showEquivalent": false
        },
        {
          "id": "java21-w11-l03-s03-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use reduce for a combined value and collect when you need a result container. Do not use reduce with a mutable list as its identity and add items to that shared list. A collector designed for a mutable result is safer, especially when processing in parallel.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-i07",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Reduce and collect explorer",
          "componentType": "week11-lab",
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
          "id": "java21-w11-l03-s03-b16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C08:** What is the result of `List.of(2, 3, 4).stream().reduce(0, Integer::sum)`?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-c08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C08",
          "prompt": "What is the result of `List.of(2, 3, 4).stream().reduce(0, Integer::sum)`?",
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
        "java21-w11-i07",
        "java21-w11-c08"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Combining results: reduce and collect"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w11-l04-s01",
      "title": "Primitive and parallel streams",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w11-l04-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Work with numbers directly",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l04-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A stream of Integer objects can process whole numbers. But Java also offers **primitive streams**, which work with primitive values instead of wrapper objects. IntStream works with int, LongStream with long, and DoubleStream with double.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l04-s01-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int total = IntStream.rangeClosed(1, 5).sum();\nSystem.out.println(total);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l04-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: 15. `rangeClosed(1, 5)` includes both endpoints; `range(1, 5)` excludes 5. Primitive streams offer operations such as sum, min, max and average. Use `mapToInt`, `mapToLong` or `mapToDouble` to turn a stream of objects into a primitive stream.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l04-s01-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int length = List.of(\"Ada\", \"Neo\", \"Java\").stream()\n    .mapToInt(String::length)\n    .sum();\nSystem.out.println(length);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l04-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: 10. Primitive streams can avoid unnecessary boxing. They do not prevent integer overflow: an int sum can still wrap. Choose long or an appropriate exact representation for larger quantities.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l04-s01-b7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Is parallel always faster?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l04-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A sequential stream normally processes its work in a single sequential flow. A **parallel stream** allows Java to divide a pipeline's work into parts and process some parts concurrently, meaning work may overlap in time. Java combines their results. We will study threads more deeply next week.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l04-s01-b9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "int sum = List.of(1, 2, 3, 4).parallelStream()\n    .reduce(0, Integer::sum);\nSystem.out.println(sum);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l04-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The correct result is 10. Java may group the additions differently, for example (1 + 2) + (3 + 4). We do not rely on a particular scheduling order. Splitting and joining work also costs time. For small lists or cheap operations, parallel streams may be slower. They can be useful for large, independent, CPU-heavy tasks if measurements show a benefit.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l04-s01-b11",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week11/parallel.svg",
          "alt": "Sequential sum versus an illustrative split and combine.",
          "caption": "Sequential sum versus an illustrative split and combine.",
          "equivalent": "Sequential sum versus an illustrative split and combine.",
          "showEquivalent": false
        },
        {
          "id": "java21-w11-l04-s01-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Avoid changing a shared ArrayList inside parallel forEach. Several operations may overlap and produce unreliable results. Prefer a suitable collector or reduction. A non-associative operation such as subtraction is not a valid parallel reduction rule. Ordered stream results can preserve encounter order, but `forEach` on a parallel stream does not promise that order; `forEachOrdered` does when the stream has one. The diagram is one possible grouping, not a prediction of thread scheduling or speed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l04-s01-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C09:** Is a parallel stream guaranteed to be faster than a sequential stream? Answer yes or no.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-c09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C09",
          "prompt": "Is a parallel stream guaranteed to be faster than a sequential stream? Answer yes or no.",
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
        "java21-w11-c09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Primitive and parallel streams"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w11-l04-s02",
      "title": "Optional and missing results",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w11-l04-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if there is no answer?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l04-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose we search for the first passing mark in a list of marks. If the list contains 40 and 45, there is no passing mark. Returning zero would be confusing because zero could also be a real mark in another search. Returning null without checking can cause errors later.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l04-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **Optional** is a container that represents either a present non-null value or the absence of a value. Java's findFirst method returns Optional because a stream may have no first element.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l04-s02-b4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Optional<Integer> result = List.of(40, 45).stream()\n    .filter(n -> n >= 50)\n    .findFirst();\nSystem.out.println(result.orElse(-1));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l04-s02-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: -1. We chose -1 as a fallback because it is not a valid mark in this example. `orElse` returns the contained value if present, otherwise the fallback. It does not change the Optional.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l04-s02-b6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Optional<String> name = Optional.of(\"Ada\");\nname.ifPresent(System.out::println);\nSystem.out.println(name.map(String::length).orElse(0));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w11-l04-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: Ada and 3. `ifPresent` performs an action only when a value is present. `map` transforms a present value and leaves an empty Optional empty. Use `Optional.ofNullable(value)` when the value may be null. `Optional.of(null)` throws NullPointerException. Avoid blindly calling get: an empty Optional has no value and get throws NoSuchElementException.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l04-s02-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`orElseGet` accepts a Supplier. It calls that supplier only when no value is present, whereas Java evaluates the argument to `orElse` before making the method call, even if the Optional is present. `orElseThrow()` is useful when absence really is an error. Optional is primarily intended as a method return type representing absence; do not return null in place of an Optional.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-i08",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Optional result explorer",
          "componentType": "week11-lab",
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
          "id": "java21-w11-l04-s02-b10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Choosing how to write the program",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l04-s02-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Streams can make a short transformation easier to read, but they are not automatically better than loops. A loop can be clearer when you need several changing variables, complex branching or detailed step-by-step error handling. Choose the form that makes the rule easy to understand and test. Keep source data unchanged while a stream is processing it; prefer functions that do not depend on changing shared state.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-l04-s02-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C10:** Which Optional method calls a Supplier only if the value is absent?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-c10",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C10",
          "prompt": "Which Optional method calls a Supplier only if the value is absent?",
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
        "java21-w11-i08",
        "java21-w11-c10"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Optional and missing results"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w11-lab01-brief",
      "title": "Practical laboratory — Rewrite earlier programs using streams",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w11-lab01-brief-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You already know how to visit elements with loops. This laboratory helps you see that streams express many of the same rules in a different form. Write both versions first, then compare their results. Use `List<Integer>` and `List<String>` as inputs; assume non-null lists and elements. Neither version should change its input.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-lab01-brief-b2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Part 1 — Passing marks",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-lab01-brief-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Write `static List<Integer> passing(List<Integer> marks)` using a stream. Keep marks of 50 or more, preserve their original order and return a list. Test `[40, 50, 90, 49]` (expected `[50, 90]`), an empty list (expected `[]`), and repeated passing values (keep repeats).",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-lab01-brief-b4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Part 2 — Names and totals",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-lab01-brief-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Write `static List<String> longNames(List<String> names)` using filter, sorted and toList. Keep names of length at least four and sort them in natural order. For `[\"Neo\", \"Lerato\", \"Ada\", \"Java\"]`, expect `[Java, Lerato]`. Write `static long total(List<Integer> values)` using mapToLong and sum. The empty input gives 0; `[20, 50, 30]` gives 100; two Integer.MAX_VALUE values give 4294967294. These classroom examples use totals that fit in long.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-lab01-brief-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Part 3 — Compare the approaches",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-lab01-brief-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Write loop-based versions of the same three methods. Test that their results match the stream versions. Explain one case where a loop might be clearer and one where a pipeline might be clearer. Submit source code and tests, not only console screenshots.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-lab01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Complete all three loop-to-stream lab parts.",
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
          "filename": "LoopStreams.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit your source and test evidence for instructor review."
        }
      ],
      "requiredActivityIds": [
        "java21-w11-lab01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Practical laboratory — Rewrite earlier programs using streams"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w11-assignment",
      "title": "Weekly assignment — CSV sales analysis",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w11-assignment-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "The problem",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-assignment-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A small fictional shop saves one line for each sale. The owner wants a summary rather than a long list of transactions. Your task is to read the file, validate its contents and use stream pipelines to answer questions about the valid sales. You will combine Week 09 file handling with this week's tools.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-assignment-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A CSV is a text file containing values separated by commas. Use the restricted classroom format below, not a general CSV parser: no quoted fields, embedded commas, blank lines or multiline fields. All records have exactly five fields. The header must match exactly. Files use UTF-8. Prices are whole cents, so that calculations are exact without floating-point rounding. A quantity is a positive int (1–10000); unit price is a nonnegative long (0–100000000 cents); at most 10000 data rows. Under these limits, the total fits in long. IDs, categories and products must be nonempty after trimming, and IDs must be unique. Keep comparisons case-sensitive. Reject an invalid file with a clear error that identifies the row; do not silently ignore bad data. Propagate file I/O errors or report them at the user-facing boundary.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-assignment-b4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "id,category,product,quantity,unitPriceCents\nS01,Books,Java,2,5000\nS02,Stationery,Pen,5,2000\nS03,Books,Math,1,8000\nS04,Stationery,Notebook,3,3000\nS05,Books,Java,1,5000",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w11-assignment-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Each sale's revenue equals quantity multiplied by unit price. Row S01 contributes 10000 cents. Total revenue for this file is 42000 cents (M420.00). The example uses fictional data, not real financial records.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-assignment-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 1 — Describe and validate the data",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-assignment-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create an immutable `Sale` record with fields `id`, `category`, `product`, `quantity` and `unitPriceCents`. Add a method `long revenue()` that calculates the row's revenue. Write `static List<Sale> load(Path path) throws IOException` to read and validate the data. Start with Week 09 techniques; a normal loop is appropriate for row validation and meaningful line numbers. Do not force every operation into a stream.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-assignment-b8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 2 — Calculate the results",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-assignment-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Write stream-based methods `static long totalRevenue(List<Sale> sales)`, `static Map<String, Long> revenueByCategory(List<Sale> sales)`, `static List<Sale> topSales(List<Sale> sales, int limit)`, `static Optional<Sale> highestSale(List<Sale> sales)` and `static Map<Boolean, List<Sale>> partitionSales(List<Sale> sales, long threshold)`. Sort top sales by revenue descending, then ID ascending when revenues tie. Reject negative limits and thresholds. Return empty Optional for an empty list. Partition using revenue greater than or equal to threshold. Make the analysis methods work for valid sales without changing their input. The reference highestSale chooses the first result of the same deterministic ranking used by topSales.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-assignment-b10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 3 — Verify your results",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-assignment-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For the supplied data, Books earns 23000 cents, Stationery earns 19000 cents, and the top three IDs are S01, S02, S04. The highest sale is S01 because the two highest revenues tie and its ID comes first. At threshold 9000, the true partition contains S01, S02, S04 in source order and false contains S03, S05. An empty input produces total zero, no highest sale, and two empty partitions. Also test duplicate IDs, malformed numbers, negative values, a missing file, wrong header, extra columns and tied revenues.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-assignment-b12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 4 — Submit",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-assignment-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submit your Java source, tests, a short explanation of each pipeline and a sample report. Include a README explaining how to compile and run. Keep the parsing logic separate from the analysis methods. Use exact integer cents throughout and only format money for display.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-a01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Complete the CSV sales analysis assignment.",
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
          "filename": "SalesAnalysis.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit your source and test evidence for instructor review."
        },
        {
          "id": "java21-w11-assignment-b15",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download sales.csv",
          "href": "/img/courses/java21/week11/data/sales.csv"
        }
      ],
      "requiredActivityIds": [
        "java21-w11-a01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Weekly assignment — CSV sales analysis"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w11-practice",
      "title": "Independent practice",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w11-practice-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try these without looking at the examples. Submit each answer using the exercise control. The feedback will explain the expected result or marking criteria.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-practice-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P01:** Why is `Box<int>` not valid Java?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-p01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P01",
          "prompt": "Why is Box<int> not valid Java?",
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
          "id": "java21-w11-practice-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P02:** Write a generic static method last that returns the final element of a nonempty `List<T>`. Reject an empty list.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-p02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P02",
          "prompt": "Write a generic static method last that returns the final element of a nonempty List<T>. Reject an empty list.",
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
          "id": "java21-w11-practice-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P03:** Can a `List<Integer>` be assigned directly to `List<Number>`? Answer yes or no.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-p03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P03",
          "prompt": "Can a List<Integer> be assigned directly to List<Number>? Answer yes or no.",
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
          "id": "java21-w11-practice-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P04:** What is the result of `((Predicate<Integer>) (n -> n % 2 == 0)).test(7)`?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-p04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P04",
          "prompt": "What is the result of ((Predicate<Integer>) (n -> n % 2 == 0)).test(7)?",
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
          "id": "java21-w11-practice-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P05:** Rewrite s -> s.trim() as a method reference.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-p05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P05",
          "prompt": "Rewrite s -> s.trim() as a method reference.",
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
          "id": "java21-w11-practice-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P06:** What list results from List.of(1, 2, 3, 4).stream().filter(n -> n % 2 == 0).map(n -> n * 10).toList()?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-p06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P06",
          "prompt": "What list results from List.of(1, 2, 3, 4).stream().filter(n -> n % 2 == 0).map(n -> n * 10).toList()?",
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
          "id": "java21-w11-practice-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P07:** What is IntStream.range(1, 4).sum()?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-p07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P07",
          "prompt": "What is IntStream.range(1, 4).sum()?",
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
          "id": "java21-w11-practice-b16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P08:** Write a stream expression that counts words of length at least 4 in a `List<String>` named `words`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-p08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P08",
          "prompt": "Write a stream expression that counts words of length at least 4 in a List<String> named words.",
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
          "id": "java21-w11-practice-b18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P09:** Explain why subtracting values is not a suitable parallel reduce operation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-p09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P09",
          "prompt": "Explain why subtracting values is not a suitable parallel reduce operation.",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": true
        }
      ],
      "requiredActivityIds": [
        "java21-w11-p01",
        "java21-w11-p02",
        "java21-w11-p03",
        "java21-w11-p04",
        "java21-w11-p05",
        "java21-w11-p06",
        "java21-w11-p07",
        "java21-w11-p08",
        "java21-w11-p09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Independent practice"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w11-quiz",
      "title": "Weekly quiz",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w11-quiz-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Answer each question before checking feedback.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-weekly-quiz",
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
              "prompt": "What does <> in new Box<>(\"Ada\") ask the compiler to do?"
            },
            {
              "id": "q02",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which wildcard allows adding an Integer: ? extends Number or ? super Integer?"
            },
            {
              "id": "q03",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "After type erasure, what is the usual erased type of unbounded T?"
            },
            {
              "id": "q04",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which functional interface supplies a result without receiving an argument?"
            },
            {
              "id": "q05",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Is map an intermediate or terminal stream operation?"
            },
            {
              "id": "q06",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What is the result of List.of(3, 1, 3, 2).stream().distinct().sorted().limit(2).toList()?"
            },
            {
              "id": "q07",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which collector creates true and false groups?"
            },
            {
              "id": "q08",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What does IntStream.rangeClosed(2, 4).sum() return?"
            },
            {
              "id": "q09",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which exception does get() throw on Optional.empty()?"
            },
            {
              "id": "q10",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What does Optional.of(\"Java\").map(String::length).orElse(0) return?"
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w11-weekly-quiz"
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
      "id": "java21-w11-review",
      "title": "Teach-back",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w11-review-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Explain how a stream pipeline differs from a collection, why a terminal operation is needed, and when a loop is clearer. Use a small example of your own.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-t01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "T01",
          "prompt": "Explain how a stream differs from a collection, why a terminal operation is needed, and when a loop is clearer. Use a small example.",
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
          "id": "java21-w11-review-b3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Review before moving on",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w11-review-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You should be able to explain the difference between a type parameter and a type argument, choose a wildcard safely, identify the five functional interfaces, trace a pipeline and handle an absent result. Aim for the existing 80% mastery requirement. Review mistakes and retry; do not move forward merely because you have read the page. Next week we will study how Java programs perform overlapping work.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w11-t01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Teach-back"
        }
      ],
      "contentVersion": "1.0"
    }
  ],
  "groups": [
    {
      "id": "java21-w11-group-1",
      "title": "Week introduction",
      "screenIds": [
        "java21-w11-intro"
      ]
    },
    {
      "id": "java21-w11-group-2",
      "title": "Lesson 11.1 — Reusable code that knows its types",
      "screenIds": [
        "java21-w11-l01-s01",
        "java21-w11-l01-s02",
        "java21-w11-l01-s03"
      ]
    },
    {
      "id": "java21-w11-group-3",
      "title": "Lesson 11.2 — Passing behavior to methods",
      "screenIds": [
        "java21-w11-l02-s01",
        "java21-w11-l02-s02"
      ]
    },
    {
      "id": "java21-w11-group-4",
      "title": "Lesson 11.3 — Processing information in steps",
      "screenIds": [
        "java21-w11-l03-s01",
        "java21-w11-l03-s02",
        "java21-w11-l03-s03"
      ]
    },
    {
      "id": "java21-w11-group-5",
      "title": "Lesson 11.4 — Numbers, missing results and responsible stream use",
      "screenIds": [
        "java21-w11-l04-s01",
        "java21-w11-l04-s02"
      ]
    },
    {
      "id": "java21-w11-group-6",
      "title": "Practical laboratory — Rewrite earlier programs using streams",
      "screenIds": [
        "java21-w11-lab01-brief"
      ]
    },
    {
      "id": "java21-w11-group-7",
      "title": "Weekly assignment — CSV sales analysis",
      "screenIds": [
        "java21-w11-assignment"
      ]
    },
    {
      "id": "java21-w11-group-8",
      "title": "Independent practice",
      "screenIds": [
        "java21-w11-practice"
      ]
    },
    {
      "id": "java21-w11-group-9",
      "title": "Weekly quiz",
      "screenIds": [
        "java21-w11-quiz"
      ]
    },
    {
      "id": "java21-w11-group-10",
      "title": "Teach-back",
      "screenIds": [
        "java21-w11-review"
      ]
    }
  ]
};
