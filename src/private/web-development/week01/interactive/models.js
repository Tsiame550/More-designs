window.WebWeek01Models = [
  {
    "id": "I01",
    "title": "Follow a packet",
    "screen": "l01-s02",
    "scenarios": [
      {
        "id": "local",
        "label": "Same local network",
        "nodes": [
          "Laptop",
          "Local network",
          "Library computer"
        ],
        "steps": [
          {
            "active": 0,
            "description": "Laptop prepares data.",
            "detail": "Destination: local library computer"
          },
          {
            "active": 1,
            "description": "The local network carries the data.",
            "detail": "No Internet connection is required in this model."
          },
          {
            "active": 2,
            "description": "The destination receives the data.",
            "detail": "Message delivered"
          }
        ],
        "question": "Must this local exchange use the public Internet?",
        "answer": "No",
        "options": [
          "Yes",
          "No"
        ],
        "explanation": "Local devices can exchange data without Internet access."
      },
      {
        "id": "remote",
        "label": "Across networks",
        "nodes": [
          "Laptop",
          "Local router",
          "Other networks",
          "Remote server"
        ],
        "steps": [
          {
            "active": 0,
            "description": "Laptop prepares the request.",
            "detail": "Destination: 192.0.2.10 (fictional)"
          },
          {
            "active": 1,
            "description": "Router forwards data outside the local network.",
            "detail": "Forward toward destination"
          },
          {
            "active": 2,
            "description": "Other networks carry the data.",
            "detail": "Route is illustrative, not a real trace."
          },
          {
            "active": 3,
            "description": "Remote server receives the data.",
            "detail": "Message delivered"
          }
        ],
        "question": "What forwards the packet between networks?",
        "answer": "Router",
        "options": [
          "Browser tab",
          "Router",
          "HTML heading"
        ],
        "explanation": "Routers forward packets toward other networks."
      },
      {
        "id": "offline",
        "label": "Interrupted connection",
        "nodes": [
          "Laptop",
          "Local router",
          "Remote server"
        ],
        "steps": [
          {
            "active": 0,
            "description": "Laptop prepares a message.",
            "detail": "Destination: remote server"
          },
          {
            "active": 1,
            "description": "The upstream connection is unavailable.",
            "detail": "No remote delivery"
          }
        ],
        "question": "Did the remote server necessarily send an HTTP 404?",
        "answer": "No",
        "options": [
          "Yes",
          "No"
        ],
        "explanation": "A network failure can prevent any HTTP response."
      }
    ]
  },
  {
    "id": "I03",
    "title": "DNS lookup and cache",
    "screen": "l02-s02",
    "scenarios": [
      {
        "id": "cold",
        "label": "First visit",
        "nodes": [
          "Browser / OS",
          "Resolver",
          "Root",
          "TLD",
          "Authority",
          "Browser"
        ],
        "steps": [
          {
            "active": 0,
            "description": "No usable cached address.",
            "detail": "library.example"
          },
          {
            "active": 1,
            "description": "Resolver has no cached answer.",
            "detail": "Lookup required"
          },
          {
            "active": 2,
            "description": "Root provides a referral.",
            "detail": "Find relevant top-level domain servers"
          },
          {
            "active": 3,
            "description": "TLD provides a referral.",
            "detail": "Find authoritative name servers"
          },
          {
            "active": 4,
            "description": "Authority supplies fictional A record.",
            "detail": "192.0.2.10 · TTL 60 seconds"
          },
          {
            "active": 5,
            "description": "Resolver returns and caches the answer.",
            "detail": "192.0.2.10"
          }
        ],
        "question": "What did DNS return?",
        "answer": "Address record",
        "options": [
          "HTML document",
          "Address record",
          "CSS file"
        ],
        "explanation": "DNS returns records, not the page."
      },
      {
        "id": "warm",
        "label": "Repeat within TTL",
        "nodes": [
          "Browser / OS",
          "Resolver cache",
          "Browser"
        ],
        "steps": [
          {
            "active": 0,
            "description": "Browser asks for a name again.",
            "detail": "library.example · simulated age 15 s"
          },
          {
            "active": 1,
            "description": "Resolver has a usable answer.",
            "detail": "TTL remaining: 45 s"
          },
          {
            "active": 2,
            "description": "Cached address is returned.",
            "detail": "192.0.2.10"
          }
        ],
        "question": "Must the hierarchy be consulted again?",
        "answer": "No",
        "options": [
          "Yes",
          "No"
        ],
        "explanation": "A usable cached answer avoids a repeated lookup."
      },
      {
        "id": "unknown",
        "label": "Unknown name",
        "nodes": [
          "Browser / OS",
          "Resolver",
          "Authority",
          "Browser"
        ],
        "steps": [
          {
            "active": 0,
            "description": "Request a fictional unknown name.",
            "detail": "unknown.example"
          },
          {
            "active": 1,
            "description": "Resolver seeks an answer.",
            "detail": "No cached answer"
          },
          {
            "active": 2,
            "description": "Authoritative negative answer.",
            "detail": "Name does not exist (illustrative NXDOMAIN)"
          },
          {
            "active": 3,
            "description": "Browser cannot obtain an address.",
            "detail": "No HTTP response from requested origin"
          }
        ],
        "question": "Is the lookup failure an HTTP 404?",
        "answer": "No",
        "options": [
          "Yes",
          "No"
        ],
        "explanation": "DNS and HTTP are different stages."
      }
    ]
  },
  {
    "id": "I04",
    "title": "HTTP conversation",
    "screen": "l03-s01",
    "scenarios": [
      {
        "id": "ok",
        "label": "Existing page",
        "nodes": [
          "Client",
          "Connection",
          "Server",
          "Client"
        ],
        "steps": [
          {
            "active": 0,
            "description": "Prepare request.",
            "detail": "GET /hours HTTP/1.1\nHost: library.example"
          },
          {
            "active": 1,
            "description": "Establish or reuse a protected connection.",
            "detail": "HTTPS"
          },
          {
            "active": 2,
            "description": "Server finds the resource.",
            "detail": "HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Library hours</h1>"
          },
          {
            "active": 3,
            "description": "Client receives the representation.",
            "detail": "200 OK"
          }
        ],
        "question": "Which status was returned?",
        "answer": "200",
        "options": [
          "200",
          "404",
          "500"
        ],
        "explanation": "200 indicates successful request."
      },
      {
        "id": "missing",
        "label": "Missing page",
        "nodes": [
          "Client",
          "Connection",
          "Server",
          "Client"
        ],
        "steps": [
          {
            "active": 0,
            "description": "Prepare request.",
            "detail": "GET /missing HTTP/1.1"
          },
          {
            "active": 1,
            "description": "Connect to the server.",
            "detail": "Connection succeeds"
          },
          {
            "active": 2,
            "description": "Server cannot find requested resource.",
            "detail": "HTTP/1.1 404 Not Found"
          },
          {
            "active": 3,
            "description": "Client receives an HTTP response.",
            "detail": "404 Not Found"
          }
        ],
        "question": "Was there an HTTP response?",
        "answer": "Yes",
        "options": [
          "Yes",
          "No"
        ],
        "explanation": "404 is a response, not a disconnected network."
      },
      {
        "id": "error",
        "label": "Server error",
        "nodes": [
          "Client",
          "Connection",
          "Server",
          "Client"
        ],
        "steps": [
          {
            "active": 0,
            "description": "Prepare request.",
            "detail": "GET /catalogue HTTP/1.1"
          },
          {
            "active": 1,
            "description": "Connection succeeds.",
            "detail": "Request transmitted"
          },
          {
            "active": 2,
            "description": "Fictional application has an unexpected error.",
            "detail": "HTTP/1.1 500 Internal Server Error"
          },
          {
            "active": 3,
            "description": "Client receives an error response.",
            "detail": "500"
          }
        ],
        "question": "Which side encountered an unexpected processing problem?",
        "answer": "Server",
        "options": [
          "Server",
          "DNS cache",
          "HTML heading"
        ],
        "explanation": "500 indicates an unexpected server-side problem."
      }
    ]
  },
  {
    "id": "I05",
    "title": "Resource loading explorer",
    "screen": "l04-s01",
    "scenarios": [
      {
        "id": "normal",
        "label": "Complete resources",
        "nodes": [
          "Document",
          "CSS",
          "Image",
          "Script",
          "Page"
        ],
        "steps": [
          {
            "active": 0,
            "description": "Document arrives.",
            "detail": "HTML 200"
          },
          {
            "active": 1,
            "description": "Stylesheet arrives.",
            "detail": "CSS 200"
          },
          {
            "active": 2,
            "description": "Image arrives.",
            "detail": "SVG 200"
          },
          {
            "active": 3,
            "description": "Script arrives and may run.",
            "detail": "JS 200"
          },
          {
            "active": 4,
            "description": "Browser presents document and resources.",
            "detail": "Text, styled layout, image, button behavior"
          }
        ],
        "question": "Which resource describes custom presentation?",
        "answer": "CSS",
        "options": [
          "HTML",
          "CSS",
          "DNS"
        ],
        "explanation": "CSS describes appearance."
      },
      {
        "id": "image404",
        "label": "Missing image",
        "nodes": [
          "Document",
          "CSS",
          "Image",
          "Script",
          "Page"
        ],
        "steps": [
          {
            "active": 0,
            "description": "Document arrives.",
            "detail": "HTML 200"
          },
          {
            "active": 1,
            "description": "Stylesheet arrives.",
            "detail": "CSS 200"
          },
          {
            "active": 2,
            "description": "Image request fails.",
            "detail": "SVG 404"
          },
          {
            "active": 3,
            "description": "Script arrives.",
            "detail": "JS 200"
          },
          {
            "active": 4,
            "description": "Text and style still appear.",
            "detail": "Image missing; button behavior still available"
          }
        ],
        "question": "Can HTML text appear?",
        "answer": "Yes",
        "options": [
          "Yes",
          "No"
        ],
        "explanation": "Separate requests can have different results."
      },
      {
        "id": "plain",
        "label": "No linked CSS or JS",
        "nodes": [
          "Document",
          "Image",
          "Page"
        ],
        "steps": [
          {
            "active": 0,
            "description": "Document arrives without custom CSS or JS links.",
            "detail": "HTML 200"
          },
          {
            "active": 1,
            "description": "Image arrives.",
            "detail": "SVG 200"
          },
          {
            "active": 2,
            "description": "Browser displays default styles.",
            "detail": "No custom button behavior"
          }
        ],
        "question": "Does HTML require custom CSS to display text?",
        "answer": "No",
        "options": [
          "Yes",
          "No"
        ],
        "explanation": "Browsers apply default styles."
      }
    ]
  }
];
