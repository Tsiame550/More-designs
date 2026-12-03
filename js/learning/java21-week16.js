export const java21Week16 = {
  "id": "java21-w16",
  "title": "Capstone and Professional Practice",
  "contentVersion": "1.0",
  "lessons": [
    {
      "id": "java21-w16-intro",
      "title": "Week 16 — Capstone and Career Preparation",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-intro-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**MORE Education | Java 21 | Volume IV: Applied Java**",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-intro-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You have learned to write Java instructions, organize objects, handle errors, process collections, work with threads, test code and build services that communicate with databases. This week, you will use those skills together. You will plan an application, build a small working version, test it, package it and explain your work to another person.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-intro-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The aim is not to build the biggest application. It is to build one that you understand and can demonstrate independently. Use fictional data. Do not publish personal information, credentials or an unfinished service. The capstone belongs to you: the supplied examples teach techniques rather than provide a ready-made submission.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Week 16 — Capstone and Career Preparation"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-l01-s01",
      "title": "Turn an idea into a clear requirement",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-l01-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Start with a person and a problem",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l01-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a school club has ten members. They keep forgetting who should complete each task. Someone suggests building an application with messaging, calendars, payments and video calls. That sounds exciting, but it does not solve the first problem any faster. Start by asking what the club actually needs: a way to create a task, assign it and see whether it is finished.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l01-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **requirement** is something the application must do or a condition it must satisfy. A functional requirement describes behavior, such as allowing a manager to assign a task. A non-functional requirement describes a quality or constraint, such as responding within a stated time under a stated workload. “Make it fast” is too vague to test. “Return a page of 20 tasks within one second on the specified classroom machine” is measurable, although you still need to define your test conditions.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l01-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **user story** describes a need from a user's point of view. Use this form: As a [role], I want [goal], so that [reason]. For example: As a team member, I want to view my assigned tasks, so that I know what to finish next.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l01-s01-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **acceptance criterion** is a check that tells us whether a requirement has been met. For this story: given two tasks assigned to Ada and one assigned to Neo, when Ada opens her task list, then only Ada's two tasks appear. Also test a person who has no tasks. These checks later become automated tests.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l01-s01-b6",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week16/planning.svg",
          "alt": "From a problem to an acceptance test",
          "caption": "From a problem to an acceptance test",
          "equivalent": "From a problem to an acceptance test",
          "showEquivalent": false
        },
        {
          "id": "java21-w16-l01-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Notice that the test comes from the person's need, not from the names of our Java classes. You can change the internal code without changing the requirement.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-i01",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Acceptance criteria explorer",
          "componentType": "week16-lab",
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
          "id": "java21-w16-l01-s01-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C01:** What do we call a check that shows whether a requirement has been met?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-c01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C01",
          "prompt": "What do we call a check that shows whether a requirement has been met?",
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
        "java21-w16-i01",
        "java21-w16-c01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Turn an idea into a clear requirement"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w16-l01-s02",
      "title": "Choose a project you can finish",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-l01-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Draw a boundary around your work",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l01-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Scope** means the work included in a project. Imagine drawing a line around the features you intend to build. Everything outside that line can wait. Choose a minimum useful version: the smallest version that solves the main problem. A **milestone** is a meaningful point at which you can show completed work, such as a tested task-creation operation. A timeline orders milestones and estimates the work. It is a planning aid, not a promise that every task will take exactly the estimated time.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l01-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose one of the four original capstone options. The detailed requirements are in the capstone section below. First write three essential stories. Add their acceptance criteria. Put optional ideas in a separate list. Avoid collecting real personal information.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l01-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For the Team Manager, the essential sequence might be: create project, create task, assign task, mark it complete. Notifications can initially be stored in the database and read through an endpoint, rather than requiring an email service. The feature still exists, but the application has fewer external dependencies.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l01-s02-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **dependency** is something one task needs before it can be finished. A task cannot be assigned to an existing project until a project can be created. Draw these relationships before ordering your milestones. Keep a short record of risks: an unknown library, a database setup problem, or a test that is difficult to reproduce. Give each risk a response, such as first testing a small example locally.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-i02",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Scope and milestone explorer",
          "componentType": "week16-lab",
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
          "id": "java21-w16-l01-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C02:** What is the name for the work included in a project?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-c02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C02",
          "prompt": "What is the name for the work included in a project?",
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
        "java21-w16-i02",
        "java21-w16-c02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Choose a project you can finish"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w16-l01-s03",
      "title": "Connect your Java skills into one design",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-l01-s03-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Give every part a job",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l01-s03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Think back to Week 15. A controller accepts a request, a service applies rules, and a repository reads or changes stored information. This is **layered architecture**: organizing an application into parts with distinct responsibilities.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l01-s03-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For a task manager, a controller receives a request containing a title and project ID. The service checks that the project exists and the current user has permission to add a task. The repository stores the task. A database constraint helps prevent a task from pointing to a project that does not exist. The controller then sends a response describing the new task.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l01-s03-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week16/layers.svg",
          "alt": "Follow a request through an application",
          "caption": "Follow a request through an application",
          "equivalent": "Follow a request through an application",
          "showEquivalent": false
        },
        {
          "id": "java21-w16-l01-s03-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **data transfer object (DTO)** carries information between parts of a program, such as an HTTP request and your application. It helps keep the information accepted from a client separate from database objects. Do not accept a user's role or ownership claim just because it appears in a request body. Determine identity and permission on the server using the authentication mechanism you have chosen.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l01-s03-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Plan one operation from start to finish before creating dozens of classes. Write its expected input, output, rules and failure cases. Design the tables and their keys, then define the repository operations, service rules and API route. Write tests for success and failure. When that small slice works, move to the next operation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l01-s03-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For example, a missing project should produce a clear response, such as 404; an invalid title should produce 400; a signed-in user without permission should receive 403 where appropriate. Do not reveal private records in an error. Check permissions for each resource, not merely whether a user is signed in.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-i03",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Layered request trace",
          "componentType": "week16-lab",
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
          "id": "java21-w16-l01-s03-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C03:** Which layer should enforce the application's business rules?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-c03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C03",
          "prompt": "Which layer should enforce the application's business rules?",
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
        "java21-w16-i03",
        "java21-w16-c03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Connect your Java skills into one design"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w16-l02-s01",
      "title": "Turn your project into a JAR",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-l02-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why packaging matters",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l02-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Your project contains many files. The person who runs it should not have to compile every file by hand. A **JAR** (Java archive) groups Java class files and other resources into one archive. Some JARs are libraries, while an executable JAR has the information needed to start an application. Spring Boot's Maven plugin can create an executable JAR containing its dependencies.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l02-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "First open a terminal in the folder containing your pom.xml. Make sure Java 21 and Maven are available. In a Maven project configured with the Spring Boot plugin, run:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l02-s01-b4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "mvn clean verify",
          "language": "Shell",
          "highlight": false
        },
        {
          "id": "java21-w16-l02-s01-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The clean phase removes old build output. The verify phase runs the build lifecycle through verification, including the configured tests and checks. A failure means you should read the error and fix it before packaging for release. The resulting executable archive is usually in target/. Its exact name depends on the project configuration. If your file is named app.jar, run:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l02-s01-b6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "java -jar target/app.jar",
          "language": "Shell",
          "highlight": false
        },
        {
          "id": "java21-w16-l02-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The JAR is not a Java installer and does not automatically include a Java runtime. You need a compatible runtime on the machine that runs it. Database settings and credentials are also external configuration. Verify the program from the archive, not only from your editor.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l02-s01-b8",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week16/packaging.svg",
          "alt": "From source code to running application",
          "caption": "From source code to running application",
          "equivalent": "From source code to running application",
          "showEquivalent": false
        },
        {
          "id": "java21-w16-l02-s01-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The package includes a tiny dependency-free Java JAR lab. It shows the same idea without requiring Spring Boot. Follow lab/README.md, then repeat with your own Week 15 project in a working Maven environment.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-i04",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Build and JAR explorer",
          "componentType": "week16-lab",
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
          "id": "java21-w16-l02-s01-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C04:** Which command runs an executable JAR named app.jar?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-c04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C04",
          "prompt": "Which command runs an executable JAR named app.jar?",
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
        "java21-w16-i04",
        "java21-w16-c04"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Turn your project into a JAR"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w16-l02-s02",
      "title": "Make the running environment repeatable",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-l02-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Meet Docker",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l02-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine your application works on your laptop but fails on another computer because the Java version is different. We can describe the environment our application expects. A **container image** is a packaged filesystem and configuration containing the program and its runtime dependencies. A **container** is a running instance of an image. Docker is a tool for building and running containers. Containers normally share the host operating system's kernel; they are not complete virtual computers.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l02-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **Dockerfile** is a text file containing instructions for building an image. Here is a small example for an already built Java 21 archive:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l02-s02-b4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "FROM eclipse-temurin:21-jre\nWORKDIR /app\nCOPY app.jar app.jar\nUSER 10001\nENTRYPOINT [\"java\", \"-jar\", \"app.jar\"]",
          "language": "Dockerfile",
          "highlight": false
        },
        {
          "id": "java21-w16-l02-s02-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "FROM selects the starting image. WORKDIR sets the working folder. COPY places the archive inside the image. USER selects a non-root account by numeric ID. ENTRYPOINT describes the command started by the container. This example assumes the image can be pulled and the archive has already been copied beside the Dockerfile. A numeric user may need additional directory permissions in real applications.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l02-s02-b6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "docker build -t more-java-demo .\ndocker run --rm more-java-demo",
          "language": "Shell",
          "highlight": false
        },
        {
          "id": "java21-w16-l02-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The build command creates the image from the current folder. The run command creates a container from it; --rm removes the stopped container. These commands are optional and require a working Docker installation. They do not deploy the application to the internet.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l02-s02-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For a web service, you also need to configure its listening address and port. A local demonstration can publish a port only to the local machine, such as -p 127.0.0.1:8080:8080. The application must listen on the container's network interface, not solely on its own loopback address. Keep the database outside a disposable container filesystem. An image is not a backup of changing database information.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l02-s02-b9",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week16/container.svg",
          "alt": "Image and running containers",
          "caption": "Image and running containers",
          "equivalent": "Image and running containers",
          "showEquivalent": false
        },
        {
          "id": "java21-w16-i05",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Image and container explorer",
          "componentType": "week16-lab",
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
          "id": "java21-w16-l02-s02-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C05:** What do we call a running instance of a container image?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-c05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C05",
          "prompt": "What do we call a running instance of a container image?",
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
        "java21-w16-i05",
        "java21-w16-c05"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Make the running environment repeatable"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w16-l02-s03",
      "title": "Deploy carefully and verify the result",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-l02-s03-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Local and hosted programs",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l02-s03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Deployment** means making a built application available in its intended environment. A hosting platform supplies computers on which your application can run. A local classroom demonstration is a valid way to practice the steps before considering any public service. A public service requires permission, a secure design, a supported runtime, and protection for its database and users.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l02-s03-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Render is one example of a platform with a free web-service option at the time of writing (3 December 2026). Its free services may sleep after 15 minutes without incoming traffic and do not have a persistent local disk. Plans and eligibility can change. Check the official documentation in REFERENCES.md, including account eligibility, before using any host. Do not enter payment details or create an account if you do not meet the provider's requirements; use local deployment or a supervised classroom environment instead.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l02-s03-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For an approved demo, prepare the tested artifact or a Docker build, configure the port and external database, and provide secrets through the platform's protected environment settings. A **health check** is a small request used to tell whether the service can respond. It should not reveal credentials or private data. After deployment, test a valid request, an invalid request, permission checks and persistence. If a release fails, review logs and restore a known working release if available. Do not claim a deployment succeeded if you only built the JAR.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l02-s03-b5",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week16/release.svg",
          "alt": "Release verification sequence",
          "caption": "Release verification sequence",
          "equivalent": "Release verification sequence",
          "showEquivalent": false
        },
        {
          "id": "java21-w16-l02-s03-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Before publishing, confirm that the application uses secure authentication, per-resource authorization, HTTPS, restricted database permissions, no real test data, and no credentials in the repository. Never expose the unauthenticated Week 15 classroom reference unchanged. If public hosting is unavailable or inappropriate, propose a local deployment demonstration with equivalent evidence. The instructor must approve that alternative; the syllabus does not explicitly specify a local substitute for hosting.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-i06",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Release readiness explorer",
          "componentType": "week16-lab",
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
          "id": "java21-w16-l02-s03-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C06:** Should database passwords be committed to Git? Answer yes or no.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-c06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C06",
          "prompt": "Should database passwords be committed to Git? Answer yes or no.",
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
        "java21-w16-i06",
        "java21-w16-c06"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Deploy carefully and verify the result"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w16-l03-s01",
      "title": "Know what your tests prove",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-l03-s01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **test suite** is a collection of tests. Your capstone suite should check the rules in your service, the database operations and the HTTP behavior that clients depend on. For example, creating a task with a valid title should succeed, a blank title should fail, and a user without permission should not see someone else's tasks. Check boundaries and failures as well as normal input.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l03-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Line coverage** measures the share of executable source lines exercised during tests. If a measured report contains 100 executable lines and 70 are covered, line coverage is 70%. The capstone requires at least 70% test coverage; this chapter uses line coverage as the measurable interpretation, consistent with Week 13. Do not count lines manually as a substitute for JaCoCo. Run Maven verification with the coverage plugin configured and keep the report. Passing the threshold does not prove every rule works. Assertions must check meaningful results.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l03-s01-b3",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week16/coverage.svg",
          "alt": "Coverage and quality are different",
          "caption": "Coverage and quality are different",
          "equivalent": "Coverage and quality are different",
          "showEquivalent": false
        },
        {
          "id": "java21-w16-l03-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use the tests to guide your next improvement. If a missing project path is uncovered, add a test that actually checks the correct failure response. Do not delete code, exclude difficult classes or weaken assertions merely to raise the percentage. Keep a stable definition of what is measured, with any legitimate generated-code exclusions documented and approved.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-i07",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Coverage explorer",
          "componentType": "week16-lab",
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
          "id": "java21-w16-l03-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C07:** If 84 of 120 executable lines are covered, what is the coverage percentage? Enter the number only.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-c07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C07",
          "prompt": "If 84 of 120 executable lines are covered, what is the coverage percentage? Enter the number only.",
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
        "java21-w16-i07",
        "java21-w16-c07"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Know what your tests prove"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w16-l03-s02",
      "title": "Write documentation someone can use",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-l03-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A README is a document that introduces a project and tells another person how to use it. Imagine a reviewer has just downloaded your repository. They should be able to understand the purpose, prerequisites, setup, run commands, tests, API and known limitations without messaging you for every step.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l03-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Write the README in your own words. Include Java version, database type, dependency tool, configuration variable names (never secret values), sample requests using fictional data, and the exact command that runs tests. An **API contract** explains what requests a service accepts and what responses it returns. Use the OpenAPI structure from Week 15 to document the actual endpoints, validation rules, status codes and security requirements. Make sure examples match the running application.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l03-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A useful Git history shows how the project grew. A commit is a saved snapshot of changes. Prefer a series of meaningful commits: add schema, implement task creation, test missing project, document setup. Do not fabricate dates or history. A code review is another person's examination of the code. Ask the reviewer to reproduce one feature, inspect a failure case and identify one improvement. Record their feedback and your response.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l03-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Prepare a five-minute demonstration: introduce the problem (30 seconds), show the main workflow (90 seconds), show a failure and its response (45 seconds), explain the architecture and database (60 seconds), show tests and coverage (45 seconds), and finish with limitations and next steps (30 seconds). This adds up to five minutes. Record only fictional data; avoid showing credentials, private messages or account details. A screen recording with narration or an accessible equivalent agreed with the instructor can show your reasoning.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-i08",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Documentation and demo explorer",
          "componentType": "week16-lab",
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
          "id": "java21-w16-l03-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C08:** How many minutes should the capstone demo video last?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-c08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C08",
          "prompt": "How many minutes should the capstone demo video last?",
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
        "java21-w16-i08",
        "java21-w16-c08"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Write documentation someone can use"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w16-l04-s01",
      "title": "Explain your reasoning in an interview",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-l04-s01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An interview problem is not simply a race to produce code. First restate the problem in your own words. Ask what happens with empty input, repeated values or invalid data. Next choose an approach, explain why, write the code and test it. Finally, discuss its cost as the input grows. Week 10 introduced Big-O notation, which describes how work or storage grows with input size.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l04-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose we need to find whether a sorted array contains 12. A linear search checks one element at a time. A binary search checks the middle and discards the half that cannot contain 12. It only works with an ordering that supports that decision. For n items, a linear search can require n checks; binary search requires a number of checks that grows roughly as log2(n). Both can be sensible depending on the input and the cost of sorting first.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l04-s01-b3",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week16/interview.svg",
          "alt": "Choosing an approach and testing it",
          "caption": "Choosing an approach and testing it",
          "equivalent": "Choosing an approach and testing it",
          "showEquivalent": false
        },
        {
          "id": "java21-w16-l04-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Review core Java: primitive and reference values, method calls, String equality, exceptions, class design, collections, generics and streams. Review concurrency by explaining why count++ is not a single protected update and why sharing a mutable collection needs coordination. Do not promise that volatile makes a compound operation atomic.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l04-s01-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Practice explaining Java out loud",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l04-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An interviewer may ask you to explain an idea rather than write a program. Try these questions before opening the model explanations.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l04-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Question | Model explanation for review |\n|---|---|\n| What is the difference between a primitive and a reference? | A primitive holds a value of a primitive type; a reference identifies an object or is null. Java passes both kinds of values by value. |\n| Why do we use interfaces? | They describe operations that different classes can provide. Callers can depend on the interface rather than a specific implementation. |\n| Why do equals and hashCode matter together? | Equal objects must have equal hash codes. A hash-based collection uses hashing to narrow the search and equality to check matches. |\n| When is a Set better than a List? | Use a Set when uniqueness is required. Use a List when positions or repeated elements matter. |\n| Why might a shared count++ lose an update? | Reading, calculating and writing are separate actions. Another thread can interleave those actions unless the update is properly coordinated. |\n| Why use a transaction for related database changes? | It lets the changes succeed or be cancelled together rather than leaving a partly completed operation. |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l04-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use the 30 coding problems in interview_problems.md. Try them without looking at the private solutions. For each one, record your approach, a normal case, an edge case and the time/space cost. The goal is to learn, not to memorize a script.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-i09",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Search reasoning explorer",
          "componentType": "week16-lab",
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
          "id": "java21-w16-l04-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C09:** Which search method requires a sorted array: linear search or binary search?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-c09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C09",
          "prompt": "Which search method requires a sorted array: linear search or binary search?",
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
        "java21-w16-i09",
        "java21-w16-c09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Explain your reasoning in an interview"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w16-l04-s02",
      "title": "Present your work and keep learning",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-l04-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **portfolio** is a collection of work that demonstrates what you can do. Choose two or three projects you can explain clearly. Include the problem, your contribution, the tools, the tests and the result. A resume is a short document describing your relevant skills and experience. Use accurate statements: “Built a Java 21 task API with JPA persistence and automated tests” is better than “Expert in enterprise Java” if you have just completed the course. Mention a coverage figure only when you measured it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l04-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You can continue into deeper Spring topics (transactions, security, observability), microservices (separate services that communicate across a network), cloud computing (using computing resources provided remotely), or Kotlin (another language commonly used with the JVM). Data structures and algorithms are a strong next step for problem solving. Pick one path and build another small project before adding more technologies.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l04-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Your certificate records completion of this course; it is not a guarantee of employment or an accredited degree. The syllabus requires 70% overall and a submitted capstone. The capstone itself carries 25% of the course grade and requires at least 70% test coverage. Weekly mastery checkpoints remain separate from the overall course passing grade.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-l04-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C10:** What is the overall course passing grade percentage? Enter the number only.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-c10",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C10",
          "prompt": "What is the overall course passing grade percentage? Enter the number only.",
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
        "java21-w16-c10"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Present your work and keep learning"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w16-lab01-brief",
      "title": "Guided lab — Package, run and document a small Java program",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-lab01-brief-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Open lab/README.md. Compile the supplied Demo.java using Java 21, build an executable JAR, run it outside the source directory, and compare the output to the expected message. Optionally build the Docker image in an approved environment. Then use the same release checklist on your own capstone. Submit the commands, observed output and a short explanation of the difference between a JAR, image and container. Do not submit credentials or claim a command passed when it did not run.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-lab01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Package and run the sample JAR. Submit commands, output and explanation.",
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
          "filename": "Demo.java",
          "starter": "",
          "runInstructions": "Use the supplied Maven starter on Java 21. Run the classroom API on loopback and submit your source and test evidence for instructor review."
        },
        {
          "id": "java21-w16-lab01-brief-b3",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download the packaging lab and capstone templates",
          "href": "/img/courses/java21/week16/packaging-lab.zip"
        }
      ],
      "requiredActivityIds": [
        "java21-w16-lab01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Guided lab — Package, run and document a small Java program"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w16-assignment",
      "title": "Capstone — Build your own Java application",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-assignment-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Select one option and submit your proposal using templates/PROPOSAL.md. The instructor approves custom ideas before development. All options use Java 21, a relational database, a REST API, layered architecture, automated tests and a meaningful Git history. Use fictional records and local or approved supervised environments. Do not reuse a finished reference solution as your own work.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-assignment-b2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Option A — Online Bookstore API",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-assignment-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Build users, catalog, cart and orders with JWT security. Define books, users, carts, cart items, orders and order items. A customer can browse books, manage their own cart and place an order. An authorized administrator can manage catalog records. Use Spring Security and supported JWT validation rather than inventing cryptography; passwords must be hashed using a suitable password hashing facility. The instructor must review the authentication design. A checkout must validate quantities and stock, save order information and update stock together in a transaction. Use fictional orders only; do not process real payments. Test empty carts, unavailable books, insufficient stock, duplicate or repeated requests, invalid input and access to another user's order. Store a price snapshot in an order item so later catalog price changes do not alter earlier orders.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-assignment-b4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Option B — Task and Team Manager",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-assignment-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Build projects, tasks, roles and notifications. A manager can create a project and assign tasks to members of that project. A member can view and update permitted tasks. Record notifications when assignments change; a local in-app notification list is sufficient. Define project membership and ownership clearly. Test missing projects, invalid assignments, unauthorized operations, completion changes and notification persistence. Use stable ordering when listing tasks and avoid real emails or personal information.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-assignment-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Option C — Banking Simulator",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-assignment-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Build fictional accounts, transfers and transaction history with concurrency-safe operations. Use integer minor units or BigDecimal with a documented scale and rounding rule. No real accounts, funds, payment providers or banking credentials are involved. A transfer must reject nonpositive values, invalid accounts and insufficient balances. Related debit, credit and history records must commit together. Design an idempotency rule for repeated transfer requests and a consistent strategy for concurrent changes. Test conservation of the total balance, simultaneous transfers, rollback and permission checks. Treat this as a classroom model, not a production financial service.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-assignment-b8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Option D — Your own approved idea",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-assignment-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Describe the user, problem, scope, database tables, endpoints, rules, tests, risks and demo plan. The project must meet the same technical and assessment requirements as the other options. A simple idea implemented thoroughly is preferable to a large idea that cannot be demonstrated. Obtain approval before starting.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-assignment-b10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Milestones and evidence",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-assignment-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "1. Proposal: describe scope, requirements, stories and measurable acceptance criteria. Draw the database relationships and application layers.\n2. First working operation: create a local project, connect a test database, implement one route through the layers and write tests.\n3. Complete the essential stories: enforce rules, validation, permissions and transaction boundaries. Handle failures clearly.\n4. Verify: run the tests, measure line coverage, review the code and fix defects. Keep results and meaningful commits.\n5. Deliver: build the executable JAR, demonstrate the running application, document setup and API, and record the five-minute demo.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-assignment-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submit repository or source archive, README, API documentation, schema or migrations, automated tests, coverage report, build/run evidence, Git history, peer review notes and demo. No private secrets or real personal records. If a dependency or hosting service is unavailable, document the blocker and demonstrate the verified local portion; the instructor must review any unmet requirement.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-assignment-b13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Capstone rubric (25% of overall course grade)",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-assignment-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Criterion | Points out of 100 |\n|---|---:|\n| Essential features and business rules | 30 |\n| Layered design, database and transaction correctness | 20 |\n| Tests, measured coverage and error cases | 20 |\n| API quality, validation and permission checks | 15 |\n| README, Git history and reproducible build | 10 |\n| Five-minute demo and explanation | 5 |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-assignment-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The rubric is a proposed implementation of the syllabus requirements. A missing required artifact or coverage below 70% must be flagged for instructor review and resubmission; do not silently award full credit. The instructor evaluates actual work, not an exact match to a model answer. Peer review in Week 16 is part of the workflow.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-proposal",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit proposal for approval",
          "prompt": "Describe the option, scope, database, endpoints, acceptance criteria and demo plan.",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "capstoneEvidence": {
            "option": "Option A, B, C or D",
            "plan": "Scope, design and acceptance criteria"
          }
        },
        {
          "id": "java21-w16-capstone",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Submit one approved capstone with all required evidence.",
          "showPrompt": false,
          "grading": "formative",
          "componentType": "rubric",
          "objectiveId": "objective",
          "rubric": [
            "See feedback after submission."
          ],
          "evidence": true,
          "reviewRequired": true,
          "capstoneEvidence": {
            "repository": "Repository or source archive",
            "database": "Schema or migrations",
            "api": "API documentation",
            "tests": "Passing tests and JaCoCo report",
            "build": "README, Git history and build evidence",
            "peerReview": "Peer review notes and response",
            "demo": "Five-minute demo"
          }
        },
        {
          "id": "java21-w16-assignment-b17",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download the packaging lab and capstone templates",
          "href": "/img/courses/java21/week16/packaging-lab.zip"
        }
      ],
      "requiredActivityIds": [
        "java21-w16-capstone"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Capstone — Build your own Java application"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w16-completion",
      "title": "Course assessment and certificate",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-completion-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Component | Course weight |\n|---|---:|\n| Weekly quizzes (16) | 15% |\n| Weekly labs and assignments | 20% |\n| Projects 1, 2 and 3 | 30% (10% each) |\n| Week 8 mid-course exam | 10% |\n| Capstone | 25% |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-completion-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Overall passing grade: 70% and a submitted capstone. The original syllabus provides a free certificate of completion with a verifiable ID. Keep the existing platform mastery checks (80%) separate from this overall grade. Do not add a final examination or new grade weight without approval. The Foundations checkpoint from Week 5 remains subject to the existing policy. Follow the honor code: discuss ideas, but submit your own code.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-certificate",
          "type": "resource",
          "text": "Check final grade and certificate",
          "href": "/java21-certificate.html",
          "contentVersion": "1.0"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Course assessment and certificate"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-review",
      "title": "Teach-back",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-review-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Explain a complete request in your capstone: who sends it, what information it contains, which rules are checked, how the database changes, what happens on failure, and how your tests demonstrate this behavior. Then explain what you would improve next and why.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-tb01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "TB01",
          "prompt": "Explain a complete request, failure behavior, tests and improvements.",
          "showPrompt": true,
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
        "java21-w16-tb01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Teach-back"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w16-quiz",
      "title": "Weekly quiz — ten questions",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-quiz-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submit each answer and read the explanation before retrying.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-weekly-quiz",
          "type": "checkpoint",
          "contentVersion": "1.0",
          "title": "Weekly quiz — ten questions",
          "grading": "server",
          "threshold": 0.8,
          "format": "lesson-markdown",
          "questions": [
            {
              "id": "q01",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which artifact groups Java class files and resources?",
              "options": [
                {
                  "id": "a",
                  "text": "JAR"
                },
                {
                  "id": "b",
                  "text": "SQL row"
                },
                {
                  "id": "c",
                  "text": "HTTP header"
                },
                {
                  "id": "d",
                  "text": "Git branch"
                }
              ]
            },
            {
              "id": "q02",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which check is needed before public release?",
              "options": [
                {
                  "id": "a",
                  "text": "Disable tests"
                },
                {
                  "id": "b",
                  "text": "Check permissions"
                },
                {
                  "id": "c",
                  "text": "Commit passwords"
                },
                {
                  "id": "d",
                  "text": "Ignore validation"
                }
              ]
            },
            {
              "id": "q03",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What does a Docker image contain?",
              "options": [
                {
                  "id": "a",
                  "text": "A security guarantee"
                },
                {
                  "id": "b",
                  "text": "All future database changes"
                },
                {
                  "id": "c",
                  "text": "A packaged environment and app"
                },
                {
                  "id": "d",
                  "text": "A Git pull request"
                }
              ]
            },
            {
              "id": "q04",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What is the capstone coverage requirement?",
              "options": [
                {
                  "id": "a",
                  "text": "50%"
                },
                {
                  "id": "b",
                  "text": "80%"
                },
                {
                  "id": "c",
                  "text": "100%"
                },
                {
                  "id": "d",
                  "text": "70%"
                }
              ]
            },
            {
              "id": "q05",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which layer communicates with the database?",
              "options": [
                {
                  "id": "a",
                  "text": "Repository"
                },
                {
                  "id": "b",
                  "text": "Controller only"
                },
                {
                  "id": "c",
                  "text": "README"
                },
                {
                  "id": "d",
                  "text": "Client only"
                }
              ]
            },
            {
              "id": "q06",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What should you do when a test fails?",
              "options": [
                {
                  "id": "a",
                  "text": "Delete the test"
                },
                {
                  "id": "b",
                  "text": "Investigate the mismatch"
                },
                {
                  "id": "c",
                  "text": "Always change expected output"
                },
                {
                  "id": "d",
                  "text": "Publish immediately"
                }
              ]
            },
            {
              "id": "q07",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which is a meaningful Git commit?",
              "options": [
                {
                  "id": "a",
                  "text": "Random changes"
                },
                {
                  "id": "b",
                  "text": "Fake history"
                },
                {
                  "id": "c",
                  "text": "Add loan validation tests"
                },
                {
                  "id": "d",
                  "text": "Store credentials"
                }
              ]
            },
            {
              "id": "q08",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What should a README provide?",
              "options": [
                {
                  "id": "a",
                  "text": "Real credentials"
                },
                {
                  "id": "b",
                  "text": "A guaranteed job"
                },
                {
                  "id": "c",
                  "text": "A hidden answer key"
                },
                {
                  "id": "d",
                  "text": "Reproducible setup"
                }
              ]
            },
            {
              "id": "q09",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What is the capstone course weight?",
              "options": [
                {
                  "id": "a",
                  "text": "25%"
                },
                {
                  "id": "b",
                  "text": "10%"
                },
                {
                  "id": "c",
                  "text": "15%"
                },
                {
                  "id": "d",
                  "text": "20%"
                }
              ]
            },
            {
              "id": "q10",
              "type": "single-choice",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What is required to pass?",
              "options": [
                {
                  "id": "a",
                  "text": "80% coverage only"
                },
                {
                  "id": "b",
                  "text": "70% overall and submitted capstone"
                },
                {
                  "id": "c",
                  "text": "A public URL only"
                },
                {
                  "id": "d",
                  "text": "Quiz attendance only"
                }
              ]
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w16-weekly-quiz"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Weekly quiz — ten questions"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w16-practice",
      "title": "30 coding interview problems",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-practice-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try each problem before revealing the private reference. All inputs are non-null unless stated. ASCII means the basic English character set; Unicode text requires additional care. The last five exercises introduce stretch techniques. Read interview_hints.md after an independent attempt. Use Java 21 and explain time and extra space costs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-practice-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For each exercise: restate the task, write an example, choose a method, test an edge case, explain the cost. Do not memorize the reference code.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-practice-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The supplied signatures use java.util types; add `import java.util.*;`. For tree exercises use `record Node(int value, Node left, Node right) {}`.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "30 coding interview problems"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-01",
      "title": "Sum an array",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Return the sum of all values. Empty input returns 0.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [2,-1,4] → 5",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-01-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static long sum(int[] a)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P01",
          "prompt": "Return the sum of all values. Empty input returns 0.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static long sum(int[] a) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Sum an array"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-02",
      "title": "Maximum value",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Find the largest value. Return OptionalInt.empty() for an empty array.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [-4,-2,-9] → -2",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-02-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static OptionalInt maximum(int[] a)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P02",
          "prompt": "Find the largest value. Return OptionalInt.empty() for an empty array.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static OptionalInt maximum(int[] a) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Maximum value"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-03",
      "title": "Count vowels",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-03-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Count English vowels a,e,i,o,u in ASCII text, ignoring case.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: \"Java\" → 2",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-03-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int vowels(String s)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P03",
          "prompt": "Count English vowels a,e,i,o,u in ASCII text, ignoring case.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static int vowels(String s) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Count vowels"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-04",
      "title": "Reverse text",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-04-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Reverse ASCII text, preserving spaces and punctuation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-04-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: \"Java\" → \"avaJ\"",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-04-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static String reverse(String s)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P04",
          "prompt": "Reverse ASCII text, preserving spaces and punctuation.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static String reverse(String s) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p04"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Reverse text"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-05",
      "title": "Palindrome",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-05-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Return true when ASCII text reads the same in both directions, case-sensitive. Empty text is a palindrome.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-05-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: \"level\" → true",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-05-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static boolean palindrome(String s)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P05",
          "prompt": "Return true when ASCII text reads the same in both directions, case-sensitive. Empty text is a palindrome.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static boolean palindrome(String s) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p05"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Palindrome"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-06",
      "title": "FizzBuzz",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-06-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Return strings for 1 through n; multiples of 3 use Fizz, 5 use Buzz, both use FizzBuzz. n is 0–1000.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-06-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: n=5 → [1,2,Fizz,4,Buzz]",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-06-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static List<String> fizzBuzz(int n)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P06",
          "prompt": "Return strings for 1 through n; multiples of 3 use Fizz, 5 use Buzz, both use FizzBuzz. n is 0–1000.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static List<String> fizzBuzz(int n) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p06"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "FizzBuzz"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-07",
      "title": "Linear search",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-07-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Return the first index of target, or -1 if absent.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-07-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [8,4,4], 4 → 1",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-07-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int linear(int[] a,int target)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P07",
          "prompt": "Return the first index of target, or -1 if absent.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static int linear(int[] a,int target) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p07"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Linear search"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-08",
      "title": "Second distinct maximum",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-08-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Return the second largest distinct integer, or empty if fewer than two distinct values exist.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-08-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [5,5,2,4] → 4",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-08-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static OptionalInt secondMax(int[] a)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P08",
          "prompt": "Return the second largest distinct integer, or empty if fewer than two distinct values exist.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static OptionalInt secondMax(int[] a) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p08"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Second distinct maximum"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-09",
      "title": "Remove duplicates",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-09-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Return unique values in first-seen order.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-09-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [3,1,3,2] → [3,1,2]",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-09-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static List<Integer> unique(int[] a)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P09",
          "prompt": "Return unique values in first-seen order.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static List<Integer> unique(int[] a) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Remove duplicates"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-10",
      "title": "Character counts",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-10-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Count each ASCII character, case-sensitive, including spaces.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-10-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: \"aba\" → {a=2,b=1}",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-10-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static Map<Character,Integer> charCounts(String s)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p10",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P10",
          "prompt": "Count each ASCII character, case-sensitive, including spaces.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static Map<Character,Integer> charCounts(String s) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p10"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Character counts"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-11",
      "title": "Anagrams",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-11-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Return true if two ASCII strings contain exactly the same characters with the same counts. Case-sensitive.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-11-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: \"listen\", \"silent\" → true",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-11-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static boolean anagram(String a,String b)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p11",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P11",
          "prompt": "Return true if two ASCII strings contain exactly the same characters with the same counts. Case-sensitive.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static boolean anagram(String a,String b) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p11"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Anagrams"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-12",
      "title": "Binary search",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-12-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Input is sorted ascending. Return any matching index, or -1 if absent.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-12-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [2,4,8,12], 8 → 2",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-12-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int binary(int[] a,int target)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p12",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P12",
          "prompt": "Input is sorted ascending. Return any matching index, or -1 if absent.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static int binary(int[] a,int target) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p12"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Binary search"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-13",
      "title": "Two sum",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-13-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Return any two distinct indices whose values sum to target (mathematically, without int overflow); empty array if none.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-13-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [2,7,11], 9 → [0,1]",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-13-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int[] twoSum(int[] a,int target)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p13",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P13",
          "prompt": "Return any two distinct indices whose values sum to target (mathematically, without int overflow); empty array if none.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static int[] twoSum(int[] a,int target) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p13"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Two sum"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-14",
      "title": "Merge sorted arrays",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-14-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Return all values from two ascending arrays in ascending order, including duplicates.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-14-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [1,4], [2,4] → [1,2,4,4]",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-14-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int[] merge(int[] a,int[] b)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p14",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P14",
          "prompt": "Return all values from two ascending arrays in ascending order, including duplicates.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static int[] merge(int[] a,int[] b) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p14"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Merge sorted arrays"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-15",
      "title": "Move zeros",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-15-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Move all zeros to the end in place while preserving nonzero order.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-15-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [0,2,0,1] → [2,1,0,0]",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-15-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static void moveZeros(int[] a)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p15",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P15",
          "prompt": "Move all zeros to the end in place while preserving nonzero order.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static void moveZeros(int[] a) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p15"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Move zeros"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-16",
      "title": "Balanced brackets",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-16-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Input consists only of (), [], {}. Return whether brackets close in correct order.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-16-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: \"([])\" → true",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-16-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static boolean balanced(String s)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p16",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P16",
          "prompt": "Input consists only of (), [], {}. Return whether brackets close in correct order.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static boolean balanced(String s) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p16"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Balanced brackets"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-17",
      "title": "First unique character",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-17-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Return index of first ASCII character occurring once; -1 if none.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-17-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: \"swiss\" → 1",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-17-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int firstUnique(String s)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p17",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P17",
          "prompt": "Return index of first ASCII character occurring once; -1 if none.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static int firstUnique(String s) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p17"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "First unique character"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-18",
      "title": "Missing number",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-18-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Array of n distinct values from 0 through n, with exactly one missing. Return the missing value.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-18-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [3,0,1] → 2",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-18-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int missing(int[] a)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p18",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P18",
          "prompt": "Array of n distinct values from 0 through n, with exactly one missing. Return the missing value.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static int missing(int[] a) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p18"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Missing number"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-19",
      "title": "Rotate array",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-19-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Return a copy rotated right k positions. k is nonnegative. Empty input returns empty.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-19-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [1,2,3,4], 1 → [4,1,2,3]",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-19-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int[] rotate(int[] a,int k)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p19",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P19",
          "prompt": "Return a copy rotated right k positions. k is nonnegative. Empty input returns empty.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static int[] rotate(int[] a,int k) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p19"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Rotate array"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-20",
      "title": "Intersection",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-20-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Return distinct integers that occur in both arrays; order is irrelevant.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-20-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [1,2,2], [2,3] → {2}",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-20-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static Set<Integer> intersection(int[] a,int[] b)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p20",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P20",
          "prompt": "Return distinct integers that occur in both arrays; order is irrelevant.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static Set<Integer> intersection(int[] a,int[] b) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p20"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Intersection"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-21",
      "title": "Maximum subarray sum",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-21-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Return the largest sum of a nonempty contiguous segment; empty if input is empty.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-21-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [-2,3,-1,4] → 6",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-21-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static OptionalLong maxSubarray(int[] a)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p21",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P21",
          "prompt": "Return the largest sum of a nonempty contiguous segment; empty if input is empty.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static OptionalLong maxSubarray(int[] a) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p21"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Maximum subarray sum"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-22",
      "title": "Longest distinct substring",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-22-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Return the length of the longest contiguous substring with no repeated ASCII character.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-22-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: \"abca\" → 3",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-22-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int longestDistinct(String s)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p22",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P22",
          "prompt": "Return the length of the longest contiguous substring with no repeated ASCII character.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static int longestDistinct(String s) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p22"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Longest distinct substring"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-23",
      "title": "Top k frequent values",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-23-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Return up to k distinct values ranked by frequency descending, ties by value ascending. k nonnegative.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-23-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [2,1,2,1,3], 2 → [1,2]",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-23-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static List<Integer> topK(int[] a,int k)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p23",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P23",
          "prompt": "Return up to k distinct values ranked by frequency descending, ties by value ascending. k nonnegative.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static List<Integer> topK(int[] a,int k) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p23"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Top k frequent values"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-24",
      "title": "Group words by length",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-24-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Group strings by length, keeping original order inside each group. ASCII strings.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-24-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [\"a\",\"bb\",\"c\"] → {1:[a,c],2:[bb]}",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-24-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static Map<Integer,List<String>> groupLength(List<String> words)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p24",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P24",
          "prompt": "Group strings by length, keeping original order inside each group. ASCII strings.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static Map<Integer,List<String>> groupLength(List<String> words) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p24"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Group words by length"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-25",
      "title": "Transpose a matrix",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-25-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Input is rectangular with at least one row and one column. Swap rows and columns.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-25-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [[1,2],[3,4]] → [[1,3],[2,4]]",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-25-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int[][] transpose(int[][] a)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p25",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P25",
          "prompt": "Input is rectangular with at least one row and one column. Swap rows and columns.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static int[][] transpose(int[][] a) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p25"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Transpose a matrix"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-26",
      "title": "Merge intervals",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-26-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Each row is [start,end] with start<=end. Merge overlapping closed intervals, including touching endpoints. Return ascending starts; do not modify input.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-26-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [[1,3],[3,5],[8,9]] → [[1,5],[8,9]]",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-26-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int[][] intervals(int[][] a)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p26",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P26",
          "prompt": "Each row is [start,end] with start<=end. Merge overlapping closed intervals, including touching endpoints. Return ascending starts; do not modify input.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static int[][] intervals(int[][] a) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p26"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Merge intervals"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-27",
      "title": "Fibonacci iteratively",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-27-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Return F(n) with F(0)=0 and F(1)=1, for 0<=n<=92.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-27-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: 7 → 13",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-27-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static long fib(int n)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p27",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P27",
          "prompt": "Return F(n) with F(0)=0 and F(1)=1, for 0<=n<=92.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static long fib(int n) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p27"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Fibonacci iteratively"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-28",
      "title": "Breadth-first tree traversal",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-28-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Given the supplied Node type (int value, Node left, Node right), visit a finite tree level by level, left before right. Null root returns empty.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-28-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: root 1 with children 2,3 → [1,2,3]",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-28-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static List<Integer> bfs(Node root)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p28",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P28",
          "prompt": "Given the supplied Node type (int value, Node left, Node right), visit a finite tree level by level, left before right. Null root returns empty.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    record Node(int value, Node left, Node right) {}\n    static List<Integer> bfs(Node root) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p28"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Breadth-first tree traversal"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-29",
      "title": "Shortest unweighted graph path",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-29-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Valid vertices are indices of adj. Neighbors are valid indices. Return minimum number of edges from start to target, or -1 if unreachable.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-29-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [[1],[2],[]], 0,2 → 2",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-29-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int distance(List<List<Integer>> adj,int start,int target)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p29",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P29",
          "prompt": "Valid vertices are indices of adj. Neighbors are valid indices. Return minimum number of edges from start to target, or -1 if unreachable.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static int distance(List<List<Integer>> adj,int start,int target) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p29"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Shortest unweighted graph path"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w16-interview-30",
      "title": "Minimum coins",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w16-interview-30-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Coin values are positive, amount 0–10000. Unlimited copies of each coin. Return minimum number of coins, or -1 if impossible.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-30-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Example: [1,3,4], 6 → 2",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w16-interview-30-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "static int minCoins(int[] coins,int amount)",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w16-p30",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P30",
          "prompt": "Coin values are positive, amount 0–10000. Unlimited copies of each coin. Return minimum number of coins, or -1 if impossible.",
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
          "filename": "Solution.java",
          "starter": "import java.util.*;\n\npublic class Solution {\n    static int minCoins(int[] coins,int amount) {\n        throw new UnsupportedOperationException();\n    }\n}\n",
          "runInstructions": "Complete the method and submit it for behavioral tests."
        }
      ],
      "requiredActivityIds": [
        "java21-w16-p30"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Minimum coins"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    }
  ],
  "groups": [
    {
      "id": "java21-w16-group-1",
      "title": "Week introduction",
      "screenIds": [
        "java21-w16-intro"
      ]
    },
    {
      "id": "java21-w16-group-2",
      "title": "Lesson 16.1 — Plan before you build",
      "screenIds": [
        "java21-w16-l01-s01",
        "java21-w16-l01-s02",
        "java21-w16-l01-s03"
      ]
    },
    {
      "id": "java21-w16-group-3",
      "title": "Lesson 16.2 — Package and run your application",
      "screenIds": [
        "java21-w16-l02-s01",
        "java21-w16-l02-s02",
        "java21-w16-l02-s03"
      ]
    },
    {
      "id": "java21-w16-group-4",
      "title": "Lesson 16.3 — Show the quality of your work",
      "screenIds": [
        "java21-w16-l03-s01",
        "java21-w16-l03-s02"
      ]
    },
    {
      "id": "java21-w16-group-5",
      "title": "Lesson 16.4 — Prepare for the next stage",
      "screenIds": [
        "java21-w16-l04-s01",
        "java21-w16-l04-s02"
      ]
    },
    {
      "id": "java21-w16-group-6",
      "title": "Guided lab — Package, run and document a small Java program",
      "screenIds": [
        "java21-w16-lab01-brief"
      ]
    },
    {
      "id": "java21-w16-group-7",
      "title": "Capstone — Build your own Java application",
      "screenIds": [
        "java21-w16-assignment"
      ]
    },
    {
      "id": "java21-w16-group-8",
      "title": "Course assessment and certificate",
      "screenIds": [
        "java21-w16-completion"
      ]
    },
    {
      "id": "java21-w16-group-9",
      "title": "Teach-back",
      "screenIds": [
        "java21-w16-review"
      ]
    },
    {
      "id": "java21-w16-group-10",
      "title": "Weekly quiz — ten questions",
      "screenIds": [
        "java21-w16-quiz"
      ]
    },
    {
      "id": "java21-w16-group-11",
      "title": "Interview practice",
      "screenIds": [
        "java21-w16-practice",
        "java21-w16-interview-01",
        "java21-w16-interview-02",
        "java21-w16-interview-03",
        "java21-w16-interview-04",
        "java21-w16-interview-05",
        "java21-w16-interview-06",
        "java21-w16-interview-07",
        "java21-w16-interview-08",
        "java21-w16-interview-09",
        "java21-w16-interview-10",
        "java21-w16-interview-11",
        "java21-w16-interview-12",
        "java21-w16-interview-13",
        "java21-w16-interview-14",
        "java21-w16-interview-15",
        "java21-w16-interview-16",
        "java21-w16-interview-17",
        "java21-w16-interview-18",
        "java21-w16-interview-19",
        "java21-w16-interview-20",
        "java21-w16-interview-21",
        "java21-w16-interview-22",
        "java21-w16-interview-23",
        "java21-w16-interview-24",
        "java21-w16-interview-25",
        "java21-w16-interview-26",
        "java21-w16-interview-27",
        "java21-w16-interview-28",
        "java21-w16-interview-29",
        "java21-w16-interview-30"
      ]
    }
  ]
};
