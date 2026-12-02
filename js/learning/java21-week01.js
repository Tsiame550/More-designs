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
                  "text": "Student lessons and developer handoff  •  Java 21 LTS  •  content version 1.0"
                },
                {
                  "id": "java21-w01-p-3",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Welcome to programming. This week you will turn ordinary instructions into a working Java program, learn how the computer runs it, and develop the habit of investigating mistakes rather than guessing. No previous coding experience is required."
                },
                {
                  "id": "java21-w01-p-4",
                  "contentVersion": "1.0",
                  "type": "heading",
                  "text": "Learning route"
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
                  "text": "Guided lab — 120 min; independent practice — 120 min; quiz — 30 min; assignment — 90 min. Total: 9 hours."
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
                  "text": "You should be able to create a folder, save a text file and open an application. Use a Windows, macOS or Linux computer; 8 GB RAM is recommended in the syllabus. Internet access is needed for downloads and the assignment. A browser-only learner can complete the conceptual activities first, then arrange access to a Java 21 environment for the lab."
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
                  "text": "Explain the structure of a class and main method; print text and use comments."
                },
                {
                  "id": "java21-w01-p-16",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Distinguish compilation, runtime and logic errors and repair simple examples."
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
                  "text": "Imagine a receptionist who must display a welcome message every morning. You could ask someone to type the message every day, or you could give a computer instructions that it can repeat. A computer does not infer what you intended; it follows the instructions represented by the program."
                },
                {
                  "id": "java21-w01-p-23",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Programming is the activity of designing and expressing instructions that a computer can carry out. A program is a collection of instructions that performs a task. A programming language is a defined way of expressing those instructions. Java is one such language. It has rules about how instructions are written; these rules are called syntax."
                },
                {
                  "id": "java21-w01-p-24",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Before writing Java, try describing the task in everyday language: display Welcome; display Java learner; stop. The order matters. If the second instruction comes first, the messages appear in the opposite order. This idea of carrying out instructions in order is called sequential execution. Later, you will learn how programs choose and repeat instructions."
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
                  "text": "Suppose the program is told to display Ready, then display Start. Which word appears first? Write your prediction, then use the sequence demonstration. Reverse the two instructions and predict again."
                },
                {
                  "id": "java21-w01-sequence",
                  "contentVersion": "1.0",
                  "type": "interaction",
                  "title": "Sequence explorer",
                  "componentType": "sequence",
                  "instructions": "Predict the first line, then step through both orders.",
                  "goal": "Predict the first line, then step through both orders.",
                  "accessibilityText": "Read each state and its explanation as text. Use Tab and Enter to operate the controls.",
                  "acceptanceTests": [
                    "Reset restores the initial state."
                  ],
                  "actions": [
                    "predict",
                    "step",
                    "reverse",
                    "reset"
                  ],
                  "initialState": 0,
                  "completionCondition": "review",
                  "items": [
                    "Welcome",
                    "Java learner"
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
                  "text": "Java is used for many kinds of software, including backend systems (the software that processes requests and data behind an application). This course begins with small text programs before progressing to larger applications. Java 21 is a long-term support release: a version that vendors maintain for an extended period. We will use it throughout so examples behave consistently."
                },
                {
                  "id": "java21-w01-check-31",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "Checkpoint",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Checkpoint L01-A: Explain the difference between a program and a programming language. Give an example of a task with two ordered instructions.",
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
                  "text": "A file is a named collection of information saved on a device. Java source code is the human-readable text containing Java instructions, usually stored in a file ending in .java. A computer processor executes machine instructions, not ordinary Java text directly. Java therefore uses a translation step."
                },
                {
                  "id": "java21-w01-p-36",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "A compiler is a tool that checks and translates source code. Java’s compiler, javac, normally produces bytecode: instructions in a standard format stored in .class files. Bytecode is designed for a Java Virtual Machine (JVM), the software environment that executes Java bytecode. A JVM can interpret instructions or translate frequently used parts into native machine instructions while a program runs."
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
                  "id": "java21-w01-p-39",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "The Java Runtime Environment (JRE) is the runtime needed to execute Java programs: a JVM plus supporting libraries and resources. A library is reusable code that provides existing capabilities, such as displaying text. Modern Java distributions often supply a runtime as part of a JDK rather than a separately installed JRE. The Java Development Kit (JDK) includes the runtime and development tools such as javac."
                },
                {
                  "id": "java21-w01-figure-40",
                  "contentVersion": "1.0",
                  "type": "figure",
                  "src": "/img/courses/java21/week01-figure-40.png",
                  "alt": "The JDK includes the runtime, and the runtime includes the JVM.",
                  "equivalent": "The JDK includes the runtime, and the runtime includes the JVM.",
                  "caption": "Figure 3. Read from left to right as inclusion: the JDK includes a runtime, and the runtime includes a JVM. These are not three separate mandatory downloads."
                },
                {
                  "id": "java21-w01-p-42",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Write once, run anywhere means compatible bytecode can run on different operating systems with a suitable Java runtime. An operating system is software such as Windows or Linux that manages the computer. Compatibility still depends on the Java version, libraries and platform-specific features."
                },
                {
                  "id": "java21-w01-pipeline-overview",
                  "contentVersion": "1.0",
                  "type": "interaction",
                  "title": "Compilation pipeline",
                  "componentType": "pipeline",
                  "instructions": "Compile and run the source. Edit the message and compare stale output with recompiled output.",
                  "goal": "Compile and run the source. Edit the message and compare stale output with recompiled output.",
                  "accessibilityText": "Read each state and its explanation as text. Use Tab and Enter to operate the controls.",
                  "acceptanceTests": [
                    "Reset restores the initial state."
                  ],
                  "actions": [
                    "compile",
                    "run",
                    "edit",
                    "reset"
                  ],
                  "initialState": 0,
                  "completionCondition": "review",
                  "messages": [
                    "Hello, Java!",
                    "Welcome to my course"
                  ],
                  "code": "public class Main {\n    public static void main(String[] args) {\n        System.out.println(\"Hello, Java!\");\n    }\n}"
                },
                {
                  "id": "java21-w01-check-43",
                  "contentVersion": "1.0",
                  "type": "practice",
                  "title": "Checkpoint",
                  "componentType": "rubric",
                  "grading": "formative",
                  "objectiveId": "objective",
                  "prompt": "Checkpoint L01-B: Which tool creates Main.class? Which component executes it? Why install a JDK rather than only a runtime?",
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
                  "text": "A code editor is an application for writing source code. An integrated development environment (IDE) combines editing, running and debugging tools in one application. We recommend IntelliJ IDEA with its free Java functionality, or VS Code with the Java Extension Pack. Install a JDK separately so both the terminal and the editor can use the same version."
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
                  "text": "Windows: use the appropriate MSI installer; enable PATH and JAVA_HOME options if offered. macOS: install the matching PKG package. Linux: follow the Adoptium installation guide for your distribution; use a package or archive explicitly for Java 21."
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
                  "text": "A terminal is a text interface where you type commands to ask the operating system to do tasks. A command is a written instruction to a tool. Open PowerShell on Windows or Terminal on macOS/Linux. Type these commands separately and press Enter after each:"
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
                  "text": "Expected: both commands report version 21, usually with additional patch numbers, for example javac 21.0.12.1. Exact patch numbers vary. java is the program launcher; javac is the compiler. If java works but javac does not, you may have the wrong installation or command search path."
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
                  "text": "PATH is a list of folders the operating system searches for commands. If a command is not recognized, reopen the terminal after installing, verify the JDK installation, and consult the vendor’s PATH setup instructions. Use where.exe java and where.exe javac on Windows, or command -v java and command -v javac on macOS/Linux to locate the commands. If versions disagree, select the Java 21 installation in your IDE and adjust PATH according to the installation guide. Do not delete other JDKs blindly."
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
                  "text": "Create a folder named java-week01 using your file manager. Open it in the editor. Create a plain text file named Main.java (not Main.java.txt). A filename extension is the suffix after the final dot, such as .java. Save the following exactly. Do not worry about every word yet; Lesson 3 explains each part."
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
                  "text": "Open a terminal in java-week01. The current directory is the folder in which commands operate unless you specify another path. You can use the editor’s integrated terminal or navigate using cd (change directory), for example cd \"Documents/java-week01\" if that folder exists relative to your current directory. Use dir on Windows or ls on macOS/Linux to check that Main.java is visible."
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
                  "text": "The first command checks and translates Main.java. No output normally means success. Find the resulting Main.class using the file manager or directory listing. The second command launches the class named Main from the current directory; do not add .class to that command. The launcher locates the class and starts the program. If you edit the source, save, compile again, and then run again. Otherwise the previous bytecode may still run."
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
                  "id": "java21-w01-pipeline-compile",
                  "contentVersion": "1.0",
                  "type": "interaction",
                  "title": "Compilation pipeline",
                  "componentType": "pipeline",
                  "instructions": "Compile and run the source. Edit the message and compare stale output with recompiled output.",
                  "goal": "Compile and run the source. Edit the message and compare stale output with recompiled output.",
                  "accessibilityText": "Read each state and its explanation as text. Use Tab and Enter to operate the controls.",
                  "acceptanceTests": [
                    "Reset restores the initial state."
                  ],
                  "actions": [
                    "compile",
                    "run",
                    "edit",
                    "reset"
                  ],
                  "initialState": 0,
                  "completionCondition": "review",
                  "messages": [
                    "Hello, Java!",
                    "Welcome to my course"
                  ],
                  "code": "public class Main {\n    public static void main(String[] args) {\n        System.out.println(\"Hello, Java!\");\n    }\n}"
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
                  "text": "Replace Hello, Java! with Welcome to my course. Save the file. Predict what happens if you run before recompiling, then compile and run. Compare the two outputs. This is why successful compilation is part of the edit cycle."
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
                  "text": "An IDE does not change the Java language; it makes the edit–compile–run cycle convenient. The editor displays your source, highlights language rules and often compiles automatically before running."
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
                  "text": "Create a new Java project, select JDK 21 as the project SDK (software development kit, here the JDK), and choose the simple IntelliJ build option if asked. Avoid adding a framework or extra libraries. Create Main.java under the source folder using the editor. If the editor generated a package line, use a new default-package file for this first exercise or leave the generated package unchanged and run from the IDE. Paste the Main example. Use the Run control beside the main method or the Run menu. Look at the Run output panel."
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
                  "text": "Open java-week01 as a folder, install the Extension Pack for Java, and open Main.java. Wait for Java support to initialize. Use the Run link above main or the Run Java command. If it selects another version, use the Java runtime configuration command to select JDK 21. Confirm that Hello, Java! appears (or your modified message)."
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
                  "text": "Wrong output: save the correct file and verify the selected run target."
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
                  "text": "Setup incomplete: continue the conceptual screens and retry the local lab after fixing the environment. Do not mark execution as verified when it was only simulated."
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
                  "text": "A class is a named declaration that groups code and, later, data. For now it is the named outer structure of our program. A method is a named group of instructions that performs a task. The main method is the starting point for the conventional Java application form we use here."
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
                  "text": "public class Main: declares a class named Main. public means it is accessible from other code; class is a reserved Java word; Main is our chosen name. The public class name and filename must agree exactly, including capital letters."
                },
                {
                  "id": "java21-w01-p-95",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "public static void main(String[] args): declares the starting method. public makes it accessible; static allows it to run without first creating an object (an instance of a class, studied in Week 6); void means it returns no value to its caller. main is the conventional entry name."
                },
                {
                  "id": "java21-w01-p-96",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "String means text; String[] means a collection of text values called an array, studied in Week 5. args is the name for the input values supplied when launching a program. You do not need to use these values yet."
                },
                {
                  "id": "java21-w01-p-97",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "Curly braces { and } mark the boundaries of the class and method. A statement is an instruction such as the printing line. A semicolon ; terminates that statement. Indentation (spaces at the start of a line) helps humans see the nesting."
                },
                {
                  "id": "java21-w01-figure-98",
                  "contentVersion": "1.0",
                  "type": "figure",
                  "src": "/img/courses/java21/week01-figure-98.png",
                  "alt": "The class contains main, and main contains the print statement.",
                  "equivalent": "The class contains main, and main contains the print statement.",
                  "caption": "Figure 5. Conceptual nesting: the class contains the method, and the method contains the statement."
                },
                {
                  "id": "java21-w01-p-100",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "System.out.println is a call (a request to run a method). System provides access to standard output; out is the output stream, a destination for text; println writes the text and ends the line. The parentheses contain the information passed to the method. The double quotes mark the boundaries of the text; they are not printed."
                },
                {
                  "id": "java21-w01-anatomy",
                  "contentVersion": "1.0",
                  "type": "interaction",
                  "title": "Code anatomy",
                  "componentType": "array",
                  "instructions": "Select part of the program to see what it does.",
                  "goal": "Select part of the program to see what it does.",
                  "accessibilityText": "Read each state and its explanation as text. Use Tab and Enter to operate the controls.",
                  "acceptanceTests": [
                    "Reset restores the initial state."
                  ],
                  "actions": [
                    "select",
                    "reset"
                  ],
                  "initialState": 0,
                  "completionCondition": "review",
                  "code": "public class Main {\n    public static void main(String[] args) {\n        System.out.println(\"Hello, Java!\");\n    }\n}",
                  "indices": [
                    "Overview",
                    "Class",
                    "main method",
                    "Print statement",
                    "Braces",
                    "Semicolon"
                  ],
                  "states": [
                    {
                      "feedback": "Select a part of the source."
                    },
                    {
                      "line": 1,
                      "feedback": "public class Main: declares a class named Main. public means it is accessible from other code; class is a reserved Java word; Main is our chosen name. The public class name and filename must agree exactly, including capital letters."
                    },
                    {
                      "line": 2,
                      "feedback": "public static void main(String[] args): declares the starting method. public makes it accessible; static allows it to run without first creating an object (an instance of a class, studied in Week 6); void means it returns no value to its caller. main is the conventional entry name."
                    },
                    {
                      "line": 3,
                      "feedback": "System.out.println is a call (a request to run a method). System provides access to standard output; out is the output stream, a destination for text; println writes the text and ends the line. The parentheses contain the information passed to the method. The double quotes mark the boundaries of the text; they are not printed."
                    },
                    {
                      "line": 4,
                      "feedback": "Curly braces { and } mark the boundaries of the class and method. A statement is an instruction such as the printing line. A semicolon ; terminates that statement. Indentation (spaces at the start of a line) helps humans see the nesting."
                    },
                    {
                      "line": 3,
                      "feedback": "Curly braces { and } mark the boundaries of the class and method. A statement is an instruction such as the printing line. A semicolon ; terminates that statement. Indentation (spaces at the start of a line) helps humans see the nesting."
                    }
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
                  "text": "Output is information a program produces. Standard output is the usual text destination of a console program, typically shown in a terminal or an IDE output panel. Java provides print and println to write there. The difference is whether the method ends the current line."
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
                  "text": "First print writes Hello followed by a space, leaving the current line open. The next println writes Java on that same line and then moves to the next line. The final println writes Ready and ends the line. A space within quotation marks is part of the text. Java does not insert a space between consecutive print calls automatically."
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
                  "componentType": "walkthrough",
                  "instructions": "Predict the exact output before stepping.",
                  "goal": "Predict the exact output before stepping.",
                  "accessibilityText": "Read each state and its explanation as text. Use Tab and Enter to operate the controls.",
                  "acceptanceTests": [
                    "Reset restores the initial state."
                  ],
                  "actions": [
                    "previous",
                    "next",
                    "reset"
                  ],
                  "initialState": 0,
                  "completionCondition": "prediction",
                  "code": "System.out.print(\"A\");\nSystem.out.println(\"B\");\nSystem.out.print(\"C\");\nSystem.out.println(\"D\");",
                  "prediction": {
                    "answer": "AB\nCD",
                    "feedback": "print leaves the current line open; println ends it.",
                    "review": "Predict the exact lines before revealing the result. Then advance the output visualizer one instruction at a time. The first two calls create AB on the first line; the remaining two create CD on the second line."
                  },
                  "states": [
                    {
                      "feedback": "No output yet.",
                      "output": ""
                    },
                    {
                      "feedback": "Cursor after A.",
                      "output": "A",
                      "line": 1
                    },
                    {
                      "feedback": "Cursor at the start of line two.",
                      "output": "AB\n",
                      "line": 2
                    },
                    {
                      "feedback": "Cursor after C.",
                      "output": "AB\nC",
                      "line": 3
                    },
                    {
                      "feedback": "Cursor at the start of line three.",
                      "output": "AB\nCD\n",
                      "line": 4
                    }
                  ]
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
                  "text": "An escape sequence is a backslash followed by a character that represents something special inside a text literal (text written directly in code). The sequence \\n represents a line break; \\\" represents a quotation mark; \\\\ represents a literal backslash."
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
                  "text": "Code is read by people as well as computers. A comment is explanatory text in a source file that is not executed as a program instruction. Use comments to explain purpose or a non-obvious choice, not to repeat every line."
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
                  "text": "A single-line comment starts with // and continues to the end of the line. A multi-line comment starts with /* and ends with */. A documentation comment, often called a Javadoc comment, starts with /** and ends with */. The javadoc tool can use these comments to generate documentation, which is explanatory reference material for code."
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
                  "text": "An identifier is a name chosen for a code element such as a class or method. Use descriptive names. Class names normally use PascalCase (capitalize each word, e.g. BusinessCard). Method names normally use lowerCamelCase (start lowercase, capitalize later words, e.g. printCard). Java is case-sensitive: Main and main are different names. Use four spaces per indentation level, consistent brace placement and one statement per line. These conventions help readers; indentation itself is not how Java defines blocks."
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
                  "text": "An error is a problem that prevents a program from behaving as intended. Debugging is the process of locating, understanding and correcting a problem. We distinguish errors by when they become visible."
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
                  "text": "The missing semicolon violates Java syntax. javac rejects the source and may report Broken.java:3: error: ';' expected. A compiler message often includes a filename, line number, description and a caret marking where the problem was detected. The location is a clue, not always the exact cause. Add the semicolon and compile again. Do not run an old .class file after compilation fails."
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
                  "text": "Runtime means the period when the program is executing. Some problems arise only then. An exception is a signal that something went wrong during execution. Here the program starts, but trying to turn non-numeric text into a whole number fails. The conversion method is introduced fully in Week 2; for now, observe the failure."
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
                  "text": "The program prints Starting, then reports a NumberFormatException. Finished is not reached. Changing abc to 12 gives the conversion valid input. An error report may include a stack trace: a list of method calls leading to the exception. Look for the line in your own source file."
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
                  "text": "A logic error occurs when a program runs but produces the wrong result for the intended task. The compiler cannot know every goal you have in mind. Suppose a notice should display Open then Close. This program compiles and runs, but the order is wrong."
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
                  "text": "Read the first relevant error message carefully. If compilation failed, inspect the named line and the line immediately before it."
                },
                {
                  "id": "java21-w01-p-156",
                  "contentVersion": "1.0",
                  "type": "prose",
                  "text": "State the expected result in plain language; reproduce the problem with a small example."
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
                  "type": "checkpoint",
                  "title": "Error classifier",
                  "feedbackPerQuestion": true,
                  "grading": "formative",
                  "questions": [
                    {
                      "id": "category-compilation",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "A print statement is missing its semicolon.",
                      "points": 1,
                      "options": [
                        {
                          "id": "compilation",
                          "text": "Compilation",
                          "feedback": "The compiler rejects a missing delimiter before launch. Add the semicolon."
                        },
                        {
                          "id": "runtime",
                          "text": "Runtime",
                          "feedback": "Review when the issue becomes visible, then try again."
                        },
                        {
                          "id": "logic",
                          "text": "Logic",
                          "feedback": "Review when the issue becomes visible, then try again."
                        }
                      ],
                      "correctOptionId": "compilation"
                    },
                    {
                      "id": "category-runtime",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "Integer.parseInt(\"abc\") fails.",
                      "points": 1,
                      "options": [
                        {
                          "id": "compilation",
                          "text": "Compilation",
                          "feedback": "Review when the issue becomes visible, then try again."
                        },
                        {
                          "id": "runtime",
                          "text": "Runtime",
                          "feedback": "The conversion fails during execution. Try valid input such as \"12\"."
                        },
                        {
                          "id": "logic",
                          "text": "Logic",
                          "feedback": "Review when the issue becomes visible, then try again."
                        }
                      ],
                      "correctOptionId": "runtime"
                    },
                    {
                      "id": "category-logic",
                      "objectiveId": "objective",
                      "type": "single-choice",
                      "prompt": "A notice prints Close before Open.",
                      "points": 1,
                      "options": [
                        {
                          "id": "compilation",
                          "text": "Compilation",
                          "feedback": "Review when the issue becomes visible, then try again."
                        },
                        {
                          "id": "runtime",
                          "text": "Runtime",
                          "feedback": "Review when the issue becomes visible, then try again."
                        },
                        {
                          "id": "logic",
                          "text": "Logic",
                          "feedback": "The program runs but violates the intended order. Swap the statements."
                        }
                      ],
                      "correctOptionId": "logic"
                    }
                  ],
                  "threshold": 1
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
                  "text": "Goal: demonstrate that you can create, compile, run and modify independent Java files. Work in java-week01. For each task, create a file with the stated class name, save it, compile it using javac FileName.java, run it using java FileName, and compare the output. Do not copy personal details into public files."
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
                  "text": "Create TextShape.java. Display the following shape exactly. Use one println per line. No loops are needed yet. Pay attention to spaces and asterisks."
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
                  "prompt": "Define program, source code and bytecode in your own words.",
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
                  "prompt": "Arrange source file, JVM, compiler, bytecode into execution order.",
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
                  "text": "Work independently. If stuck, revisit the matching lesson before asking for a hint. An open-ended task is assessed against its stated criteria, not an exact-text match."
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
                  "text": "Choose one answer per question. Each is worth one point. Aim for 8/10 on the mastery checkpoint; you may retry after reviewing feedback. This weekly quiz also contributes to the formal course assessment as specified in the syllabus. The answer key is not part of the student view."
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
                      "prompt": "06. What is the conventional starting method name?",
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
                      "prompt": "10. A program runs but prints the wrong order. Which error?",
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
                  "text": "Git is a version control tool: it records changes to files. A repository is a folder tracked by Git. A commit is a recorded snapshot of changes with a message. GitHub is a service that hosts Git repositories online. Pushing means sending local commits to a remote repository. Full Git workflows come in Week 13; this is a guided introduction."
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
                  "text": "In java-week01, keep your three lab source files. Create README.md, a plain text file explaining the project, with title, Java 21 requirement, compile/run instructions and sample output. Create .gitignore with *.class on its own line to exclude compiled files. In a terminal inside that folder:"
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
                  "text": "git status shows tracked changes; git add selects changes for the next commit; git diff --cached previews them. If Git requests identity, configure a chosen display name and the GitHub-provided no-reply email using git config user.name and git config user.email. Do not include secrets. Create an empty private repository named java-week01 on GitHub (no initial README). Copy its HTTPS URL. Replace the placeholder below with that URL; authenticate through Git’s supported browser or credential flow, never paste passwords into source files."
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
                  "text": "Refresh the repository page and check the source and README appear. Submit a private-access link through the platform or an approved local archive plus commit evidence. Rubric /20: working files 8; readable code and comment 4; README 4; recorded commit and push or approved equivalent 4. Do not penalize access limitations when equivalent evidence is supplied."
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
                  "text": "You have moved from everyday instructions to a working Java program. Source code is compiled into bytecode; a JVM executes it. The JDK supplies the tools needed to develop and run programs. The classic application form contains a class, main method and statements. print and println differ in line termination. Comments communicate intent. Errors can occur during compilation, execution or in program logic."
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
                  "text": "Program: instructions for a task. Syntax: language rules. Compiler: translates source. Bytecode: JVM-targeted instructions. JVM: executes bytecode. JRE: runtime environment. JDK: development kit. IDE: integrated development environment. Class: named declaration grouping code. Method: named group of instructions. Statement: an instruction. Output: information produced. Exception: signal of an abnormal execution condition. Debugging: investigating and correcting problems. Repository: Git-tracked project. Commit: recorded snapshot."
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
