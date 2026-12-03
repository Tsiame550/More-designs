export const java21Week12 = {
  "id": "java21-w12",
  "title": "Concurrency",
  "contentVersion": "1.0",
  "lessons": [
    {
      "id": "java21-w12-intro",
      "title": "Java Programming — Week 12: Concurrency",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-intro-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Volume III | Java 21 | Clarity-First Edition | Suggested study: 10–12 hours, plus assignment**",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-intro-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a program that reads a large file. While it waits for the file, you still want its interface to respond. Or imagine a library that receives several requests to borrow books. Two requests may reach it at almost the same time. How can the program do overlapping work without losing information?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-intro-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "So far, most of our programs have followed one sequence of instructions. This week we will learn how to organize more than one sequence, how to share information safely, and how to wait for results. We will also learn why adding more threads does not automatically make a program faster.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-intro-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use Java 21. The runnable companion file is `examples/ConcurrencyDemo.java`. Code snippets inside a method may need imports from `java.util.concurrent`, `java.util.concurrent.atomic`, `java.util.concurrent.locks` and `java.util`. The experiments are controlled teaching simulations, not actual JVM scheduling. Real thread output may vary between runs. Never use a sleep duration as proof that another thread has finished.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-intro-b5",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download ConcurrencyDemo.java",
          "href": "/img/courses/java21/week12/examples/ConcurrencyDemo.java"
        },
        {
          "id": "java21-w12-runnable-example",
          "type": "code",
          "contentVersion": "1.0",
          "language": "Java",
          "highlight": true,
          "runnableJava": true,
          "text": "import java.util.*;\nimport java.util.concurrent.*;\nimport java.util.concurrent.atomic.AtomicInteger;\nimport java.util.concurrent.locks.*;\npublic class Main {\n    static class StopFlag {\n        private volatile boolean stopped;\n        void requestStop() { stopped = true; }\n        boolean isStopped() { return stopped; }\n    }\n    static class LockedCounter {\n        private final Lock lock = new ReentrantLock();\n        private int value;\n        int increment() {\n            lock.lock();\n            try { return ++value; }\n            finally { lock.unlock(); }\n        }\n    }\n    static int atomicCount(int times) throws InterruptedException {\n        AtomicInteger count = new AtomicInteger();\n        Runnable job = () -> { for (int i=0;i<times;i++) count.incrementAndGet(); };\n        Thread a = new Thread(job), b = new Thread(job);\n        a.start(); b.start(); a.join(); b.join(); return count.get();\n    }\n    static int mapCount() throws InterruptedException {\n        ConcurrentHashMap<String,Integer> map = new ConcurrentHashMap<>();\n        Runnable job = () -> map.merge(\"Book\", 1, Integer::sum);\n        Thread a = new Thread(job), b = new Thread(job);\n        a.start(); b.start(); a.join(); b.join(); return map.get(\"Book\");\n    }\n    static int futureValue() throws Exception {\n        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {\n            Callable<Integer> task = () -> 20 + 30;\n            return pool.submit(task).get();\n        }\n    }\n    static int chainValue() {\n        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {\n            var price = CompletableFuture.supplyAsync(() -> 100, pool);\n            return price.thenApply(n -> n + 20).join();\n        }\n    }\n    static boolean virtualTask() throws Exception {\n        try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {\n            return executor.submit(() -> Thread.currentThread().isVirtual()).get();\n        }\n    }\n    public static void main(String[] args) throws Exception {\n        Runnable task = () -> System.out.println(\"Worker\");\n        Thread worker = new Thread(task);\n        worker.start(); System.out.println(\"Main\"); worker.join();\n        System.out.println(\"Done\");\n        System.out.println(\"Atomic count: \" + atomicCount(1000));\n        System.out.println(\"Map count: \" + mapCount());\n        System.out.println(\"Future: \" + futureValue());\n        System.out.println(\"Chain: \" + chainValue());\n        System.out.println(\"Virtual: \" + virtualTask());\n        System.out.println(\"Recovered: \" + CompletableFuture.<Integer>failedFuture(new IllegalArgumentException()).exceptionally(e -> 0).join());\n    }\n}"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Java Programming — Week 12: Concurrency"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w12-l01-s01",
      "title": "Processes, threads and tasks",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-l01-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if one job has to wait?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose a shop employee must check a delivery that will arrive in ten minutes. They do not need to stand at the door doing nothing for ten minutes. They can answer questions while waiting. A computer program can also arrange for other work to make progress during a wait.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "When you start a program, the operating system provides a running environment for it. A **process** is a running instance of a program, with its own resources and normally its own address space (the range of memory addresses available to that process). Two separate processes do not normally share ordinary variables directly.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **thread** is a sequence of instructions that can run within a process. Each thread has its own sequence of method calls and local variables. Threads in the same Java process can access the same objects. This makes sharing useful, but it also creates new problems.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s01-b5",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week12/threads.svg",
          "alt": "Two processes and threads with shared objects.",
          "caption": "Two processes and threads with shared objects.",
          "equivalent": "Two processes and threads with shared objects.",
          "showEquivalent": false
        },
        {
          "id": "java21-w12-l01-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Concurrency** means arranging tasks so their progress can overlap in time. **Parallelism** means actually doing work at the same time, for example on two processor cores. A core is a part of a processor that can execute instructions. Even one core can support concurrency by switching between threads. The scheduler is the part of the execution system that chooses which runnable thread gets to run.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s01-b7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Describe work and start a thread",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **task** is a piece of work we want to perform. Java's `Runnable` interface describes a task that returns no result. It has one method, `run()`. Recall from Week 11 that a lambda is a short way to describe the behavior of a functional interface.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s01-b9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Runnable task = () -> System.out.println(\"Worker\");\nThread worker = new Thread(task);\nworker.start();\nSystem.out.println(\"Main\");\nworker.join();",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w12-l01-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first line describes work. It does not begin a new thread. The second line creates a Thread object. Calling `start()` asks Java to start a new thread that calls the task's `run()` method. Meanwhile the thread running `main` can print its own message.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s01-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`join()` waits for the worker to finish. We will look at waiting in the next screen. Because join may be interrupted, this example belongs inside a method that declares `throws InterruptedException` or handles that exception.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s01-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The two messages can appear in either order. There is no guarantee that the worker prints first simply because `start()` appears first. Calling `worker.run()` directly is different: it calls an ordinary method on the current thread. It does not start another thread. A Thread can be started only once; create another Thread object if you need a new run.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s01-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You can also extend Thread and override run, but keeping the task separate as a Runnable usually makes it easier to reuse the work with other execution tools later.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s01-b14",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s01-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose a possible execution order. Follow the two threads and observe when the final message can appear. The model illustrates allowed orders, not a prediction of the operating system.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-i01",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Thread schedule explorer",
          "componentType": "week12-lab",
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
          "id": "java21-w12-l01-s01-b17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C01:** Which method starts a new thread: `start()` or `run()`?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-c01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C01",
          "prompt": "Which method starts a new thread: start() or run()?",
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
        "java21-w12-i01",
        "java21-w12-c01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Processes, threads and tasks"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w12-l01-s02",
      "title": "What happens during a thread's life?",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-l01-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A worker can be waiting without being finished",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A thread may be ready to run, waiting for another thread or finished. Java gives us names for these situations. A **thread state** is a description of a thread's current execution status. Java's `Thread.State` has six values:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| State | Meaning |\n|---|---|\n| NEW | The Thread object exists but has not been started. |\n| RUNNABLE | It is running or ready to run. Java does not separate those two here. |\n| BLOCKED | It is waiting to enter a synchronized block or method because another thread holds the required monitor lock. |\n| WAITING | It is waiting without a fixed time limit, for example in an untimed join. |\n| TIMED_WAITING | It is waiting with a time limit, for example during sleep. |\n| TERMINATED | Its run method has finished, normally or due to an uncaught exception. |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A monitor lock is a Java object-associated permission that only one thread can own at a time. We will examine locks in Lesson 12.2. The state names are observations, not a reliable way to coordinate tasks. A thread can change state immediately after you read it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s02-b5",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week12/lifecycle.svg",
          "alt": "A simplified thread life cycle.",
          "caption": "A simplified thread life cycle.",
          "equivalent": "A simplified thread life cycle.",
          "showEquivalent": false
        },
        {
          "id": "java21-w12-l01-s02-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Waiting for time versus waiting for work",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s02-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Thread worker = new Thread(() -> {\n    System.out.println(\"Work complete\");\n});\nworker.start();\nworker.join();\nSystem.out.println(\"Continue\");",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w12-l01-s02-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Here Continue is printed only after the worker finishes. `Thread.sleep(100)` instead asks the current thread to pause for about 100 milliseconds (one tenth of a second), subject to scheduling and interruption. It does not wait for a particular job. A sleeping thread does not release locks it already holds.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s02-b9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Asking a worker to stop",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We sometimes want to cancel work. Java provides **interruption**, a cooperative request to a thread. Calling `interrupt()` does not forcibly kill the thread. It sets its interruption status; operations such as sleep and join can respond by throwing InterruptedException and clearing that status.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s02-b11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Runnable task = () -> {\n    try {\n        Thread.sleep(100);\n        System.out.println(\"Finished\");\n    } catch (InterruptedException e) {\n        Thread.currentThread().interrupt();\n        return;\n    }\n};\nThread worker = new Thread(task);\nworker.start();\nworker.interrupt();\nworker.join();",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w12-l01-s02-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If sleep is interrupted, the catch block restores the interruption status and leaves the task. Restoring the status is useful when you cannot pass the exception to a caller. If your method can declare InterruptedException, you may let it travel to its caller instead. Do not silently swallow it. A worker doing computation can periodically check `Thread.currentThread().isInterrupted()` and return when appropriate. Work that finishes before the request may already be done. Cancellation is a request, not a guaranteed immediate stop.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s02-b13",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Try it yourself",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l01-s02-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Compare waiting for a worker, sleeping and interrupting a waiting worker. Predict the status or result before stepping through the model.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-i02",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Waiting and interruption",
          "componentType": "week12-lab",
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
          "id": "java21-w12-l01-s02-b16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C02:** Does `Thread.sleep()` guarantee another thread has finished? Answer yes or no.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-c02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C02",
          "prompt": "Does Thread.sleep() guarantee another thread has finished? Answer yes or no.",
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
        "java21-w12-i02",
        "java21-w12-c02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "What happens during a thread's life?"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w12-l02-s01",
      "title": "When two workers change one value",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-l02-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Two requests for the same counter",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine our program counts how many books have been returned. The counter starts at zero. Two workers each need to add one. We expect a final value of two.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s01-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class Counter {\n    int count = 0;\n    void increment() {\n        count++;\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w12-l02-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Although count++ is written as one instruction, the change involves reading the old value, calculating the new value and storing it. Java does not guarantee that these three actions form one indivisible operation. **Atomicity** means an operation appears to happen as one indivisible action with respect to other relevant operations.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s01-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine worker A reads zero. Before it stores anything, worker B also reads zero. Both calculate one. A stores one; B stores one. We have lost an increment.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s01-b6",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week12/race.svg",
          "alt": "Two increments that lose one update.",
          "caption": "Two increments that lose one update.",
          "equivalent": "Two increments that lose one update.",
          "showEquivalent": false
        },
        {
          "id": "java21-w12-l02-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **race condition** occurs when correctness depends on the timing or ordering of operations that are not properly coordinated. A **data race** has a more precise Java meaning: two threads access the same variable, at least one writes, and the accesses are not ordered by the required memory-model relationship. The memory model is the set of Java rules about what values threads may see and which actions must be ordered. A data race can be a cause of a race condition, but the terms are not identical.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The lost update is one possible result, not a promise that a real run always produces one. Running the program many times and seeing two does not prove that the code is correct. We must make the shared operation safe by design.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s01-b9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Follow two increments",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use the experiment to compare an interleaved schedule (instructions from different threads mixed together), a sequential schedule and a protected schedule. Watch the separate temporary values held by the workers.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-i03",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Lost update visualizer",
          "componentType": "week12-lab",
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
          "id": "java21-w12-l02-s01-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C03:** If both workers read 0 before either writes and both store 1, what is the final count?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-c03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C03",
          "prompt": "If both workers read 0 before either writes and both store 1, what is the final count?",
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
        "java21-w12-i03",
        "java21-w12-c03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "When two workers change one value"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w12-l02-s02",
      "title": "Locks, visibility and volatile",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-l02-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Let only one worker change the counter at a time",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **critical section** is a group of instructions that accesses shared information and must be protected from conflicting work. A lock acts like permission to enter that section. In Java, `synchronized` allows one thread at a time to own a chosen object's monitor lock.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s02-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class SafeCounter {\n    private int count;\n\n    synchronized void increment() {\n        count++;\n    }\n\n    synchronized int get() {\n        return count;\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w12-l02-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For an instance method, synchronized uses the monitor of the object on which the method is called. If two threads call increment on the same SafeCounter, only one may hold that monitor at a time. Different SafeCounter objects have different monitors. Synchronize the read as well as the write so both follow the same protection rule.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s02-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A synchronized block lets you choose the object used for locking. Use a private final lock object when you want to prevent unrelated code from locking it. Java releases a monitor when a synchronized block exits, even if an exception occurs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s02-b6",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week12/lock.svg",
          "alt": "One worker owns the lock and another waits.",
          "caption": "One worker owns the lock and another waits.",
          "equivalent": "One worker owns the lock and another waits.",
          "showEquivalent": false
        },
        {
          "id": "java21-w12-l02-s02-b7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Will a worker see a change made elsewhere?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s02-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Visibility** means whether one thread can observe a value written by another thread. Java gives ordering and visibility guarantees through a relation called **happens-before**. If an action happens-before another, the memory model guarantees that the effects of the first are visible to the second as required by the rules. For example, releasing a monitor happens-before a later acquisition of that same monitor. Work before start is visible to the started thread, and a thread's actions are visible to a thread after it successfully joins it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s02-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The keyword `volatile` provides visibility and ordering guarantees for accesses to a particular field. It is useful for a simple flag shared between threads.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s02-b10",
          "type": "code",
          "contentVersion": "1.0",
          "text": "class StopFlag {\n    private volatile boolean stopped;\n    void requestStop() { stopped = true; }\n    boolean isStopped() { return stopped; }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w12-l02-s02-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A write to a volatile field happens-before a subsequent read of that field. But `volatile int count` does not make count++ atomic. A read and a write can still be separated by another thread's update. Do not use volatile as a replacement for a lock when several actions must be protected together.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s02-b12",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A lock we control explicitly",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s02-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`ReentrantLock` is a lock object with methods `lock()` and `unlock()`. Reentrant means the same thread can acquire a lock it already holds; it must release it the same number of times. This is also true of synchronized monitors.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s02-b14",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Lock lock = new ReentrantLock();\nlock.lock();\ntry {\n    // Read and update shared information here.\n} finally {\n    lock.unlock();\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w12-l02-s02-b15",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The finally block ensures we release the lock even if a problem occurs. Unlike synchronized, an explicit lock does not automatically release itself when the code block ends. ReentrantLock also offers `tryLock()` (try without waiting forever) and `lockInterruptibly()` (allow interruption while waiting). Use synchronized when its simpler behavior fits; use an explicit lock when you need its extra features. Never hold a lock longer than needed. Avoid sleeping or waiting for unrelated work while holding it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-i04",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Visibility and lock explorer",
          "componentType": "week12-lab",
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
          "id": "java21-w12-l02-s02-b17",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C04:** Does declaring count volatile make count++ atomic? Answer yes or no.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-c04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C04",
          "prompt": "Does declaring count volatile make count++ atomic? Answer yes or no.",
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
        "java21-w12-i04",
        "java21-w12-c04"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Locks, visibility and volatile"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w12-l02-s03",
      "title": "Atomic values and concurrent collections",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-l02-s03-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Use a tool that already protects one operation",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Sometimes we only need to increment a shared number. Java provides **atomic classes**, whose methods offer indivisible operations on a value. `AtomicInteger` holds an int value and offers methods such as incrementAndGet.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s03-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "AtomicInteger count = new AtomicInteger(0);\nint updated = count.incrementAndGet();\nSystem.out.println(updated);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w12-l02-s03-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The method increments the value and returns the new number atomically. `getAndIncrement()` increments it but returns the old number. `compareAndSet(expected, update)` changes the value only if the current value matches expected and reports whether it succeeded. It is a single atomic check-and-change. Two separate calls to get and set are not one atomic action.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s03-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A shared collection",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s03-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Last week we used HashMap to look up information by key. HashMap is not designed for unsynchronized concurrent updates. A **concurrent collection** is a collection designed to support specified operations from multiple threads safely. `ConcurrentHashMap` is a map that supports concurrent reads and updates. It does not accept null keys or values.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s03-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "ConcurrentHashMap<String, Integer> counts =\n    new ConcurrentHashMap<>();\ncounts.merge(\"Book\", 1, Integer::sum);\ncounts.merge(\"Book\", 1, Integer::sum);\nSystem.out.println(counts.get(\"Book\"));",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w12-l02-s03-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: `2`. The merge operation inserts the value when the key is absent or combines the old and new value when it is present. For ConcurrentHashMap this update is atomic for that key. A separate get followed by put can still lose an update. Keep the combining function short and do not modify the same map from inside it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l02-s03-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A concurrent map is not a transaction system. If you need to transfer a value between two keys and preserve a rule involving both keys, you need a wider coordination plan. Its iterators can reflect some changes made during traversal; they are not a fixed snapshot of the whole map. The size can change while you use it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-i05",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Atomic operations and map updates",
          "componentType": "week12-lab",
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
          "id": "java21-w12-l02-s03-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C05:** Which AtomicInteger method returns the new value after incrementing: `incrementAndGet()` or `getAndIncrement()`?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-c05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C05",
          "prompt": "Which AtomicInteger method returns the new value after incrementing: incrementAndGet() or getAndIncrement()?",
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
        "java21-w12-i05",
        "java21-w12-c05"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Atomic values and concurrent collections"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w12-l03-s01",
      "title": "Executors and thread pools",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-l03-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why not create one new thread for every little job?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l03-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a school receives 100 requests to print student cards. Creating 100 separate employees for these requests would be wasteful. We can give a smaller group of employees a queue of jobs.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l03-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **thread pool** is a group of reusable worker threads that execute tasks. An **executor** is a tool that accepts tasks and arranges their execution. Java's ExecutorService adds methods for submitting tasks, waiting for results and shutting down the service.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l03-s01-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week12/pool.svg",
          "alt": "Tasks wait in a queue while workers execute them.",
          "caption": "Tasks wait in a queue while workers execute them.",
          "equivalent": "Tasks wait in a queue while workers execute them.",
          "showEquivalent": false
        },
        {
          "id": "java21-w12-l03-s01-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "try (ExecutorService pool =\n         Executors.newFixedThreadPool(2)) {\n    pool.submit(() -> System.out.println(\"A\"));\n    pool.submit(() -> System.out.println(\"B\"));\n    pool.submit(() -> System.out.println(\"C\"));\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w12-l03-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The fixed pool uses at most two worker threads for active tasks. A third task may wait until a worker becomes available. The order of printed messages is not guaranteed. In Java 21 ExecutorService implements AutoCloseable, so try-with-resources closes the service and waits for accepted tasks to finish. This is suitable for short, bounded tasks. Real services need a planned shutdown policy and time limits. `shutdown()` stops accepting new work but lets accepted tasks finish; `awaitTermination()` waits up to a specified time. `shutdownNow()` attempts to interrupt running work and returns tasks that have not started, but it cannot guarantee immediate termination.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l03-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The convenience fixed pool uses an unbounded waiting queue. If work arrives faster than it can finish, pending tasks can grow without limit. A production service may use a ThreadPoolExecutor with a bounded queue and an explicit rejection policy. We will not submit unbounded work in this course.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-i06",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Thread pool scheduler",
          "componentType": "week12-lab",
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
          "id": "java21-w12-l03-s01-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C06:** A fixed pool has two workers and all tasks need a worker. How many tasks can be running at once at most?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-c06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C06",
          "prompt": "A fixed pool has two workers and all tasks need a worker. How many tasks can be running at once at most?",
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
        "java21-w12-i06",
        "java21-w12-c06"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Executors and thread pools"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w12-l03-s02",
      "title": "Callable and Future",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-l03-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "We want an answer back from a worker",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l03-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Runnable does not return a result. Sometimes the task is a calculation and we want its answer. `Callable<V>` describes a task that returns a value of type V and may throw a checked exception. A checked exception is one the compiler requires us to handle or declare.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l03-s02-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "try (ExecutorService pool =\n         Executors.newFixedThreadPool(2)) {\n    Callable<Integer> task = () -> 20 + 30;\n    Future<Integer> result = pool.submit(task);\n    System.out.println(result.get());\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w12-l03-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **Future** is a handle to a result that may not be ready yet. Submitting a Callable gives us a Future. Calling get waits until the answer is available, or throws an exception. The output is 50. If the task throws an exception, get throws ExecutionException with the original cause available from getCause. If the caller is interrupted while waiting, get throws InterruptedException. `get(1, TimeUnit.SECONDS)` waits at most one second and may throw TimeoutException; a timeout does not automatically cancel the task. `cancel(true)` attempts cancellation, requesting interruption if the task is running. `isDone()` reports completion, including failed or cancelled tasks. `isCancelled()` distinguishes cancellation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l03-s02-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Avoid submitting tasks to a fixed pool and then having every worker wait for another task queued in the same pool. No free worker may remain to execute the queued work. Plan dependencies before choosing the pool size. The lab later submits independent tasks and waits from the main thread instead.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l03-s02-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "How can we keep working while waiting?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l03-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **asynchronous** operation starts or arranges work without requiring the caller to wait for its result at that point. A Future lets us submit work now and retrieve the result later. But if we need to connect several calculations, calling get after each one may force waiting earlier than necessary.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l03-s02-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C07:** Which method retrieves a Future's result, waiting if necessary?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-c07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C07",
          "prompt": "Which method retrieves a Future's result, waiting if necessary?",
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
        "java21-w12-c07"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Callable and Future"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w12-l03-s03",
      "title": "Connecting results with CompletableFuture",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-l03-s03-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose we want to calculate the price of an order, add a fixed delivery fee, and display the final price. We can arrange each stage to run after the result it needs becomes available.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l03-s03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A `CompletableFuture<T>` is a Future that can also represent a stage in a chain of work. `supplyAsync` runs a task that supplies a result. `thenApply` transforms a successful result; `thenCompose` connects another asynchronous operation that returns a future; `thenCombine` combines the successful results of two stages. `thenAccept` receives a result but returns no value to the next stage (its returned future has type Void).",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l03-s03-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "try (ExecutorService pool =\n         Executors.newFixedThreadPool(2)) {\n    CompletableFuture<Integer> price =\n        CompletableFuture.supplyAsync(() -> 100, pool);\n    CompletableFuture<Integer> total =\n        price.thenApply(n -> n + 20);\n    System.out.println(total.join());\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w12-l03-s03-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: `120`. Here join is the CompletableFuture method that waits for a result. It differs from Thread.join, which waits for a thread to finish and returns no value. A failed CompletableFuture join throws an unchecked CompletionException; get uses ExecutionException for failure and can throw InterruptedException. Cancellation can be reported as CancellationException.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l03-s03-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`thenApply` does not promise a new thread. It may run on the thread completing the earlier stage or on a thread arranging the continuation. Async variants such as thenApplyAsync schedule work using an executor; supply one explicitly if you need control. The no-executor async methods normally use the common ForkJoinPool. Avoid blocking that shared pool with lengthy waiting tasks.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l03-s03-b6",
          "type": "code",
          "contentVersion": "1.0",
          "text": "CompletableFuture<Integer> recovered =\n    CompletableFuture.<Integer>failedFuture(\n        new IllegalArgumentException(\"Invalid price\"))\n        .exceptionally(error -> 0);\nSystem.out.println(recovered.join());",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w12-l03-s03-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The failure is converted to zero because we deliberately chose a classroom fallback. In a real order system, zero might be wrong; report failure or recover only when you have a valid fallback. `handle` can receive both result and error; `whenComplete` is commonly used for observing completion without deliberately replacing the result. Do not hide unexpected errors.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l03-s03-b8",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week12/future.svg",
          "alt": "Two results can meet in a later stage.",
          "caption": "Two results can meet in a later stage.",
          "equivalent": "Two results can meet in a later stage.",
          "showEquivalent": false
        },
        {
          "id": "java21-w12-i07",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Future pipeline explorer",
          "componentType": "week12-lab",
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
          "id": "java21-w12-l03-s03-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C08:** Which method connects a stage returning another CompletableFuture without nesting it: thenApply or thenCompose?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-c08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C08",
          "prompt": "Which method connects a stage returning another CompletableFuture without nesting it: thenApply or thenCompose?",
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
        "java21-w12-i07",
        "java21-w12-c08"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Connecting results with CompletableFuture"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w12-l04-s01",
      "title": "Why programs can get stuck",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-l04-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Two workers each hold what the other needs",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l04-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine two employees need two shared tools. A takes the first tool. B takes the second. Each refuses to give up the tool already held until the other tool becomes available. Neither can continue.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l04-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **deadlock** occurs when tasks wait for one another in a cycle that prevents them from progressing. A simple example uses two locks. If A holds lock 1 and waits for lock 2 while B holds lock 2 and waits for lock 1, neither can complete. A common prevention is to give the locks a fixed order and always acquire them in that order. Acquire only the locks you need and release them in reverse order. If the locks are attached to accounts, an immutable unique account ID can define that order. Avoid holding locks while calling unknown code.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l04-s01-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week12/deadlock.svg",
          "alt": "Circular waiting compared with fixed lock ordering.",
          "caption": "Circular waiting compared with fixed lock ordering.",
          "equivalent": "Circular waiting compared with fixed lock ordering.",
          "showEquivalent": false
        },
        {
          "id": "java21-w12-l04-s01-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Do not create an actual endlessly waiting program to demonstrate deadlock. Our interactive model shows the waiting relationships without creating real threads. If a real Java program stops progressing, a thread dump (a report showing active threads and what they are doing or waiting for) can help you inspect lock ownership. Do not assume every slow program is deadlocked.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l04-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Livelock** is different. Tasks keep responding to each other and changing their actions, but no useful work gets done. Imagine both workers repeatedly put their tools down at the same moment and pick them up again. A better coordination rule or bounded retry policy with backoff (waiting before trying again) can help. **Starvation** occurs when one task repeatedly fails to get the resources or execution time it needs while others continue. Fairer scheduling and shorter critical sections can help, but a fair lock does not guarantee fair operating-system scheduling.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-i08",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Progress and deadlock explorer",
          "componentType": "week12-lab",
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
          "id": "java21-w12-l04-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C09:** Two threads wait forever for locks held by each other. What is this called?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-c09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C09",
          "prompt": "Two threads wait forever for locks held by each other. What is this called?",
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
        "java21-w12-i08",
        "java21-w12-c09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Why programs can get stuck"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w12-l04-s02",
      "title": "Virtual threads and communicating through a queue",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-l04-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Many tasks spend time waiting",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l04-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **platform thread** is a Java thread normally backed by an operating-system thread. Java 21 also provides **virtual threads**, lightweight threads managed by the JVM that can share a smaller number of platform threads used to run them. When a virtual thread blocks in many supported operations, the JVM can let its underlying platform thread work on something else. A virtual thread is still a Thread and follows the same rules for sharing information and interruption.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l04-s02-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "try (ExecutorService executor =\n         Executors.newVirtualThreadPerTaskExecutor()) {\n    Future<String> result = executor.submit(() -> {\n        Thread.sleep(20);\n        return \"Ready\";\n    });\n    System.out.println(result.get());\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w12-l04-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The executor creates a new virtual thread for each submitted task. The output is Ready. Virtual threads are useful when many independent tasks spend time waiting for input/output (I/O, such as reading a file or waiting for a response). They are not a way to make CPU-heavy calculations automatically faster. The same cores must still perform those calculations. Do not pool virtual threads just to reuse them. Limit access to scarce resources separately (for example, with a semaphore, a tool that permits only a limited number of concurrent users of a resource). In Java 21, some blocking operations inside synchronized or native code can keep a virtual thread attached to its underlying platform thread, called pinning. Avoid long blocking work under locks. Later Java versions may behave differently.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l04-s02-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Let tasks hand work to each other",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l04-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **producer** makes work items. A **consumer** takes items and processes them. A queue stores items waiting for processing. A **blocking queue** can make a thread wait when it tries to remove from an empty queue or insert into a full bounded queue. A bounded queue has a fixed maximum number of waiting items.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l04-s02-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "BlockingQueue<String> queue = new ArrayBlockingQueue<>(2);\nqueue.put(\"Book A\");\nqueue.put(\"Book B\");\nString first = queue.take();\nSystem.out.println(first);",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w12-l04-s02-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Output: `Book A`. ArrayBlockingQueue removes items in first-in-first-out order. If the queue is full, put waits for space; if it is empty, take waits for an item. Both can be interrupted. In a real pipeline the producer and consumer run in separate tasks. A bounded queue creates **backpressure**, meaning a fast producer must slow down when the consumer cannot keep up. This prevents a growing backlog from using unlimited memory.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-l04-s02-b9",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week12/queue.svg",
          "alt": "A producer, a bounded queue and a consumer.",
          "caption": "A producer, a bounded queue and a consumer.",
          "equivalent": "A producer, a bounded queue and a consumer.",
          "showEquivalent": false
        },
        {
          "id": "java21-w12-l04-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "How does a consumer know when to stop? One classroom approach is a special end-of-work message that cannot be mistaken for ordinary data. Send it only after all real items have been placed in the queue. With several consumers, provide a termination message for each consumer, after all producers finish. A failed worker must also be handled: cancel its partner if necessary, otherwise a producer may wait forever on a full queue. In the assignment we use finite work, a deadline, interruption and cleanup. Never use a fixed sleep to decide that all work is done.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-i09",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Bounded queue explorer",
          "componentType": "week12-lab",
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
          "id": "java21-w12-l04-s02-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Checkpoint C10:** A bounded blocking queue is full. Does put wait for space or discard the new item?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-c10",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C10",
          "prompt": "A bounded blocking queue is full. Does put wait for space or discard the new item?",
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
        "java21-w12-i09",
        "java21-w12-c10"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Virtual threads and communicating through a queue"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w12-lab01-brief",
      "title": "Practical laboratory 01 — Simulated file downloader",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-lab01-brief-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "No internet connection or real downloads are needed. We use three pieces of a fictional file, each represented by a short String. Your job is to process them concurrently, then join the results in the original order. The supplied private reference uses a fixed pool and Callable tasks.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-lab01-brief-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "1. Start with the three chunks `JA`, `VA`, `21`. Write a method `download(List<String> chunks)` returning their joined text.\n2. Create a fixed pool of two workers. Submit one Callable per chunk. A task returns its chunk. You may use a short sleep to simulate waiting, but never use it for correctness or to claim a speed improvement.\n3. Save each Future in a list in submission order. From the calling thread, read each result in that same order. Append the returned text to a StringBuilder. Completion order may differ from submission order.\n4. Return `JAVA21` for the sample. An empty input returns the empty String. Reject null input or a null chunk before submitting work. Use try-with-resources for the pool; propagate InterruptedException and ExecutionException rather than hiding them.\n5. Test the sample, an empty list and chunks that finish at different times. Explain why assembling by completion order could mix up the file. Submit source, test output and explanation.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-lab01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Complete the simulated file downloader lab.",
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
          "filename": "Downloader.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit your source and test evidence for instructor review.",
          "runInSandbox": true
        }
      ],
      "requiredActivityIds": [
        "java21-w12-lab01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Practical laboratory 01 — Simulated file downloader"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w12-lab02-brief",
      "title": "Practical laboratory 02 — Repair a broken bank-transfer program",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-lab02-brief-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This is a fictional account simulator using whole-number units. It does not handle real money. Each account has an ID and a balance. A transfer should either move the full amount or leave both balances unchanged.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-lab02-brief-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Open `starter/BrokenLedger.java`. It is deliberately incorrect and uses only fictional units. Read the transfer method before repairing it. The deliberately broken idea is to read the sender's balance, check it, subtract the amount and add it to the receiver without coordinating the shared updates. Two transfers from the same sender may both pass the check. Another thread may observe a partial transfer. Adding volatile to each balance is not enough.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-lab02-brief-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use this small, safe design: a single `Ledger` object owns every account and every balance. All reads and changes go through that object's synchronized methods. Do not expose a mutable map or account object. `transfer(from, to, amount)` returns false for unknown IDs, equal IDs, nonpositive amounts, insufficient funds or overflow of the receiving balance. Otherwise debit and credit in the same synchronized method and return true. `balance(id)` returns the balance; unknown IDs throw IllegalArgumentException. Use a constructor that copies and validates the starting balances (nonnegative values, nonblank IDs). Use `long` for balances. Never add before checking `Long.MAX_VALUE - amount`.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-lab02-brief-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Start A with 100 and B with 0. Submit two transfers of 80 from A to B. Exactly one should succeed, regardless of which one runs first. The final balances must be A=20 and B=80. Verify the total is still 100. Test insufficient funds, zero amounts, unknown IDs and overflow. Explain why a single lock protects the check, debit and credit together. If you later choose one lock per account instead, you must use a consistent lock order and coordinate every read that needs a combined snapshot.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-lab02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Repair the fictional bank-transfer program.",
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
          "filename": "BrokenLedger.java",
          "starter": "import java.util.HashMap;\nimport java.util.Map;\n\n// Intentionally incorrect classroom starter: fictional units only.\n// The check and updates are not coordinated. Do not use in a real system.\npublic class BrokenLedger {\n    private final Map<String, Long> balances = new HashMap<>();\n\n    public BrokenLedger() {\n        balances.put(\"A\", 100L);\n        balances.put(\"B\", 0L);\n    }\n\n    public boolean transfer(String from, String to, long amount) {\n        long a = balances.get(from);\n        long b = balances.get(to);\n        if (a < amount) return false;\n        balances.put(from, a - amount);\n        balances.put(to, b + amount);\n        return true;\n    }\n\n    public long balance(String id) {\n        return balances.get(id);\n    }\n}\n",
          "runInstructions": "Compile and run your work with Java 21. Submit your source and test evidence for instructor review.",
          "runInSandbox": true
        },
        {
          "id": "java21-w12-lab02-brief-b6",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download BrokenLedger.java",
          "href": "/img/courses/java21/week12/starter/BrokenLedger.java"
        }
      ],
      "requiredActivityIds": [
        "java21-w12-lab02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Practical laboratory 02 — Repair a broken bank-transfer program"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w12-assignment",
      "title": "Weekly assignment — Producer-consumer pipeline",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-assignment-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build a bounded classroom processing pipeline",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-assignment-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A school wants to process a list of fictional student marks. One task produces the marks; another consumes them and builds a result. Use an ArrayBlockingQueue with a positive capacity supplied to your method. The producer must not put more items into the queue than its capacity permits at a time. The consumer must remove each item in order. The result is a list of doubled marks, not actual school grades.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-assignment-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Required method: `process(List<Integer> marks, int capacity)` returning a List<Integer>. Accept marks in 0–100, reject null inputs, null elements, out-of-range marks and nonpositive capacity before starting the tasks. Take a private copy of the input so it cannot be changed during processing. Ordinary marks are nonnegative, so use -1 as the private end-of-work message. The producer puts all input values then -1. The consumer takes values until -1, doubling each ordinary mark and storing the result in a private list. The termination message is not included in the output.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-assignment-b4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Build it in stages",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-assignment-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "1. Test the validation and the empty-input case. Then build the queue and write a producer Callable and a consumer Callable. Use two workers so neither blocks the other from starting.\n2. Submit both tasks before waiting. The calling thread must not use sleep to decide completion. Use a completion service (ExecutorCompletionService, a tool that lets you retrieve completed tasks in completion order) or another design that observes failures of either worker promptly. Use a finite deadline (the reference uses five seconds for the small classroom fixtures). Do not allow a failed worker to leave the partner waiting forever.\n3. Cancel both futures on failure, timeout or interruption. Call shutdownNow in finally, wait for cleanup with a bounded wait, and preserve interruption if catching it. Propagate errors instead of returning a partial result. Do not catch and ignore InterruptedException inside a worker.\n4. Test `[10, 20, 30]` with capacity 1: expected `[20, 40, 60]`. Also test empty input, repeated values, capacity 2, invalid values and a worker failure or cancellation using a controlled test fixture. Confirm no termination message appears. Explain why queue capacity controls waiting items, not the total amount of work.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-assignment-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The reference implementation uses bounded work and cooperative interruption. It is not a production job-processing service. Submit the source, tests, and a short README explaining the data flow, cancellation and limits. A different correct design is welcome.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-a01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Complete the bounded producer-consumer pipeline.",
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
          "filename": "ProducerConsumer.java",
          "starter": "",
          "runInstructions": "Compile and run your work with Java 21. Submit your source and test evidence for instructor review.",
          "runInSandbox": true
        }
      ],
      "requiredActivityIds": [
        "java21-w12-a01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Weekly assignment — Producer-consumer pipeline"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w12-practice",
      "title": "Independent practice",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-practice-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Try each question before viewing feedback. Write out the order of actions when tracing threads. For code questions, test behavior rather than relying on a particular output order.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-practice-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P01:** Explain the difference between concurrency and parallelism. Can a one-core computer support concurrency?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-p01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P01",
          "prompt": "Explain the difference between concurrency and parallelism. Can a one-core computer support concurrency?",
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
          "id": "java21-w12-practice-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P02:** A worker prints A, then main successfully joins it and prints B. Which must appear first?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-p02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P02",
          "prompt": "A worker prints A, then main successfully joins it and prints B. Which must appear first?",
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
          "id": "java21-w12-practice-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P03:** Which Java thread state describes a thread waiting to enter a synchronized block owned by another thread?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-p03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P03",
          "prompt": "Which Java thread state describes a thread waiting to enter a synchronized block owned by another thread?",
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
          "id": "java21-w12-practice-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P04:** Starting at 10, A and B each read 10 then both store their read value plus one. What is the final value?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-p04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P04",
          "prompt": "Starting at 10, A and B each read 10 then both store their read value plus one. What is the final value?",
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
          "id": "java21-w12-practice-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P05:** Write a SafeCounter class with synchronized increment() and get() methods. Start at zero.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-p05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P05",
          "prompt": "Write a SafeCounter class with synchronized increment() and get() methods. Start at zero.",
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
          "runInstructions": "Compile and run your work with Java 21. Submit your source and test evidence for instructor review.",
          "runInSandbox": true
        },
        {
          "id": "java21-w12-practice-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P06:** An AtomicInteger starts at 3. What does getAndIncrement() return?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-p06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P06",
          "prompt": "An AtomicInteger starts at 3. What does getAndIncrement() return?",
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
          "id": "java21-w12-practice-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P07:** A Future.get(timeout, unit) throws TimeoutException. Is its task automatically cancelled?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-p07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P07",
          "prompt": "A Future.get(timeout, unit) throws TimeoutException. Is its task automatically cancelled?",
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
          "id": "java21-w12-practice-b16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P08:** Write a CompletableFuture expression that transforms completedFuture(5) into a future holding 10 by using thenApply.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-p08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P08",
          "prompt": "Write a CompletableFuture expression that transforms completedFuture(5) into a future holding 10 by using thenApply.",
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
          "runInstructions": "Compile and run your work with Java 21. Submit your source and test evidence for instructor review.",
          "runInSandbox": true
        },
        {
          "id": "java21-w12-practice-b18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**P09:** Explain why a producer and consumer using a bounded queue need a termination plan and a failure plan.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-p09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P09",
          "prompt": "Explain why a producer and consumer using a bounded queue need a termination plan and a failure plan.",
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
        "java21-w12-p01",
        "java21-w12-p02",
        "java21-w12-p03",
        "java21-w12-p04",
        "java21-w12-p05",
        "java21-w12-p06",
        "java21-w12-p07",
        "java21-w12-p08",
        "java21-w12-p09"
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
      "id": "java21-w12-quiz",
      "title": "Weekly quiz",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-quiz-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Answer each question before checking feedback.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-weekly-quiz",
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
              "prompt": "Which interface describes a task with no return value?"
            },
            {
              "id": "q02",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Can a Java Thread object be started twice? Answer yes or no."
            },
            {
              "id": "q03",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What exception can Thread.sleep throw when the thread is interrupted?"
            },
            {
              "id": "q04",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What keyword gives a field visibility guarantees without making count++ indivisible?"
            },
            {
              "id": "q05",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which method of ReentrantLock must be called in finally to release a held lock?"
            },
            {
              "id": "q06",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Can ConcurrentHashMap store a null value? Answer yes or no."
            },
            {
              "id": "q07",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which interface describes a task that returns a value and may throw checked exceptions?"
            },
            {
              "id": "q08",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which CompletableFuture method can provide a fallback after a failure?"
            },
            {
              "id": "q09",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What is the name for tasks that keep reacting to each other without useful progress?"
            },
            {
              "id": "q10",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Are virtual threads guaranteed to speed up CPU-heavy calculations? Answer yes or no."
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w12-weekly-quiz"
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
      "id": "java21-w12-review",
      "title": "Teach-back",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w12-review-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Explain how a lost update happens, why volatile is insufficient for count++, and how a lock or AtomicInteger repairs it. Explain how you would test the result without using sleep.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-t01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "T01",
          "prompt": "Explain how a lost update happens, why volatile is insufficient for count++, and how a lock or AtomicInteger repairs it. Explain how you would test the result without using sleep.",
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
          "id": "java21-w12-review-b3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Review before moving on",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w12-review-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You should be able to start and join threads, explain shared-data errors, choose safe update operations, use executors and futures, and design a bounded pipeline with clear stopping rules. Review your mistakes and retry to meet the existing 80% mastery requirement. Next week we will learn professional testing and build tools.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w12-t01"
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
      "id": "java21-w12-group-1",
      "title": "Week introduction",
      "screenIds": [
        "java21-w12-intro"
      ]
    },
    {
      "id": "java21-w12-group-2",
      "title": "Lesson 12.1 — More than one sequence of work",
      "screenIds": [
        "java21-w12-l01-s01",
        "java21-w12-l01-s02"
      ]
    },
    {
      "id": "java21-w12-group-3",
      "title": "Lesson 12.2 — Sharing information safely",
      "screenIds": [
        "java21-w12-l02-s01",
        "java21-w12-l02-s02",
        "java21-w12-l02-s03"
      ]
    },
    {
      "id": "java21-w12-group-4",
      "title": "Lesson 12.3 — Giving tasks to workers",
      "screenIds": [
        "java21-w12-l03-s01",
        "java21-w12-l03-s02",
        "java21-w12-l03-s03"
      ]
    },
    {
      "id": "java21-w12-group-5",
      "title": "Lesson 12.4 — Designing for progress",
      "screenIds": [
        "java21-w12-l04-s01",
        "java21-w12-l04-s02"
      ]
    },
    {
      "id": "java21-w12-group-6",
      "title": "Practical laboratory 01 — Simulated file downloader",
      "screenIds": [
        "java21-w12-lab01-brief"
      ]
    },
    {
      "id": "java21-w12-group-7",
      "title": "Practical laboratory 02 — Repair a broken bank-transfer program",
      "screenIds": [
        "java21-w12-lab02-brief"
      ]
    },
    {
      "id": "java21-w12-group-8",
      "title": "Weekly assignment — Producer-consumer pipeline",
      "screenIds": [
        "java21-w12-assignment"
      ]
    },
    {
      "id": "java21-w12-group-9",
      "title": "Independent practice",
      "screenIds": [
        "java21-w12-practice"
      ]
    },
    {
      "id": "java21-w12-group-10",
      "title": "Weekly quiz",
      "screenIds": [
        "java21-w12-quiz"
      ]
    },
    {
      "id": "java21-w12-group-11",
      "title": "Teach-back",
      "screenIds": [
        "java21-w12-review"
      ]
    }
  ]
};
