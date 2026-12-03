export const labs = [
  {
    "id": "I01",
    "title": "Thread schedule explorer",
    "options": [
      {
        "id": "main",
        "label": "Main prints first",
        "question": "What is the output in this selected schedule? Use commas."
      },
      {
        "id": "worker",
        "label": "Worker prints first",
        "question": "What is the output in this selected schedule? Use commas."
      },
      {
        "id": "direct",
        "label": "Call run directly",
        "question": "Does this start a new thread? (yes/no)"
      }
    ]
  },
  {
    "id": "I02",
    "title": "Waiting and interruption",
    "options": [
      {
        "id": "join",
        "label": "Join unfinished worker",
        "question": "What is the main thread state while waiting in untimed join?"
      },
      {
        "id": "sleep",
        "label": "Sleep with no interruption",
        "question": "Which state describes the sleeping thread?"
      },
      {
        "id": "interrupt",
        "label": "Interrupt a sleeping worker",
        "question": "Which exception is thrown from sleep?"
      }
    ]
  },
  {
    "id": "I03",
    "title": "Lost update visualizer",
    "options": [
      {
        "id": "interleaved",
        "label": "Interleaved",
        "question": "What is the final shared count in this schedule?"
      },
      {
        "id": "sequential",
        "label": "Sequential",
        "question": "What is the final shared count in this schedule?"
      },
      {
        "id": "protected",
        "label": "Protected",
        "question": "What is the final shared count in this schedule?"
      }
    ]
  },
  {
    "id": "I04",
    "title": "Visibility and lock explorer",
    "options": [
      {
        "id": "volatile",
        "label": "Volatile counter",
        "question": "Does volatile alone make ++ atomic? (yes/no)"
      },
      {
        "id": "monitor",
        "label": "Same object monitor",
        "question": "Can B enter while A holds the same monitor? (yes/no)"
      },
      {
        "id": "finally",
        "label": "Explicit lock and exception",
        "question": "Which method releases a ReentrantLock?"
      }
    ]
  },
  {
    "id": "I05",
    "title": "Atomic operations and map updates",
    "options": [
      {
        "id": "increment",
        "label": "Two atomic increments",
        "question": "What is the final counter value?"
      },
      {
        "id": "cas",
        "label": "Compare-and-set mismatch",
        "question": "What does compareAndSet return?"
      },
      {
        "id": "merge",
        "label": "Two map merges",
        "question": "What is the final Book count?"
      }
    ]
  },
  {
    "id": "I06",
    "title": "Thread pool scheduler",
    "options": [
      {
        "id": "pool1",
        "label": "1 worker(s)",
        "question": "At most how many of these tasks run at once?"
      },
      {
        "id": "pool2",
        "label": "2 worker(s)",
        "question": "At most how many of these tasks run at once?"
      },
      {
        "id": "pool3",
        "label": "3 worker(s)",
        "question": "At most how many of these tasks run at once?"
      }
    ]
  },
  {
    "id": "I07",
    "title": "Future pipeline explorer",
    "options": [
      {
        "id": "apply",
        "label": "Successful transformation",
        "question": "What is the final result?"
      },
      {
        "id": "combine",
        "label": "Combine two results",
        "question": "What does the sum return?"
      },
      {
        "id": "failure",
        "label": "Recover from failure",
        "question": "What is the fallback result?"
      }
    ]
  },
  {
    "id": "I08",
    "title": "Progress and deadlock explorer",
    "options": [
      {
        "id": "cycle",
        "label": "Opposite lock order",
        "question": "Name the problem."
      },
      {
        "id": "ordered",
        "label": "Same lock order",
        "question": "Is a lock-order cycle possible in this two-lock model? (yes/no)"
      },
      {
        "id": "livelock",
        "label": "Repeated polite retries",
        "question": "Name the problem when both keep changing actions but neither finishes."
      },
      {
        "id": "starvation",
        "label": "One worker never gets a turn",
        "question": "Name the problem for the waiting worker."
      }
    ]
  },
  {
    "id": "I09",
    "title": "Bounded queue explorer",
    "options": [
      {
        "id": "full",
        "label": "Full queue, producer waits",
        "question": "Does put wait or discard?"
      },
      {
        "id": "empty",
        "label": "Empty queue, consumer waits",
        "question": "Does take wait or return null?"
      },
      {
        "id": "stop",
        "label": "End-of-work message",
        "question": "Should -1 be doubled and included? (yes/no)"
      }
    ]
  }
];
