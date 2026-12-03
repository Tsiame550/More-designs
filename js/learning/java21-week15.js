export const java21Week15 = {
  "id": "java21-w15",
  "title": "Spring Boot and REST APIs",
  "contentVersion": "1.0",
  "lessons": [
    {
      "id": "java21-w15-intro",
      "title": "Week 15 — Web Services with Spring Boot",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w15-intro-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**MORE Education | Java 21 | Volume IV: Applied Java**",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-intro-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Week 14, you learned how Java can save information in a database. This week, another program will be able to ask your Java application to read and change that information. We will build a small To-Do application. By the end, you will be able to explain an HTTP request, design a REST API, build it with Spring Boot, and test its behavior.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-intro-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "All exercises use fictional tasks and local classroom software. The supplied API is intentionally a single-user, unauthenticated lab; it is not safe to publish as a real service. The final security lesson explains what a production application needs. Read SETUP.md before running code. The browser experiments are simulations, not live network clients.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Week 15 — Web Services with Spring Boot"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w15-l01-s01",
      "title": "A conversation between two programs",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w15-l01-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why do we need a web service?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine you have a list of homework tasks on your computer. You want a phone application to show the same list. The phone should not need to know how your Java program stores tasks in its database. It needs a way to ask for them.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **client** is a program that asks another program for a service. A **server** is a program that listens for requests and sends back results. A phone app can be a client, and our Java application can be a server. These words describe their roles, not necessarily different physical computers. Both can run on the same laptop.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The rules that programs follow to exchange messages on the web are called **HTTP**, short for Hypertext Transfer Protocol. A message sent by a client is a **request**. The server's reply is a **response**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s01-b5",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week15/http.svg",
          "alt": "A client sends a request and receives a response.",
          "caption": "A client sends a request and receives a response.",
          "equivalent": "A client sends a request and receives a response.",
          "showEquivalent": false
        },
        {
          "id": "java21-w15-l01-s01-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What is inside the request?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Here is a simplified HTTP/1.1 request. Later versions of HTTP carry the same basic meanings using different message formats.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s01-b8",
          "type": "code",
          "contentVersion": "1.0",
          "text": "GET /api/tasks/1 HTTP/1.1\nHost: localhost:8080\nAccept: application/json",
          "language": "HTTP",
          "highlight": false
        },
        {
          "id": "java21-w15-l01-s01-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`GET` is the HTTP method. It says which kind of operation the client requests. `/api/tasks/1` identifies the resource the client wants. A **resource** is something the service makes available, such as a task.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The following lines are **headers**. A header is a named piece of extra information about a message. `Host` identifies the destination, while `Accept` tells the server the type of response the client would like.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s01-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **URL** is an address for a resource. `http://localhost:8080/api/tasks/1` contains the scheme (`http`), host (`localhost`), port (`8080`) and path (`/api/tasks/1`). `localhost` means this computer; a port is a numbered communication entry point used to reach a service. HTTPS is HTTP protected by encryption during transport. Local HTTP is fine for this fictional lab, but real credentials must travel over HTTPS.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s01-b12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Read the response",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s01-b13",
          "type": "code",
          "contentVersion": "1.0",
          "text": "HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\"id\":1,\"title\":\"Read Java\",\"completed\":false}",
          "language": "HTTP",
          "highlight": false
        },
        {
          "id": "java21-w15-l01-s01-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The number 200 is a **status code**. It describes the result of the request. `Content-Type` describes the format of the response body. The **body** is the main information carried by the message, if there is any. Here it uses JSON, the text format we met in Week 09.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s01-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The value `false` is a JSON boolean, not the string `\"false\"`. The body is not Java source code. The client can read this format without knowing which language produced it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-i01",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "HTTP conversation",
          "componentType": "week15-lab",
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
          "id": "java21-w15-c01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C01",
          "prompt": "Which HTTP message does a client send: request or response?",
          "showPrompt": true,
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
        "java21-w15-i01",
        "java21-w15-c01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "A conversation between two programs"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w15-l01-s02",
      "title": "Decide what the API should allow",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w15-l01-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Give the client a clear agreement",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **API**, or application programming interface, is a set of rules that tells one program how to use another. A web API describes the requests clients can send and the responses they can expect.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "REST is an architectural style for designing networked services. A REST-style API treats information as resources, uses standard HTTP operations and messages, and does not depend on a server remembering a client's previous request to understand the next one. This last idea is called **statelessness**. It does not mean that the database cannot store tasks. It means each request must carry the information needed to process it, including any required credentials.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **endpoint** is a particular operation at an API address, usually identified by a method and path together. We will use the following contract:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s02-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Method and path | Meaning | Successful status |\n|---|---|---|\n| GET /api/tasks?page=0&size=2 | Read a page of tasks | 200 |\n| GET /api/tasks/1 | Read task 1 | 200 |\n| POST /api/tasks | Create a task | 201 |\n| PUT /api/tasks/1 | Replace task 1's editable data | 200 |\n| DELETE /api/tasks/1 | Delete task 1 | 204 |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "POST carries the title and completed flag in its JSON body. PUT replaces those same fields; it is not a partial update. PATCH is often used for partial updates, but our lab does not implement it. GET should not intentionally change application data. Repeating an identical PUT should leave the resource in the same intended state; this property is called **idempotence**. DELETE is also idempotent in intended effect, even if a second request returns 404 rather than 204. POST creation is not necessarily idempotent: two requests can create two tasks.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s02-b7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if the request fails?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s02-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A status code is not just a number to memorize. It tells the client what happened and helps it choose its next action.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s02-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| Status | Meaning in this course |\n|---|---|\n| 200 OK | The request succeeded and returns information |\n| 201 Created | A new resource was created |\n| 204 No Content | Success with no response body |\n| 400 Bad Request | Invalid input or malformed JSON |\n| 401 Unauthorized | Required authentication is missing or invalid |\n| 403 Forbidden | The client is not allowed to perform the operation |\n| 404 Not Found | The requested task does not exist |\n| 500 Internal Server Error | An unexpected server problem occurred |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For a successful creation, our server also sends a `Location` header such as `/api/tasks/3`. This tells the client where to find the new resource. A 204 response must not carry a JSON body.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s02-b11",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week15/routes.svg",
          "alt": "Choose an operation and read the result.",
          "caption": "Choose an operation and read the result.",
          "equivalent": "Choose an operation and read the result.",
          "showEquivalent": false
        },
        {
          "id": "java21-w15-l01-s02-b12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Document before writing code",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l01-s02-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "OpenAPI is a standard, machine-readable description of HTTP APIs. It records paths, methods, request shapes and response codes. Swagger UI is a tool that can display an OpenAPI description as interactive documentation. They are related but not identical. Our package provides `openapi.yaml`; students may view it using an OpenAPI-compatible viewer. Do not send real credentials or private data to public viewers.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-i02",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "REST route explorer",
          "componentType": "week15-lab",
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
          "id": "java21-w15-c02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C02",
          "prompt": "Which status means a new resource was created?",
          "showPrompt": true,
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
        "java21-w15-i02",
        "java21-w15-c02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Decide what the API should allow"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w15-l02-s01",
      "title": "Let Spring Boot prepare the application",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w15-l02-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why do we need another tool?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We could write Java code to receive network messages, parse them, choose the correct method, and convert objects to JSON. But many applications need those same jobs. We would spend much of our time rewriting supporting code instead of solving the actual problem.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **framework** provides reusable structure and tools for building software. Spring is a Java framework. Spring Boot helps us start and configure Spring applications with sensible defaults. It does not replace Java; our classes and methods still contain the logic.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **starter** is a Maven dependency that brings together libraries for a particular job. The web starter provides the tools needed for a typical Spring MVC web application. The data JPA starter provides database-related tools. The validation starter provides tools for checking input rules.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s01-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Auto-configuration** means Spring Boot uses information about the available libraries and settings to choose suitable starting components. We can still override many of these defaults.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s01-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Prepare a project",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Open Spring Initializr at `https://start.spring.io/`. Choose Maven, Java, Java 21 and a compatible Spring Boot 3.5 release. Choose Spring Web, Spring Data JPA, Validation and H2 Database. For this course, use the supplied Maven project to avoid differences between newly generated versions and our examples. H2 is a relational database that is convenient for local practice. It is not PostgreSQL; SQL behavior can differ between databases.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Open the extracted project in your editor. In the terminal, run `mvn -version` to check Maven and Java. Then run `mvn spring-boot:run`. The first build needs access to Maven dependencies. Keep the supplied version pinned for the exercise; before a real release, review supported versions and security updates.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s01-b9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "@SpringBootApplication\npublic class TodoApplication {\n    public static void main(String[] args) {\n        SpringApplication.run(TodoApplication.class, args);\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w15-l02-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **annotation** adds information to Java code using a name beginning with `@`. `@SpringBootApplication` tells Spring Boot how to start this application, including finding components in its package and subpackages. `SpringApplication.run` starts the application and prepares the objects needed to serve requests. The web starter supplies an embedded HTTP server, so we do not need to install a separate web server for this lab.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s01-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The main class belongs in `education.more.todo`, above the other application classes. The project follows the Maven layout learned last week: application code in `src/main/java`, settings in `src/main/resources`, tests in `src/test/java`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-i03",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Starter and configuration explorer",
          "componentType": "week15-lab",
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
          "id": "java21-w15-c03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C03",
          "prompt": "Which starter supplies typical Spring MVC web support?",
          "showPrompt": true,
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
        "java21-w15-i03",
        "java21-w15-c03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Let Spring Boot prepare the application"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w15-l02-s02",
      "title": "Give objects the tools they need",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w15-l02-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Remember the library design",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Week 14, a service used a repository to read and store information. It did not need to create its own database connection every time. We want the same separation in the To-Do API.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **dependency** is something a class needs in order to do its work. Our task service needs a repository. Our controller needs the service. If the controller constructs every object itself, replacing a dependency for testing becomes difficult.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Dependency injection (DI)** means giving an object the dependencies it needs from outside that object. A **bean** is an object that Spring creates or otherwise manages. The Spring container is the part of Spring that manages these objects and their relationships.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s02-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "@Service\npublic class TaskService {\n    private final TaskRepository repository;\n\n    public TaskService(TaskRepository repository) {\n        this.repository = repository;\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w15-l02-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The constructor receives the repository rather than building it. When Spring creates a managed TaskService, it can supply a matching repository bean. With one constructor, Spring does not require an `@Autowired` annotation. If no suitable bean exists, or several match without a way to choose, startup can fail.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Inversion of control (IoC)** is the broader idea that the framework controls parts of the application's setup and execution that our own code would otherwise control. Dependency injection is one way to achieve that.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s02-b8",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week15/injection.svg",
          "alt": "Spring supplies the repository and service.",
          "caption": "Spring supplies the repository and service.",
          "equivalent": "Spring supplies the repository and service.",
          "showEquivalent": false
        },
        {
          "id": "java21-w15-l02-s02-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We can still create a service by hand in a test and give it a fake repository. The class does not need to know whether Spring or a test created it. This is one reason constructor injection is useful.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-i04",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Dependency injection explorer",
          "componentType": "week15-lab",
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
          "id": "java21-w15-c04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C04",
          "prompt": "What is giving an object its dependencies from outside called?",
          "showPrompt": true,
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
        "java21-w15-i04",
        "java21-w15-c04"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Give objects the tools they need"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w15-l02-s03",
      "title": "Follow a request through the layers",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w15-l02-s03-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **controller** receives an HTTP request and turns the result into an HTTP response. A **service** applies the application's rules. A **repository** reads and changes stored information. A **layer** is a part of an application with a particular responsibility.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s03-b2",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week15/layers.svg",
          "alt": "A request travels through controller, service and repository.",
          "caption": "A request travels through controller, service and repository.",
          "equivalent": "A request travels through controller, service and repository.",
          "showEquivalent": false
        },
        {
          "id": "java21-w15-l02-s03-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "@RestController\n@RequestMapping(\"/api/tasks\")\npublic class TaskController {\n    private final TaskService service;\n\n    public TaskController(TaskService service) {\n        this.service = service;\n    }\n\n    @GetMapping(\"/{id}\")\n    public TaskView find(@PathVariable long id) {\n        return service.find(id);\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w15-l02-s03-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This is a small excerpt from the complete controller. `@RestController` identifies a controller that returns data in the response. `@RequestMapping` supplies a common path. `@GetMapping` identifies a GET operation. The braces around `id` mark a variable part of the path. `@PathVariable` receives that part as a Java value.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s03-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose the client requests `/api/tasks/1`. Spring matches the route and passes 1 to `find`. The controller asks the service for task 1. The service asks the repository. If the task exists, the result returns through the layers. Spring's message conversion tools can turn the returned TaskView into JSON. If it does not exist, our exception handler will return 404.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l02-s03-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **DTO**, or data transfer object, is a small object used to carry information between parts of a system. Our TaskView is a response DTO. It exposes only the fields we want clients to see. We do not return the database entity directly. A DTO can also describe incoming request data; that lets us decide which fields clients may change.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-i05",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Layered request trace",
          "componentType": "week15-lab",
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
          "id": "java21-w15-c05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C05",
          "prompt": "Which layer receives HTTP requests?",
          "showPrompt": true,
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
        "java21-w15-i05",
        "java21-w15-c05"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Follow a request through the layers"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w15-l03-s01",
      "title": "Connect the service to a database",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w15-l03-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "From a Java object to a row",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You already know how to write SQL and use JDBC. Java Persistence API (now Jakarta Persistence, commonly called JPA) describes how Java objects can be mapped to relational database data. Hibernate is one implementation of that specification. The process of mapping objects to relational tables is called **object-relational mapping (ORM)**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s01-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "@Entity\n@Table(name = \"tasks\")\npublic class Task {\n    @Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;\n    @Column(nullable = false, length = 120)\n    private String title;\n    @Column(nullable = false)\n    private boolean completed;\n\n    protected Task() {}\n    public Task(String title, boolean completed) {\n        this.title = title;\n        this.completed = completed;\n    }\n    // Getters and update method in the supplied source.\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w15-l03-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **entity** is a Java class whose objects can be stored through JPA. `@Entity` marks the class. `@Table` chooses the table. `@Id` identifies the primary key and `@GeneratedValue` asks the database to generate that key. The no-argument constructor allows JPA to create instances when reading records.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s01-b5",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week15/entity.svg",
          "alt": "A Task entity maps to a tasks table row.",
          "caption": "A Task entity maps to a tasks table row.",
          "equivalent": "A Task entity maps to a tasks table row.",
          "showEquivalent": false
        },
        {
          "id": "java21-w15-l03-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Spring Data JPA helps us create repositories without writing each standard SQL operation ourselves.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s01-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "public interface TaskRepository extends JpaRepository<Task, Long> {\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w15-l03-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first type argument is the entity type. The second is the type of its ID. Spring creates an implementation at startup. The interface provides operations such as `findById`, `save`, `findAll` and `delete`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s01-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`findById` returns an Optional because a matching record may not exist. For a new task, call `save` and use the returned entity; the database assigns an ID. For editing, load the existing entity and change only the permitted fields. A transaction groups the work, as in Week 14. The reference service uses `@Transactional` for write operations and read-only transactions for reads. A transaction does not automatically solve all concurrent editing problems; a real app may also need version checks.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "ORM does not make SQL or database design unnecessary. It produces database operations behind the scenes. Inspect queries, choose sensible relationships and test on the actual database you intend to use.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-i06",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Entity and repository explorer",
          "componentType": "week15-lab",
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
          "id": "java21-w15-c06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C06",
          "prompt": "What does findById return when no record exists?",
          "showPrompt": true,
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
        "java21-w15-i06",
        "java21-w15-c06"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Connect the service to a database"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w15-l03-s02",
      "title": "Stop invalid information at the boundary",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w15-l03-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why is checking important?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A client may accidentally send an empty title or omit information. The server cannot rely on a form in the browser to check everything. Other clients may send requests directly, so our server must check its own rules.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Validation** means checking information against requirements before using it. Our API accepts a title between 1 and 120 characters that is not blank, and a required boolean completed flag.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s02-b4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "public record TaskInput(\n    @NotBlank @Size(max = 120) String title,\n    @NotNull Boolean completed\n) {}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w15-l03-s02-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A record is a compact way to represent values, as learned in Week 06. `@NotBlank` rejects null, empty and whitespace-only titles. `@Size` limits the title length. The wrapper type Boolean can represent null, so `@NotNull` helps reject a missing completion flag. Our service also enforces these rules for direct Java callers; annotations at the HTTP boundary are not a substitute for all business rules.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s02-b6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "@PostMapping\npublic ResponseEntity<TaskView> create(@Valid @RequestBody TaskInput input) {\n    TaskView result = service.create(input);\n    return ResponseEntity.created(URI.create(\"/api/tasks/\" + result.id()))\n        .body(result);\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w15-l03-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`@RequestBody` tells Spring to read the body into a Java object. `@Valid` asks it to check the validation annotations. `ResponseEntity` lets us choose the HTTP status, headers and body. The complete project rejects unknown JSON properties and type coercion for booleans, so invalid field types and unexpected properties are treated as invalid input.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s02-b8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Give errors a consistent shape",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s02-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When a task is missing, the service throws a TaskNotFound exception. A class marked `@RestControllerAdvice` can handle exceptions from controllers. It is a specialized form of `@ControllerAdvice` that writes the returned data into the response body. `@ExceptionHandler` selects which exception a method handles.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A 404 response might look like this:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s02-b11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "{\"code\":\"NOT_FOUND\",\"message\":\"Task does not exist\"}",
          "language": "JSON",
          "highlight": false
        },
        {
          "id": "java21-w15-l03-s02-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Our 400 errors use the same shape with `INVALID_INPUT`. Do not include database credentials, stack traces, file paths or secret tokens in responses. A client needs a useful description, not sensitive internal details. Unexpected failures should remain failures; do not catch everything and return 200.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s02-b13",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week15/validation.svg",
          "alt": "Input checks decide whether the service is called.",
          "caption": "Input checks decide whether the service is called.",
          "equivalent": "Input checks decide whether the service is called.",
          "showEquivalent": false
        },
        {
          "id": "java21-w15-i07",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Validation gate",
          "componentType": "week15-lab",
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
          "id": "java21-w15-c07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C07",
          "prompt": "What status should a blank title produce?",
          "showPrompt": true,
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
        "java21-w15-i07",
        "java21-w15-c07"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Stop invalid information at the boundary"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w15-l03-s03",
      "title": "Send large lists in smaller pieces",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w15-l03-s03-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine the To-Do application contains ten thousand tasks. Sending all of them in one response can waste memory, bandwidth and time. The client usually only needs a few at a time.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Pagination** means dividing a collection of results into smaller pages. We use page numbers starting at zero. `page=0&size=2` requests the first two records; `page=1&size=2` requests the next two. The size is limited to 1–50 and the page number to 0–10000 for this exercise. Requests outside these limits return 400.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s03-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Page<Task> result = repository.findAll(\n    PageRequest.of(page, size, Sort.by(\"id\"))\n);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w15-l03-s03-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`PageRequest` describes the requested page and ordering. `Page` contains the matching items and information about the number of results. Sort by a stable, unique field such as ID so results have a predictable order for unchanged data. If new records are inserted or deleted between requests, offset-based pages can still shift. More advanced systems can use cursor-based pagination; we do not implement that here.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s03-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Our response uses a custom DTO with `items`, `page`, `size`, `totalElements` and `totalPages`. It does not expose the framework's internal Page JSON layout.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l03-s03-b6",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week15/pages.svg",
          "alt": "Five tasks divided into pages of two.",
          "caption": "Five tasks divided into pages of two.",
          "equivalent": "Five tasks divided into pages of two.",
          "showEquivalent": false
        },
        {
          "id": "java21-w15-l03-s03-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For five tasks, a page size of two gives three pages. The last has one item. Asking for page 3 gives an empty list with a successful status. Asking for a negative page gives 400. These are different situations: a valid request with no results and an invalid request.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-i08",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Pagination explorer",
          "componentType": "week15-lab",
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
          "id": "java21-w15-c08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C08",
          "prompt": "For five tasks and size 2, how many items are on page 2?",
          "showPrompt": true,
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
        "java21-w15-i08",
        "java21-w15-c08"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Send large lists in smaller pieces"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w15-l04-s01",
      "title": "Settings and security belong in the design",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w15-l04-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Separate code from settings",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l04-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Configuration** is information that controls how an application runs, such as its port or database address. It should not require changing Java source code for each environment. A Spring **profile** is a named set of configuration choices. A local profile can use H2 while a deployed application uses a separately configured database.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l04-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The supplied `application.properties` binds the classroom service to `127.0.0.1`, a loopback address accessible from the same machine, and uses a local file-backed H2 database. A test profile uses an in-memory H2 database, which loses its information when the test process ends. The application is not a hosted multi-user service.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l04-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **environment variable** is a named value supplied to a running program by its operating environment. Real passwords and API credentials are secrets. Store them in an approved secret manager or injected environment settings, not in Java code, the Git repository, logs or sample requests. In a real PostgreSQL profile, values such as `${DB_URL}` and `${DB_PASSWORD}` can be supplied at runtime. Use separate least-privilege database credentials and migration scripts for a real deployment rather than relying on automatic schema updates.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l04-s01-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Who may use the application?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l04-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Authentication means verifying who a user is. Authorization means deciding what that authenticated user is allowed to do. For example, a student may be allowed to edit their own task but not a classmate's task. A server must check ownership for each relevant operation; hiding a button in the browser does not enforce permission.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l04-s01-b7",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week15/security.svg",
          "alt": "Identity check followed by permission check.",
          "caption": "Identity check followed by permission check.",
          "equivalent": "Identity check followed by permission check.",
          "showEquivalent": false
        },
        {
          "id": "java21-w15-l04-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A password hash is a one-way representation used to verify a password without keeping the original password. Use established password encoders, such as the adaptive encoders available in Spring Security, with a unique salt and appropriate cost. A salt is random data used to make identical passwords produce different stored representations. Never store plaintext passwords or invent a password hashing algorithm.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l04-s01-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A JSON Web Token (JWT) is a compact format for carrying claims, which are statements about a subject or other properties. A signed JWT can help a server verify that the claims came from an expected issuer and have not been altered. Signed does not mean encrypted: do not put passwords or secrets in it. A real server must verify the signature, allowed algorithm, expiration, issuer and intended audience using maintained security libraries. It must also apply authorization rules. A token is not a replacement for HTTPS or a complete access-control design.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l04-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For this week, security is conceptual. The supplied To-Do project has no login, no users and no token issuance. Do not publish it on a public host. Production deployment needs a reviewed authentication mechanism, object-level access rules, secure credential management, transport protection, CSRF protections where applicable, and tests. The next experiment uses imaginary identities and permissions only; it does not generate or send real tokens.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-i09",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Identity and permission explorer",
          "componentType": "week15-lab",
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
          "id": "java21-w15-c09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C09",
          "prompt": "Which checks permission: authentication or authorization?",
          "showPrompt": true,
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
        "java21-w15-i09",
        "java21-w15-c09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Settings and security belong in the design"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w15-l04-s02",
      "title": "Check the API before someone depends on it",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w15-l04-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Start with a manual request",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l04-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Postman is a tool for constructing HTTP requests and examining responses. Start the local classroom service, then create a request with method GET and address `http://localhost:8080/api/tasks?page=0&size=2`. Send it and inspect the status, headers and JSON. To create a task, choose POST, the path `/api/tasks`, and a raw JSON body with Content-Type application/json:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l04-s02-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "{\"title\":\"Read Java\",\"completed\":false}",
          "language": "JSON",
          "highlight": false
        },
        {
          "id": "java21-w15-l04-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expect 201 and a Location header. Copy the returned ID into a GET request. Do not assume IDs always start at 1 in your file database. Try an empty title, a missing task and an invalid page size. Confirm that the response code matches the API contract. The package contains a Postman collection for the same local service; it carries no credentials.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l04-s02-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Automate the check",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l04-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Week 13, you learned how to test Java methods. Now we need to check what happens at the HTTP boundary. **MockMvc** is a Spring testing tool that exercises Spring MVC request handling without starting a real HTTP server. It can test routing, validation, JSON and status codes. It does not by itself prove that a deployed network service is reachable.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l04-s02-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "mvc.perform(post(\"/api/tasks\")\n        .contentType(MediaType.APPLICATION_JSON)\n        .content(\"{\\\"title\\\":\\\"Read Java\\\",\\\"completed\\\":false}\"))\n    .andExpect(status().isCreated())\n    .andExpect(jsonPath(\"$.title\").value(\"Read Java\"));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w15-l04-s02-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`perform` sends a simulated request through the application. `andExpect` checks a result. `jsonPath` selects information inside JSON. Here `$.title` selects the title property. The supplied integration tests use `@SpringBootTest`, `@AutoConfigureMockMvc` and a test profile to exercise the controller, service and repository with an isolated H2 database. A smaller controller test can use `@WebMvcTest` with a mocked service when we only want to test the web layer.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-l04-s02-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Run `mvn clean verify` from the project directory. Inspect failures before changing code. The test suite covers successful CRUD operations, invalid input, missing records, pagination and persistence through the repository. Test against PostgreSQL separately before replacing H2 in production.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-c10",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C10",
          "prompt": "Which Spring tool tests MVC request handling without an actual HTTP server?",
          "showPrompt": true,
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
        "java21-w15-c10"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Check the API before someone depends on it"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w15-lab01-brief",
      "title": "Guided laboratory — Build a To-Do API with a database",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w15-lab01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Build and test the database-backed To-Do API.",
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
          "filename": "TodoService.java",
          "starter": "",
          "runInstructions": "Use the supplied Maven starter on Java 21. Run the classroom API on loopback and submit your source and test evidence for instructor review."
        },
        {
          "id": "java21-w15-lab01-brief-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use `lab-todo` as the starting project. It contains an application class, entity, DTOs, repository and a deliberately incomplete service and controller. Work in small steps. Run on the loopback address only and use fictional data.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-lab01-brief-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "1. Start the project and inspect the folder layout. Read the entity and explain why the ID is generated.\n2. Add service methods for creating a task, finding a task, listing tasks, replacing editable fields and deleting a task. Use the repository instead of a second in-memory list. Map each saved entity to a TaskView.\n3. Complete controller routes using the API contract. A successful POST returns 201 and Location; GET and PUT return 200; DELETE returns 204. Handle missing IDs with 404.\n4. Create two tasks using the local API client. Read them, update one and delete the other. Restart the application and confirm the remaining task still exists in the file database. Do not expect the separate test database to persist across test runs.\n5. Write a test for each successful operation and a missing ID. Keep the test database isolated. Explain which part of each test checks the result.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-lab01-brief-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Deliver source code, a short README, sample request/response pairs and test output. Do not submit your real database files or any credentials.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-lab01-brief-b5",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download the Spring Boot starter, OpenAPI and Postman files",
          "href": "/img/courses/java21/week15/todo-api-starter.zip"
        }
      ],
      "requiredActivityIds": [
        "java21-w15-lab01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Guided laboratory — Build a To-Do API with a database"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w15-practice",
      "title": "Practice set",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w15-p01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P01",
          "prompt": "Give the header that describes the body format.",
          "showPrompt": true,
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
          "id": "java21-w15-p02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P02",
          "prompt": "Choose the method for replacing a task: GET, POST or PUT.",
          "showPrompt": true,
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
          "id": "java21-w15-p03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P03",
          "prompt": "What status and body does successful DELETE return?",
          "showPrompt": true,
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
          "id": "java21-w15-p04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P04",
          "prompt": "Explain why constructor injection helps testing.",
          "showPrompt": true,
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
          "id": "java21-w15-p05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P05",
          "prompt": "Which annotation marks the JPA primary key?",
          "showPrompt": true,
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
          "id": "java21-w15-p06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P06",
          "prompt": "A task has a missing completed field. What status is expected?",
          "showPrompt": true,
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
          "id": "java21-w15-p07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P07",
          "prompt": "Find the offset for page 3, size 5.",
          "showPrompt": true,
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
          "id": "java21-w15-p08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P08",
          "prompt": "What status should an authenticated user without permission receive?",
          "showPrompt": true,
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
          "id": "java21-w15-p09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P09",
          "prompt": "Explain why a database password must not be committed to Git.",
          "showPrompt": true,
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
          "id": "java21-w15-practice-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Work through these before the quiz. Predict results first, then verify using the local classroom app where appropriate.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w15-p01",
        "java21-w15-p02",
        "java21-w15-p03",
        "java21-w15-p04",
        "java21-w15-p05",
        "java21-w15-p06",
        "java21-w15-p07",
        "java21-w15-p08",
        "java21-w15-p09"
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
      "id": "java21-w15-quiz",
      "title": "Weekly quiz",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w15-quiz-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submit each answer to receive feedback. The existing 80% mastery target applies. Repeat the quiz after reviewing topics you did not understand.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-weekly-quiz",
          "type": "checkpoint",
          "contentVersion": "1.0",
          "title": "Weekly quiz",
          "grading": "server",
          "threshold": 0.8,
          "format": "lesson-markdown",
          "questions": [
            {
              "id": "q01",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which method is used to read a resource?"
            },
            {
              "id": "q02",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which header points to the created resource?"
            },
            {
              "id": "q03",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Does statelessness prevent storing tasks in a database? Enter yes or no."
            },
            {
              "id": "q04",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What is a Spring-managed object called?"
            },
            {
              "id": "q05",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which annotation identifies a REST controller?"
            },
            {
              "id": "q06",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which tool maps entities to relational tables: JPA or HTTP?"
            },
            {
              "id": "q07",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which annotation asks Spring to validate a request DTO?"
            },
            {
              "id": "q08",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which status indicates a missing task?"
            },
            {
              "id": "q09",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Is a signed JWT necessarily encrypted? Enter yes or no."
            },
            {
              "id": "q10",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What is a one-way password representation called?"
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w15-weekly-quiz"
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
      "id": "java21-w15-assignment",
      "title": "Assignment — Make your To-Do API reliable",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w15-a01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Add validation, error handling and pagination.",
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
          "filename": "TodoController.java",
          "starter": "",
          "runInstructions": "Use the supplied Maven starter on Java 21. Run the classroom API on loopback and submit your source and test evidence for instructor review."
        },
        {
          "id": "java21-w15-assignment-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Extend the laboratory rather than creating an unrelated project. Your final API must validate all input, give consistent error messages and return pages of tasks.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-assignment-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Requirements:** reject blank, missing or too-long titles and missing or incorrect completion flags; reject malformed JSON and unexpected fields; use a consistent 400 error body; return 404 for missing tasks; preserve 201 with Location and 204 without a body; accept page 0–10000 and size 1–50; sort by ID; return an empty result for a page beyond the end; use DTOs, a service and a JPA repository; keep the data in the database. Write tests covering successful and rejected requests, not just screenshots. Update your OpenAPI description so it agrees with the implementation. Do not add public access or real user data to the classroom application.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-assignment-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Marking:** correct CRUD and status codes 25%; validation and safe errors 25%; pagination and ordering 20%; meaningful tests 20%; documentation and layer separation 10%. See the private rubric for grading detail. Use the established course assignment weight.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w15-assignment-b5",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download the Spring Boot starter, OpenAPI and Postman files",
          "href": "/img/courses/java21/week15/todo-api-starter.zip"
        }
      ],
      "requiredActivityIds": [
        "java21-w15-a01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Assignment — Make your To-Do API reliable"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w15-review",
      "title": "Teach it back",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w15-t01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "T01",
          "prompt": "Explain the complete create-task request and why authentication is not authorization.",
          "showPrompt": true,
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
          "id": "java21-w15-review-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Explain the journey of a request to create a task. Start with the HTTP message, then explain what the controller, validation, service, repository and database each do. Finish with the response and one reason authentication alone does not guarantee authorization.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w15-t01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Teach it back"
        }
      ],
      "contentVersion": "1.0"
    }
  ],
  "groups": [
    {
      "id": "java21-w15-group-1",
      "title": "Week introduction",
      "screenIds": [
        "java21-w15-intro"
      ]
    },
    {
      "id": "java21-w15-group-2",
      "title": "Lesson 15.1 — How programs talk across the web",
      "screenIds": [
        "java21-w15-l01-s01",
        "java21-w15-l01-s02"
      ]
    },
    {
      "id": "java21-w15-group-3",
      "title": "Lesson 15.2 — Build your first Spring Boot service",
      "screenIds": [
        "java21-w15-l02-s01",
        "java21-w15-l02-s02",
        "java21-w15-l02-s03"
      ]
    },
    {
      "id": "java21-w15-group-4",
      "title": "Lesson 15.3 — Store data and handle errors",
      "screenIds": [
        "java21-w15-l03-s01",
        "java21-w15-l03-s02",
        "java21-w15-l03-s03"
      ]
    },
    {
      "id": "java21-w15-group-5",
      "title": "Lesson 15.4 — Configure, protect and test the API",
      "screenIds": [
        "java21-w15-l04-s01",
        "java21-w15-l04-s02"
      ]
    },
    {
      "id": "java21-w15-group-6",
      "title": "Guided laboratory — Build a To-Do API with a database",
      "screenIds": [
        "java21-w15-lab01-brief"
      ]
    },
    {
      "id": "java21-w15-group-7",
      "title": "Practice set",
      "screenIds": [
        "java21-w15-practice"
      ]
    },
    {
      "id": "java21-w15-group-8",
      "title": "Weekly quiz",
      "screenIds": [
        "java21-w15-quiz"
      ]
    },
    {
      "id": "java21-w15-group-9",
      "title": "Assignment — Make your To-Do API reliable",
      "screenIds": [
        "java21-w15-assignment"
      ]
    },
    {
      "id": "java21-w15-group-10",
      "title": "Teach it back",
      "screenIds": [
        "java21-w15-review"
      ]
    }
  ]
};
