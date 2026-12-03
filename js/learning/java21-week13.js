export const java21Week13 = {
  "id": "java21-w13",
  "title": "Testing, Build Tools and Professional Workflow",
  "contentVersion": "1.0",
  "lessons": [
    {
      "id": "java21-w13-intro",
      "title": "Java Programming — Week 13: Testing, Build Tools and Professional Workflow",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w13-intro-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Volume III | Java 21 | Clarity-First Edition | Suggested study: 8–10 hours**",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-intro-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine you have finished a library application. It works when you try borrowing a book. The next day, you change one method and accidentally break returns. How can you find the problem before a user does? How can another developer build your program on their computer? How can you record what happened when it failed?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-intro-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This week connects the Java language to the everyday work of a software developer. You will work with dates, write tests that run automatically, build a project with Maven, record useful messages, use Git safely and improve existing code. You will finish by adding tests and logging to your Week 09 Library Management System and by measuring test coverage on a supplied codebase.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-intro-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use Java 21 and Maven 3.9 or a compatible Maven 3 release. The first dependency download needs internet access. The examples pin versions for reproducibility, not to claim they are the newest. The browser activities are teaching simulations, not real Java, Maven or Git execution. Use a separate local practice folder; never experiment on production data.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-intro-b5",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download WorkflowDemo.java",
          "href": "/img/courses/java21/week13/WorkflowDemo.java"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Java Programming — Week 13: Testing, Build Tools and Professional Workflow"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w13-l01-s01",
      "title": "Dates, times and time zones",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w13-l01-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why not store a date as ordinary text?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A library lends a book for 14 days. You could store the borrowing date as `\"2026-12-03\"`. But what happens when the loan crosses into a new month? How do you know whether a date such as February 30 is valid?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Java provides a group of classes for dates and times in the `java.time` package. A package groups related Java types. These classes know the rules of the calendar, so we do not need to write those rules ourselves.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s01-b4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "import java.time.LocalDate;\n\nLocalDate borrowed = LocalDate.of(2026, 12, 3);\nLocalDate due = borrowed.plusDays(14);\nSystem.out.println(due);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w13-l01-s01-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output: `2026-12-17`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **LocalDate** holds a calendar date: year, month and day. It does not hold an hour, minute or time zone. `of` creates a date from three numbers. The month number starts at 1. `plusDays` returns a new date; it does not change `borrowed`. The date classes we use here are immutable: their values cannot change after creation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The method `LocalDate.parse(\"2026-12-03\")` reads a date written as year-month-day. Invalid dates cause an exception. Do not calculate calendar months by assuming every month contains 30 days. Try January 31 plus one month; Java uses the last valid day of February when needed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s01-b8",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week13/date.svg",
          "alt": "A borrowing date and due date on a calendar timeline.",
          "caption": "A borrowing date and due date on a calendar timeline.",
          "equivalent": "A borrowing date and due date on a calendar timeline.",
          "showEquivalent": false
        },
        {
          "id": "java21-w13-l01-s01-b9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "When does a loan become overdue?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We need to decide our rule before writing code. For this course, a loan is overdue only when today's date is after the due date. A book returned on its due date is not late.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s01-b11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "boolean late = LocalDate.of(2026, 12, 18).isAfter(due);\nSystem.out.println(late);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w13-l01-s01-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This prints `true`. Use `isBefore`, `isAfter` and `equals` to compare dates. The choice of strict or inclusive comparison is a business rule: a rule that describes what the application should allow.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s01-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In a real application, `LocalDate.now()` reads the current date using a clock and a zone. A **clock** is a source of the current time. For a repeatable test, pass a fixed date or a `Clock.fixed(...)` rather than relying on the day the test runs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s01-b14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Dates are not always enough",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s01-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **LocalDateTime** holds a date and a wall-clock time, such as 3 December at 09:30. It does not identify a unique moment around the world. A **time zone** is a set of rules for converting between local clock times and moments on a shared timeline. An **Instant** identifies a moment on that timeline. A **ZonedDateTime** combines a local date and time with a zone and its applicable offset from UTC (Coordinated Universal Time).",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s01-b16",
          "type": "code",
          "contentVersion": "1.0",
          "text": "import java.time.*;\n\nInstant meeting = Instant.parse(\"2026-12-03T08:00:00Z\");\nZonedDateTime maseru = meeting.atZone(ZoneId.of(\"Africa/Maseru\"));\nZonedDateTime utc = meeting.atZone(ZoneOffset.UTC);\nSystem.out.println(maseru.toLocalTime());\nSystem.out.println(utc.toLocalTime());",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w13-l01-s01-b17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s01-b18",
          "type": "code",
          "contentVersion": "1.0",
          "text": "10:00\n08:00",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w13-l01-s01-b19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "These clock readings describe the same moment. The two-hour difference does not mean two meetings occurred. Use named zones when local rules matter. Some zones move clocks forward or backward during the year, creating missing or repeated local times. Do not assume every local day is exactly 24 hours long.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s01-b20",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **Duration** measures elapsed time in seconds and smaller units. For example, `Duration.between(startInstant, endInstant).toMinutes()` gives the number of whole minutes between two moments. Use `LocalDate.plusDays` for calendar dates and Duration for elapsed time. A `Period` is another Java type for calendar-based years, months and days.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s01-b21",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week13/zones.svg",
          "alt": "One instant shown on two different local clocks.",
          "caption": "One instant shown on two different local clocks.",
          "equivalent": "One instant shown on two different local clocks.",
          "showEquivalent": false
        },
        {
          "id": "java21-w13-l01-s01-b22",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s01-b23",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Select a date problem. Predict the answer, then follow the calculation. Try crossing a month boundary and check whether returning a book on its due date counts as late. In the zone scenario, look at which information changes and which stays the same.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-i01",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Calendar and clock explorer",
          "componentType": "week13-lab",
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
          "id": "java21-w13-c01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C01",
          "prompt": "Which Java type holds only a calendar date: LocalDate or Instant?",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w13-i01",
        "java21-w13-c01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Dates, times and time zones"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w13-l01-s02",
      "title": "How can a program check its own answer?",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w13-l01-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "The difference between trying and testing",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose we write a method that calculates the number of days a book can be borrowed. We can run the method and look at its answer. But we would have to repeat the work every time we change the program.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **test** is a planned check that compares what a program does with what we expect it to do. An **automated test** is a check that another program can run without a person manually comparing every answer. A **unit test** checks a small part of a program, such as a method or a class, while controlling the information it depends on.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "JUnit 5 is a group of tools for writing and running Java tests. We will use its Jupiter programming model. An **annotation** is a marker such as `@Test` that provides information to Java or a tool. JUnit finds test methods marked with `@Test` and runs them. The tests live separately from the application code.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s02-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose our method is:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s02-b6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int remaining(int stock, int used) {\n    if (stock < 0 || used < 0 || used > stock) {\n        throw new IllegalArgumentException(\"Invalid stock\");\n    }\n    return stock - used;\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w13-l01-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Before testing, write the rule: stock and used must be nonnegative, and used must not exceed stock. For 5 copies and 2 loans, the answer should be 3.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s02-b8",
          "type": "code",
          "contentVersion": "1.0",
          "text": "import org.junit.jupiter.api.Test;\nimport static org.junit.jupiter.api.Assertions.*;\n\nclass StockTest {\n    @Test\n    void remainingCopiesAreCalculated() {\n        assertEquals(3, Stock.remaining(5, 2));\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w13-l01-s02-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **assertion** is a check that must be true for a test to pass. `assertEquals(expected, actual)` compares the result we expect with the result the method actually gives. The order matters for a clear failure message. The static import allows us to write `assertEquals` without writing the class name each time. `Stock` is the class containing the example method in the supplied practice project.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If the method returns 7 instead of 3, JUnit reports a failed test. It does not silently fix the method. Read the failure message, find the cause, make a correction and run the tests again.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s02-b11",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week13/assertion.svg",
          "alt": "Expected and actual values enter an assertion.",
          "caption": "Expected and actual values enter an assertion.",
          "equivalent": "Expected and actual values enter an assertion.",
          "showEquivalent": false
        },
        {
          "id": "java21-w13-l01-s02-b12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Arrange, act, assert",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s02-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A useful pattern is to prepare the starting information, call the code and check the answer. We call these three parts **arrange**, **act** and **assert**. Keep each test focused on one behavior. It may contain several related assertions if they check that behavior clearly.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s02-b14",
          "type": "code",
          "contentVersion": "1.0",
          "text": "@Test\nvoid invalidLoanIsRejected() {\n    assertThrows(IllegalArgumentException.class,\n        () -> Stock.remaining(2, 3));\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w13-l01-s02-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`assertThrows` checks whether running the supplied lambda causes the expected kind of exception. It passes for that exception or a subtype. The lambda delays the call until JUnit is ready to run it. If the call succeeds, the test fails because the expected problem did not occur.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s02-b16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use `assertTrue` for a true condition, `assertFalse` for a false condition and `assertNotNull` to check that a reference is not null. Do not replace a meaningful comparison with `assertTrue(true)`. A useful test must be able to fail when the behavior is wrong.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s02-b17",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s02-b18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose a correct result, an incorrect result or an invalid input. Compare what the test expects with what the code does. The simulator reports pass or fail using the same rules as the selected assertion.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-i02",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Assertion workbench",
          "componentType": "week13-lab",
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
          "id": "java21-w13-c02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C02",
          "prompt": "In assertEquals(3, actual), which number is the expected result?",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w13-i02",
        "java21-w13-c02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "How can a program check its own answer?"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w13-l01-s03",
      "title": "Testing many examples without repeating code",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w13-l01-s03-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Test the edges of a rule",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A method may work for ordinary values and fail at the boundary. For `remaining`, we should check zero stock, all copies used, negative numbers and more loans than copies. A **boundary value** sits at the edge of an allowed range. Test values on both sides of that edge.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s03-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We could write a separate test for every valid pair. JUnit allows us to use the same test method with different inputs. This is called a **parameterized test**. It runs the method once for every supplied row.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s03-b4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "import org.junit.jupiter.params.ParameterizedTest;\nimport org.junit.jupiter.params.provider.CsvSource;\n\n@ParameterizedTest\n@CsvSource({\"5,2,3\", \"0,0,0\", \"5,5,0\"})\nvoid remainingCopies(int stock, int used, int expected) {\n    assertEquals(expected, Stock.remaining(stock, used));\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w13-l01-s03-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Here the first row gives the method 5, 2 and 3. The second gives it 0, 0 and 0. JUnit reports each run separately. We can add more rows without repeating the test body. `CsvSource` supplies short comma-separated values; it is not a general CSV file parser for our application.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s03-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Give each test a fresh starting point",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s03-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine the first library test borrows the only copy of a book. If the second test uses the same changed library, it may fail because of the first test. Tests should not depend on their order.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s03-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **test fixture** is the starting data and objects a test needs. The **test lifecycle** is the sequence of events before, during and after a test.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s03-b9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "import org.junit.jupiter.api.BeforeEach;\nimport org.junit.jupiter.api.AfterEach;\n\n@BeforeEach\nvoid prepare() {\n    library = new LibraryProject.Library();\n}\n\n@AfterEach\nvoid cleanUp() {\n    // Remove resources created specifically for this test.\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w13-l01-s03-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "JUnit normally creates a new instance of the test class for every test invocation. `@BeforeEach` runs before each invocation, including each parameterized row. `@AfterEach` runs afterward. `@BeforeAll` and `@AfterAll` run once for a test class; they normally mark static methods unless we deliberately choose a per-class test instance lifecycle. A shared mutable object can still leak state between tests if we put it in a static field. Avoid doing that.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s03-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use JUnit's `@TempDir` when a test needs a temporary folder for a file. It gives each test isolated storage, so a test need not overwrite your real library file.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s03-b12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l01-s03-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Follow the three rows of the parameterized test. Observe how the expected and actual values change, and notice how setup runs before each row. The error scenario includes a deliberately wrong expected value.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-i03",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Parameterized test trace",
          "componentType": "week13-lab",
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
          "id": "java21-w13-c03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C03",
          "prompt": "How many times does a parameterized test run for three CSV rows?",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w13-i03",
        "java21-w13-c03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Testing many examples without repeating code"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w13-l02-s01",
      "title": "Testing a method without using the real service",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w13-l02-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why a test may need a replacement",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a library method asks another object whether a book is available. That other object might read a file or a database. We want to test the library's decision without depending on a real database or altering any data.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **dependency** is another object or tool that our code needs to do its work. In Week 08 we learned to give an object its dependencies through a constructor. This design also helps us test it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **test double** is a replacement used during a test. A **mock** is a test double that can be given expected responses and can record calls made to it. Mockito is a Java library that helps create mocks. Giving a mock a response is called **stubbing**. Checking that a call happened is called **verification**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s01-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "interface StockSource {\n    int copies(String bookId);\n}\n\nclass LoanDecision {\n    private final StockSource source;\n    LoanDecision(StockSource source) {\n        this.source = source;\n    }\n    boolean canBorrow(String id) {\n        return source.copies(id) > 0;\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w13-l02-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "LoanDecision only needs the StockSource interface. During a test, we can give it a mock instead of a real source. The supplied Maven example uses a separate mock test.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s01-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "import static org.mockito.Mockito.*;\n\n@Test\nvoid availableBookCanBeBorrowed() {\n    StockSource source = mock(StockSource.class);\n    when(source.copies(\"B1\")).thenReturn(2);\n    LoanDecision decision = new LoanDecision(source);\n    assertTrue(decision.canBorrow(\"B1\"));\n    verify(source).copies(\"B1\");\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w13-l02-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The `when` instruction sets the answer the mock will give. It does not change the real database. `verify` checks that the code asked the mock for B1 once by default. Try returning 0: the decision should be false. Avoid testing only whether a mock returns what you configured; test what your own code does with the returned value.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s01-b9",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week13/mock.svg",
          "alt": "The real dependency is replaced by a mock for a test.",
          "caption": "The real dependency is replaced by a mock for a test.",
          "equivalent": "The real dependency is replaced by a mock for a test.",
          "showEquivalent": false
        },
        {
          "id": "java21-w13-l02-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Mocks help isolate behavior, but they cannot prove that a real file store or database works. An **integration test** checks that several real parts work together. In the library lab you will use a real CSV store in a temporary directory as well as small unit tests. In Week 14 we will test a database-backed repository.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s01-b11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s01-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Change what the stock source returns. Predict the result of `canBorrow`. Then follow the request, the mocked response and the decision. No actual database is contacted.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-i04",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Mock dependency explorer",
          "componentType": "week13-lab",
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
          "id": "java21-w13-c04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C04",
          "prompt": "Which Mockito method checks that a call occurred: when or verify?",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w13-i04",
        "java21-w13-c04"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Testing a method without using the real service"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w13-l02-s02",
      "title": "Test first, then improve the code",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w13-l02-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Write the rule before the solution",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When a bug is reported, we can first write a test that demonstrates it. After we fix the bug, the same test protects us from accidentally bringing it back.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Test-driven development (TDD)** is a way to build behavior in small steps. Write a test for the next rule, run it and see it fail for the expected reason. Write enough application code to make it pass. Then improve the code while keeping the tests passing. The cycle is often called red, green, refactor.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s02-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week13/tdd.svg",
          "alt": "A cycle from a failing test to passing code to refactoring.",
          "caption": "A cycle from a failing test to passing code to refactoring.",
          "equivalent": "A cycle from a failing test to passing code to refactoring.",
          "showEquivalent": false
        },
        {
          "id": "java21-w13-l02-s02-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For example, we want a loan to be late only after the due date. Write a test for a return on the due date. If the current implementation uses `!today.isBefore(due)`, the test fails because it treats equality as late. Change it to `today.isAfter(due)`, and run all tests. Only then consider improving names or moving code into a method.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Refactoring** means changing the internal structure of code without changing its intended observable behavior. Fixing a wrong result is a bug fix, not merely a refactor. Tests help us tell the difference. A passing test is useful evidence, not a proof that every possible input works.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s02-b7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What does 80% coverage mean?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s02-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **coverage report** shows which parts of the application code ran during tests. JaCoCo is a tool that records Java execution information and creates such reports. A **line coverage** percentage is the fraction of executable source lines that ran. A **branch coverage** percentage measures the outcomes of conditional branches counted by the coverage tool. Java compiler-generated instructions can affect what is counted, so use the report's actual numbers.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s02-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If a report has 20 executable lines and 16 were covered, line coverage is `16 / 20 * 100 = 80%`. Empty lines and comments are not executable lines. A line can be counted as covered even if only some instructions on it ran.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A high coverage score does not guarantee good tests. A test may call every method and never check any result. Or it may only test the happy path. For this week's assignment we will require at least 80% line coverage on the provided production class, all tests passing, and meaningful assertions covering success, boundaries and failures. Branch coverage is also reported; it is not a substitute for line coverage.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s02-b11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s02-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Select a small coverage report. Predict its line coverage percentage. Step through the simulated execution totals and compare covered lines with missed lines. This model counts a fixed set of authored executable lines, not Java bytecode.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-i05",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Coverage meter",
          "componentType": "week13-lab",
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
          "id": "java21-w13-c05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C05",
          "prompt": "16 of 20 executable lines ran. Enter the line coverage percentage as a number.",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w13-i05",
        "java21-w13-c05"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Test first, then improve the code"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w13-l02-s03",
      "title": "Why do professional projects use build tools?",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w13-l02-s03-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "More than one source file",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Our first Java programs used `javac` and `java`. As a project grows, we need to compile many files, find external libraries, run tests and create an output package. A **build** is the process of turning source files into usable output and running the checks that belong to that process. A **build tool** automates these jobs. Maven is the main build tool in this course.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s03-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Maven expects a standard folder layout. `src/main/java` contains application code. `src/test/java` contains test code. `src/main/resources` contains files such as logging settings. `target` contains generated output. We do not edit generated class files or commit build output to Git.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s03-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week13/build.svg",
          "alt": "Maven folder layout and build stages.",
          "caption": "Maven folder layout and build stages.",
          "equivalent": "Maven folder layout and build stages.",
          "showEquivalent": false
        },
        {
          "id": "java21-w13-l02-s03-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **POM** (Project Object Model) is Maven's project description. It is stored in `pom.xml`, a file using XML (a text format with named tags). It declares the project's name, version, Java release, dependencies and plugins. A plugin adds a build task, such as compiling or running tests.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s03-b6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "<groupId>education.more</groupId>\n<artifactId>library-practice</artifactId>\n<version>1.0.0</version>\n<properties>\n    <maven.compiler.release>21</maven.compiler.release>\n</properties>",
          "language": "XML",
          "highlight": false
        },
        {
          "id": "java21-w13-l02-s03-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The group ID identifies the organization or group, artifact ID identifies the project, and version identifies this release of it. These coordinates are also used when locating external libraries. A complete POM needs a `project` root and the model version; the supplied Maven projects contain complete examples. Do not paste this fragment as the entire file.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s03-b8",
          "type": "code",
          "contentVersion": "1.0",
          "text": "<dependency>\n    <groupId>org.junit.jupiter</groupId>\n    <artifactId>junit-jupiter</artifactId>\n    <version>5.13.4</version>\n    <scope>test</scope>\n</dependency>",
          "language": "XML",
          "highlight": false
        },
        {
          "id": "java21-w13-l02-s03-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A Maven dependency is an external library the project needs. Maven downloads the library and its required libraries from configured repositories. `test` scope means it is for compiling and running tests, not for ordinary application use. Pin known versions for a repeatable classroom build. Review library security and compatibility before upgrading a real application. Do not download random JAR files from unknown sites.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s03-b10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Run a build",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s03-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Open a terminal in the folder containing `pom.xml`. Run `java -version` and `mvn -version`. Maven's output should show the intended Java version. If Maven is missing, install it using the official instructions, then reopen the terminal. See REFERENCES.md in the package.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s03-b12",
          "type": "code",
          "contentVersion": "1.0",
          "text": "mvn test\nmvn package\nmvn verify",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w13-l02-s03-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **lifecycle** is an ordered sequence of build phases. Running a phase normally runs earlier phases in that lifecycle. `test` compiles the main and test code and runs unit tests. `package` also creates the configured package, normally a JAR. `verify` runs later verification tasks configured for the project. A JAR is a file that holds compiled classes and other resources; not every JAR can be launched directly with `java -jar`. The assignment configures JaCoCo checks in `verify`. `mvn clean` uses a separate lifecycle to remove generated output. Run `mvn clean verify` to rebuild and check from a clean starting point.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s03-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If a test fails, the normal build stops. Do not make the build pass by skipping the tests. Read the first meaningful error, correct it, and run the same command again. Maven reports and JaCoCo reports are in `target`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s03-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Gradle** is another build tool. Instead of a POM, a typical Gradle project uses `build.gradle` or `build.gradle.kts`. Gradle organizes work into tasks with dependencies between them. A Gradle wrapper is a project script that selects the project's Gradle version. A Java project often uses `./gradlew test` on macOS/Linux or `gradlew.bat test` on Windows when the wrapper is provided. This week we use Maven for the labs; do not mix the two build systems in the same exercise.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s03-b16",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s03-b17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Select a Maven command and test result. Predict whether the package phase is reached. Follow the build stages in order. Notice that a failed test stops an ordinary build.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-i06",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Maven build pipeline",
          "componentType": "week13-lab",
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
          "id": "java21-w13-c06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C06",
          "prompt": "Which Maven phase normally creates the JAR: test or package?",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l02-s03-b20",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download the Maven testing workbench",
          "href": "/img/courses/java21/week13/test-workbench.zip"
        }
      ],
      "requiredActivityIds": [
        "java21-w13-i06",
        "java21-w13-c06"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Why do professional projects use build tools?"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w13-l03-s01",
      "title": "Logging: what happened inside the program?",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w13-l03-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why not print everything?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a librarian reports that a loan failed yesterday. Your program no longer displays that message. You need a way to record important events while the program runs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **log** is a record of events. **Logging** is the act of writing those records. A log may include a time, the event's importance and a message. Unlike temporary debugging prints, a logging system can filter messages and send them to different destinations.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "SLF4J is a **facade**, an interface that gives application code one common way to request logging. Logback is one implementation that writes the requested events according to its settings. We need both a compatible SLF4J API and a logging provider. Avoid installing several competing providers in one application.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s01-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "import org.slf4j.Logger;\nimport org.slf4j.LoggerFactory;\n\nprivate static final Logger LOG =\n    LoggerFactory.getLogger(LibraryAudit.class);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w13-l03-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The logger is associated with the class so reports can show where a message came from. It is static because the class can share one logger. `final` prevents reassignment of that field.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s01-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "LOG.info(\"Loan created for book {}\", bookId);\nLOG.warn(\"Loan rejected: {}\", reason);\nLOG.error(\"Unable to save library\", exception);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w13-l03-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The `{}` placeholders are filled using the supplied values. `error` with a Throwable can record its stack trace. Do not log a password, secret token, private member details, full payment information or unnecessary personal information. Use fictional book IDs in our lab. For unexpected input, use safe constant messages instead of copying unrestricted user text into a log.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s01-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Common **log levels** are TRACE, DEBUG, INFO, WARN and ERROR, from detailed information to serious problems. If we configure the logger at INFO, it normally accepts INFO, WARN and ERROR and ignores TRACE and DEBUG. Filters can change this behavior. DEBUG is useful when investigating a problem; INFO records normal important events; WARN records a recoverable issue; ERROR records a failure that needs attention. Logback can write to a console or a file using an **appender**, a component that sends events to a destination.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s01-b10",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week13/logging.svg",
          "alt": "Messages filtered by the selected logging level.",
          "caption": "Messages filtered by the selected logging level.",
          "equivalent": "Messages filtered by the selected logging level.",
          "showEquivalent": false
        },
        {
          "id": "java21-w13-l03-s01-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The supplied `logback.xml` sets a console output format and an INFO threshold. Keep the file in `src/main/resources`. Change the level to DEBUG in a local copy and compare output. Do not increase detail on a public system without considering sensitive information and log volume.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s01-b12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s01-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose the minimum log level. Predict which messages will be shown. Step through the events and see which ones are kept. The simulator uses a simple threshold without additional filters.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-i07",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Log level filter",
          "componentType": "week13-lab",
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
          "id": "java21-w13-c07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C07",
          "prompt": "At INFO threshold, is DEBUG normally shown? Answer yes or no.",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w13-i07",
        "java21-w13-c07"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Logging: what happened inside the program?"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w13-l03-s02",
      "title": "Git: keep a history of your work",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w13-l03-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why keep more than one version?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose you are adding a new feature to the library while another developer fixes a bug. Both of you need a way to work without overwriting the other's changes.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Version control** keeps a history of changes to files. Git is a version control tool. A **repository** is the project and the Git history associated with it. A **commit** is a saved snapshot of tracked changes, with a message and an identifier. A **branch** is a movable name pointing to a commit. Creating a branch lets us work on a separate line of history.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Practice in a new folder using fictional files. If you are working on your Week 09 repository, check its status and make a backup first. Do not run destructive commands on your real project.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s02-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": " git init -b main\n git status\n git add README.md\n git commit -m \"Describe library project\"\n git switch -c feature/library-tests",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w13-l03-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create `README.md` before adding it. Git may ask you to configure an author name and email before committing; use a practice identity or the privacy-protecting email provided by your Git hosting service. `git status` tells us which files are changed, staged or untracked. Staging means selecting changes for the next commit. `git add README.md` stages this file. `git commit` records the staged contents. `git switch -c` creates and moves to a new branch. The existing main branch remains where it was.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "After you add and test a change, stage the specific changed files and commit them with a clear message. Switch to main and merge the feature branch in a disposable exercise repository. In a shared repository, follow the team's review rules instead of merging unreviewed code.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s02-b8",
          "type": "code",
          "contentVersion": "1.0",
          "text": " git switch main\n git merge feature/library-tests",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w13-l03-s02-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **pull request** is a request to review and merge changes on a Git hosting service such as GitHub. It is not the same as `git pull`, which fetches and integrates remote work into a local branch. In a shared repository, push the feature branch to an authorized remote, open a pull request, describe what changed and how it was tested, then respond to review feedback. Use only an account and repository you are authorized to use. You can practice every local exercise without an online account.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s02-b10",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week13/git.svg",
          "alt": "Two branches meet at a merge commit.",
          "caption": "Two branches meet at a merge commit.",
          "equivalent": "Two branches meet at a merge commit.",
          "showEquivalent": false
        },
        {
          "id": "java21-w13-l03-s02-b11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "When Git cannot decide",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s02-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **merge conflict** occurs when Git cannot automatically combine some changes. Suppose two branches edit the same line in different ways. Git may mark the area in the file:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s02-b13",
          "type": "code",
          "contentVersion": "1.0",
          "text": "<<<<<<< HEAD\nLoan period: 14 days\n=======\nLoan period: 21 days\n>>>>>>> feature/library-tests",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w13-l03-s02-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read both versions and decide which rule is correct. Edit the file to contain only the intended result; remove the conflict markers. Stage the resolved file, run the tests and finish the merge using `git commit` or `git merge --continue`. If you have not finished the merge and want to abandon the merge attempt, use `git merge --abort` after understanding its effect. Start a merge with a clean working tree; Git cannot always reconstruct unrelated uncommitted changes. Ask a teammate when the right rule is unclear. Never choose a version blindly.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s02-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A `.gitignore` file lists patterns for untracked files Git should normally ignore. For a Maven project, useful patterns include:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s02-b16",
          "type": "code",
          "contentVersion": "1.0",
          "text": "/target/\n*.class\n*.log\n.env",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w13-l03-s02-b17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This does not remove files already tracked by Git, and it does not remove secrets from old commits. Never put credentials into a repository. If a real credential was committed, revoke or rotate it and follow your team's incident process. The supplied `.gitignore` is for the practice projects.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s02-b18",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l03-s02-b19",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose a branch situation. Predict whether Git can combine the changes automatically. Follow the changes and, in the conflict scenario, observe the resolution step. The simulator does not execute Git or touch any real repository.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-i08",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Git branch and conflict explorer",
          "componentType": "week13-lab",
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
          "id": "java21-w13-c08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C08",
          "prompt": "Does .gitignore automatically remove an already tracked file? Answer yes or no.",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w13-i08",
        "java21-w13-c08"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Git: keep a history of your work"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w13-l04-s01",
      "title": "Clean code and helpful reviews",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w13-l04-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Write for the person who reads the code tomorrow",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A program can produce the correct result and still be hard to understand. Consider a method called `f` with variables `x`, `y` and `z`. We may need to read every instruction to learn what it does. A meaningful name tells us the purpose.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s01-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "boolean isOverdue(LocalDate dueDate, LocalDate today) {\n    return today.isAfter(dueDate);\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w13-l04-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The method name asks a clear yes/no question. The parameters tell us which date has which role. A **code review** is a careful examination of a change by another person before it is accepted. We look for correct behavior, clear names, understandable structure, useful tests and unnecessary risks. Review the code, not the person.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s01-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A method should have a clear task. If a method validates a book, writes to a file, formats a report and prints a menu all at once, we may be able to separate those jobs. First decide which behavior belongs together. Small methods should improve readability, not split every instruction into a separate method. Keep related information together and avoid duplication when two pieces of code truly represent the same rule.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s01-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Improve without changing behavior",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s01-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "// Before\nboolean late = today.compareTo(due) > 0;\n\n// After\nboolean late = today.isAfter(due);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w13-l04-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Both expressions check whether today is after due. The second is clearer about the intended rule. In the actual project, rename variables and extract methods one small step at a time. Run the tests after each step. If a test fails, find out whether you accidentally changed behavior or whether the test depended on an implementation detail it should not have checked.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s01-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A good review comment is specific: \"This condition marks a loan as late on the due date. Our rule says it is late only the next day. Please add a boundary test.\" A poor review comment is \"This code is bad.\" When reviewing, distinguish required changes from optional suggestions.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s01-b10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Guided review",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s01-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Read the `Stock.remaining` method again. Identify its name, the rule it checks, the exception it throws and the value it returns. What would you name the two parameters if they referred to total copies and borrowed copies? Do not change the signature or rules in the assignment's supplied production code; this review is a separate exercise.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s01-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Before submitting a change, inspect `git diff`, run `mvn clean verify`, describe the behavior you changed, list tests you ran and mention anything not tested. Do not say that all tests passed if you did not run them.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-c09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C09",
          "prompt": "What is the term for improving internal code structure without changing intended behavior?",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w13-c09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Clean code and helpful reviews"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w13-l04-s02",
      "title": "Debugging and profiling: two different questions",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w13-l04-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Find why the result is wrong",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Debugging** means finding the cause of incorrect behavior. A **debugger** is a tool that can stop a program at a selected instruction and let us inspect its current state. A **breakpoint** is a place where the debugger pauses execution. A **watch** is a value or expression displayed while the program is paused.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose the loan system marks a book as late on its due date. Create a small failing test. Set a breakpoint inside `isOverdue` in your IDE. Start that test in debug mode. Observe `today` and `dueDate`. Step over the comparison and inspect the returned Boolean. **Step over** runs the current statement without entering its method calls; **step into** enters a called method when the debugger can; **resume** continues until the next breakpoint or the end.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Avoid changing variables in the debugger and assuming the bug is fixed. Repair the source code and run the test again. Pausing can change timing, especially in concurrent programs. A bug that disappears in the debugger may still exist.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s02-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Find where time or memory is spent",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose the library program is correct but slow with thousands of books. We have a different question: which parts of the program use the most time or memory? **Profiling** means measuring resource use while a program runs. A **profiler** helps collect and summarize these measurements.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For a first measurement, use Java Flight Recorder (JFR), a tool in the JDK that records events such as sampled execution, allocation and thread activity. Run the small supplied `examples/WorkflowDemo.java` in a local practice folder. Compile it first:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s02-b8",
          "type": "code",
          "contentVersion": "1.0",
          "text": "javac WorkflowDemo.java\njava -XX:StartFlightRecording=filename=practice.jfr,dumponexit=true WorkflowDemo\njfr summary practice.jfr",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w13-l04-s02-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The recording may contain runtime details. Keep it local and use only fictional input. The short example may finish before enough samples are collected; a lack of samples is not proof that the program is fast. Java Mission Control can open JFR files if available. The JFR summary lists events; it is not a complete performance diagnosis.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **sample** is an observation at a particular moment, not a complete count of every operation. If one method appears in many CPU samples, it is a candidate for investigation, not automatically a bug. Reproduce the same workload, measure more than once and compare changes under similar conditions. Do not optimize based only on one tiny example. JVM warmup, I/O waits and measurement overhead can affect timing. Use a dedicated benchmark tool for serious microbenchmarks.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s02-b11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-l04-s02-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose a failing boundary test or a fictional profiler report. In the debugger scenario, inspect the watched values and follow the wrong comparison. In the profiling scenario, identify the method with the most samples and decide what to investigate. The report is authored data, not a measurement from your computer.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-i09",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Debugger and profiler explorer",
          "componentType": "week13-lab",
          "simulation": "i09",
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
          "id": "java21-w13-c10",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C10",
          "prompt": "Which activity measures resource use: debugging or profiling?",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w13-i09",
        "java21-w13-c10"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Debugging and profiling: two different questions"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w13-lab01-brief",
      "title": "Guided laboratory — Add tests and logging to the Library Management System",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w13-lab01-brief-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use your Week 09 Library Management System, or the supplied `lab-library` baseline if you need a known starting point. The baseline is a copy of the Week 09 reference implementation with a package declaration. The learner's own code may use different class names; adapt the tests without changing the original rules. Work in a feature branch or a separate copy. Use no real member data.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-lab01-brief-b2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 1 — Prepare the build",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-lab01-brief-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Open `lab-library` and run `mvn test`. The starter includes the application, POM, logging configuration and one smoke test. A smoke test checks that a basic operation works. Add JUnit tests under `src/test/java/education/more/library`. Do not put them in the production folder. Run `mvn test` after each change.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-lab01-brief-b4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 2 — Test the library rules",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-lab01-brief-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create a fresh library before each test. Add fictional book B1 and member M1. Test a successful borrow, a return, duplicate book ID, unknown book/member, borrowing an already borrowed book, the two-loan limit and returning a book without a loan. Check the state after both valid and rejected operations. Use `assertThrows` to check rejected requests; do not catch an exception and let the test pass without checking it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-lab01-brief-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 3 — Test persistence",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-lab01-brief-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Create a temporary folder using `@TempDir`. Save a library to a CSV file, load it into a new library, and compare meaningful values or its display output. Test a malformed version header and an invalid row. Do not use your actual library data or a shared path. Atomic replacement may not be supported by every file system. Report that limitation rather than silently switching to a weaker save behavior.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-lab01-brief-b8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 4 — Add logging",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-lab01-brief-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Add a logger to the library class or to the service that calls it. Record successful loan creation and return at INFO, rejected requests at WARN and unexpected storage failures at ERROR. Use constant messages or validated fictional IDs. Do not log member names, entire file contents or secrets. Keep exception handling behavior the same. Run the tests and inspect the output. Change the log level to DEBUG locally and observe whether your DEBUG event appears, then restore INFO.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-lab01-brief-b10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Step 5 — Submit evidence",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-lab01-brief-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Run `mvn clean verify`. Submit the source changes, the new tests, a short explanation of what each test checks, and the build report. Include one example log with fictional values. Show that changing a relevant condition makes a test fail, then restore the correct version and rerun. The private reference includes a sample test suite and logging patch; your design can differ.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-lab01-brief-setup",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download the library lab Maven and logging setup",
          "href": "/img/courses/java21/week13/library-lab-setup.zip"
        },
        {
          "id": "java21-w13-lab01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Add meaningful automated tests and safe logging to the Week 09 Library Management System.",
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
          "filename": "LibraryWorkflowTest.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit your source and test evidence for instructor review.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w13-lab01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Guided laboratory — Add tests and logging to the Library Management System"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w13-practice",
      "title": "Practice set — Nine short problems",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w13-practice-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Solve without reading the answers first. Use the feedback after submitting to understand mistakes. For coding work, compare behavior rather than exact wording.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-p01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P01",
          "prompt": "What date is 2026-01-28 plus 7 days? Use YYYY-MM-DD.",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-p02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P02",
          "prompt": "At 08:00 UTC on 3 Dec 2026, what is the local time in Maseru? Use HH:mm.",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-p03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P03",
          "prompt": "What does assertEquals(5, 4) report? Answer pass or fail.",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-p04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P04",
          "prompt": "A method rejects a negative count with IllegalArgumentException. Which assertion checks this: assertEquals or assertThrows?",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-p05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P05",
          "prompt": "What does LoanDecision.canBorrow return if the mocked stock source returns 0? true or false.",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-p06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P06",
          "prompt": "Write a JUnit test proving that a loan returned on its due date is not overdue. Use fixed dates and the provided LoanPolicy.",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-p07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P07",
          "prompt": "A report has 50 executable lines and 40 are covered. Enter the percentage.",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-p08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P08",
          "prompt": "Which command creates and switches to a new local branch named feature/tests?",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-p09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P09",
          "prompt": "A fictional CPU report shows findBook: 70 samples, format: 20, save: 10. Which method should you investigate first?",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": false,
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w13-p01",
        "java21-w13-p02",
        "java21-w13-p03",
        "java21-w13-p04",
        "java21-w13-p05",
        "java21-w13-p06",
        "java21-w13-p07",
        "java21-w13-p08",
        "java21-w13-p09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Practice set — Nine short problems"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w13-quiz",
      "title": "Weekly quiz — Ten questions",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w13-quiz-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submit each answer through the quiz interface. Review the explanation, then retry if necessary. The platform retains the existing mastery threshold and course grading policy.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-weekly-quiz",
          "type": "checkpoint",
          "contentVersion": "1.0",
          "title": "Weekly quiz — Ten questions",
          "grading": "server",
          "threshold": 0.8,
          "format": "lesson-markdown",
          "questions": [
            {
              "id": "q01",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Does LocalDateTime alone identify one unique instant? yes or no."
            },
            {
              "id": "q02",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which type measures elapsed time: Duration or LocalDate?"
            },
            {
              "id": "q03",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which annotation marks a JUnit 5 test method?"
            },
            {
              "id": "q04",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which annotation runs setup before each test invocation?"
            },
            {
              "id": "q05",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "In TDD, what do you do immediately after observing the expected failing test? Choose: make the test pass / remove the test."
            },
            {
              "id": "q06",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Does 100% line coverage guarantee a correct program? yes or no."
            },
            {
              "id": "q07",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What file describes a Maven project?"
            },
            {
              "id": "q08",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which log levels are kept at WARN threshold in our simple model? Answer with comma-separated levels, in order from lower to higher."
            },
            {
              "id": "q09",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What is a conflict in Git called when edits cannot be combined automatically?"
            },
            {
              "id": "q10",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What is a breakpoint used for? Choose: pause execution / create a JAR."
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w13-weekly-quiz"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Weekly quiz — Ten questions"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w13-assignment",
      "title": "Weekly assignment — Reach at least 80% test coverage",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w13-assignment-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You receive the `starter/coverage-practice` Maven project. It contains a small `LoanPolicy` class and one basic test. The class is supplied as correct production code. Your job is to write useful tests for it, not change the rules to make the tests pass.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-assignment-b2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Understand the rules first",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-assignment-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- Standard loans last 14 days. Reference books last 3 days. The date must not be null.\n- A loan is overdue only after the due date. Returning on the due date is allowed. Null dates are rejected.\n- A late fee is 200 fictional cents per overdue day, capped at 1000 cents. No overdue days means zero. Null dates are rejected. These are classroom values, not real financial terms.\n- A member can borrow if they have fewer than two active loans and at least one copy is available. Negative counts are invalid and must be rejected.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-assignment-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The Java API returns the expected values specified in `LoanPolicy.java`. Write tests in `src/test/java`. Begin with the ordinary cases, then cover the exact boundary values and invalid inputs. Use at least one parameterized test and one `assertThrows` test. Use fixed dates so results do not change tomorrow.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-assignment-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Run the coverage check",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-assignment-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "From the assignment directory run `mvn clean verify`. The JaCoCo plugin instruments the code during the tests (it adds measurement instructions), generates an HTML report at `target/site/jacoco/index.html`, and checks that the production class has at least 80% line coverage. If the check fails, read the uncovered lines, ask what rule they represent and write a test that checks the rule. Do not simply call a method without assertions to improve the number. Also inspect branch coverage and note which decisions remain untested.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-assignment-b7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What to submit",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-assignment-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submit your test source, the unchanged original production file, the HTML/XML coverage report and a short report with the number of covered and missed lines, the calculated percentage, examples of boundary tests, and any limitations. The platform should rerun the tests and generate its own report in an isolated runner; a screenshot alone does not prove coverage. A valid alternative test suite is accepted. Do not skip tests, modify coverage exclusions, alter the provided POM or change production code to raise the score.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-assignment-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Marking: meaningful correct tests 35%, verified line coverage 25%, boundary and error cases 20%, test independence and structure 10%, clear report 10%. The assignment requires at least 80% measured line coverage, distinct from the existing course mastery score of 80%. The private reference tests cover the supplied rules; the exact measured coverage must be obtained from a real JaCoCo run.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-a01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Reach at least 80% verified line coverage for the supplied LoanPolicy class with meaningful tests.",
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
          "filename": "LoanPolicyTest.java",
          "starter": "package education.more.coverage;\nimport java.time.LocalDate;\nimport org.junit.jupiter.api.Test;\nimport static org.junit.jupiter.api.Assertions.*;\nclass LoanPolicyTest {\n    @Test void standardLoanLastsFourteenDays() {\n        assertEquals(LocalDate.of(2026, 12, 17),\n            new LoanPolicy().dueDate(LocalDate.of(2026, 12, 3), false));\n    }\n    // Add meaningful tests for all remaining rules.\n}\n",
          "runInstructions": "Paste the full LoanPolicyTest.java source. On submission, More runs Maven verification and measures coverage against the supplied LoanPolicy. Include your test evidence and short report below.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-assignment-b11",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download the LoanPolicy coverage project",
          "href": "/img/courses/java21/week13/coverage-practice.zip"
        }
      ],
      "requiredActivityIds": [
        "java21-w13-a01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Weekly assignment — Reach at least 80% test coverage"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w13-review",
      "title": "Teach-back — Explain your professional workflow",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w13-review-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a teammate asks why their program needs tests when it already runs. Explain the difference between an automated test, coverage, logging and profiling. Describe a small safe sequence of changes using Git, and explain why a passing test suite is not proof that every behavior is correct.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-t01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "T01",
          "prompt": "Explain automated tests, coverage, logging and profiling, and describe a safe Git workflow.",
          "showPrompt": true,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-review-b3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Before moving on",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w13-review-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You should now be able to choose the correct date/time type, write JUnit tests, replace a dependency in a test, explain TDD and coverage, run a Maven build, describe Gradle's role, add useful logging, work on a branch, resolve a simple merge conflict, review code and distinguish debugging from profiling. The next week introduces databases and JDBC. We will reuse the testing and build tools from this chapter when our library starts storing information in a database.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w13-t01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Teach-back — Explain your professional workflow"
        }
      ],
      "contentVersion": "1.0"
    }
  ],
  "groups": [
    {
      "id": "java21-w13-group-1",
      "title": "Week introduction",
      "screenIds": [
        "java21-w13-intro"
      ]
    },
    {
      "id": "java21-w13-group-2",
      "title": "Lesson 13.1 — Working with dates and testing results",
      "screenIds": [
        "java21-w13-l01-s01",
        "java21-w13-l01-s02",
        "java21-w13-l01-s03"
      ]
    },
    {
      "id": "java21-w13-group-3",
      "title": "Lesson 13.2 — Reliable tests and repeatable builds",
      "screenIds": [
        "java21-w13-l02-s01",
        "java21-w13-l02-s02",
        "java21-w13-l02-s03"
      ]
    },
    {
      "id": "java21-w13-group-4",
      "title": "Lesson 13.3 — Leaving useful records and working together",
      "screenIds": [
        "java21-w13-l03-s01",
        "java21-w13-l03-s02"
      ]
    },
    {
      "id": "java21-w13-group-5",
      "title": "Lesson 13.4 — Improve and investigate existing code",
      "screenIds": [
        "java21-w13-l04-s01",
        "java21-w13-l04-s02"
      ]
    },
    {
      "id": "java21-w13-group-6",
      "title": "Guided laboratory — Add tests and logging to the Library Management System",
      "screenIds": [
        "java21-w13-lab01-brief"
      ]
    },
    {
      "id": "java21-w13-group-7",
      "title": "Practice set — Nine short problems",
      "screenIds": [
        "java21-w13-practice"
      ]
    },
    {
      "id": "java21-w13-group-8",
      "title": "Weekly quiz — Ten questions",
      "screenIds": [
        "java21-w13-quiz"
      ]
    },
    {
      "id": "java21-w13-group-9",
      "title": "Weekly assignment — Reach at least 80% test coverage",
      "screenIds": [
        "java21-w13-assignment"
      ]
    },
    {
      "id": "java21-w13-group-10",
      "title": "Teach-back — Explain your professional workflow",
      "screenIds": [
        "java21-w13-review"
      ]
    }
  ]
};
