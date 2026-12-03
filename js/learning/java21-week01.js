export const java21 = {
  "id": "java21",
  "contentVersion": "1.0",
  "title": "Java 21",
  "subject": "Coding",
  "sequentialMastery": true,
  "description": "Welcome to programming. This week you will turn ordinary instructions into a working Java program, learn how the computer runs it, and develop the habit of investigating mistakes rather than guessing. No previous coding experience is required.",
  "volumes": [
    {
      "id": "java21-w01-volume-1",
      "contentVersion": "1.0",
      "title": "Volume I",
      "weeks": [
        {
          "id": "java21-w01",
          "contentVersion": "1.0",
          "title": "Getting Started with Java",
          "lessons": [
            {
              "id": "java21-w01-intro",
              "contentVersion": "1.0",
              "title": "Getting Started with Java",
              "prerequisites": [],
              "objectives": [
                {
                  "id": "objective",
                  "text": "Explain source code, bytecode, the JVM, JRE and JDK in your own words."
                }
              ],
              "blocks": [
                {
                  "id": "java21-w01-intro-clarity-1",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "MORE Education | Java 21 | Week 01 | Clarity-first revision 2.0",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-intro-clarity-2",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Welcome to your first week of Java. You do not need to know how to write code yet. We will start with ordinary instructions, turn them into a program, and see what happens when the computer runs it. We will also learn what to do when something goes wrong.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-intro-clarity-3",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Your route through this week",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-intro-clarity-4",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "- Lesson 1: How programs work (40 minutes)\n- Lesson 2: Set up Java and run your first program (50 minutes)\n- Lesson 3: Read, write and format Java instructions (55 minutes)\n- Lesson 4: Find and repair errors (35 minutes)\n- Guided lab (120 minutes), independent practice (120 minutes), quiz (30 minutes), assignment (90 minutes). Total: about 9 hours. Take longer if you need to practise.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-intro-clarity-5",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "What you need",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-intro-clarity-6",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Use a Windows, macOS or Linux computer. The syllabus recommends 8 GB of RAM. You will need internet access to download Java and complete the assignment. You should know how to open an application and save a file. We will still show you how to make the folder and file for your first program.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-intro-clarity-7",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "If you are using only a browser, you can study the ideas and try our simulations first. A simulation is a small model that shows how something behaves. You will need access to Java 21 to complete the real coding tasks. A simulation is not proof that Java is installed on your computer.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-intro-clarity-8",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "By the end of this week",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-intro-clarity-9",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "You will be able to explain how Java code becomes a running program, set up Java 21, write and run a small program, explain its main parts, display text, write comments, find three kinds of errors and save your first project with Git.",
                  "format": "lesson-markdown"
                }
              ],
              "requiredActivityIds": [],
              "countsTowardMastery": false,
              "presentation": "guided-reading"
            },
            {
              "id": "java21-w01-l01-s01",
              "contentVersion": "1.0",
              "title": "Instructions become programs",
              "prerequisites": [],
              "objectives": [
                {
                  "id": "objective",
                  "text": "Explain source code, bytecode, the JVM, JRE and JDK in your own words."
                }
              ],
              "blocks": [
                {
                  "id": "java21-w01-l01-s01-clarity-1",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Start with something familiar",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-2",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Imagine you work at a reception desk. Every morning, you need a screen to show two messages:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-3",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "Welcome\nJava learner",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-4",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "You could type those messages every day. Or you could give a computer a set of instructions and ask it to repeat the task for you.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-5",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Here is the task in ordinary English:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-6",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "1. Display Welcome.\n2. Display Java learner.\n3. Stop.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-7",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "What happens if we swap the first two instructions? The computer displays the words in a different order. It follows the instructions we give it; it does not guess which order we meant.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-8",
                  "type": "figure",
                  "contentVersion": "1.0",
                  "src": "/img/courses/java21/week01-clarity/sequence.svg",
                  "alt": "Figure 1. Two instructions in order and the two lines they produce.",
                  "caption": "Figure 1. Two instructions in order and the two lines they produce.",
                  "equivalent": "Figure 1. Two instructions in order and the two lines they produce.",
                  "showEquivalent": false
                },
                {
                  "id": "java21-w01-l01-s01-clarity-9",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Give the idea a name",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-10",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "A **program** is a collection of instructions that tells a computer how to perform a task.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-11",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "**Programming** means planning and writing those instructions.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-12",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Computers need instructions written in a form they can work with. A **programming language** gives us rules for writing those instructions. Java is one example. The rules for how we write Java are called **syntax**.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-13",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Think of a recipe: the recipe contains the instructions for a particular meal, while the language used to write it tells us how to express those instructions. In the same way, a program is not the programming language itself.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-14",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Why does the order matter?",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-15",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "When a computer carries out instructions one after another, we call this **sequential execution**. In our small example, it finishes the first display instruction before moving to the next. Later we will learn how to make programs choose between instructions or repeat them.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-16",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Predict before observing",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-17",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Suppose the two instructions now say Display Ready and Display Start. Before pressing any buttons, predict which word appears first. Then step through the instructions. Reverse their order and predict again.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-sequence",
                  "contentVersion": "1.0",
                  "type": "interaction",
                  "title": "Sequence explorer",
                  "componentType": "week01-lab",
                  "simulation": "i01",
                  "assessmentId": "java21-w01-i01-predict",
                  "variant": "prose",
                  "evidence": true,
                  "goal": "Observe and explain the result.",
                  "accessibilityText": "Use the labeled controls and read the live status.",
                  "actions": [
                    "check",
                    "reset"
                  ],
                  "acceptanceTests": [
                    "Reset restores the initial view."
                  ],
                  "instructions": "Suppose the two instructions now say Display Ready and Display Start. Before pressing any buttons, predict which word appears first. Then step through the instructions. Reverse their order and predict again.",
                  "showInstructions": false
                },
                {
                  "id": "java21-w01-l01-s01-clarity-19",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "After trying both orders, notice that the first instruction produces the first line of text. The experiment models a sequence; it does not run real Java code.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-20",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Why use Java?",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-21",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Java is used to build many kinds of software. For example, an online shop needs software behind its web pages to process orders and work with data. That part is often called the **backend**. Java is used for backend software, among other things.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-22",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "We will begin with small programs that show text. As you learn more, you will build larger applications.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-23",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "We use Java 21 throughout the course. It is a **long-term support (LTS)** release, meaning Java vendors offer support for it over an extended period. Using the same major version helps us follow the same examples.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-24",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Check your understanding",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s01-clarity-25",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "**Checkpoint L01-A** — In your own words, what is the difference between a program and a programming language? Give an example of a task that has two instructions in a particular order.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-check-31",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "Checkpoint",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "What is a program? What is a programming language? Give an example of a task with two steps and say which step comes first.",
                  "rubric": [
                    "Define program and language in your own words.",
                    "Give two ordered actions."
                  ],
                  "evidence": true,
                  "showPrompt": false
                }
              ],
              "requiredActivityIds": [
                "java21-w01-sequence",
                "java21-w01-check-31"
              ],
              "presentation": "guided-reading"
            },
            {
              "id": "java21-w01-l01-s02",
              "contentVersion": "1.0",
              "title": "How Java runs on a computer",
              "prerequisites": [],
              "objectives": [
                {
                  "id": "objective",
                  "text": "Explain source code, bytecode, the JVM, JRE and JDK in your own words."
                }
              ],
              "blocks": [
                {
                  "id": "java21-w01-l01-s02-clarity-1",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Why can't the computer just read Java?",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-2",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "When you write Java, you write words and symbols that people can learn to read. But the part of the computer that carries out instructions, called the **processor**, uses machine instructions. It does not directly understand the Java text you write.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-3",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "So we need a way to turn our Java text into something that can be run.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-4",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Step 1 — Write the instructions",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-5",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "A **file** is a named piece of information saved on your computer. The Java instructions you write are called **source code**. We normally save Java source code in a file whose name ends in `.java`, such as `Main.java`.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-6",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Step 2 — Translate the instructions",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-7",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "A **compiler** is a tool that checks and translates source code. Java's compiler is called `javac`.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-8",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "The Java compiler normally produces a different form of instructions called **bytecode**. It saves these instructions in a file ending in `.class`. For our example, `Main.java` becomes `Main.class`.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-9",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Bytecode is not the original Java text. It is a standard form of instructions designed for the next tool.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-10",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Step 3 — Run the translated instructions",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-11",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "The **Java Virtual Machine (JVM)** is the software that runs Java bytecode. It works with the computer to carry out the instructions.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-12",
                  "type": "figure",
                  "contentVersion": "1.0",
                  "src": "/img/courses/java21/week01-clarity/pipeline.svg",
                  "alt": "Figure 2. Source code goes to javac, which creates bytecode. The JVM runs that bytecode.",
                  "caption": "Figure 2. Source code goes to javac, which creates bytecode. The JVM runs that bytecode.",
                  "equivalent": "Figure 2. Source code goes to javac, which creates bytecode. The JVM runs that bytecode.",
                  "showEquivalent": false
                },
                {
                  "id": "java21-w01-l01-s02-clarity-13",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Follow the arrows from the source file to the JVM. Writing the file, translating it and running the translated instructions are different jobs.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-14",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Try the process yourself",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-15",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Start with the source file in the experiment. Press Compile to create the simulated `Main.class`. Then press Run to see the message. We will return to this same experiment after writing your first program.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-pipeline-overview",
                  "contentVersion": "1.0",
                  "type": "interaction",
                  "title": "Compilation pipeline",
                  "componentType": "week01-lab",
                  "simulation": "i02",
                  "assessmentId": "java21-w01-i02-predict",
                  "variant": "default",
                  "evidence": true,
                  "goal": "Observe and explain the result.",
                  "accessibilityText": "Use the labeled controls and read the live status.",
                  "actions": [
                    "check",
                    "reset"
                  ],
                  "acceptanceTests": [
                    "Reset restores the initial view."
                  ],
                  "instructions": "Start with the source file in the experiment. Press Compile to create the simulated `Main.class`. Then press Run to see the message. We will return to this same experiment after writing your first program.",
                  "showInstructions": false,
                  "screenSpecificView": true
                },
                {
                  "id": "java21-w01-l01-s02-clarity-17",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "A little deeper: what the JVM does",
                  "level": 3,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-18",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "The JVM can work through bytecode instructions directly, an approach called **interpretation**. It can also translate often-used parts into machine instructions while the program runs. Those instructions can run on the processor. Our diagram leaves out extra steps such as loading and checking bytecode; it is a model of the main idea.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-19",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Which Java tools do we need?",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-20",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "You will meet three names. They sound similar, but they describe different things.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-21",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "- **JVM:** runs bytecode.\n- **Java Runtime Environment (JRE):** contains the JVM and the supporting code and resources needed to run Java programs. Reusable code that provides existing features is called a **library**. Java has libraries for tasks such as displaying text.\n- **Java Development Kit (JDK):** contains what we need to run Java, plus tools for writing and building programs, including the compiler `javac`.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-22",
                  "type": "figure",
                  "contentVersion": "1.0",
                  "src": "/img/courses/java21/week01-clarity/jdk.svg",
                  "alt": "Figure 3. The JDK contains the runtime; the runtime contains the JVM.",
                  "caption": "Figure 3. The JDK contains the runtime; the runtime contains the JVM.",
                  "equivalent": "Figure 3. The JDK contains the runtime; the runtime contains the JVM.",
                  "showEquivalent": false
                },
                {
                  "id": "java21-w01-l01-s02-clarity-23",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Think of the boxes as things included inside other things. You do not need three separate downloads. Modern Java distributions commonly include the runtime with the JDK rather than offering a separate JRE installation.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-24",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Why can Java run on different computers?",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-25",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Windows, macOS and Linux are **operating systems**. An operating system manages a computer and helps applications run on it.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-26",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "The same compatible Java bytecode can run on different operating systems when each has a suitable Java runtime. This idea is called **write once, run anywhere**. It is not a guarantee that every program works everywhere. The Java version, libraries and any features specific to one operating system still matter.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-27",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Check your understanding",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l01-s02-clarity-28",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "**Checkpoint L01-B** — Which tool creates `Main.class`? Which component runs it? Why do we install a JDK instead of only a runtime?",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-check-43",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "Checkpoint",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Which tool creates Main.class? What runs the bytecode in that file? Which tool do you get in the JDK that you need to build the program?",
                  "rubric": [
                    "Identify javac and the JVM and explain their different roles.",
                    "Explain what the JDK adds."
                  ],
                  "evidence": true,
                  "showPrompt": false
                }
              ],
              "requiredActivityIds": [
                "java21-w01-pipeline-overview",
                "java21-w01-check-43"
              ],
              "presentation": "guided-reading"
            },
            {
              "id": "java21-w01-l02-s01",
              "contentVersion": "1.0",
              "title": "Install and verify your tools",
              "prerequisites": [],
              "objectives": [
                {
                  "id": "objective",
                  "text": "Install and verify Java 21, compile and run a program in a terminal and an editor."
                }
              ],
              "blocks": [
                {
                  "id": "java21-w01-l02-s01-clarity-1",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "What are we going to install?",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-2",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "You now know why Java needs a compiler and a JVM. To write Java programs on your computer, we need the JDK. We also need somewhere to type and save our code.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-3",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "A **code editor** is an application that lets you write and change code. VS Code is one example.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-4",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "An **integrated development environment (IDE)** brings tools for writing, running and finding problems in code together in one application. IntelliJ IDEA is one example. VS Code with its Java extensions can also provide these tools.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-5",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Choose one editor or IDE. You do not need to install both.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-6",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Step 1 — Download Java 21",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-7",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Open the official [Eclipse Adoptium Temurin download page](https://adoptium.net/temurin/releases/?version=21).",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-8",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Choose JDK 21, not JRE. You need to be able to compile programs as well as run them.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-9",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Choose your operating system. You may also need to choose the kind of processor your computer uses. This is called its **architecture**, for example x64 or ARM64. If you do not know which one you have, check your computer's system information before downloading.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-10",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Choose the instructions for your computer",
                  "level": 3,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-11",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "- **Windows:** choose the matching MSI installer (a file that installs software). If the installer offers PATH and JAVA_HOME options, enable them. PATH helps your computer find commands; JAVA_HOME points tools to your Java installation folder.\n- **macOS:** use the matching PKG installer.\n- **Linux:** follow the [Adoptium installation guide](https://adoptium.net/installation) for your version of Linux. Choose a package or archive for Java 21.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-12",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Step 2 — Install a place to write code",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-13",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Install IntelliJ IDEA with its free Java features from the official JetBrains site, or install VS Code from its official site. If you choose VS Code, open its Extensions area and install the Extension Pack for Java. An extension adds features to an application.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-14",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Use official download sites, not unknown copies of installers. Install the JDK separately so your editor and other tools can use the same Java version.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-15",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Step 3 — Check that Java is ready",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-16",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "How can we tell whether installation worked?",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-17",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "A **terminal** is a place where you type text instructions to your computer. Each written instruction is called a **command**.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-18",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Open PowerShell on Windows, or Terminal on macOS or Linux. Type this command and press Enter:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-19",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "java -version",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-20",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "The `java` command starts Java programs. The `-version` option asks it to tell us its version instead.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-21",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Now type this second command and press Enter:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-22",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "javac -version",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-23",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "This asks the compiler for its version. Both results should show major version 21. For example:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-24",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "openjdk version \"21.0.12\"\njavac 21.0.12",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-25",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Your exact extra numbers and vendor text may differ. That is normal. We care that both begin with version 21.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-26",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "What if one command does not work?",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-27",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "**PATH** is a list of folders that your operating system searches when you type a command. If the computer cannot find `javac`, it may mean the JDK is missing or the computer does not know where to find it.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-28",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "First, close and reopen the terminal after installing Java. Then try both version commands again.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-29",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "If the problem remains, check the installation. To see where your computer finds Java, use these commands on Windows:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-30",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "where.exe java\nwhere.exe javac",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-31",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "On macOS or Linux, use:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-32",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "command -v java\ncommand -v javac",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-33",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "If your commands report different versions, follow the vendor's PATH instructions and choose JDK 21 in your editor. Do not delete other Java installations without knowing what uses them.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-34",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Check your setup",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s01-clarity-35",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "**Checkpoint L02-A** — Run both version commands on your own computer. Submit the actual text they display. If either command fails or does not show version 21, use the troubleshooting steps above before continuing with the local lab.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-check-57",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "Checkpoint",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Checkpoint L02-A: Record the actual output of both version commands. If either is not version 21, use the troubleshooting steps before continuing.",
                  "rubric": [
                    "Record the actual java and javac outputs.",
                    "Both commands report version 21."
                  ],
                  "evidence": true,
                  "showPrompt": false
                }
              ],
              "requiredActivityIds": [
                "java21-w01-check-57"
              ],
              "presentation": "guided-reading"
            },
            {
              "id": "java21-w01-l02-s02",
              "contentVersion": "1.0",
              "title": "Compile and run your first program",
              "prerequisites": [],
              "objectives": [
                {
                  "id": "objective",
                  "text": "Install and verify Java 21, compile and run a program in a terminal and an editor."
                }
              ],
              "blocks": [
                {
                  "id": "java21-w01-l02-s02-clarity-1",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "You have checked your Java installation. Now we are going to use it to write and run your first program. Our program will display a simple message on the screen.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-2",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Step 1 — Create a folder",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-3",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Before writing our program, we need somewhere to keep it.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-4",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "A **folder** is a place on your computer where you can organize and store files. Open your computer's file manager (the application that shows your files and folders). Create a folder and name it `java-week01`.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-5",
                  "type": "figure",
                  "contentVersion": "1.0",
                  "src": "/img/courses/java21/week01-clarity/folder.svg",
                  "alt": "Your new folder will hold the programs you create during Week 01.",
                  "caption": "Your new folder will hold the programs you create during Week 01.",
                  "equivalent": "Your new folder will hold the programs you create during Week 01.",
                  "showEquivalent": false
                },
                {
                  "id": "java21-w01-l02-s02-clarity-6",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Step 2 — Create your Java file",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-7",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Open the new folder in your code editor. Create a plain text file named `Main.java`. Plain text means it contains text without word-processor formatting.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-8",
                  "type": "figure",
                  "contentVersion": "1.0",
                  "src": "/img/courses/java21/week01-clarity/file-tree.svg",
                  "alt": "The folder java-week01 contains a file named Main.java.",
                  "caption": "The folder java-week01 contains a file named Main.java.",
                  "equivalent": "The folder java-week01 contains a file named Main.java.",
                  "showEquivalent": false
                },
                {
                  "id": "java21-w01-l02-s02-clarity-9",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Why does the filename end with `.java`? The part after the last dot is called a **filename extension**. It helps identify the kind of file we are working with. Java source files use the `.java` extension.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-10",
                  "type": "figure",
                  "contentVersion": "1.0",
                  "src": "/img/courses/java21/week01-clarity/extension.svg",
                  "alt": "Main is the file's base name and .java is its extension.",
                  "caption": "Main is the file's base name and .java is its extension.",
                  "equivalent": "Main is the file's base name and .java is its extension.",
                  "showEquivalent": false
                },
                {
                  "id": "java21-w01-l02-s02-clarity-11",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "- `Main.java` — correct.\n- `Main.java.txt` — incorrect. The final extension is `.txt`.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-12",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Make sure your editor or file manager did not add `.txt`. On systems that hide extensions, show filename extensions when checking the name.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-13",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Step 3 — Write your first program",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-14",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Copy this code into `Main.java` and save the file.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-p-62",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "public class Main {\n    public static void main(String[] args) {\n        System.out.println(\"Hello, Java!\");\n    }\n}",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-l02-s02-clarity-16",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "You may be wondering what all these words mean. We will study every important part in Lesson 3. For now, focus on this instruction:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-17",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "System.out.println(\"Hello, Java!\");",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-l02-s02-clarity-18",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "It tells Java to display the message inside the quotation marks. The program begins in `main`, carries out this instruction and finishes.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-19",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Expected output",
                  "level": 3,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-20",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "Hello, Java!",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-21",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "**Output** is information a program produces. Here, it is one line of text.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-22",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Step 4 — Open a terminal in your folder",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-23",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Remember the terminal from the previous screen? We will use it to tell Java to compile and run our file.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-24",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "A terminal works from a particular folder, called its **current directory**. A directory is another name for a folder. If the terminal is in the wrong folder, it may not find `Main.java`.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-25",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "The easiest route is to open the terminal inside your editor with the `java-week01` folder open.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-26",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "You can also move between folders using the `cd` command. It stands for change directory. A **path** tells your computer where a file or folder is located.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-27",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "For example, if you are in your home folder and `java-week01` is inside Documents, use:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-28",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "cd \"Documents/java-week01\"",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-29",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "If you created your folder somewhere else, use its actual path instead.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-30",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Check that the terminal can see `Main.java`. Type `dir` on Windows, or `ls` on macOS or Linux. These commands list the contents of the current folder.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-31",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Step 5 — Compile the program",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-32",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Type this command and press Enter:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-33",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "javac Main.java",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-34",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "What just happened? The compiler checks your Java instructions and translates them into bytecode. If the command succeeds, it normally returns to the prompt without printing a message.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-35",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Look inside the folder again. You should now see `Main.class` as well as `Main.java`. The `.java` file is your source code. The `.class` file contains the bytecode produced by the compiler.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-36",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "If you see an error, read it and check that you saved the file correctly. Do not continue using an older `.class` file after a failed compile.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-37",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Step 6 — Run the program",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-38",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Now type:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-39",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "java Main",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-40",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Notice that this command uses `java`, not `javac`. It uses the class name `Main`, without `.java` or `.class` at the end. Java finds the compiled class from the current folder in our simple setup and starts the program.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-41",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Expected output",
                  "level": 3,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-42",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "Hello, Java!",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-43",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "You have written a source file, compiled it and run the result. Keep these three jobs separate in your mind.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-44",
                  "type": "figure",
                  "contentVersion": "1.0",
                  "src": "/img/courses/java21/week01-clarity/edit-cycle.svg",
                  "alt": "Figure 4. Edit and save the source, compile it, run it, and inspect the output. Repeat when needed.",
                  "caption": "Figure 4. Edit and save the source, compile it, run it, and inspect the output. Repeat when needed.",
                  "equivalent": "Figure 4. Edit and save the source, compile it, run it, and inspect the output. Repeat when needed.",
                  "showEquivalent": false
                },
                {
                  "id": "java21-w01-l02-s02-clarity-45",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Try a modification",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s02-clarity-46",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Change the message to `Welcome to my course` and save your file. Before you compile again, predict what happens if you type `java Main`. Then compile and run again. Compare the two results.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-pipeline-compile",
                  "contentVersion": "1.0",
                  "type": "interaction",
                  "title": "Compilation pipeline",
                  "componentType": "week01-lab",
                  "simulation": "i02",
                  "assessmentId": "java21-w01-i02-predict",
                  "variant": "default",
                  "evidence": true,
                  "goal": "Observe and explain the result.",
                  "accessibilityText": "Use the labeled controls and read the live status.",
                  "actions": [
                    "check",
                    "reset"
                  ],
                  "acceptanceTests": [
                    "Reset restores the initial view."
                  ],
                  "instructions": "Change the message to `Welcome to my course` and save your file. Before you compile again, predict what happens if you type `java Main`. Then compile and run again. Compare the two results.",
                  "showInstructions": false,
                  "screenSpecificView": true
                },
                {
                  "id": "java21-w01-l02-s02-clarity-48",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "The experiment lets you observe both the old compiled result and the updated one. Saving a source file does not automatically replace the bytecode made by an earlier compile. To run your changed code using these two commands, save it, compile it again and then run it.",
                  "format": "lesson-markdown"
                }
              ],
              "requiredActivityIds": [
                "java21-w01-pipeline-compile"
              ],
              "presentation": "guided-reading"
            },
            {
              "id": "java21-w01-l02-s03",
              "contentVersion": "1.0",
              "title": "Run the same code in an IDE",
              "prerequisites": [],
              "objectives": [
                {
                  "id": "objective",
                  "text": "Install and verify Java 21, compile and run a program in a terminal and an editor."
                }
              ],
              "blocks": [
                {
                  "id": "java21-w01-l02-s03-clarity-1",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Why use an IDE if the terminal works?",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s03-clarity-2",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "You already know how to compile and run your program with two commands. An IDE makes the same process more convenient. It can show your code, highlight mistakes and compile before launching a program when you press Run. The Java language does not change.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s03-clarity-3",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Route A — IntelliJ IDEA",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s03-clarity-4",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "1. Create a new Java project. A project is a collection of files and settings that belong to a program.\n2. Choose JDK 21 as the project SDK. SDK means software development kit; for this project it is the JDK. Choose IntelliJ's simple build option if asked. No extra framework or libraries are needed. A framework is a set of code and conventions for building applications; we will use one much later.\n3. In the project's source folder, create `Main.java`. Copy your program into it. If IntelliJ created a `package` line (a label that groups related Java classes), keep it and use IntelliJ's Run action, or create a file without a package for this exercise. We will study packages in Week 6.\n4. Press Run beside `main`, or use the Run menu. Look for the message in the Run output panel.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s03-clarity-5",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Route B — VS Code",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s03-clarity-6",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "1. Open the `java-week01` folder in VS Code.\n2. Confirm the Extension Pack for Java is installed and open `Main.java`.\n3. Wait for Java support to finish starting. Use the Run link above `main` or the Run Java command.\n4. Look at the output. If VS Code selects another Java version, use its Java runtime configuration command to choose JDK 21.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s03-clarity-7",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "You should see `Hello, Java!`, or your changed message if you saved it.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s03-clarity-8",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "If the Run button does not work",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s03-clarity-9",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "- No Run option? Check that your file ends in `.java`, Java support is active, and JDK 21 is selected.\n- Wrong message? Save the correct file and check which program the editor is running.\n- Class not found? Check the filename, class name and folder. For a file with a package, use the project's Run action.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s03-clarity-10",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "If setup is incomplete, you can keep learning the concepts while you fix it. Complete the real local lab before submitting evidence of execution.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s03-clarity-11",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Check your understanding",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s03-clarity-12",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "**Checkpoint L02-B** — Run your changed message in both the terminal and your IDE. Submit both text outputs. Explain in one sentence what the IDE did for you. Avoid screenshots with personal information.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-check-86",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "Checkpoint",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Run your modified message both ways. Record the command-line result and the IDE result. Explain in one sentence what the IDE did on your behalf. Your evidence is the actual text output, not a screenshot containing personal information.",
                  "rubric": [
                    "Record the matching terminal and IDE outputs.",
                    "Explain how the IDE assisted with compiling and running."
                  ],
                  "evidence": true,
                  "showPrompt": false
                },
                {
                  "id": "java21-w01-l02-s03-clarity-14",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "A note for later",
                  "level": 3,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l02-s03-clarity-15",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Java 21 can also run simple source files with `java Main.java`. We deliberately used `javac Main.java` and `java Main` first so you can see the difference between compiling and running.",
                  "format": "lesson-markdown"
                }
              ],
              "requiredActivityIds": [
                "java21-w01-check-86"
              ],
              "presentation": "guided-reading"
            },
            {
              "id": "java21-w01-l03-s01",
              "contentVersion": "1.0",
              "title": "Read the structure of a Java program",
              "prerequisites": [],
              "objectives": [
                {
                  "id": "objective",
                  "text": "Explain the structure of a class and main method; print text and use comments."
                }
              ],
              "blocks": [
                {
                  "id": "java21-w01-l03-s01-clarity-1",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Look at the program you already ran",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-2",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "public class Main {\n    public static void main(String[] args) {\n        System.out.println(\"Hello, Java!\");\n    }\n}",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-l03-s01-clarity-3",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "We copied this code earlier without knowing every word. Now we will understand its structure one piece at a time.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-4",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "The outer part: a class",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-5",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "public class Main {\n}",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-l03-s01-clarity-6",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "A **class** is a named structure that groups code and can also describe data. For now, think of it as the outer part of this program. We will study classes in detail in Week 6.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-7",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "- `class` is a word with a special meaning in Java. Such a word is called a **keyword**.\n- `Main` is the name we chose for the class.\n- `public` means this class can be accessed from other code.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-8",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "A public class named `Main` must be saved in `Main.java`. Uppercase and lowercase letters matter. Java is **case-sensitive**, meaning `Main` and `main` are different names.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-9",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Inside the class: a method",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-10",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "A **method** is a named group of instructions that performs a task. In the conventional program structure used in this course, the starting method is named `main`.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-11",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "public static void main(String[] args) {\n}",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-l03-s01-clarity-12",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Let's read the words in order:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-13",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "- `public`: other code can access the method.\n- `static`: Java can call this method without creating an object first. An **object** is a particular instance created from a class; Week 6 explains this fully.\n- `void`: the method does not return a value to the code that called it.\n- `main`: the conventional name of the method where our application starts.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-14",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "`String` means text in Java. `String[]` describes an **array**, a group of values of the same type stored in numbered positions. Week 5 teaches arrays. `args` is the name of the array of text values that can be supplied when starting the program. We do not need to use it yet.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-15",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Do not worry about mastering objects or arrays today. You now know what those words refer to and why they appear in the starting method.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-16",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Inside the method: a statement",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-17",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "System.out.println(\"Hello, Java!\");",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-l03-s01-clarity-18",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "A **statement** is a complete instruction in Java. This statement asks Java to run a method that prints text. Asking a method to run is called a **method call**.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-19",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "- `System` gives us access to Java's standard output features. Standard output is the usual place a text program sends its results.\n- `out` refers to the output stream, the destination for the text.\n- `println` writes the text and ends the line.\n- The parentheses `()` surround the information passed to the method.\n- The double quotation marks identify the text. Java prints the text between them, not the quotation marks themselves.\n- The semicolon `;` marks the end of this statement.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-20",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "How the pieces fit together",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-21",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Curly braces `{` and `}` mark the beginning and end of a block of code. Here, the class contains the method, and the method contains the printing statement.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-22",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "**Indentation** means adding spaces at the beginning of lines. It helps you see which code is inside another part. Java uses the braces, not the indentation, to decide the boundaries of these blocks.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-23",
                  "type": "figure",
                  "contentVersion": "1.0",
                  "src": "/img/courses/java21/week01-clarity/structure.svg",
                  "alt": "Figure 5. The class surrounds the main method; the method surrounds the printing statement.",
                  "caption": "Figure 5. The class surrounds the main method; the method surrounds the printing statement.",
                  "equivalent": "Figure 5. The class surrounds the main method; the method surrounds the printing statement.",
                  "showEquivalent": false
                },
                {
                  "id": "java21-w01-l03-s01-clarity-24",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Explore the parts",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-25",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Select a part of the program to highlight it. Read the explanation, then identify the class, the method and the statement yourself.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-anatomy",
                  "contentVersion": "1.0",
                  "type": "interaction",
                  "title": "Code anatomy",
                  "componentType": "week01-lab",
                  "simulation": "i03",
                  "assessmentId": "java21-w01-i03-recognition",
                  "variant": "default",
                  "evidence": true,
                  "goal": "Observe and explain the result.",
                  "accessibilityText": "Use the labeled controls and read the live status.",
                  "actions": [
                    "check",
                    "reset"
                  ],
                  "acceptanceTests": [
                    "Reset restores the initial view."
                  ],
                  "instructions": "Select a part of the program to highlight it. Read the explanation, then identify the class, the method and the statement yourself.",
                  "showInstructions": false
                },
                {
                  "id": "java21-w01-l03-s01-clarity-27",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Check your understanding",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s01-clarity-28",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "**Checkpoint L03-A** — Point out the class name, method name, statement, opening and closing braces, and semicolon in `Main.java`.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-check-101",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "Checkpoint",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Checkpoint L03-A: Point out the class name, method name, statement, opening and closing braces and semicolon in Main.java.",
                  "rubric": [
                    "Identify class and method names and the print statement.",
                    "Identify braces and the terminating semicolon."
                  ],
                  "evidence": true,
                  "showPrompt": false
                }
              ],
              "requiredActivityIds": [
                "java21-w01-anatomy",
                "java21-w01-check-101"
              ],
              "presentation": "guided-reading"
            },
            {
              "id": "java21-w01-l03-s02",
              "contentVersion": "1.0",
              "title": "Control what appears on the screen",
              "prerequisites": [],
              "objectives": [
                {
                  "id": "objective",
                  "text": "Explain the structure of a class and main method; print text and use comments."
                }
              ],
              "blocks": [
                {
                  "id": "java21-w01-l03-s02-clarity-1",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "What if we want two messages on the same line?",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-2",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "So far we have used `println` to display text. You may want to display a few pieces of text next to each other instead of starting a new line each time. Java gives us another method called `print`.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-3",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Both methods send text to standard output, which you normally see in a terminal or an IDE output panel. The difference is what happens after the text is written.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-4",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "| Method | What happens after the text? |\n|---|---|\n| `print` | The current line stays open. |\n| `println` | Java moves to the next line. |",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-5",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Watch a small program",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-6",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "public class Messages {\n    public static void main(String[] args) {\n        System.out.print(\"Hello \");\n        System.out.println(\"Java\");\n        System.out.println(\"Ready\");\n    }\n}",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-l03-s02-clarity-7",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "The first `print` writes `Hello` followed by a space. It stays on the same line. The next `println` writes `Java` and ends that line. The last `println` writes `Ready` on the next line and ends it.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-8",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Expected output",
                  "level": 3,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-9",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "Hello Java\nReady",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-10",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Notice the space inside `\"Hello \"`. It belongs to the text. Java does not automatically insert a space between printing instructions.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-11",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Trace the output",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-12",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Read these four statements. A trace follows what happens as each instruction runs.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-13",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "System.out.print(\"A\");\nSystem.out.println(\"B\");\nSystem.out.print(\"C\");\nSystem.out.println(\"D\");",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-l03-s02-clarity-14",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Before you run the experiment, predict exactly what appears on each line. Then use the step controls to watch the output change one instruction at a time.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-output",
                  "contentVersion": "1.0",
                  "type": "interaction",
                  "title": "Output walkthrough",
                  "componentType": "week01-lab",
                  "simulation": "i04",
                  "assessmentId": "java21-w01-i04-predict",
                  "variant": "default",
                  "evidence": true,
                  "goal": "Observe and explain the result.",
                  "accessibilityText": "Use the labeled controls and read the live status.",
                  "actions": [
                    "check",
                    "reset"
                  ],
                  "acceptanceTests": [
                    "Reset restores the initial view."
                  ],
                  "revealedExplanation": "Predict the exact lines before revealing the result. Then advance the output visualizer one instruction at a time. The first two calls create AB on the first line; the remaining two create CD on the second line.",
                  "instructions": "Before you run the experiment, predict exactly what appears on each line. Then use the step controls to watch the output change one instruction at a time.",
                  "showInstructions": false
                },
                {
                  "id": "java21-w01-l03-s02-clarity-16",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Special characters inside text",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-17",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "What if we want quotation marks inside a message, or a new line inside one printing instruction? We can write special combinations of characters, starting with a backslash `\\`. Each combination is called an **escape sequence**. A **text literal** is text written directly in code, between quotation marks.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-18",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "- `\\n` represents a line break.\n- `\\\"` represents a quotation mark inside the text.\n- `\\\\` represents one backslash.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-19",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "public class QuoteDemo {\n    public static void main(String[] args) {\n        System.out.println(\"First\\nSecond\");\n        System.out.println(\"She said \\\"Hello\\\".\");\n    }\n}",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-l03-s02-clarity-20",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Expected output",
                  "level": 3,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-21",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "First\nSecond\nShe said \"Hello\".",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-22",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "The first escape sequence moves `Second` onto a new line. The other escape sequences let Java include quotation marks as part of the message rather than treating them as the end of the text.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-23",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Check your understanding",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s02-clarity-24",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "**Checkpoint L03-B** — Write exactly two `print` calls and one `println` call that together display `Java 21` on one line. Remember the space between Java and 21.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-check-118",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "Checkpoint",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Checkpoint L03-B: Write two print calls and one println call that together display Java 21 on one line.",
                  "rubric": [
                    "Use two print calls and one println call.",
                    "Compare actual output with Java 21 on one line."
                  ],
                  "evidence": true,
                  "showPrompt": false
                }
              ],
              "requiredActivityIds": [
                "java21-w01-output",
                "java21-w01-check-118"
              ],
              "presentation": "guided-reading"
            },
            {
              "id": "java21-w01-l03-s03",
              "contentVersion": "1.0",
              "title": "Write readable source code",
              "prerequisites": [],
              "objectives": [
                {
                  "id": "objective",
                  "text": "Explain the structure of a class and main method; print text and use comments."
                }
              ],
              "blocks": [
                {
                  "id": "java21-w01-l03-s03-clarity-1",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Why should code be easy to read?",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-2",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Imagine coming back to a program you wrote six months ago. You might remember what it does, but forget why you wrote a particular instruction. Other people may also need to read your work.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-3",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "A **comment** is a note inside a source file for people to read. Java does not run comments as instructions. Use comments to explain the purpose of code or a choice that might not be clear. You do not need a comment for every line.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-4",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Three ways to write comments",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-5",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "public class Readable {\n    public static void main(String[] args) {\n        // A short welcome message.\n        /* This example demonstrates\n           a comment spanning two lines. */\n        System.out.println(\"Welcome!\");\n    }\n}",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-l03-s03-clarity-6",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "The `//` starts a **single-line comment**. It ends when the line ends.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-7",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "The `/*` starts a **multi-line comment**, and `*/` closes it. It can cover more than one line.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-8",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Expected output",
                  "level": 3,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-9",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "Welcome!",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-10",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Neither comment appears in the output.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-11",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "There is also a **documentation comment**, often called a Javadoc comment. It begins with `/**` and ends with `*/`. The `javadoc` tool can turn these comments into reference material that explains the code.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-12",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "/** Displays a welcome message. */\npublic class Welcome {\n    /** Starts the application. */\n    public static void main(String[] args) {\n        System.out.println(\"Welcome!\");\n    }\n}",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-l03-s03-clarity-13",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Choose clear names",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-14",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "A name that identifies something in code, such as a class or method, is called an **identifier**.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-15",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Java programmers usually capitalize the first letter of each word in a class name, for example `BusinessCard`. This naming style is called **PascalCase**. Method names usually start with a lowercase letter and capitalize later words, for example `printCard`. This is called **lowerCamelCase**.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-16",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "These styles help other programmers recognize what a name refers to. They are conventions, meaning agreed habits, not all rules enforced by the compiler.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-17",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "There are also actual Java naming rules. Do not use spaces in a simple class name, start it with a digit, or use a reserved keyword such as `class` as its name. `MyFirstProgram` is a valid descriptive name; save a public class with that name in `MyFirstProgram.java`.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-18",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Make the structure visible",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-19",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Compare these two versions of the same program.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-20",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "public class Readable{public static void main(String[] args){System.out.println(\"Welcome!\");}}",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-l03-s03-clarity-21",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "public class Readable {\n    public static void main(String[] args) {\n        System.out.println(\"Welcome!\");\n    }\n}",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-l03-s03-clarity-22",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Both can compile when saved as `Readable.java`, but the second is easier to read. Use four spaces for each level of indentation, a consistent style for braces and one statement per line. Remember: braces tell Java which code belongs inside a block; indentation helps people see it.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-23",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Check your understanding",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l03-s03-clarity-24",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "**Checkpoint L03-C** — Choose a poorly formatted one-line Java program, or use the first Readable example above as a starter. Rewrite it with clear indentation, a descriptive class name and a matching filename. Add a useful comment. Explain which changes help people read it and which changes are needed for compilation.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-check-131",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "Checkpoint",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Checkpoint L03-C: Rewrite a poorly formatted one-line program using indentation and a descriptive class name. Explain which parts change readability and which change compilation.",
                  "rubric": [
                    "Check filename and class name match.",
                    "Use readable indentation and explain which changes affect compilation."
                  ],
                  "evidence": true,
                  "showPrompt": false
                }
              ],
              "requiredActivityIds": [
                "java21-w01-check-131"
              ],
              "presentation": "guided-reading"
            },
            {
              "id": "java21-w01-l04-s01",
              "contentVersion": "1.0",
              "title": "Understand three kinds of errors",
              "prerequisites": [],
              "objectives": [
                {
                  "id": "objective",
                  "text": "Distinguish compilation, runtime and logic errors and repair simple examples."
                }
              ],
              "blocks": [
                {
                  "id": "java21-w01-l04-s01-clarity-1",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Mistakes give us information",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-2",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Sometimes a program refuses to compile. Sometimes it starts but stops with an error. Sometimes it runs all the way through but does something different from what we wanted.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-3",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "An **error** is a problem that prevents a program from behaving as intended. Finding, understanding and correcting such problems is called **debugging**.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-4",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Let's separate the three situations, so we know what to investigate.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-5",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "1. Compilation errors — Java cannot build the program",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-6",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Look at this program, saved as `Broken.java`:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-7",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "public class Broken {\n    public static void main(String[] args) {\n        System.out.println(\"Hello\")\n    }\n}",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-l04-s01-clarity-8",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Can you spot what is missing? The printing statement has no semicolon at the end. This breaks a rule of Java syntax.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-9",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "When you run `javac Broken.java`, the compiler rejects the program. A problem detected at this stage is called a **compilation error** (or compile-time error).",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-10",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "The compiler may show a message similar to:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-11",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "Broken.java:3: error: ';' expected\n        System.out.println(\"Hello\")\n                                   ^",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-12",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Read it from left to right. `Broken.java` is the filename, `3` is the line number and `';' expected` describes the problem. The `^` symbol, called a caret, points near where the compiler noticed it. The real cause may be on that line or an earlier line.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-13",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Add the semicolon, save the file and compile again. Run only after a successful compile. An old `.class` file may still exist even if the new source did not compile.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-14",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "2. Runtime errors — something goes wrong while running",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-15",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "A program can follow the syntax rules and still meet a problem while it runs. The period when a program runs is called **runtime**.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-16",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "In the next program, Java tries to turn `abc` into a whole number. We will learn number conversion in Week 2. For now, focus on when the problem happens.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-17",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "public class RuntimeDemo {\n    public static void main(String[] args) {\n        System.out.println(\"Starting\");\n        System.out.println(Integer.parseInt(\"abc\"));\n        System.out.println(\"Finished\");\n    }\n}",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-l04-s01-clarity-18",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "The program compiles. When it runs, it prints `Starting`. It then fails because `abc` is not a whole number. Java reports a `NumberFormatException`; the `Finished` instruction is not reached.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-19",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "An **exception** is a signal that something abnormal has happened while a program runs. We will learn how to handle exceptions in Week 9. An error report can include a **stack trace**, a list of the method calls that led to the problem. Look for a line that belongs to your source file.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-20",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Try replacing `abc` with `12`. Save, compile and run again. This time, the input can be converted to a number and all three printing instructions can finish.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-21",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Expected output after the repair",
                  "level": 3,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s01-clarity-22",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "Starting\n12\nFinished",
                  "language": "Text"
                }
              ],
              "requiredActivityIds": [],
              "presentation": "guided-reading"
            },
            {
              "id": "java21-w01-l04-s02",
              "contentVersion": "1.0",
              "title": "Debug by observing evidence",
              "prerequisites": [],
              "objectives": [
                {
                  "id": "objective",
                  "text": "Distinguish compilation, runtime and logic errors and repair simple examples."
                }
              ],
              "blocks": [
                {
                  "id": "java21-w01-l04-s02-clarity-1",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "3. Logic errors — the program runs but gives the wrong result",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s02-clarity-2",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Imagine a shop notice should display `Open` first and `Close` second. Here is the program:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s02-clarity-3",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "public class Notice {\n    public static void main(String[] args) {\n        System.out.println(\"Close\");\n        System.out.println(\"Open\");\n    }\n}",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-l04-s02-clarity-4",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "It compiles. It runs. But look at the result:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s02-clarity-5",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Actual output",
                  "level": 3,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s02-clarity-6",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "Close\nOpen",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l04-s02-clarity-7",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Intended output",
                  "level": 3,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s02-clarity-8",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "Open\nClose",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-l04-s02-clarity-9",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "The instructions are valid Java, but they are in the wrong order for our task. We call this a **logic error**. A successful compile does not prove that the program does what we want.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s02-clarity-10",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Swap the two statements, save the file, compile and run it again. Compare the output with the intended result.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s02-clarity-11",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "A practical debugging routine",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s02-clarity-12",
                  "type": "figure",
                  "contentVersion": "1.0",
                  "src": "/img/courses/java21/week01-clarity/debug.svg",
                  "alt": "Figure 6. Find the problem, change one thing, then test again.",
                  "caption": "Figure 6. Find the problem, change one thing, then test again.",
                  "equivalent": "Figure 6. Find the problem, change one thing, then test again.",
                  "showEquivalent": false
                },
                {
                  "id": "java21-w01-l04-s02-clarity-13",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "1. Read the first relevant error message. If compilation failed, inspect the line it names and the line before it.\n2. Write down what you expected to happen. Try to reproduce the problem in a small example.\n3. Change one thing at a time. Save and compile; if successful, run again.\n4. Compare the actual result with the result you wanted. Record what fixed the problem.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s02-clarity-14",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "This is better than changing several random lines. If you change everything at once, you may not know which change solved the problem.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s02-clarity-15",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Try classifying mistakes",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s02-clarity-16",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Decide whether each example is a compilation, runtime or logic error. Use the experiment to check your reasoning and see how to repair each example.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-error-classifier",
                  "contentVersion": "1.0",
                  "type": "interaction",
                  "title": "Error classifier",
                  "componentType": "week01-lab",
                  "simulation": "i05",
                  "assessmentId": "java21-w01-i05-classify",
                  "variant": "default",
                  "evidence": true,
                  "goal": "Observe and explain the result.",
                  "accessibilityText": "Use the labeled controls and read the live status.",
                  "actions": [
                    "check",
                    "reset"
                  ],
                  "acceptanceTests": [
                    "Reset restores the initial view."
                  ],
                  "instructions": "Decide whether each example is a compilation, runtime or logic error. Use the experiment to check your reasoning and see how to repair each example.",
                  "showInstructions": false
                },
                {
                  "id": "java21-w01-l04-s02-clarity-18",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Check your understanding",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-l04-s02-clarity-19",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "**Checkpoint L04** — Classify these three situations: a missing closing quotation mark in a print statement, a failed number conversion, and messages printed in the wrong order. Explain what tells you which kind of error each is. Then make a copy of your `Main.java` program in a separate practice folder, remove the closing quotation mark in the printing statement, repair it, and confirm that the repaired program compiles and runs.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-check-159",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "Checkpoint",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Checkpoint L04: Classify a missing quote, a failed number conversion and reversed output. Explain what evidence supports each classification. Then repair the missing quote in a copy of Main.java and confirm the result.",
                  "rubric": [
                    "Classify all three errors and explain the evidence.",
                    "Record an actual retest of the corrected quote."
                  ],
                  "evidence": true,
                  "showPrompt": false
                }
              ],
              "requiredActivityIds": [
                "java21-w01-error-classifier",
                "java21-w01-check-159"
              ],
              "presentation": "guided-reading"
            },
            {
              "id": "java21-w01-lab",
              "contentVersion": "1.0",
              "title": "Build three console programs",
              "prerequisites": [
                "java21-w01-l02-s01"
              ],
              "objectives": [
                {
                  "id": "objective",
                  "text": "Install and verify Java 21, compile and run a program in a terminal and an editor."
                }
              ],
              "blocks": [
                {
                  "id": "java21-w01-lab-clarity-1",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "You now know enough to create three small programs on your own. A **console program** is a program that works with text input or output. In this lab, you will create three programs that display text.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-lab-clarity-2",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "For each task, work in your `java-week01` folder. Create the named `.java` file, use the class and main structure you learned, save it, compile it with `javac FileName.java`, then run it with `java FileName` (replace FileName with the actual class name). Compare what appears with the intended result. Use fictional details, not private personal information.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-lab-clarity-3",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Task 1 — BusinessCard (40 minutes)",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-lab-clarity-4",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Create `BusinessCard.java` with a public class named `BusinessCard`. Write a comment explaining the purpose of your program. Use three `println` calls to display a fictional name, role and organization on separate lines.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-lab-clarity-5",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Example result:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-lab-clarity-6",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "Alex Example\nJava Learner\nExample Studio",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-lab-clarity-7",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Change the role, save, compile and run again. Only the role line should change. Submit both versions of the output. You may use other fictional details.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-lab-167",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "BusinessCard.java",
                  "componentType": "coding",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Write your solution for this task.",
                  "rubric": [
                    "Working source prints three fictional details on separate lines.",
                    "Record the actual output before and after changing the role."
                  ],
                  "language": "Java 21",
                  "filename": "BusinessCard.java",
                  "starter": "",
                  "expectedOutput": "Alex Example\nJava Learner\nExample Studio",
                  "runInstructions": "Download the source and compile and run it locally using the commands in the lab.",
                  "evidence": true,
                  "showPrompt": false
                },
                {
                  "id": "java21-w01-lab-clarity-9",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Task 2 — TextShape (40 minutes)",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-lab-clarity-10",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Create `TextShape.java`. Print this exact shape, using one `println` call per line. The spaces before the stars matter. You do not need loops yet.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-lab-clarity-11",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "  *\n ***\n*****\n ***\n  *",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-lab-clarity-12",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Add one space to the first line, run again and notice how the top star moves. Explain the change, then restore the original shape.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-lab-171",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "TextShape.java",
                  "componentType": "coding",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Write your solution for this task.",
                  "rubric": [
                    "Actual output matches the exact shape and spacing.",
                    "Check the changed alignment, then restore and rerun."
                  ],
                  "language": "Java 21",
                  "filename": "TextShape.java",
                  "starter": "",
                  "expectedOutput": "  *\n ***\n*****\n ***\n  *",
                  "runInstructions": "Download the source and compile and run it locally using the commands in the lab.",
                  "evidence": true,
                  "showPrompt": false
                },
                {
                  "id": "java21-w01-lab-clarity-14",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Task 3 — Poem (40 minutes)",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-lab-clarity-15",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Create `Poem.java`. Write four original lines or use the original classroom example below. Use at least one `print` and one `println` call and add a comment. The final output must contain four lines.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-lab-clarity-16",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "A quiet screen begins to glow,\nOne careful line can help us grow.\nWe test, revise, and learn anew,\nUntil the code does what we do.",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-lab-clarity-17",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Compile and run your program. Check the number and order of the lines.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-lab-174",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "Poem.java",
                  "componentType": "coding",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Write your solution for this task.",
                  "rubric": [
                    "Four lines, at least one print and println, and a useful comment.",
                    "Compile, run, and record the actual output."
                  ],
                  "language": "Java 21",
                  "filename": "Poem.java",
                  "starter": "",
                  "expectedOutput": "A quiet screen begins to glow,\nOne careful line can help us grow.\nWe test, revise, and learn anew,\nUntil the code does what we do.",
                  "runInstructions": "Download the source and compile and run it locally using the commands in the lab.",
                  "evidence": true,
                  "showPrompt": false
                },
                {
                  "id": "java21-w01-lab-clarity-19",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Submit your lab work",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-lab-clarity-20",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Submit the three source files, their recorded outputs, the Java version results and a short note explaining one error or deliberate change you tested. A model solution is available after submission, but your valid solution does not have to look exactly the same. Actual local execution evidence is reviewed separately from simulated results.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-lab-evidence",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "Lab evidence",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Evidence: submit the three .java files, recorded outputs, version command results and a brief note describing one error or deliberate change you tested. Assess exact shape, line order, successful compilation and the student’s explanation. Solutions are separate.",
                  "rubric": [
                    "Review the evidence against the supplied criteria."
                  ],
                  "evidence": true,
                  "showPrompt": false
                }
              ],
              "requiredActivityIds": [
                "java21-w01-lab-167",
                "java21-w01-lab-171",
                "java21-w01-lab-174"
              ],
              "presentation": "guided-reading"
            },
            {
              "id": "java21-w01-practice",
              "contentVersion": "1.0",
              "title": "Nine problems: predict, repair, create",
              "prerequisites": [],
              "objectives": [
                {
                  "id": "objective",
                  "text": "Explain the structure of a class and main method; print text and use comments."
                }
              ],
              "blocks": [
                {
                  "id": "java21-w01-practice-clarity-1",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Try each problem before looking at the feedback. You can revisit the relevant lesson whenever you need to. For code tasks, a different valid solution is welcome if it meets the requirements.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-clarity-2",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "P01 — Explain three terms",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-clarity-3",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "What do program, source code and bytecode mean? Explain each in your own words.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-180",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "P01 · Recognize",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "In your own words, explain what a program, source code, and bytecode are.",
                  "rubric": [
                    "I checked my response against the problem constraints."
                  ],
                  "evidence": true,
                  "showPrompt": false
                },
                {
                  "id": "java21-w01-practice-clarity-5",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "P02 — Put the steps in order",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-clarity-6",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Arrange these four items in the order in which a Java program goes from text to execution: source file, JVM, compiler, bytecode.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-182",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "P02 · Sequence",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Put these in the order they are used when building and running Java code: source file, JVM, compiler, bytecode.",
                  "rubric": [
                    "I checked my response against the problem constraints."
                  ],
                  "evidence": true,
                  "showPrompt": false
                },
                {
                  "id": "java21-w01-practice-clarity-8",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "P03 — Choose the commands",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-clarity-9",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "You have a file named `Greeting.java` with a public class `Greeting` and no package. Which command compiles it? Which command runs the compiled class?",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-184",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "P03 · Commands",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Name the commands to compile Greeting.java and run Greeting.",
                  "rubric": [
                    "I checked my response against the problem constraints."
                  ],
                  "evidence": true,
                  "showPrompt": false
                },
                {
                  "id": "java21-w01-practice-clarity-11",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "P04 — Predict the output",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-clarity-12",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Imagine these calls appear inside `main`:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-clarity-13",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "System.out.print(\"One\");\nSystem.out.println(\"Two\");\nSystem.out.println(\"Three\");",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-practice-clarity-14",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Write the exact output, including the correct spaces and line breaks.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-186",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "P04 · Predict",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Predict: print(\"One\"); println(\"Two\"); println(\"Three\");",
                  "rubric": [
                    "I checked my response against the problem constraints."
                  ],
                  "evidence": true,
                  "showPrompt": false
                },
                {
                  "id": "java21-w01-practice-clarity-16",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "P05 — Repair an instruction",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-clarity-17",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "This statement is inside `main`. Rewrite it so it can compile.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-clarity-18",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "System.out.println(\"Ready\")",
                  "language": "Java",
                  "highlight": true
                },
                {
                  "id": "java21-w01-practice-188",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "P05 · Repair",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Repair System.out.println(\"Ready\") inside main.",
                  "rubric": [
                    "I checked my response against the problem constraints."
                  ],
                  "evidence": true,
                  "showPrompt": false
                },
                {
                  "id": "java21-w01-practice-clarity-20",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "P06 — Fix a filename",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-clarity-21",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "A public class named `Welcome` is saved in `main.java`. How would you fix the mismatch?",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-190",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "P06 · Repair",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "A public class named Welcome is saved as main.java. Fix the naming mismatch.",
                  "rubric": [
                    "I checked my response against the problem constraints."
                  ],
                  "evidence": true,
                  "showPrompt": false
                },
                {
                  "id": "java21-w01-practice-clarity-23",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "P07 — Control the lines",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-clarity-24",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Use both `print` and `println` to display exactly the following two lines. You may use two or more calls.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-clarity-25",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "Java 21\nReady",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-practice-192",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "P07 · Modify",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Using print and println, display Java 21 and Ready on separate lines.",
                  "rubric": [
                    "I checked my response against the problem constraints."
                  ],
                  "evidence": true,
                  "showPrompt": false
                },
                {
                  "id": "java21-w01-practice-clarity-27",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "P08 — Create a program",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-clarity-28",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Write a public class named `Schedule` in `Schedule.java`. Display three lines describing a fictional daily plan and add a useful comment. Compile and run it. Submit the code and output.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-194",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "P08 · Create",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Write a class named Schedule that prints a fictional three-line daily plan, with a useful comment. Compile and run.",
                  "rubric": [
                    "I checked my response against the problem constraints."
                  ],
                  "evidence": true,
                  "showPrompt": false
                },
                {
                  "id": "java21-w01-practice-clarity-30",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "P09 — Investigate a mistake",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-clarity-31",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "In a separate practice folder, make a copy of `Schedule.java`. Remove a semicolon from a printing statement and try to compile it. Record the compiler's message. Restore the semicolon, compile again, and run the repaired program. Explain the kind of error you saw.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-practice-196",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "P09 · Investigate",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Create a copy of Schedule, remove a semicolon, compile and record the diagnostic. Restore it, compile and run. Explain the error category.",
                  "rubric": [
                    "I checked my response against the problem constraints."
                  ],
                  "evidence": true,
                  "showPrompt": false
                }
              ],
              "requiredActivityIds": [
                "java21-w01-practice-182",
                "java21-w01-practice-184",
                "java21-w01-practice-186"
              ],
              "presentation": "guided-reading"
            },
            {
              "id": "java21-w01-quiz",
              "contentVersion": "1.0",
              "title": "Ten questions",
              "prerequisites": [],
              "objectives": [
                {
                  "id": "objective",
                  "text": "Explain source code, bytecode, the JVM, JRE and JDK in your own words."
                }
              ],
              "blocks": [
                {
                  "id": "java21-w01-quiz-clarity-1",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Choose one answer for each question. Each is worth one point. Submit the whole quiz to see your score and explanations. Aim for at least 8/10 before moving on. You can retry after reviewing your feedback. The quiz also counts toward your formal course grade according to the syllabus.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-weekly-quiz",
                  "contentVersion": "1.0",
                  "type": "checkpoint",
                  "title": "Week 1 quiz",
                  "grading": "server",
                  "threshold": 0.8,
                  "questions": [
                    {
                      "id": "q01",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "What is Java source code?",
                      "points": 1,
                      "options": [
                        {
                          "id": "a",
                          "text": "Java instructions that people can read"
                        },
                        {
                          "id": "b",
                          "text": "A compiled `.class` file"
                        },
                        {
                          "id": "c",
                          "text": "An operating system"
                        }
                      ]
                    },
                    {
                      "id": "q02",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "Which command compiles Main.java?",
                      "points": 1,
                      "options": [
                        {
                          "id": "a",
                          "text": "`java Main`"
                        },
                        {
                          "id": "b",
                          "text": "`javac Main.java`"
                        },
                        {
                          "id": "c",
                          "text": "`java -version`"
                        }
                      ]
                    },
                    {
                      "id": "q03",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "What runs Java bytecode?",
                      "points": 1,
                      "options": [
                        {
                          "id": "a",
                          "text": "The text editor"
                        },
                        {
                          "id": "b",
                          "text": "The filename extension"
                        },
                        {
                          "id": "c",
                          "text": "The JVM"
                        }
                      ]
                    },
                    {
                      "id": "q04",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "Which installation includes the compiler and the runtime?",
                      "points": 1,
                      "options": [
                        {
                          "id": "a",
                          "text": "JDK"
                        },
                        {
                          "id": "b",
                          "text": "JVM alone"
                        },
                        {
                          "id": "c",
                          "text": "Text editor"
                        }
                      ]
                    },
                    {
                      "id": "q05",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "Which filename matches public class Hello?",
                      "points": 1,
                      "options": [
                        {
                          "id": "a",
                          "text": "`hello.java`"
                        },
                        {
                          "id": "b",
                          "text": "`Hello.java`"
                        },
                        {
                          "id": "c",
                          "text": "`Hello.class`"
                        }
                      ]
                    },
                    {
                      "id": "q06",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "What is the usual name of the method where our Java application starts?",
                      "points": 1,
                      "options": [
                        {
                          "id": "a",
                          "text": "`start`"
                        },
                        {
                          "id": "b",
                          "text": "`Main`"
                        },
                        {
                          "id": "c",
                          "text": "`main`"
                        }
                      ]
                    },
                    {
                      "id": "q07",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "What do these two calls display?",
                      "points": 1,
                      "options": [
                        {
                          "id": "a",
                          "text": "AB on one line"
                        },
                        {
                          "id": "b",
                          "text": "A and B on separate lines"
                        },
                        {
                          "id": "c",
                          "text": "A B on one line"
                        }
                      ],
                      "example": "System.out.print(\"A\");\nSystem.out.println(\"B\");"
                    },
                    {
                      "id": "q08",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "Which symbols start a single-line comment?",
                      "points": 1,
                      "options": [
                        {
                          "id": "a",
                          "text": "`/*`"
                        },
                        {
                          "id": "b",
                          "text": "`//`"
                        },
                        {
                          "id": "c",
                          "text": "`;`"
                        }
                      ]
                    },
                    {
                      "id": "q09",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "A missing semicolon at the end of a printing statement usually causes which kind of error?",
                      "points": 1,
                      "options": [
                        {
                          "id": "a",
                          "text": "Logic"
                        },
                        {
                          "id": "b",
                          "text": "Runtime"
                        },
                        {
                          "id": "c",
                          "text": "Compilation"
                        }
                      ]
                    },
                    {
                      "id": "q10",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "A program runs but prints messages in the wrong order. What kind of error is this?",
                      "points": 1,
                      "options": [
                        {
                          "id": "a",
                          "text": "Logic"
                        },
                        {
                          "id": "b",
                          "text": "Compilation"
                        },
                        {
                          "id": "c",
                          "text": "Installation"
                        }
                      ]
                    }
                  ],
                  "format": "lesson-markdown"
                }
              ],
              "requiredActivityIds": [
                "java21-w01-weekly-quiz"
              ],
              "presentation": "guided-reading"
            },
            {
              "id": "java21-w01-assignment",
              "contentVersion": "1.0",
              "title": "Publish your first Java project",
              "prerequisites": [],
              "objectives": [
                {
                  "id": "objective",
                  "text": "Publish a first project with Git and GitHub using safe, non-personal sample content."
                }
              ],
              "blocks": [
                {
                  "id": "java21-w01-assignment-clarity-1",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Why keep a record of your work?",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-2",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "You have created three Java programs. As you change your programs over time, you may want to keep a record of earlier versions. Git helps you do that.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-3",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "**Git** is a version control tool. Version control means keeping a history of changes to files. A folder that Git tracks is called a **repository**. A saved record of changes, with a message explaining them, is called a **commit**.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-4",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "**GitHub** is an online service that can store Git repositories. Sending commits from your computer to an online repository is called **pushing**. We will learn Git in depth in Week 13. This is your first guided introduction.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-5",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Step 1 — Prepare your tools and project",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-6",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Install Git from [its official download page](https://git-scm.com/downloads). Open your terminal and check it with:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-7",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "git --version",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-assignment-clarity-8",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Create a GitHub account only if you are eligible under its terms and your local rules. Use a private repository by default. If you cannot create an account, ask your course mentor to approve a local Git repository and archive as an equivalent assignment. Do not include personal details, passwords or other secrets in your project.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-9",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Keep the three lab `.java` files in `java-week01`. Make a file called `README.md`. A README explains what a project does and how to use it. The `.md` extension indicates Markdown, a plain text format for writing simple headings and other formatting. Include a title, the Java 21 requirement, compile and run instructions, and sample output.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-10",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Make another file called `.gitignore`. Git reads this file to learn which files it should ignore. Add this line:",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-11",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "*.class",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-assignment-clarity-12",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "This tells Git to ignore files ending in `.class`. We can build those again from the source code.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-13",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Step 2 — Start tracking your folder",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-14",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Open a terminal in the `java-week01` folder. Run each command separately.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-15",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "git init -b main\ngit status",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-assignment-clarity-16",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "`git init -b main` creates a repository in the current folder and names the starting branch `main`. A branch is a named line of work in Git. `git status` shows which files have changed or are not yet tracked.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-17",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Step 3 — Choose the files to save in the first commit",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-18",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "git add BusinessCard.java TextShape.java Poem.java README.md .gitignore\ngit diff --cached",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-assignment-clarity-19",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "`git add` selects the listed files for the next commit. `git diff --cached` shows the selected changes so you can check them before saving them. Check that no personal information or secrets are included.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-20",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "git commit -m \"Complete week 1 Java lab\"",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-assignment-clarity-21",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "This records the selected changes and attaches a short message to them. If Git asks for your identity, use your chosen display name and the no-reply email GitHub provides to protect your real email. Set them for this repository with `git config user.name` and `git config user.email` followed by the chosen values in quotation marks.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-22",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Step 4 — Send the project to GitHub",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-23",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Create an empty private repository named `java-week01` on GitHub. Do not initialize it with another README. Copy its HTTPS address. HTTPS is a way to communicate with a web service over an encrypted connection.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-24",
                  "type": "code",
                  "contentVersion": "1.0",
                  "text": "git remote add origin YOUR_REPOSITORY_URL\ngit push -u origin main\ngit status",
                  "language": "Text"
                },
                {
                  "id": "java21-w01-assignment-clarity-25",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Replace `YOUR_REPOSITORY_URL` with the actual repository address. A **remote** is a repository location outside your local folder. The first command gives that location the name `origin`. The second sends the `main` branch to it and links the local branch with the remote branch for future pushes. The final command shows the current state of your project.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-26",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "If Git asks you to sign in, use its supported browser or credential flow. Never put a password or token into your source files.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-27",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Refresh the repository page. Check that your source files and README appear. Submit the private-access repository link through the platform, or submit your approved local archive and commit evidence.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-28",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "How the assignment is marked",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-clarity-29",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "| Requirement | Points |\n|---|---:|\n| Three working source files | 8 |\n| Readable code and useful comments | 4 |\n| README explaining how to run the programs | 4 |\n| Recorded commit and push, or approved local equivalent | 4 |\n| Total | 20 |",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-assignment-evidence",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "Assignment evidence",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Record private submission or approved local equivalent evidence.",
                  "rubric": [
                    "Check working files, readability, README and commit evidence against the assignment rubric."
                  ],
                  "evidence": true,
                  "showPrompt": false
                }
              ],
              "requiredActivityIds": [
                "java21-w01-assignment-evidence"
              ],
              "presentation": "guided-reading"
            },
            {
              "id": "java21-w01-review",
              "contentVersion": "1.0",
              "title": "What you now know",
              "prerequisites": [],
              "objectives": [
                {
                  "id": "objective",
                  "text": "Explain source code, bytecode, the JVM, JRE and JDK in your own words."
                }
              ],
              "blocks": [
                {
                  "id": "java21-w01-review-clarity-1",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Think back to the first two instructions on the welcome screen. You can now write instructions in Java, save them as source code, compile them into bytecode and use the JVM to run them. You know why the JDK is needed. You can identify a class, the `main` method and statements, use comments and control line breaks. You also know that different mistakes appear at different stages.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-review-clarity-2",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Teach it back",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-review-clarity-3",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Without looking at the lesson, explain to another learner how `Main.java` becomes a message on a screen. Then write a small Java program from memory, compile it and run it. If you cannot explain a step, review the relevant lesson and try again. Revisit the questions after one day and again before Week 2.",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-teach-back",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "Teach-back response",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Without looking at the lesson, explain to another learner how Main.java becomes output on a screen. Then write a small program from memory, compile it and run it. If you cannot explain a step, review that screen and try again. Revisit these questions after one day and again before Week 2.",
                  "rubric": [
                    "Review the evidence against the supplied criteria."
                  ],
                  "evidence": true,
                  "showPrompt": false
                },
                {
                  "id": "java21-w01-review-clarity-5",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "Words to remember",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-review-clarity-6",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "| Term | Meaning |\n|---|---|\n| Program | Instructions that perform a task |\n| Syntax | Rules for writing code in a language |\n| Source code | Human-readable program instructions |\n| Compiler | A tool that checks and translates source code |\n| Bytecode | Instructions prepared for the JVM |\n| JVM | Software that runs Java bytecode |\n| JRE | The JVM and supporting runtime resources |\n| JDK | Tools and runtime for developing Java programs |\n| IDE | An application combining tools for developing programs |\n| Class | A named structure that groups code and can describe data |\n| Method | A named group of instructions |\n| Statement | A complete instruction |\n| Output | Information produced by a program |\n| Exception | A signal of an abnormal condition while running |\n| Debugging | Finding, understanding and correcting problems |\n| Repository | A project folder tracked by Git |\n| Commit | A recorded snapshot of changes |",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-review-clarity-7",
                  "type": "heading",
                  "contentVersion": "1.0",
                  "text": "References and further reading",
                  "level": 2,
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-review-clarity-8",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "- Course scope: Free Tech & Design Courses: Catalog and Syllabi, pages 7–9; foundation specifications 01–03.\n- Java first steps: https://dev.java/learn/first-steps/\n- Java 21 API: https://docs.oracle.com/en/java/javase/21/docs/api/\n- Java installation: https://adoptium.net/installation\n- Java IDEs: https://dev.java/learn/first-steps/using-ides/\n- GitHub import and push guide: https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github",
                  "format": "lesson-markdown"
                },
                {
                  "id": "java21-w01-review-clarity-9",
                  "type": "prose",
                  "contentVersion": "1.0",
                  "text": "Next week: variables, data types and operators. You will learn how programs remember values and perform calculations.",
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
              "id": "java21-w01-introduction",
              "title": "Week introduction",
              "screenIds": [
                "java21-w01-intro"
              ]
            },
            {
              "id": "java21-w01-l01",
              "title": "How programs work",
              "screenIds": [
                "java21-w01-l01-s01",
                "java21-w01-l01-s02"
              ]
            },
            {
              "id": "java21-w01-l02",
              "title": "Set up Java and run your first program",
              "screenIds": [
                "java21-w01-l02-s01",
                "java21-w01-l02-s02",
                "java21-w01-l02-s03"
              ]
            },
            {
              "id": "java21-w01-l03",
              "title": "Read, write and format Java instructions",
              "screenIds": [
                "java21-w01-l03-s01",
                "java21-w01-l03-s02",
                "java21-w01-l03-s03"
              ]
            },
            {
              "id": "java21-w01-l04",
              "title": "Find and repair errors",
              "screenIds": [
                "java21-w01-l04-s01",
                "java21-w01-l04-s02"
              ]
            },
            {
              "id": "java21-w01-activities",
              "title": "Practice and review",
              "screenIds": [
                "java21-w01-lab",
                "java21-w01-practice",
                "java21-w01-quiz",
                "java21-w01-assignment",
                "java21-w01-review"
              ]
            }
          ]
        }
      ]
    }
  ]
};
