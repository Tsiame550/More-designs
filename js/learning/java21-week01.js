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
                  "id": "java21-w01-p-2",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Java 21 LTS"
                },
                {
                  "id": "java21-w01-p-3",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "What would it take to make a computer show a welcome message? This week, you will write the instructions in Java, run them, and check what appears. You will also learn what to do when the result is different from what you expected. You can start with no coding experience."
                },
                {
                  "id": "java21-w01-p-4",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Your plan for the week"
                },
                {
                  "id": "java21-w01-p-5",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "L01 · How programs work — 40 min"
                },
                {
                  "id": "java21-w01-p-6",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "L02 · Set up Java and run your first program — 50 min"
                },
                {
                  "id": "java21-w01-p-7",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "L03 · Read, write and format Java instructions — 55 min"
                },
                {
                  "id": "java21-w01-p-8",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "L04 · Find and repair errors — 35 min"
                },
                {
                  "id": "java21-w01-p-9",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Plan 2 hours for the guided lab, 2 hours for practice, 30 minutes for the quiz, and 90 minutes for the assignment. The lessons and activities take about 9 hours altogether."
                },
                {
                  "id": "java21-w01-p-10",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Before beginning"
                },
                {
                  "id": "java21-w01-p-11",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Before you begin, check that you can create a folder, save a text file, and open an app. Use a Windows, macOS, or Linux computer. The course recommends 8 GB of RAM, which is the memory your computer uses while apps run.\n\nYou need internet access for downloads and the assignment. If you only have a browser, start with the explanations and simulations. Arrange access to Java 21 before the local lab."
                },
                {
                  "id": "java21-w01-p-12",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "What you will be able to do"
                },
                {
                  "id": "java21-w01-p-13",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Explain source code, bytecode, the JVM, JRE and JDK in your own words."
                },
                {
                  "id": "java21-w01-p-14",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Install and verify Java 21, compile and run a program in a terminal and an editor."
                },
                {
                  "id": "java21-w01-p-15",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Find the class and main method in a Java file. Display text and write comments that help someone read your code."
                },
                {
                  "id": "java21-w01-p-16",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Tell whether a problem happens while translating the code, while the program runs, or because the instructions produce the wrong result. Fix an example of each."
                },
                {
                  "id": "java21-w01-p-17",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Publish a first project with Git and GitHub using safe, non-personal sample content."
                }
              ],
              "requiredActivityIds": [],
              "countsTowardMastery": false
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
                  "id": "java21-w01-p-22",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Imagine a receptionist who displays a welcome message each morning. Instead of typing the message every day, they could give a computer instructions to repeat. The computer follows the instructions it receives. If a step is missing, the computer cannot guess what the receptionist meant."
                },
                {
                  "id": "java21-w01-p-23",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "A program is a set of instructions for a task. Programming means planning and writing those instructions. Java is a programming language, a way to write instructions a computer can work with. The rules for writing those instructions are called syntax. For example, Java uses quotation marks to show where text begins and ends."
                },
                {
                  "id": "java21-w01-p-24",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Start with three steps. Display Welcome, display Java learner, then stop. If you swap the first two steps, the messages swap places too. Following steps in order is called sequential execution. Later, you will learn how a program chooses between steps or repeats them."
                },
                {
                  "id": "java21-w01-figure-25",
                  "contentVersion": "1.0",
                  "type": "figure",
                  "src": "/img/courses/java21/week01-figure-25.png",
                  "alt": "Left-to-right sequence: Welcome, then Java learner.",
                  "equivalent": "Left-to-right sequence: Welcome, then Java learner.",
                  "caption": "Figure 1. A simple sequence executes from left to right. The output is Welcome followed by Java learner."
                },
                {
                  "id": "java21-w01-p-27",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Predict before observing"
                },
                {
                  "id": "java21-w01-p-28",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "In the Sequence Explorer, read the two Display instructions. Predict which message will appear first. Submit your prediction and step through the instructions. Then reverse the order and predict again. Check whether the output changes as you expected."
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
                  "instructions": "Predict the first message, then step through the two instructions. Reverse them and try again.",
                  "goal": "Observe and explain the result.",
                  "accessibilityText": "Use the labeled controls and read the live status.",
                  "actions": [
                    "check",
                    "reset"
                  ],
                  "acceptanceTests": [
                    "Reset restores the initial view."
                  ]
                },
                {
                  "id": "java21-w01-p-29",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Why use Java?"
                },
                {
                  "id": "java21-w01-p-30",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Java can power the part of an app that receives requests and works with data. That part is called the backend. You will start with small programs that display text and work up to larger apps. Java 21 is a long-term support (LTS) release. Its vendors provide updates for an extended time. Using the same version helps everyone follow the same examples."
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
                  "evidence": true
                }
              ],
              "requiredActivityIds": [
                "java21-w01-sequence",
                "java21-w01-check-31"
              ]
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
                  "id": "java21-w01-p-35",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "When you save your Java instructions, you give the file a name such as Main.java. The text you write is called source code. A processor, the part of the computer that carries out instructions, uses machine instructions. Your Java text needs to be translated before the processor can carry it out."
                },
                {
                  "id": "java21-w01-p-36",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "A compiler checks your source code and translates it. Java's compiler is called javac. It usually saves the translated instructions as bytecode in files ending in .class.\n\nThe Java Virtual Machine (JVM) runs that bytecode. It can carry out bytecode instructions one at a time. It can also translate frequently used parts into the processor's own machine instructions while the program runs."
                },
                {
                  "id": "java21-w01-figure-37",
                  "contentVersion": "1.0",
                  "type": "figure",
                  "src": "/img/courses/java21/week01-figure-37.png",
                  "alt": "Main.java goes through javac to become Main.class, which the JVM executes.",
                  "equivalent": "Main.java goes through javac to become Main.class, which the JVM executes.",
                  "caption": "Figure 2. javac translates the source file into bytecode; the JVM executes the bytecode. This diagram omits internal loading and verification steps."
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
                  "instructions": "Follow Main.java through the compiler and into the JVM. Watch when Main.class appears.",
                  "goal": "Observe and explain the result.",
                  "accessibilityText": "Use the labeled controls and read the live status.",
                  "actions": [
                    "check",
                    "reset"
                  ],
                  "acceptanceTests": [
                    "Reset restores the initial view."
                  ]
                },
                {
                  "id": "java21-w01-p-39",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "To run a program, you need a JVM and supporting code and resources. A library is reusable code, such as the code Java uses to display text. The JVM, libraries, and resources together form the Java runtime, also called the Java Runtime Environment (JRE).\n\nTo write and compile programs, use the Java Development Kit (JDK). It includes a runtime and tools such as javac. Modern Java downloads often include the runtime inside the JDK."
                },
                {
                  "id": "java21-w01-figure-40",
                  "contentVersion": "1.0",
                  "type": "figure",
                  "src": "/img/courses/java21/week01-figure-40.png",
                  "alt": "The JDK includes the runtime, and the runtime includes the JVM.",
                  "equivalent": "The JDK includes the runtime, and the runtime includes the JVM.",
                  "caption": "Figure 3. Follow the boxes from left to right. The JDK contains the runtime, and the runtime contains the JVM. For this course, one JDK download gives you all three."
                },
                {
                  "id": "java21-w01-p-42",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Windows and Linux are operating systems. They manage the computer and let programs use its resources. The phrase “write once, run anywhere” describes how the same bytecode can work on several operating systems with a suitable Java runtime. The Java version, extra libraries, and features tied to a particular operating system can limit where it works."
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
                  "evidence": true
                }
              ],
              "requiredActivityIds": [
                "java21-w01-pipeline-overview",
                "java21-w01-check-43"
              ]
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
                  "id": "java21-w01-p-47",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Use a code editor to write and save source code. An integrated development environment (IDE) brings editing, running, and finding problems together in one app. You can use IntelliJ IDEA's free Java tools or VS Code with the Extension Pack for Java. Install JDK 21 separately so your editor and terminal can use the same version."
                },
                {
                  "id": "java21-w01-p-48",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Install Java 21"
                },
                {
                  "id": "java21-w01-p-49",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Visit https://adoptium.net/temurin/releases/?version=21 and select JDK 21, not JRE. Choose your operating system and processor architecture (the processor family, such as x64 or ARM64). Use your system information to check if unsure."
                },
                {
                  "id": "java21-w01-p-50",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "On Windows, open the MSI installer. If it offers PATH and JAVA_HOME options, enable them. PATH helps your terminal find commands. JAVA_HOME points tools to the JDK folder. On macOS, open the matching PKG installer. On Linux, follow the Adoptium guide for your version of Linux and choose a Java 21 package or archive."
                },
                {
                  "id": "java21-w01-p-51",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Install IntelliJ IDEA or VS Code from its official site. In VS Code install the Extension Pack for Java. Do not download installers from unknown mirrors."
                },
                {
                  "id": "java21-w01-p-52",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "A terminal lets you ask the operating system to do things by typing commands. A command is an instruction you type. Open PowerShell on Windows or Terminal on macOS or Linux. Enter one command at a time and press Enter after each."
                },
                {
                  "id": "java21-w01-p-53",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "java -version\njavac -version"
                },
                {
                  "id": "java21-w01-p-54",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Both answers should show version 21. Extra numbers identify smaller updates, so javac 21.0.12.1 is one possible answer. The java command starts a program. The javac command translates source code. If only java works, check whether you installed the JDK and whether your terminal can find its tools."
                },
                {
                  "id": "java21-w01-p-55",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Troubleshooting"
                },
                {
                  "id": "java21-w01-p-56",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "PATH is the list of folders your operating system checks when you type a command. If a command is missing, reopen the terminal after installation. Then check your JDK and the vendor's PATH guide.\n\nUse where.exe java and where.exe javac on Windows. Use command -v java and command -v javac on macOS or Linux. If the versions differ, select JDK 21 in your IDE and use the installation guide to fix PATH. Keep other JDKs unless you know they are unused."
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
                  "evidence": true
                }
              ],
              "requiredActivityIds": [
                "java21-w01-check-57"
              ]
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
                  "id": "java21-w01-p-61",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Create a folder named java-week01 and open it in your editor. Inside it, create a plain text file named Main.java. The part after the final dot is the filename extension.\n\nIt must be .java, so check that your editor did not add .txt. Copy the code and save it. Java starts inside main, runs the line that displays the greeting, and then stops. Lesson 3 explains the rest of the code."
                },
                {
                  "id": "java21-w01-p-62",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "public class Main {\n    public static void main(String[] args) {\n        System.out.println(\"Hello, Java!\");\n    }\n}"
                },
                {
                  "id": "java21-w01-p-63",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Expected output"
                },
                {
                  "id": "java21-w01-p-64",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "Hello, Java!"
                },
                {
                  "id": "java21-w01-p-65",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Open a terminal in java-week01. A terminal has a current directory, the folder where it looks for files unless you tell it to look elsewhere.\n\nYou can open the editor's terminal or use cd, short for change directory. For example, cd \"Documents/java-week01\" works if that path exists from your current folder. Type dir on Windows or ls on macOS or Linux to check that Main.java is there."
                },
                {
                  "id": "java21-w01-p-66",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "javac Main.java\njava Main"
                },
                {
                  "id": "java21-w01-p-67",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "The first command checks Main.java and creates Main.class. If it prints nothing, look for Main.class to confirm it worked. The second command starts the class named Main. Use just the class name in this command. After editing the source, save it, compile it again, then run it. If you skip the compile step, Java may run the previous version."
                },
                {
                  "id": "java21-w01-figure-68",
                  "contentVersion": "1.0",
                  "type": "figure",
                  "src": "/img/courses/java21/week01-figure-68.png",
                  "alt": "Edit, compile, and run. If the output is wrong, return to editing.",
                  "equivalent": "Edit, compile, and run. If the output is wrong, return to editing.",
                  "caption": "Figure 4. The edit–compile–run cycle. Return to editing when output differs from your intention."
                },
                {
                  "id": "java21-w01-p-70",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Try a modification"
                },
                {
                  "id": "java21-w01-p-71",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Change the greeting to Welcome to my course and save. Predict what java Main will display if you run it before compiling again. Run it, then compile and run once more. Compare the two greetings. Use the simulation to follow which version of the code the launcher sees at each step."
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
                  "instructions": "Compare what Java runs before and after you compile a saved edit.",
                  "goal": "Observe and explain the result.",
                  "accessibilityText": "Use the labeled controls and read the live status.",
                  "actions": [
                    "check",
                    "reset"
                  ],
                  "acceptanceTests": [
                    "Reset restores the initial view."
                  ]
                }
              ],
              "requiredActivityIds": [
                "java21-w01-pipeline-compile"
              ]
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
                  "id": "java21-w01-p-75",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "An IDE helps you edit, compile, and run the same Java code you used in the terminal. It can highlight different parts of the source and often compiles the file for you when you choose Run."
                },
                {
                  "id": "java21-w01-p-76",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "IntelliJ IDEA route"
                },
                {
                  "id": "java21-w01-p-77",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Create a Java project and select JDK 21 as its project SDK. SDK means software development kit. Choose IntelliJ's standard build option if asked. You can use the basic setup without extra libraries or a framework.\n\nCreate Main.java in the source folder and paste the Main example. A package groups related classes. If the IDE added a package line, keep it and run from the IDE, or create a new file without a package for this exercise. Use Run next to main or in the Run menu. Read the output in the Run panel."
                },
                {
                  "id": "java21-w01-p-78",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "VS Code route"
                },
                {
                  "id": "java21-w01-p-79",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Open the java-week01 folder in VS Code. Install the Extension Pack for Java and open Main.java. Wait for the Java tools to load. Select Run above main or use the Run Java command. If VS Code uses another Java version, use its Java runtime configuration command to select JDK 21. Look for Hello, Java! or the greeting you wrote."
                },
                {
                  "id": "java21-w01-p-80",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "What to do when the IDE fails"
                },
                {
                  "id": "java21-w01-p-81",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "No Run action: confirm the file ends in .java, Java support is active and a JDK is selected."
                },
                {
                  "id": "java21-w01-p-82",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "If you see the wrong output, save your changes and check which file or class the IDE is set to run."
                },
                {
                  "id": "java21-w01-p-83",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Class not found: check filename, class name and current folder; use the IDE project run action for packaged classes."
                },
                {
                  "id": "java21-w01-p-84",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "If setup is incomplete, continue with the explanations and simulations. Return to the lab once Java works. Use output from a real run as evidence that your program ran."
                },
                {
                  "id": "java21-w01-p-85",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Checkpoint L02-B"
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
                  "evidence": true
                },
                {
                  "id": "java21-w01-p-87",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Optional note: Java 21 can also launch simple source files with java Main.java. We use the explicit two-command approach first so you can see the compiler and bytecode as separate concepts."
                }
              ],
              "requiredActivityIds": [
                "java21-w01-check-86"
              ]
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
                  "id": "java21-w01-p-91",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "A program needs a place to keep its instructions and a place to start. A class is a named structure that groups code and can also hold data. A method is a named group of instructions for a task. In this program, the class is Main and the starting method is main."
                },
                {
                  "id": "java21-w01-p-92",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "public class Main {\n    public static void main(String[] args) {\n        System.out.println(\"Hello, Java!\");\n    }\n}"
                },
                {
                  "id": "java21-w01-p-93",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Line by line"
                },
                {
                  "id": "java21-w01-p-94",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Read public class Main as “create a class named Main.” public lets other code access it. class is a keyword, a word Java saves for a specific purpose. Name the file Main.java to match the public class, including the capital M."
                },
                {
                  "id": "java21-w01-p-95",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "The line public static void main(String[] args) sets up the starting method. public makes the method accessible. static lets Java start it before creating an object. An object is an instance of a class, which you will study in Week 6. void means the method gives no value back to the code that called it. main is the name Java looks for in this form of program."
                },
                {
                  "id": "java21-w01-p-96",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "String is Java's type for text. String[] is an array of text values. An array holds values in numbered positions, which you will explore in Week 5. args names the values someone can pass when starting the program. This example leaves them unused."
                },
                {
                  "id": "java21-w01-p-97",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "The curly braces { and } show where the class and method start and end. A statement is an instruction, such as the line that displays a message. The semicolon ends that statement. The spaces at the start of a line are called indentation. They help you see which instructions sit inside the method."
                },
                {
                  "id": "java21-w01-figure-98",
                  "contentVersion": "1.0",
                  "type": "figure",
                  "src": "/img/courses/java21/week01-figure-98.png",
                  "alt": "The class contains main, and main contains the print statement.",
                  "equivalent": "The class contains main, and main contains the print statement.",
                  "caption": "Figure 5. Start at the outside. Main holds the main method, and the main method holds the print statement."
                },
                {
                  "id": "java21-w01-p-100",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "System.out.println asks Java to run a method. This is called a method call. System gives access to out, the standard output stream.\n\nThink of it as the usual place where your program sends text. println writes text there and ends the line. The parentheses hold the value you give the method. The quotation marks show which characters belong to the text. You will see the characters inside the quotes on the screen."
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
                  "instructions": "Use the highlighted code to find the class, main method, and print statement.",
                  "goal": "Observe and explain the result.",
                  "accessibilityText": "Use the labeled controls and read the live status.",
                  "actions": [
                    "check",
                    "reset"
                  ],
                  "acceptanceTests": [
                    "Reset restores the initial view."
                  ]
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
                  "evidence": true
                }
              ],
              "requiredActivityIds": [
                "java21-w01-anatomy",
                "java21-w01-check-101"
              ]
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
                  "id": "java21-w01-p-105",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Output is information your program produces. A console program usually sends text to standard output, which you can see in a terminal or IDE. Use print to stay on the same line after writing. Use println when you want to end that line."
                },
                {
                  "id": "java21-w01-p-106",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "public class Messages {\n    public static void main(String[] args) {\n        System.out.print(\"Hello \");\n        System.out.println(\"Java\");\n        System.out.println(\"Ready\");\n    }\n}"
                },
                {
                  "id": "java21-w01-p-107",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Expected output"
                },
                {
                  "id": "java21-w01-p-108",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "Hello Java\nReady"
                },
                {
                  "id": "java21-w01-p-109",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Follow the instructions from top to bottom. First, print writes Hello and one space. Next, println writes Java on the same line and moves to the next line. The final println writes Ready and ends the line. The first space appears because it is inside the quotes. Java adds no space between calls on its own."
                },
                {
                  "id": "java21-w01-p-110",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Trace the output"
                },
                {
                  "id": "java21-w01-p-111",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "System.out.print(\"A\");\nSystem.out.println(\"B\");\nSystem.out.print(\"C\");\nSystem.out.println(\"D\");"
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
                  "instructions": "Predict the output. Step through each call and watch when Java starts a new line.",
                  "goal": "Observe and explain the result.",
                  "accessibilityText": "Use the labeled controls and read the live status.",
                  "actions": [
                    "check",
                    "reset"
                  ],
                  "acceptanceTests": [
                    "Reset restores the initial view."
                  ],
                  "revealedExplanation": "Predict the exact lines before revealing the result. Then advance the output visualizer one instruction at a time. The first two calls create AB on the first line; the remaining two create CD on the second line."
                },
                {
                  "id": "java21-w01-p-113",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Special text characters"
                },
                {
                  "id": "java21-w01-p-114",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "What if your text needs a line break or a quotation mark? Inside quoted text, a backslash can give the next character a special meaning. This is called an escape sequence. Use \\n for a line break, \\\" for a quotation mark, and \\ for one backslash. Java calls text written directly in code a text or string literal."
                },
                {
                  "id": "java21-w01-p-115",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "public class QuoteDemo {\n    public static void main(String[] args) {\n        System.out.println(\"First\\nSecond\");\n        System.out.println(\"She said \\\"Hello\\\".\");\n    }\n}"
                },
                {
                  "id": "java21-w01-p-116",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Expected output"
                },
                {
                  "id": "java21-w01-p-117",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "First\nSecond\nShe said \"Hello\"."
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
                  "evidence": true
                }
              ],
              "requiredActivityIds": [
                "java21-w01-output",
                "java21-w01-check-118"
              ]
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
                  "id": "java21-w01-p-122",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Someone reading your program may want to know why you made a choice. Write a comment to explain that reason. Java skips comments when running your instructions. Use them for details that the code alone does not explain."
                },
                {
                  "id": "java21-w01-p-123",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "public class Readable {\n    public static void main(String[] args) {\n        // A short welcome message.\n        /* This example demonstrates\n           a comment spanning two lines. */\n        System.out.println(\"Welcome!\");\n    }\n}"
                },
                {
                  "id": "java21-w01-p-124",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Expected output"
                },
                {
                  "id": "java21-w01-p-125",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "Welcome!"
                },
                {
                  "id": "java21-w01-p-126",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Use // for a comment that ends with the line. Use /* to start a comment that can cover several lines, and */ to end it. A Javadoc comment starts with /** and ends with */. The javadoc tool can turn these comments into reference pages that explain how code works or how to use it."
                },
                {
                  "id": "java21-w01-p-127",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "/** Displays a welcome message. */\npublic class Welcome {\n    /** Starts the application. */\n    public static void main(String[] args) {\n        System.out.println(\"Welcome!\");\n    }\n}"
                },
                {
                  "id": "java21-w01-p-128",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Naming and formatting"
                },
                {
                  "id": "java21-w01-p-129",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "An identifier is the name you give a part of a program, such as a class or method. Choose names that show their purpose. For classes, start each word with a capital letter, as in BusinessCard. This style is called PascalCase. For methods, start with a lowercase letter and capitalize later words, as in printCard.\n\nThis is lowerCamelCase. Java treats Main and main as different names. This is called case sensitivity. Put one statement on each line, use four spaces for each level inside braces, and place braces consistently. Java uses the braces to mark blocks. The spacing helps people see those blocks."
                },
                {
                  "id": "java21-w01-p-130",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Do not use spaces in class names, do not begin a simple name with a digit, and do not use reserved language words such as class as names. A name like MyFirstProgram is valid and descriptive. Rename its file to MyFirstProgram.java too."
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
                  "evidence": true
                }
              ],
              "requiredActivityIds": [
                "java21-w01-check-131"
              ]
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
                  "id": "java21-w01-p-135",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Suppose you ask a program to display a message and it gives the wrong result or stops. Working out what went wrong and fixing it is called debugging. Start by asking when you first saw the problem."
                },
                {
                  "id": "java21-w01-p-136",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "1. Compilation errors"
                },
                {
                  "id": "java21-w01-p-137",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "public class Broken {\n    public static void main(String[] args) {\n        System.out.println(\"Hello\")\n    }\n}"
                },
                {
                  "id": "java21-w01-p-138",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "The print statement needs a semicolon. javac rejects the file and may display Broken.java:3: error: ';' expected. A compiler message often shows the file, line number, and a caret (^) pointing to where it noticed the problem.\n\nCheck that line and the one above it. Add the semicolon and compile again. Wait for a successful build before running, so you do not test an older .class file."
                },
                {
                  "id": "java21-w01-p-139",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "2. Runtime errors"
                },
                {
                  "id": "java21-w01-p-140",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Runtime is the time when your program is running. Some problems only appear at runtime. Java uses an exception to signal a problem during a run. In the next example, the program tries to turn letters into a whole number. Watch where it stops. Week 2 teaches the conversion method in detail."
                },
                {
                  "id": "java21-w01-p-141",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "public class RuntimeDemo {\n    public static void main(String[] args) {\n        System.out.println(\"Starting\");\n        System.out.println(Integer.parseInt(\"abc\"));\n        System.out.println(\"Finished\");\n    }\n}"
                },
                {
                  "id": "java21-w01-p-142",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "The first instruction prints Starting. The conversion then fails with a NumberFormatException, so the program never reaches the line that prints Finished. Replace abc with 12 to give the conversion valid input. The error report may show a stack trace, a list of method calls leading to the exception. Look for the line in your file."
                }
              ],
              "requiredActivityIds": []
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
                  "id": "java21-w01-p-146",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "3. Logic errors"
                },
                {
                  "id": "java21-w01-p-147",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "A program can run from start to finish and still give the wrong result. This is a logic error. The compiler can check Java's rules, but it cannot know which message you wanted first. This program displays Close before Open, although the notice needs the opposite order."
                },
                {
                  "id": "java21-w01-p-148",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "public class Notice {\n    public static void main(String[] args) {\n        System.out.println(\"Close\");\n        System.out.println(\"Open\");\n    }\n}"
                },
                {
                  "id": "java21-w01-p-149",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Expected output"
                },
                {
                  "id": "java21-w01-p-150",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "Close\nOpen"
                },
                {
                  "id": "java21-w01-p-151",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Compare actual output with expected output. Change the order of the two statements, save, compile and run again. A successful compile is not proof that a program is correct."
                },
                {
                  "id": "java21-w01-figure-152",
                  "contentVersion": "1.0",
                  "type": "figure",
                  "src": "/img/courses/java21/week01-figure-152.png",
                  "alt": "Read the error, reproduce it, change one thing, and retest.",
                  "equivalent": "Read the error, reproduce it, change one thing, and retest.",
                  "caption": "Figure 6. Debugging is a repeatable process. Change one suspected cause at a time and retest."
                },
                {
                  "id": "java21-w01-p-154",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "A practical debugging routine"
                },
                {
                  "id": "java21-w01-p-155",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Read the first error message that points to the problem. If the compiler stopped, check the line it names and the one just above it."
                },
                {
                  "id": "java21-w01-p-156",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Say what you expected to happen. Then find the smallest example that still shows the problem."
                },
                {
                  "id": "java21-w01-p-157",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Change one thing, save and compile. If successful, run again and compare output."
                },
                {
                  "id": "java21-w01-p-158",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Record what fixed the problem, so you recognize it next time."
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
                  "instructions": "Look at what happened. Decide whether the problem appeared while compiling, while running, or in the result.",
                  "goal": "Observe and explain the result.",
                  "accessibilityText": "Use the labeled controls and read the live status.",
                  "actions": [
                    "check",
                    "reset"
                  ],
                  "acceptanceTests": [
                    "Reset restores the initial view."
                  ]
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
                  "evidence": true
                }
              ],
              "requiredActivityIds": [
                "java21-w01-error-classifier",
                "java21-w01-check-159"
              ]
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
                  "id": "java21-w01-p-163",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "You will build three programs that display text in a console. Work in java-week01. For each task, save a .java file with the name of its public class. Compile it with javac FileName.java. Run it with java FileName and compare what you see with the target output. Use made-up details in any file you share."
                },
                {
                  "id": "java21-w01-p-164",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Task 1 · BusinessCard (40 min)"
                },
                {
                  "id": "java21-w01-p-165",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Create BusinessCard.java. Use the class and main structure from Main.java. Print a fictional name, a role and an organization on separate lines. Add a comment describing the program. Use three println calls."
                },
                {
                  "id": "java21-w01-p-166",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "Alex Example\nJava Learner\nExample Studio"
                },
                {
                  "id": "java21-w01-p-167",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Modify the role and rerun. Verify that only the intended line changes. Record the before and after output."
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
                  "evidence": true
                },
                {
                  "id": "java21-w01-p-168",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Task 2 · TextShape (40 min)"
                },
                {
                  "id": "java21-w01-p-169",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Create TextShape.java. Use one println call per line to display the shape below. Match the spaces and stars. You can write each line separately, so this task needs no loop."
                },
                {
                  "id": "java21-w01-p-170",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "  *\n ***\n*****\n ***\n  *"
                },
                {
                  "id": "java21-w01-p-171",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Experiment by adding one space to the first line. Describe how the visual alignment changes, then restore the original."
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
                  "evidence": true
                },
                {
                  "id": "java21-w01-p-172",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Task 3 · Poem (40 min)"
                },
                {
                  "id": "java21-w01-p-173",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Create Poem.java. Write four original lines of your own, or use the following original example. Use at least one print and one println call, and a comment. The final output must have four lines. Compile, run and check your output."
                },
                {
                  "id": "java21-w01-p-174",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "A quiet screen begins to glow,\nOne careful line can help us grow.\nWe test, revise, and learn anew,\nUntil the code does what we do."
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
                  "evidence": true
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
                  "evidence": true
                }
              ],
              "requiredActivityIds": [
                "java21-w01-lab-167",
                "java21-w01-lab-171",
                "java21-w01-lab-174"
              ]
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
                  "evidence": true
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
                  "evidence": true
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
                  "evidence": true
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
                  "evidence": true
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
                  "evidence": true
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
                  "evidence": true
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
                  "evidence": true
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
                  "evidence": true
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
                  "evidence": true
                },
                {
                  "id": "java21-w01-p-197",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Try each problem on your own. If you get stuck, revisit the matching lesson and try again. For questions with several valid answers, use the marking criteria to check what your response needs to show."
                }
              ],
              "requiredActivityIds": [
                "java21-w01-practice-182",
                "java21-w01-practice-184",
                "java21-w01-practice-186"
              ]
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
                  "id": "java21-w01-p-201",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Choose one answer for each question. Each correct answer earns one point. Score at least 8 out of 10 to meet the mastery requirement. After submitting the full quiz, read the feedback and try again if needed. This quiz also counts toward the formal course assessment as described in the syllabus."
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
                      "prompt": "01. What is Java source code?",
                      "points": 1,
                      "options": [
                        {
                          "id": "a",
                          "text": "Human-readable Java instructions"
                        },
                        {
                          "id": "b",
                          "text": "A compiled .class file"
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
                      "prompt": "02. Which command compiles Main.java?",
                      "points": 1,
                      "options": [
                        {
                          "id": "a",
                          "text": "java Main"
                        },
                        {
                          "id": "b",
                          "text": "javac Main.java"
                        },
                        {
                          "id": "c",
                          "text": "java -version"
                        }
                      ]
                    },
                    {
                      "id": "q03",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "03. What executes Java bytecode?",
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
                      "prompt": "04. Which installation contains the compiler and runtime?",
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
                      "prompt": "05. Which filename matches public class Hello?",
                      "points": 1,
                      "options": [
                        {
                          "id": "a",
                          "text": "hello.java"
                        },
                        {
                          "id": "b",
                          "text": "Hello.java"
                        },
                        {
                          "id": "c",
                          "text": "Hello.class"
                        }
                      ]
                    },
                    {
                      "id": "q06",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "06. Which method does Java start with in the programs you wrote this week?",
                      "points": 1,
                      "options": [
                        {
                          "id": "a",
                          "text": "start"
                        },
                        {
                          "id": "b",
                          "text": "Main"
                        },
                        {
                          "id": "c",
                          "text": "main"
                        }
                      ]
                    },
                    {
                      "id": "q07",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "07. What is displayed by print(\"A\"); println(\"B\");?",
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
                      ]
                    },
                    {
                      "id": "q08",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "08. Which begins a single-line comment?",
                      "points": 1,
                      "options": [
                        {
                          "id": "a",
                          "text": "/*"
                        },
                        {
                          "id": "b",
                          "text": "//"
                        },
                        {
                          "id": "c",
                          "text": ";"
                        }
                      ]
                    },
                    {
                      "id": "q09",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "09. A missing semicolon usually causes which error?",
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
                      "prompt": "10. A program runs and prints the lines in the wrong order. What kind of error is this?",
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
                  ]
                }
              ],
              "requiredActivityIds": [
                "java21-w01-weekly-quiz"
              ]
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
                  "id": "java21-w01-p-215",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Imagine changing a program and wanting to see what it looked like yesterday. Git saves records of changes to your files. This is called version control. A repository is a project folder tracked by Git.\n\nA commit records a set of changes with a message. GitHub stores Git repositories online. Sending your commits from your computer to that online copy is called pushing. Week 13 covers more Git workflows."
                },
                {
                  "id": "java21-w01-p-216",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Prepare the project"
                },
                {
                  "id": "java21-w01-p-217",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Install Git from https://git-scm.com/downloads. Verify with git --version. Create a GitHub account only if eligible under its terms and your local rules; use a private repository by default, and do not publish personal details or credentials. If account creation is unavailable, submit a local repository and obtain an approved equivalent from your course mentor."
                },
                {
                  "id": "java21-w01-p-218",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Keep the three lab source files in java-week01. Make a text file called README.md to tell someone how to use your project. Include its title, the Java 21 requirement, the commands to compile and run it, and sample output. In another file called .gitignore, write *.class on its own line so Git leaves out compiled files. Open a terminal in java-week01."
                },
                {
                  "id": "java21-w01-p-219",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "git init -b main\ngit status\ngit add BusinessCard.java TextShape.java Poem.java README.md .gitignore\ngit diff --cached\ngit commit -m \"Complete week 1 Java lab\""
                },
                {
                  "id": "java21-w01-p-220",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Use git status to see which files changed. git add selects changes for your next commit. git diff --cached shows those selected changes before you save the commit. If Git asks who you are, set a display name with git config user.name and use the no-reply email from GitHub with git config user.email. Keep secrets out of the project. On GitHub, create an empty private repository named java-week01.\n\nLeave out the optional README because you already made one. Copy the HTTPS address and use it in place of the placeholder below. Sign in through Git's browser or credential prompt. Keep passwords out of source files."
                },
                {
                  "id": "java21-w01-p-221",
                  "contentVersion": "1.0",
                  "type": "code",
                  "text": "git remote add origin YOUR_REPOSITORY_URL\ngit push -u origin main\ngit status"
                },
                {
                  "id": "java21-w01-p-222",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Refresh the repository page and check that it shows the Java files and README. Submit a private-access link through the platform, or submit an approved local archive with proof of your commit.\n\nMarks out of 20 are split as follows. Working files earn 8, readable code and a comment earn 4, the README earns 4, and proof of the commit and push or approved equivalent earns 4. Approved local evidence can earn the same marks."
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
                  "evidence": true
                }
              ],
              "requiredActivityIds": [
                "java21-w01-assignment-evidence"
              ]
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
                  "id": "java21-w01-p-226",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "You can now write instructions and turn them into a working Java program. The compiler changes source code into bytecode, and the JVM runs the bytecode. The JDK has tools to build and run programs.\n\nA class holds main, and main holds instructions such as print and println. Use comments to show why you wrote something. If something goes wrong, check whether the compiler stopped, the program failed while running, or the program ran and gave the wrong result."
                },
                {
                  "id": "java21-w01-p-227",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Teach it back"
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
                  "evidence": true
                },
                {
                  "id": "java21-w01-p-229",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Glossary"
                },
                {
                  "id": "java21-w01-p-230",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Program — instructions for a task.\\nSyntax — rules for writing code.\\nCompiler — a tool that checks and translates source code.\\nBytecode — translated instructions the JVM can run.\\nJVM — the Java Virtual Machine that runs bytecode.\\nJRE — the JVM and supporting code and resources needed to run a program.\\nJDK — the kit with a runtime and tools to build Java programs.\\nIDE — an app for editing, running, and debugging code.\\nClass — a named structure for code and data.\\nMethod — a named group of instructions for a task.\\nStatement — an instruction in a program.\\nOutput — information a program produces.\\nException — Java's signal that something went wrong during a run.\\nDebugging — finding, understanding, and fixing a program problem.\\nRepository — a project folder tracked by Git.\\nCommit — a saved record of changes."
                },
                {
                  "id": "java21-w01-p-231",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Reference material"
                },
                {
                  "id": "java21-w01-p-232",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Course scope: Free Tech & Design Courses: Catalog and Syllabi, pp. 7–9; foundation specifications 01–03."
                },
                {
                  "id": "java21-w01-p-233",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Java first steps: https://dev.java/learn/first-steps/"
                },
                {
                  "id": "java21-w01-p-234",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Java 21 API: https://docs.oracle.com/en/java/javase/21/docs/api/"
                },
                {
                  "id": "java21-w01-p-235",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Java installation: https://adoptium.net/installation"
                },
                {
                  "id": "java21-w01-p-236",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Java IDEs: https://dev.java/learn/first-steps/using-ides/"
                },
                {
                  "id": "java21-w01-p-237",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "GitHub import/push guide: https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github"
                },
                {
                  "id": "java21-w01-p-238",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Next week: variables, data types and operators. You will learn how programs remember values and perform calculations."
                }
              ],
              "requiredActivityIds": [],
              "countsTowardMastery": false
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
