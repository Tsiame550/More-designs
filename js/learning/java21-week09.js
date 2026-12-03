export const java21Week09 = {
  "id": "java21-w09",
  "title": "Exceptions and File I/O",
  "contentVersion": "1.0",
  "lessons": [
    {
      "id": "java21-w09-intro",
      "title": "Java Programming — Week 09: Exceptions and File I/O",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w09-intro-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Volume II | Java 21 | Beginner to intermediate | Suggested learning time: 9–10 hours**",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-intro-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This is the last week of our object-oriented programming volume. Imagine a library program that stops whenever a user types the wrong number, or forgets every book when it closes. We will learn how to solve both problems.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-intro-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Before starting, review Weeks 01–08, especially methods, arrays and ArrayList, classes, inheritance and interfaces. Use Java 21 and your code editor. Keep your practice files in a separate temporary classroom folder. We use fictional records only.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-intro-b4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Learning outcomes",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-intro-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "By the end, you should be able to explain how Java handles a failure, close files safely, read and write text, check CSV and JSON data, explain the risks of native object serialization, and build a log analyzer and a library program that remembers its data. These four lessons, the lab, practice and quiz take about 9–10 hours. The major project may take extra time. Work at your own pace.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Java Programming — Week 09: Exceptions and File I/O"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w09-l01-s01",
      "title": "When an instruction cannot finish",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w09-l01-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What happens when someone types the wrong thing?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a library program asks how many books a member wants to borrow. You expect the person to type `2`. Instead, they type `two`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The program cannot turn those letters into an `int`. It should not pretend the answer is zero or carry on using a made-up number. It needs a way to tell the rest of the program that something went wrong.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **exception** is an object that describes a problem that interrupts the normal flow of a running program. To **throw** an exception means to signal that problem. To **catch** an exception means to run instructions that deal with a matching problem. Those instructions are called a **handler**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Watch one method call another",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Week 04, we learned that a method can call another method. We can use that knowledge here. The methods below belong inside a class. `Integer.parseInt` changes text that represents a signed decimal whole number into an `int`. If the text is not a valid integer or the number is outside the `int` range, it throws a `NumberFormatException`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int parse(String text) {\n    return Integer.parseInt(text);\n}\nstatic void show(String text) {\n    System.out.println(parse(text));\n    System.out.println(\"Done\");\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w09-l01-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start with `show(\"42\")`. The show method asks parse for a number. The parse method gives back 42. Java prints that number and then prints Done.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b10",
          "type": "code",
          "contentVersion": "1.0",
          "text": "42\nDone",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w09-l01-s01-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Now try `show(\"oops\")`. Java enters parse, but the conversion fails. The parse method cannot give back a number. The first print in show cannot finish, because it is waiting for that number. Java skips the next print too. Done never appears.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Where does the exception go?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Think of a pile of cards. Each time a method starts, imagine putting a card on the pile. Each card represents a method call that has not finished. This pile is a simple picture of the **call stack**, the ordered set of active method calls. The newest call is on top.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When parse fails, Java looks for a suitable handler in parse. If there is none, it leaves parse and looks in show. If show has no suitable handler either, Java keeps looking in the methods that called it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This movement of an exception through method calls is called **exception propagation**. It is not the same as returning a value. As Java leaves a method because of an exception, its remaining normal instructions are skipped.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If a caller catches the exception, it can decide what to do next. If no handler is found, the thread ends with an uncaught exception. A **thread** is one path of execution in a running program; we will study multiple threads in Week 12.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How can we find where a problem started?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java can report a **stack trace**, a list of method calls associated with the exception. First look at the exception's type and message. Then find the first relevant line of your own code. A trace with ten lines does not necessarily mean ten separate problems.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A developer needs the trace to investigate. A library user usually needs a short message such as “Please enter a whole number.” These messages have different purposes.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b20",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Different kinds of problems",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Week 07, we learned about parent and child classes. Java uses that same idea for exceptions. `Throwable` is the parent of `Error` and `Exception`. An Error often describes a serious system or runtime problem; we do not normally treat it like a typing mistake. An Exception describes a problem our code may need to handle.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`RuntimeException` extends Exception. `NumberFormatException` belongs to this branch through `IllegalArgumentException`. `IOException`, which we will use when working with files, belongs to Exception but not to the RuntimeException branch. The next screen explains the checked and unchecked groups.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A missing semicolon is different. If the compiler rejects the code, our program has not started running. That is a compilation problem, not an exception thrown by our running program.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b24",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week09/hierarchy.svg",
          "alt": "When an instruction cannot finish — schematic teaching diagram",
          "caption": "When an instruction cannot finish — schematic teaching diagram",
          "equivalent": "When an instruction cannot finish — schematic teaching diagram",
          "showEquivalent": false
        },
        {
          "id": "java21-w09-l01-s01-b25",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read the diagram from the top down. It shows a few related types, not every Java exception.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b26",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s01-b27",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Select 42, oops, or 2147483648. Predict the result before stepping through the calls. Watch the newest method leave the stack. Which instructions are skipped? The displayed stack is a teaching model, not a complete JVM trace.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-i01",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Exception propagation",
          "componentType": "week09-lab",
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
          "id": "java21-w09-l01-s01-b29",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C01:** With show(\"oops\"), why is Done not printed?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-c01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C01",
          "prompt": "With show(\"oops\"), why is Done not printed?",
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
          "id": "java21-w09-l01-s01-download-1",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download ExceptionDemo.java",
          "href": "/img/courses/java21/week09/examples/ExceptionDemo.java"
        }
      ],
      "requiredActivityIds": [
        "java21-w09-i01",
        "java21-w09-c01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "When an instruction cannot finish"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w09-l01-s02",
      "title": "Handling a problem with try, catch and finally",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w09-l01-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Give the program a second path",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose we want our library program to display a helpful message when the user types something that cannot be converted to a number. We do not want the program to stop at that point.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java gives us three useful blocks. A **try block** holds instructions that may fail. A **catch block** holds instructions to handle a particular kind of exception. A **finally block** holds instructions that normally run when Java leaves the try/catch statement, whether the operation succeeds or fails.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read the example one part at a time",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static String classify(String text) {\n    String result;\n    try {\n        result = \"Value: \" + Integer.parseInt(text);\n    } catch (NumberFormatException e) {\n        result = \"Invalid integer\";\n    } finally {\n        System.out.println(\"Finished\");\n    }\n    return result;\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w09-l01-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "First, notice `String result;`. This variable will hold the message that the method gives back. Inside try, Java tries to turn text into a number and join it to the words Value:. If that succeeds, the catch block is skipped.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Now look at `catch (NumberFormatException e)`. We have named the kind of exception we want to handle. The variable `e` refers to the exception object. If this exception occurs, Java leaves the rest of try and runs the matching catch. In this example, result receives Invalid integer instead.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Finally prints Finished on either path. The return statement after finally gives the chosen message back to the caller.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Printing and returning are different",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Study `System.out.println(classify(\"42\"));`. Before the outer println can print anything, it needs the value returned by classify. Java runs classify first. The finally block prints Finished. Only then does classify return Value: 42 to the outer println.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b12",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Finished\nValue: 42",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w09-l01-s02-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try the same call with oops instead. The first line is still Finished. The second line is Invalid integer. Finally did not make the bad number valid. It simply ran its own instruction before the method returned.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b14",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week09/flow.svg",
          "alt": "Handling a problem with try, catch and finally — schematic teaching diagram",
          "caption": "Handling a problem with try, catch and finally — schematic teaching diagram",
          "equivalent": "Handling a problem with try, catch and finally — schematic teaching diagram",
          "showEquivalent": false
        },
        {
          "id": "java21-w09-l01-s02-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Follow the two paths in the picture. They join at finally.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if different problems need different responses?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You can put more than one catch after a try. Java tests them in order and uses the first matching one. A NumberFormatException is also an Exception, so put the more specific handler first. If you put catch Exception first, a later catch NumberFormatException can never be reached; the compiler rejects it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sometimes two unrelated exception types need the same response. A **multi-catch** names both types using `|`. For example, `catch (IOException | NumberFormatException e)` can deal with a file read problem or invalid integer text in the same block. A multi-catch cannot list both a parent and its own subclass because the parent already covers that subclass.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What does the compiler require?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **checked exception** is a kind of exception that the Java compiler requires you to catch or declare when a method can throw it. IOException is a checked exception. We will learn to declare it in the next lesson.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **unchecked exception** belongs to RuntimeException or Error, including their subclasses. The compiler does not impose that same rule. NumberFormatException is unchecked. That does not mean it is safe to ignore; it can still stop the running program.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Catch problems that you know how to handle. An empty catch hides the failure. Catching every Throwable can also hide serious problems that the application should not pretend to fix.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b23",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A limit of finally",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b24",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Finally is useful for work that should happen as we leave a block. It cannot promise to run after a crash, a power cut or abrupt termination of the whole Java process. Also avoid returning a value from finally: that can hide a result or exception from an earlier part of the method.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b25",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s02-b26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Select each input, predict the message after Finished, submit the prediction, and step through the experiment. Watch the difference between the message printed inside finally and the message returned to the caller.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-i02",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Try / catch / finally",
          "componentType": "week09-lab",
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
          "id": "java21-w09-l01-s02-b28",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C02:** What is the first line printed by System.out.println(classify(\"oops\"))?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-c02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C02",
          "prompt": "What is the first line printed by System.out.println(classify(\"oops\"))?",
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
        "java21-w09-i02",
        "java21-w09-c02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Handling a problem with try, catch and finally"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w09-l01-s03",
      "title": "Closing resources reliably",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w09-l01-s03-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why must we close something we opened?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a program opens a file to read student marks. While the file is open, the operating system keeps information about that open file. This is sometimes called a file handle, a reference to the open file maintained by the operating system.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s03-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **resource** is something a program obtains and later needs to release, such as an open file. Leaving many files open can use up the available handles. It may also prevent other operations from working as expected.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s03-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "But what if reading the file fails before we reach the instruction that closes it? We need a way to close it even when an exception occurs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s03-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java provides the `AutoCloseable` interface. Its `close()` method is used to release a resource. A **try-with-resources** statement opens resources inside the parentheses after try. When Java leaves the block, it automatically attempts to close the resources that opened successfully.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s03-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the order of opening and closing",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s03-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "try (Resource a = new Resource(\"A\", log, false);\n     Resource b = new Resource(\"B\", log, closeFails)) {\n    log.append(\"body\\n\");\n    if (bodyFails) throw new IOException(\"body failed\");\n} catch (IOException e) {\n    log.append(e.getMessage()).append(\"; suppressed=\")\n       .append(e.getSuppressed().length).append(\"\\n\");\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w09-l01-s03-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The Resource class in `examples/ResourceDemo.java` is a classroom example. It implements AutoCloseable. When its constructor runs, it records that the resource opened. Its close method records that it closed, and can throw an IOException in one of our test cases. The variable log collects these messages. The Boolean variables bodyFails and closeFails let us choose the problem to simulate.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s03-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read the declarations from left to right. First A opens. Then B opens. The code inside the braces runs next. When the body ends, Java closes B before A. This is the reverse of the order in which they were opened. Only after the closing attempts does the matching catch run.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s03-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If opening B itself fails, A still needs to be closed. B did not finish opening, so Java does not close B through this statement.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s03-b11",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week09/resources.svg",
          "alt": "Closing resources reliably — schematic teaching diagram",
          "caption": "Closing resources reliably — schematic teaching diagram",
          "equivalent": "Closing resources reliably — schematic teaching diagram",
          "showEquivalent": false
        },
        {
          "id": "java21-w09-l01-s03-b12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if two things go wrong?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s03-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose the body throws IOException. Java still tries to close B. Now suppose closing B throws a second IOException. Which problem should the catch receive?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s03-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The body problem is the **primary exception**, the main failure. The problem from closing B is attached to it as a **suppressed exception**, an extra failure kept with the main one. `getSuppressed()` returns an array of these extra exceptions. If only B.close fails, that closing failure is the primary exception instead. A still gets its closing attempt.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s03-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This allows us to know about both failures instead of accidentally losing the original one.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s03-b16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Take responsibility for what you open",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s03-b17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When your code opens a reader or writer, use try-with-resources so it closes at the right time. Do not close a shared resource that another part of the program still needs unless you are responsible for it. As with finally, this mechanism cannot guarantee cleanup if the whole process stops abruptly.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s03-b18",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l01-s03-b19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose the four combinations of body failure and B.close failure. Predict how many suppressed exceptions will be recorded. Step through the opening and closing events and check that A still closes even when B.close fails.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-i03",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Resource closing order",
          "componentType": "week09-lab",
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
          "id": "java21-w09-l01-s03-b21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C03:** Resources A then B open successfully. Which resource is closed first?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-c03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C03",
          "prompt": "Resources A then B open successfully. Which resource is closed first?",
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
          "id": "java21-w09-l01-s03-download-1",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download ResourceDemo.java",
          "href": "/img/courses/java21/week09/examples/ResourceDemo.java"
        }
      ],
      "requiredActivityIds": [
        "java21-w09-i03",
        "java21-w09-c03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Closing resources reliably"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w09-l02-s01",
      "title": "Declare, throw and design a custom exception",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w09-l02-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Sometimes the program must say no",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A member asks to borrow a book. There are no available copies. We do not want to subtract one and record a negative number of copies. The method should report the problem before it changes anything.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Java, the **throws clause** in a method declaration tells callers which checked exceptions may leave that method. It goes after the parameter list. The **throw statement** actually signals an exception when the code finds a problem. Writing `throws IOException` by itself does not cause an exception.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We can make a class that describes a problem in our own application. This is called a **custom exception**. A library borrowing rule is different from a failed file read, so it is useful to give it its own exception type.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Write a borrowing rule",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static class InvalidLoanException extends Exception {\n    InvalidLoanException(String message) {\n        super(message);\n    }\n}\nstatic int borrow(int copies) throws InvalidLoanException {\n    if (copies <= 0) {\n        throw new InvalidLoanException(\"No copies available\");\n    }\n    return copies - 1;\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w09-l02-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start with the exception class. It extends Exception instead of RuntimeException, so it is checked. The constructor passes the message to the parent class through `super(message)`. That lets the caller get the message later with `getMessage()`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Now read the borrow method. Its header says that it may throw InvalidLoanException. The first condition checks whether copies is zero or negative. If it is, `throw new` creates the exception object and signals it. The return statement is not reached. If copies is 2, the condition is false and the method returns 1.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The caller can catch InvalidLoanException and display a helpful message, or declare the exception in its own method header. Either way, the caller must respect the checked exception rule.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Decide which kind of exception fits",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sometimes bad input represents a mistake in how another programmer calls a method. IllegalArgumentException, an unchecked exception, is often used when an argument breaks a method's rules. A checked application exception may fit a problem that the caller is expected to handle. Choose based on the method's contract and what the caller can do, not just whether the compiler requires a catch.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Check before making changes",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Defensive programming** means checking the assumptions your code depends on and keeping its data valid when a problem occurs. A **guard clause** is an early check that stops an invalid operation before the main work begins.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a borrowing operation that updates both a book and a member. Before changing either, check that both exist, that the book is available and that the member has not reached the borrowing limit. Only change the data after the checks pass.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An exception does not automatically undo earlier assignments. If you reduce the available copies and then discover the member is invalid, catching an exception will not restore the count for you.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Give the right information to the right person",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Show a library user a message such as “No copies available.” Do not expose unnecessary private information or internal system details. A developer may need more information in a diagnostic log. If you create a new exception to explain a lower-level problem, keep the original cause, for example `new IOException(\"Invalid row\", e)`. That helps the developer find the real problem.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b18",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s01-b19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Select a copy count. Predict whether borrow returns a number or throws InvalidLoanException. Test zero, a negative number and positive counts. Notice that an invalid request never returns a negative stock count.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-i04",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Checked custom exception",
          "componentType": "week09-lab",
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
          "id": "java21-w09-l02-s01-b21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C04:** What is the distinction between throw and throws?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-c04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C04",
          "prompt": "What is the distinction between throw and throws?",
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
        "java21-w09-i04",
        "java21-w09-c04"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Declare, throw and design a custom exception"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w09-l02-s02",
      "title": "Files, paths, bytes and text",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w09-l02-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How can our program remember information tomorrow?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "So far, our ordinary variables and objects have lived while the program runs. When it stops, those values are normally lost. A library needs to remember its books and loans after the computer restarts.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **file** is a named collection of bytes stored by a storage system. A byte is a group of eight bits, as we learned in Week 02. A **path** describes where a file is located, for example `notes.txt` or `classroom/notes.txt`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java provides the `Path` interface to represent a location. Making a Path is like writing down an address; it does not create a file or open one. The `Files` class contains methods to read, write, copy, move and inspect files.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Which folder are we working in?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **relative path** gives a location starting from the program's current working directory. For example, notes.txt refers to a file in that directory. An **absolute path** gives a location starting from the root of a file system. Your editor or IDE may run your program from a different folder than the one holding your source code.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For these exercises, keep files in a dedicated classroom folder. Use `Path.resolve` to join a base path and a child filename. `Files.createTempDirectory` creates a new temporary directory for a test, so the test need not overwrite your own files. Use fixed, known classroom filenames rather than accepting any path typed by a website visitor.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Write your first text file",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "import java.nio.file.*;\nimport java.nio.charset.StandardCharsets;\nimport java.io.IOException;\n\nPath p = Path.of(\"notes.txt\");\nFiles.writeString(p, \"Java\\n\", StandardCharsets.UTF_8);\nString text = Files.readString(p, StandardCharsets.UTF_8);\nSystem.out.print(text);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w09-l02-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The import statements belong near the top of your Java file. The four statements beginning with Path belong inside a method that catches or declares IOException.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "First, Path.of creates a representation of the filename. Next, Files.writeString saves Java followed by a new line. The `\\n` inside the String represents a line ending. Files.readString reads the text back. Finally, print displays the text without adding another line ending of its own.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b13",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Java",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w09-l02-s02-b14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why do we mention UTF-8?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Computers store text as bytes. An **encoding** is a rule for turning characters into bytes and turning those bytes back into characters. UTF-8 is an encoding that supports a wide range of characters, including many languages. Use the same encoding when writing and reading, so the reader understands what the writer stored.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b16",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week09/file.svg",
          "alt": "Files, paths, bytes and text — schematic teaching diagram",
          "caption": "Files, paths, bytes and text — schematic teaching diagram",
          "equivalent": "Files, paths, bytes and text — schematic teaching diagram",
          "showEquivalent": false
        },
        {
          "id": "java21-w09-l02-s02-b17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Replace or append?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "By default, writeString creates a missing file or replaces the contents of an existing ordinary file. **Append** means adding information at the end without removing the old information. To append, use the `APPEND` option. Include CREATE as well if you want to create a file when it is missing. APPEND alone does not create one.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose the file already contains Old followed by a new line. Replacing it with Java removes Old. Appending Java keeps Old on the first line and puts Java on the next line. When saving a complete library snapshot, we need replacement, not repeated appending.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b20",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "When file operations fail",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A file might be missing, a folder might be inaccessible, a path might be invalid or the storage system might fail. NoSuchFileException is a subtype of IOException. Checking that a file exists does not guarantee the following read will succeed: the file can change between the check and the read. Handle the result of the operation itself.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`readString` loads the whole file into memory. That works for small classroom files, but not for every large file. In the next screen we will read one line at a time. If you use Files.deleteIfExists during a test, only delete the temporary files you created for that test. Do not erase a learner's existing files.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b23",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s02-b24",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Our experiment uses an imaginary file. It cannot read or delete your real files. Predict what will happen when we replace or append text, then try reading or appending to a missing file.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-i05",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Virtual file operations",
          "componentType": "week09-lab",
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
          "id": "java21-w09-l02-s02-b26",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C05:** Does Path.of(\"notes.txt\") create the file?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-c05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C05",
          "prompt": "Does Path.of(\"notes.txt\") create the file?",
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
          "id": "java21-w09-l02-s02-download-1",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download FileDemo.java",
          "href": "/img/courses/java21/week09/examples/FileDemo.java"
        }
      ],
      "requiredActivityIds": [
        "java21-w09-i05",
        "java21-w09-c05"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Files, paths, bytes and text"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w09-l02-s03",
      "title": "Read and write one line at a time",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w09-l02-s03-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if a file has thousands of lines?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a library log contains a long list of messages. We only need to count the lines, not keep every message in memory. Rather than reading the entire file at once, we can read one line, process it, and move on.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s03-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **buffer** is a temporary area used to group data while reading or writing. Java's BufferedReader helps us read characters efficiently. It provides a method called `readLine()` that gives us the next line without its ending line separator.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s03-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When there are no more lines, readLine returns `null`. A blank line is different: it gives an empty String `\"\"`. We need to distinguish these two results.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s03-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow the counting method",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s03-b6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int count(Path path) throws IOException {\n    int count = 0;\n    try (BufferedReader reader = Files.newBufferedReader(\n            path, StandardCharsets.UTF_8)) {\n        String line;\n        while ((line = reader.readLine()) != null) {\n            count++;\n        }\n    }\n    return count;\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w09-l02-s03-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "First, count starts at zero. Files.newBufferedReader opens the file using UTF-8. Because we open it in try-with-resources, Java attempts to close it when we leave the block. The variable line will hold each line as we read it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s03-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Look at the condition `((line = reader.readLine()) != null)`. The assignment inside the parentheses runs first. Java reads one line and stores it in line. Then it compares that value with null. If it is not null, the loop increases count and repeats. If it is null, the body is skipped and the loop stops.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s03-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try a file containing `first\\n\\nthird\\n`. The first read gives first, so count becomes 1. The next read gives an empty String, so count becomes 2. The third read gives third, so count becomes 3. The fourth read gives null. We stop without increasing the count.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s03-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An empty file gives null immediately and returns zero. A line separator at the end of the third line ends that line. It does not create a fourth empty line by itself.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s03-b11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Write one line at a time as well",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s03-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java has a BufferedWriter for writing characters in groups. Open it with `Files.newBufferedWriter(path, StandardCharsets.UTF_8)` in try-with-resources. In a for-each loop, call `writer.write(line)` to write the text and `writer.newLine()` to write the line separator used on the current platform.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s03-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "By default, newBufferedWriter replaces an existing file. Closing a writer normally **flushes** buffered text, which means sending pending data onward to the underlying stream. A **stream** here is a sequence of data read or written over time. This is not the Java Streams API we will study in Week 11. Closing a writer does not guarantee that all data survives a sudden storage failure.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s03-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "See FileDemo.java for a complete writing and counting example that uses a temporary directory. Reading one line at a time saves memory if we do not collect all the lines in another list. Even then, a single very long line may need a lot of memory; real applications set suitable input limits.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s03-b15",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l02-s03-b16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose a file with three lines, an empty file, or the other sample inputs. Predict the final count. Step through the experiment, paying attention to the empty String and null. Both may look like “nothing,” but they mean different things.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-i06",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "BufferedReader cursor",
          "componentType": "week09-lab",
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
          "id": "java21-w09-l02-s03-b18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C06:** What does readLine() return when the reader reaches the end of the file?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-c06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C06",
          "prompt": "What does readLine() return when the reader reaches the end of the file?",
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
        "java21-w09-i06",
        "java21-w09-c06"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Read and write one line at a time"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w09-l03-s01",
      "title": "CSV: turning a row into a validated object",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w09-l03-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How do we store several pieces of information together?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose we want to save a book's ID, title and number of copies. We could write a line of text like `B1,Java,3`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The commas separate the three pieces of information. A **field** here is one piece of information in a stored row. A **record** here means one row of data, not Java's record type from Week 06.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**CSV** stands for comma-separated values. It is a text format for storing records in fields. A header is a row that names the fields, for example `id,title,copies`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For this classroom exercise we use a restricted kind of CSV. Fields cannot contain commas, double quotes or line breaks. A book ID starts with B followed by digits. Its title cannot be blank and its copies must be a nonnegative whole number.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Turn a row into values",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "String[] parts = row.split(\",\", -1);\nif (parts.length != 3) {\n    throw new IllegalArgumentException(\"Expected 3 fields\");\n}\nint copies = Integer.parseInt(parts[2]);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w09-l03-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The split method divides the row at commas and returns an array. The argument -1 tells split to keep empty fields at the end. Without it, Java normally removes trailing empty Strings.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For `B1,Java,3`, the result contains B1 at index 0, Java at index 1, and 3 at index 2. The code checks the length before reading the third position. Then parseInt changes the text 3 into an integer.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try `B1,Java,` instead. Because of -1, the result still has three positions. The last position holds an empty String. That is not a valid number, so parseInt throws NumberFormatException.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Parsing is not the same as checking the rules",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **parser** is code that turns a representation, such as text, into values by following a format's rules. **Validation** means checking that those values satisfy the rules of our application. The text `-1` can be parsed as an integer. But a book cannot have negative copies under our classroom rules.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "After splitting and parsing, check the ID, title and copy count before making the book entry. `examples/RestrictedCsv.java` supplies the full checks and a method that writes the same format.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why can't we use split for every CSV file?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Consider `B1,\"Java, volume 1\",3`. Ordinary CSV allows a field in quotes to contain a comma. The comma after Java is part of the title, not a separator. A simple split does not understand quotes and would produce four pieces. Ordinary CSV can also use doubled quotes to represent quotes inside a field, and can include a line break inside a quoted field. A general CSV parser may need to read logical records that span several physical lines.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Our classroom format deliberately rejects these cases. For full CSV, use a dedicated CSV library or a tested general parser. State which format your program supports so users know why it rejects a row.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Decide what happens to a bad row",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Include the row number in a useful error message. If we are loading an entire library, first build a separate list, validate all rows, then replace the active data. Otherwise a bad row near the end could leave the library half updated. For a log summary it may make sense to count invalid lines and carry on. For a library snapshot we reject the whole invalid file.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s01-b20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Predict whether each row is accepted by our restricted CSV rules. Pay attention to empty fields, zero copies, quoted titles and negative numbers.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-i07",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Restricted CSV parser",
          "componentType": "week09-lab",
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
          "id": "java21-w09-l03-s01-b22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C07:** Why is split(\",\", -1) insufficient for general CSV?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-c07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C07",
          "prompt": "Why is split(\",\", -1) insufficient for general CSV?",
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
          "id": "java21-w09-l03-s01-download-1",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download RestrictedCsv.java",
          "href": "/img/courses/java21/week09/examples/RestrictedCsv.java"
        }
      ],
      "requiredActivityIds": [
        "java21-w09-i07",
        "java21-w09-c07"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "CSV: turning a row into a validated object"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w09-l03-s02",
      "title": "JSON and object mapping with Jackson",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w09-l03-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Give each piece of saved information a name",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "With CSV, the third field has meaning because we know the order. Another format lets us put the name of each piece of information beside its value.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**JSON** stands for JavaScript Object Notation. It is a text format for representing information. It can hold named properties grouped into objects, arrays of values, strings, numbers, booleans and null. Although its name comes from JavaScript, Java can work with it too.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For example, `{\"id\":\"B1\",\"title\":\"Java\",\"copies\":3}` contains three named properties. The names and string values use double quotes. The value 3 is a JSON number. The value \"3\" would be a JSON string instead. JSON text represents data; it is not a live Java object.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How do we turn the text into a Java object?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **library** in programming is reusable code provided for us to use. A **dependency** is a library or other component that our program needs to compile or run. Jackson is a Java library that can convert supported Java values to JSON and read JSON back into Java values.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **object mapper** is a tool that translates between a representation and a Java type. We use Jackson 2.x, with `com.fasterxml.jackson.databind.ObjectMapper`. Do not mix it with Jackson 3.x, which uses different package names. Maven is a tool that can download declared dependencies and compile our project; we will learn it in detail in Week 13. This optional example already has a pom.xml, a project configuration file, so you can run it with guided steps.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b8",
          "type": "code",
          "contentVersion": "1.0",
          "text": "import com.fasterxml.jackson.databind.ObjectMapper;\n// Inside a class:\nrecord BookData(String id, String title, int copies) {}\n// Inside a method declaring IOException:\nObjectMapper mapper = new ObjectMapper();\nBookData b = new BookData(\"B1\", \"Java\", 3);\nmapper.writeValue(p.toFile(), b);\nBookData loaded = mapper.readValue(p.toFile(), BookData.class);\nSystem.out.println(loaded.title() + \": \" + loaded.copies());",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w09-l03-s02-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read it in order. The record defines the three pieces of information a BookData value holds. The mapper object provides the conversion methods. `new BookData` creates the Java value. The call to writeValue saves a JSON representation in the classroom file represented by p. The call to readValue reads the file and asks Jackson to construct a value of type BookData.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`BookData.class` tells the mapper which type we want. It does not create a BookData object by itself. After reading, loaded.title() and loaded.copies() retrieve the values.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output: `Java: 3`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Correct JSON does not always mean correct book data",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "JSON can be written incorrectly, for example with a missing quote. But even correctly written JSON can contain a missing title, a negative copy count, or a string where we wanted a number.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **schema** describes the required shape and rules of data, including the fields and their types. Our classroom schema requires a valid ID, a nonblank title and a nonnegative numeric integer copy count. The complete JsonDemo.java checks its record components. Production applications also need to check that properties are present and have the intended types, and enforce input limits.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Jackson's default settings may convert numeric text to numbers or give a missing primitive field a default value. This experiment instead uses strict classroom checks before mapping, so do not assume every Jackson setup behaves the same. Keep the types you read fixed. Do not enable unrestricted automatic type selection for untrusted input.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Run the optional example",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Open the `json-example` folder as a Maven project in your IDE and select Java 21. In a terminal with Maven installed, run `mvn compile`. Next run `mvn exec:java -Dexec.mainClass=JsonDemo` (in PowerShell, quote the -D argument if needed). Maven may need internet access to download the declared dependencies. The browser experiment is not running Jackson; the developer must separately test the dependency-based example.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b18",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s02-b19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose a JSON object and predict whether it passes our strict classroom checks. Compare the numeric value 3 with the quoted string \"3\". Notice that we are checking both the shape of the text and the meaning of the values.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-i08",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Strict JSON validation",
          "componentType": "week09-lab",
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
          "id": "java21-w09-l03-s02-b21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C08:** In the JSON text {\"copies\":3}, is 3 a number or a String?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-c08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C08",
          "prompt": "In the JSON text {\"copies\":3}, is 3 a number or a String?",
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
          "id": "java21-w09-l03-s02-download-1",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download Jackson example (ZIP)",
          "href": "/img/courses/java21/week09/json-example.zip"
        }
      ],
      "requiredActivityIds": [
        "java21-w09-i08",
        "java21-w09-c08"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "JSON and object mapping with Jackson"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w09-l03-s03",
      "title": "Native object serialization and its limitations",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w09-l03-s03-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Can Java save a whole object?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Until now we have chosen the fields we want to write into CSV or JSON. Java also has a built-in way to turn some objects into a binary representation for storage or transfer.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s03-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Serialization** means converting data or object state into a representation that can be stored or transferred. **Deserialization** means reconstructing data from that representation. CSV and JSON are text representations. Java's native object serialization is a different, binary mechanism.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s03-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The Serializable interface marks a class as taking part in this native mechanism. ObjectOutputStream writes the object and certain objects that can be reached through its fields. ObjectInputStream can reconstruct serialized objects. We will not read unknown serialized objects in this course.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s03-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Look at a small serializable class",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s03-b6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static class Note implements java.io.Serializable {\n    private static final long serialVersionUID = 1L;\n    final String title;\n    transient String scratch;\n    Note(String title, String scratch) {\n        this.title = title;\n        this.scratch = scratch;\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w09-l03-s03-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The class declares `serialVersionUID`, a version identifier used during native serialization compatibility checks. It does not magically make every change to a class compatible with older data. The field title is part of the object's normal state. The keyword `transient` marks scratch so it is not included in the default serialized field state. Static fields belong to the class, not an individual object's serialized field state.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s03-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a Note holds a reference to another object. Java may need to write that object too. If it cannot be serialized, the operation may fail. Related objects can also refer to the same object or even back to one another, forming a cycle. These relationships make native serialization more complicated than writing a row of text.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s03-b9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why we are not using native deserialization in the project",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s03-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Binary data is harder to inspect manually than CSV or JSON. It may also depend closely on the original Java class definitions. More importantly, reconstructing untrusted serialized objects can trigger unsafe application behavior. Do not accept serialized objects downloaded from the internet or use native deserialization for this project.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s03-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`SerializationDemo.java` only writes a Note created by our own classroom code to an array of bytes in memory. It prints true if bytes were produced. It deliberately does not deserialize data.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s03-b12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Use an explicit storage format instead",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s03-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For the Library Management System, use a documented text format with a schema. Give the file format a version number, so a reader can reject versions it does not understand rather than guess at their meaning.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s03-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Our LibraryStore interface separates saving and loading from the application's book and loan rules. The Library does not need to know where commas go or how JSON properties are written. We can later change the storage to a database without rewriting every borrowing rule.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s03-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Remember that a file is not a live object. A correctly formatted file can still describe an impossible library, such as a loan for a member who does not exist. Check the format and the relationships before accepting saved data.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l03-s03-b16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C09:** Name two reasons to prefer explicit CSV or JSON to native Java serialization for this project.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-c09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C09",
          "prompt": "Name two reasons to prefer explicit CSV or JSON to native Java serialization for this project.",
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
          "id": "java21-w09-l03-s03-download-1",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download SerializationDemo.java",
          "href": "/img/courses/java21/week09/examples/SerializationDemo.java"
        }
      ],
      "requiredActivityIds": [
        "java21-w09-c09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Native object serialization and its limitations"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w09-l04-s01",
      "title": "Design a failure-safe library and prepare for the project",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w09-l04-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Put everything we have learned together",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a small library needs a program to keep track of books, members and loans. The program should still know which books are borrowed when it opens tomorrow.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **domain model** describes the important things and rules in an application. For our library, we need an Item parent class, a Book subclass, a Member class or record, and a Loan record. A Loan holds the IDs of a book and member. The Library coordinates the rules. The LibraryStore interface describes saving and loading; CsvStore provides the text-file implementation. This uses the interface and composition ideas from Week 08.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week09/uml.svg",
          "alt": "Design a failure-safe library and prepare for the project — schematic teaching diagram",
          "caption": "Design a failure-safe library and prepare for the project — schematic teaching diagram",
          "equivalent": "Design a failure-safe library and prepare for the project — schematic teaching diagram",
          "showEquivalent": false
        },
        {
          "id": "java21-w09-l04-s01-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The diagram shows how the classes are connected. Notice that storage has its own job instead of being mixed into every book or loan operation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Start with the rules, not the file",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Each Book ID represents one physical copy. If there is no active loan for that ID, the book is available. That means we do not need a second availability flag that might disagree with the loan list. Book IDs start with B and digits. Member IDs start with M and digits. IDs must be unique within each kind. A member may borrow at most two books at a time.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Before borrowing, find the book and member, check availability, and check the limit. Only then add a loan. Returning a book removes its active loan, or throws LibraryException if it has no active loan. A LibraryException describes a broken library rule. IOException describes a storage problem. Keep those problems separate. Use ArrayList and loops from earlier weeks; advanced collections come next week.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How should we save the complete library?",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **snapshot** is a representation of the full state at a particular moment. Here is a versioned restricted CSV snapshot with invented names and titles.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "LIBRARY,1\nBOOK,B1,Java\nBOOK,B2,Math\nMEMBER,M1,Ada\nLOAN,B1,M1",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w09-l04-s01-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "LIBRARY,1 identifies the format and its version. It is not a column header. BOOK rows describe books; MEMBER rows describe members; LOAN rows link existing IDs. Put all book and member rows before any loan rows, so the reader can find their IDs when it reaches a loan.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Loading without damaging the current library",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine the first four rows are correct but the last row mentions a member who does not exist. If we had cleared our existing lists and loaded rows straight into them, we would now have an incomplete library.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Instead, create a new Library and read each row into it. Reuse the same rules for adding books, adding members and borrowing. If any row fails, reject the new Library. The old one is untouched. Only when the whole file passes the checks should we assign the new Library to the active variable. A missing file is a reported condition, not proof that the library is empty.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Saving without destroying the previous copy",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Write the complete snapshot to a new temporary file in the target folder. Close the writer when it finishes. Then try to replace the target using an **atomic move**, a move treated as one indivisible filesystem operation. If the filesystem does not support atomic replacement, report the failure or use a documented, tested safe fallback as required by the project. Do not silently truncate the original file.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This is a classroom model for one running process. It does not solve simultaneous updates, every possible storage failure or the need for backups.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b19",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Prepare for the laboratory",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **log** is a record of events written as messages. The lab reads fictional messages marked INFO, WARN or ERROR. It counts each kind, keeps the error lines, and counts invalid lines as malformed. Malformed means the line does not follow our agreed format.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b21",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Why can we count a malformed log line and continue, but not ignore an invalid loan row? A log report describes the messages we found, including problems. A library snapshot must preserve the actual loan relationships. Ignoring a loan might wrongly make a book available.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b22",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Complete the log lab before the major project. Use fictional data, and explain your file format and class relationships in the design write-up. During peer review, check that private data is protected, checks happen before changes, resources are closed and failed saves or loads do not silently destroy information.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-l04-s01-b23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C10:** Why should load construct a temporary Library before replacing the live instance?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-c10",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C10",
          "prompt": "Why should load construct a temporary Library before replacing the live instance?",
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
        "java21-w09-c10"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Design a failure-safe library and prepare for the project"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w09-lab",
      "title": "Guided laboratory — Log-file analyzer (about 2 hours)",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w09-lab-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Start with the result you want",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-lab-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine you are responsible for checking a library program. You want to know how many normal messages, warnings and errors it produced. Read the sample file below by hand first. Mark each prefix, count the valid lines and find the two lines that break our rules. Then turn those decisions into Java instructions.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-lab-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A program that reads a text file and summarizes it combines exceptions, files, loops and methods. Work only with the supplied fictional classroom fixture `assets/fixtures/classroom.log`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-lab-b4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "INFO Opened\nWARN Slow\nERROR Missing book\n\nERROR Failed save\nUNKNOWN Message\nINFO Closed",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w09-lab-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "1. Make a `LogAnalyzer` class with a method `analyze(Path path)` that declares IOException. Import Path, Files, StandardCharsets, BufferedReader, IOException and ArrayList. Define a Summary record with four integer counts and a list of error lines. Start each counter at zero.\n2. Open a reader in try-with-resources. Use the readLine loop from L02-S03. Test for null before processing. Find the first space using indexOf(' '). If no valid prefix or nonblank message follows, increment malformed and continue.\n3. Extract the prefix using substring(0, space). Use switch: INFO increments info; WARN increments warn; ERROR increments error and stores the original line in an ArrayList; anything else increments malformed. The prefix is case-sensitive. The content after the first space must contain at least one non-whitespace character. Do not search for ERROR anywhere inside an INFO message.\n4. Return Summary after the loop. In main, print saved ERROR lines in their original order, then the counts. Catch a missing/unreadable file with a friendly message. Do not claim zero errors when the file could not be read.\n5. Run the given fixture, an empty file, a malformed-only file, and a missing classroom path. Use separate temporary copies when modifying test input. Verify each expected result independently before submitting.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-lab-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected fixture output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-lab-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "ERROR Missing book\nERROR Failed save\nINFO=2 WARN=1 ERROR=2 malformed=2",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w09-lab-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submit the source, test evidence and a short explanation of resource ownership. Grading (LAB01): counts/filtering 40%; malformed and read failures 25%; resource management 20%; clarity/tests 15%. See feedback after submission. A missing file is a failed read, not an empty log.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-lab01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Log-file analyzer",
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
          "filename": "LogAnalyzer.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit your source and test evidence for instructor review."
        },
        {
          "id": "java21-w09-lab-b10",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download classroom.log",
          "href": "/img/courses/java21/week09/fixtures/classroom.log"
        }
      ],
      "requiredActivityIds": [
        "java21-w09-lab01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Guided laboratory — Log-file analyzer (about 2 hours)"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w09-assignment",
      "title": "Project 02 — Library Management System",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w09-assignment-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build one small part at a time",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-assignment-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Do not start by writing a large menu. First make sure one book can be borrowed and returned. Then try a second book, then a third request that must fail. Only after the library rules work should you add saving and loading. Test each stage before joining it to the next.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-assignment-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Goal: build a runnable console application whose domain objects work together and whose state survives a restart. This project contributes 10% of the overall course grade, consistent with the syllabus's three equally weighted projects. Work with fictional data only.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-assignment-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Required features: add and list books and members; borrow and return books; show availability and active loans; save and load the complete snapshot; display meaningful failure messages and preserve existing state on validation or file failures. A simple menu or equivalent demonstrable command interface is acceptable. Book ID B plus digits; member ID M plus digits; unique IDs; nonblank titles/names; one copy per Book ID; maximum two simultaneous loans per member. Reject commas, quotes and CR/LF in restricted CSV fields. Alternatively use an explicit JSON schema and document how it preserves the same invariants. Do not use native object deserialization.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-assignment-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Milestone 1 — Plan the classes",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-assignment-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": " Draw UML. Model Item, Book, Member, Loan, Library, LibraryStore and CsvStore. Book extends Item. CsvStore implements LibraryStore. The Library owns collections of books, members and loans. Loan stores IDs that refer to existing objects. Use private fields and methods that enforce valid state. Design a custom checked LibraryException for business-rule failures. Explain why file errors remain IOException.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-assignment-b7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Milestone 2 — Make the rules work",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-assignment-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": " Implement and test domain operations without files. Add B1/B2/B3 and M1, borrow B1 and B2, reject B1 twice and B3 as the third loan, return B1 and verify availability. Attempt duplicate and unknown IDs. Do not allow a failed operation to mutate state. Implement a list display showing IDs, titles and availability. Show active loan IDs and member IDs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-assignment-b9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Milestone 3 — Save and load",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-assignment-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": " Implement LibraryStore. Save and load the documented restricted CSV format. Open readers/writers with UTF-8 and try-with-resources. Save a temporary file in the same directory before replacing the target; if an atomic move is unsupported, report failure or implement a documented, tested safe fallback. Reject invalid version, duplicate IDs, malformed rows, unknown loan references and excessive loans. Construct a new model and replace the active reference only after successful load. Treat missing file as a reported condition; a user can explicitly choose to start a new library. Never erase existing data on load failure.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-assignment-b11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Milestone 4 — Let the user work with the program",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-assignment-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": " Add a simple interface. Offer add book, add member, borrow, return, list, save, load and exit. Use Scanner as taught previously, validate inputs, catch expected errors at the boundary and print clear results. Keep save/load paths within a chosen classroom directory; avoid accepting arbitrary paths in a hosted runner. You may also provide a scripted workflow with equivalent observable actions if a menu is not required by your platform. Demonstrate success, invalid input, and persistence after restart. Use a small known test file, not real library data.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-assignment-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Acceptance tests: duplicate IDs; unknown book/member; duplicate active loan; member loan limit; return inactive loan; empty and populated round trips; Unicode text round trip; invalid version, invalid field and missing references; failed load leaves the original model unchanged; file read failure is not a successful empty load. Do not require identical source text. The reference implementation is a single-process classroom model, not a production library service.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-assignment-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submit: Java source, UML diagram, sample data, README with Java 21 run instructions, test evidence, and a 1–2 page design write-up explaining inheritance, interface choice, exception boundaries, file version and validation strategy. Project rubric (PROJECT02): 35% functional correctness, 25% OOP and exception design, 25% persistence and failure handling, 15% UML/design write-up/tests/readability. Peer review is encouraged using the syllabus's Week 09 peer-review opportunity. Project feedback should explain criterion scores and next steps; do not expose private solutions before submission.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-project02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Library Management System",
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
          "filename": "LibraryApp.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit your source and test evidence for instructor review.",
          "courseGradeWeight": 10
        },
        {
          "id": "java21-w09-assignment-b16",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download library.csv",
          "href": "/img/courses/java21/week09/fixtures/library.csv"
        }
      ],
      "requiredActivityIds": [
        "java21-w09-project02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Project 02 — Library Management System"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w09-practice",
      "title": "Practice set",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w09-practice-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Attempt these nine items independently before opening feedback.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-practice-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P01** — Explain the difference between a compile-time syntax error and a NumberFormatException.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-p01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P01",
          "prompt": "Explain the difference between a compile-time syntax error and a NumberFormatException.",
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
          "id": "java21-w09-practice-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P02** — Predict the two output lines from System.out.println(classify(\"42\")) in Lesson 1.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-p02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P02",
          "prompt": "Predict the two output lines from System.out.println(classify(\"42\")) in Lesson 1.",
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
          "id": "java21-w09-practice-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P03** — Resources A and B open in that order; the body and B.close both fail. How many suppressed exceptions reach the catch in ResourceDemo?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-p03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P03",
          "prompt": "Resources A and B open in that order; the body and B.close both fail. How many suppressed exceptions reach the catch in ResourceDemo?",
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
          "id": "java21-w09-practice-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P04** — Write parseNonnegative(String s) returning \"OK: n\" for a valid nonnegative int, otherwise \"Invalid\".",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-p04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P04",
          "prompt": "Write parseNonnegative(String s) returning \"OK: n\" for a valid nonnegative int, otherwise \"Invalid\".",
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
          "id": "java21-w09-practice-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P05** — Write nonBlank(Path p) returning the count of nonblank lines using BufferedReader and try-with-resources; declare IOException.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-p05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P05",
          "prompt": "Write nonBlank(Path p) returning the count of nonblank lines using BufferedReader and try-with-resources; declare IOException.",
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
          "id": "java21-w09-practice-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P06** — Write saveTitle(Path p, String title) to overwrite a classroom UTF-8 file with one nonblank title and a line separator. Reject embedded CR/LF and null/blank titles.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-p06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P06",
          "prompt": "Write saveTitle(Path p, String title) to overwrite a classroom UTF-8 file with one nonblank title and a line separator. Reject embedded CR/LF and null/blank titles.",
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
          "id": "java21-w09-practice-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P07** — Using the restricted CSV parser, what is the copies field of B2,Math,0?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-p07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P07",
          "prompt": "Using the restricted CSV parser, what is the copies field of B2,Math,0?",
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
          "id": "java21-w09-practice-b16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P08** — Why should a general CSV library be used for B1,\"Java, volume 1\",3?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-p08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P08",
          "prompt": "Why should a general CSV library be used for B1,\"Java, volume 1\",3?",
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
          "id": "java21-w09-practice-b18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P09** — Explain how a file loader can preserve the active library when the last row is malformed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-p09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P09",
          "prompt": "Explain how a file loader can preserve the active library when the last row is malformed.",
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
        "java21-w09-p01",
        "java21-w09-p02",
        "java21-w09-p03",
        "java21-w09-p04",
        "java21-w09-p05",
        "java21-w09-p06",
        "java21-w09-p07",
        "java21-w09-p08",
        "java21-w09-p09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Practice set"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w09-quiz",
      "title": "Weekly quiz",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w09-quiz-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "10 equally weighted questions. Submit the whole attempt before seeing correct answers and explanations. Retakes follow the existing course policy. 8/10 is the established weekly mastery target.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-weekly-quiz",
          "type": "checkpoint",
          "contentVersion": "1.0",
          "title": "Weekly quiz",
          "grading": "server",
          "threshold": 0.8,
          "questions": [
            {
              "id": "q01",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which is the shared parent of Error and Exception?",
              "options": [
                {
                  "id": "a",
                  "text": "ObjectInputStream"
                },
                {
                  "id": "b",
                  "text": "Throwable"
                },
                {
                  "id": "c",
                  "text": "RuntimeException"
                },
                {
                  "id": "d",
                  "text": "IOException"
                }
              ]
            },
            {
              "id": "q02",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which is a checked exception?",
              "options": [
                {
                  "id": "a",
                  "text": "NumberFormatException"
                },
                {
                  "id": "b",
                  "text": "NullPointerException"
                },
                {
                  "id": "c",
                  "text": "IOException"
                },
                {
                  "id": "d",
                  "text": "IllegalArgumentException"
                }
              ]
            },
            {
              "id": "q03",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which keyword actually signals an exception?",
              "options": [
                {
                  "id": "a",
                  "text": "throws"
                },
                {
                  "id": "b",
                  "text": "finally"
                },
                {
                  "id": "c",
                  "text": "catch"
                },
                {
                  "id": "d",
                  "text": "throw"
                }
              ]
            },
            {
              "id": "q04",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which catch order is valid?",
              "options": [
                {
                  "id": "a",
                  "text": "catch Exception then catch NumberFormatException"
                },
                {
                  "id": "b",
                  "text": "catch NumberFormatException then catch Exception"
                },
                {
                  "id": "c",
                  "text": "catch Throwable then catch IOException"
                },
                {
                  "id": "d",
                  "text": "catch RuntimeException then catch NumberFormatException"
                }
              ]
            },
            {
              "id": "q05",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "With two successfully opened resources A then B, what is the close order?",
              "options": [
                {
                  "id": "a",
                  "text": "A then B"
                },
                {
                  "id": "b",
                  "text": "B then A"
                },
                {
                  "id": "c",
                  "text": "Only A"
                },
                {
                  "id": "d",
                  "text": "Only B"
                }
              ]
            },
            {
              "id": "q06",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What does BufferedReader.readLine() return at end-of-file?",
              "options": [
                {
                  "id": "a",
                  "text": "Empty String"
                },
                {
                  "id": "b",
                  "text": "0"
                },
                {
                  "id": "c",
                  "text": "null"
                },
                {
                  "id": "d",
                  "text": "false"
                }
              ]
            },
            {
              "id": "q07",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Default Files.writeString on an existing ordinary file normally does what?",
              "options": [
                {
                  "id": "a",
                  "text": "Appends"
                },
                {
                  "id": "b",
                  "text": "Replaces its contents"
                },
                {
                  "id": "c",
                  "text": "Only reads"
                },
                {
                  "id": "d",
                  "text": "Creates a new directory"
                }
              ]
            },
            {
              "id": "q08",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What is the purpose of -1 in row.split(\",\", -1)?",
              "options": [
                {
                  "id": "a",
                  "text": "Reverse the row"
                },
                {
                  "id": "b",
                  "text": "Keep trailing empty fields"
                },
                {
                  "id": "c",
                  "text": "Remove quotes"
                },
                {
                  "id": "d",
                  "text": "Parse integers"
                }
              ]
            },
            {
              "id": "q09",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which JSON value is a String?",
              "options": [
                {
                  "id": "a",
                  "text": "true"
                },
                {
                  "id": "b",
                  "text": "null"
                },
                {
                  "id": "c",
                  "text": "3"
                },
                {
                  "id": "d",
                  "text": "\"3\""
                }
              ]
            },
            {
              "id": "q10",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which design best preserves current state when loading a bad snapshot?",
              "options": [
                {
                  "id": "a",
                  "text": "Clear current lists first"
                },
                {
                  "id": "b",
                  "text": "Catch all and pretend success"
                },
                {
                  "id": "c",
                  "text": "Build and validate a separate model before replacing current state"
                },
                {
                  "id": "d",
                  "text": "Ignore all invalid loans"
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w09-weekly-quiz"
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
      "id": "java21-w09-review",
      "title": "Teach-back and revision",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w09-review-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Teach back how Java moves from a failed file read through an exception handler and what happens to opened resources. Then explain why a valid JSON document may still be invalid library data.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-t01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "T01",
          "prompt": "Teach back exception handling, resource closing and JSON validation.",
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
          "id": "java21-w09-review-b3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Summary",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-review-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When something goes wrong, Java looks for a matching exception handler. A checked exception must be caught or declared. Try-with-resources closes the resources that your code opened.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-review-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Files store bytes, not live objects. A file can follow the correct format but still contain values that break the library rules. Check everything before replacing your active data. Review the project tests and feedback before going to Week 10.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-review-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "References for further study",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w09-review-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- Java SE 21 API: https://docs.oracle.com/en/java/javase/21/docs/api/\n- Java Language Specification, Chapter 11: https://docs.oracle.com/javase/specs/jls/se21/html/jls-11.html\n- Jackson project (2.x/3.x distinction): https://github.com/FasterXML/jackson\n- Jackson 2.21.4 ObjectMapper API: https://javadoc.io/static/com.fasterxml.jackson.core/jackson-databind/2.21.4/com/fasterxml/jackson/databind/ObjectMapper.html",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w09-t01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Teach-back and revision"
        }
      ],
      "contentVersion": "1.0"
    }
  ],
  "groups": [
    {
      "id": "java21-w09-group-1",
      "title": "Week introduction",
      "screenIds": [
        "java21-w09-intro"
      ]
    },
    {
      "id": "java21-w09-group-2",
      "title": "Lesson 9.1 — Exception fundamentals",
      "screenIds": [
        "java21-w09-l01-s01",
        "java21-w09-l01-s02",
        "java21-w09-l01-s03"
      ]
    },
    {
      "id": "java21-w09-group-3",
      "title": "Lesson 9.2 — Defensive programming and files",
      "screenIds": [
        "java21-w09-l02-s01",
        "java21-w09-l02-s02",
        "java21-w09-l02-s03"
      ]
    },
    {
      "id": "java21-w09-group-4",
      "title": "Lesson 9.3 — Data formats and serialization",
      "screenIds": [
        "java21-w09-l03-s01",
        "java21-w09-l03-s02",
        "java21-w09-l03-s03"
      ]
    },
    {
      "id": "java21-w09-group-5",
      "title": "Lesson 9.4 — Applied design and persistence",
      "screenIds": [
        "java21-w09-l04-s01"
      ]
    },
    {
      "id": "java21-w09-group-6",
      "title": "Guided laboratory — Log-file analyzer (about 2 hours)",
      "screenIds": [
        "java21-w09-lab"
      ]
    },
    {
      "id": "java21-w09-group-7",
      "title": "Project 02 — Library Management System",
      "screenIds": [
        "java21-w09-assignment"
      ]
    },
    {
      "id": "java21-w09-group-8",
      "title": "Practice set",
      "screenIds": [
        "java21-w09-practice"
      ]
    },
    {
      "id": "java21-w09-group-9",
      "title": "Weekly quiz",
      "screenIds": [
        "java21-w09-quiz"
      ]
    },
    {
      "id": "java21-w09-group-10",
      "title": "Teach-back and revision",
      "screenIds": [
        "java21-w09-review"
      ]
    }
  ]
};
