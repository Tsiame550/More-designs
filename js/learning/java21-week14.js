export const java21Week14 = {
  "id": "java21-w14",
  "title": "Databases and JDBC",
  "contentVersion": "1.0",
  "lessons": [
    {
      "id": "java21-w14-intro",
      "title": "Week 14 — Databases and JDBC",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w14-intro-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**MORE Education | Java 21 | Volume IV: Applied Java**",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-intro-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In Week 09, you learned how to save library records in files. This week, you will learn how to store related records in a database, ask questions about those records and use Java to change them safely. By the end, you will have a database-backed application with a repository layer and automated tests.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-intro-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use a new local practice database containing fictional data only. The SQL examples target PostgreSQL 16 or a compatible newer release; the Java examples target Java 21. The interactive tools are teaching simulations and do not connect to your computer or a live database. Read the setup guide before running the lab.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Week 14 — Databases and JDBC"
        }
      ],
      "contentVersion": "1.0",
      "countsTowardMastery": false
    },
    {
      "id": "java21-w14-l01-s01",
      "title": "Why do we need a database?",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w14-l01-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Start with a familiar problem",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine that a library has three books and two members. We can keep a list of books in a file. But suppose we also need to remember who borrowed each book, when it was borrowed and whether another copy is available.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "If we use one long text file, we might repeat a member's name every time they borrow a book. When that person changes their name, we would need to find and change every copy. If we forget one, our information becomes inconsistent.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **database** is an organized store of information. A program that manages the stored information is called a **database management system (DBMS)**. PostgreSQL is an example. It can store data, check rules, find matching records and coordinate changes from several users.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s01-b5",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Meet tables, rows and columns",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **relational database** organizes data into tables that can be related through matching values. A table describes one kind of thing. A row describes one particular item. A column describes one property of that item.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| book_id | title | copies |\n|---|---|---:|\n| 1 | Java | 3 |\n| 2 | Maths | 0 |\n| 3 | Networks | 2 |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This table is called `books`. It has three rows and three columns. Each row represents one book title and its current available copy count. The column `book_id` gives each title its own identifier.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s01-b9",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week14/table.svg",
          "alt": "A table with rows and columns.",
          "caption": "A table with rows and columns.",
          "equivalent": "A table with rows and columns.",
          "showEquivalent": false
        },
        {
          "id": "java21-w14-l01-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **data type** tells the database which kind of value a column may hold. `INTEGER` holds whole numbers, `VARCHAR(120)` holds text up to 120 characters, and `DATE` holds calendar dates.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s01-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A rule checked by the database is called a **constraint**. `NOT NULL` requires a value; `CHECK (copies >= 0)` prevents negative copy counts. `NULL` means a value is missing or unknown; it is not zero or an empty string.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s01-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "SQL (Structured Query Language) is a language for asking a relational database to read, create or change information. Here is the SQL that describes our book table:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s01-b13",
          "type": "code",
          "contentVersion": "1.0",
          "text": "CREATE TABLE books (\n    book_id INTEGER PRIMARY KEY,\n    title VARCHAR(120) NOT NULL,\n    copies INTEGER NOT NULL CHECK (copies >= 0)\n);",
          "language": "SQL",
          "highlight": false
        },
        {
          "id": "java21-w14-l01-s01-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The name after `CREATE TABLE` is the table name. Inside the parentheses, each line describes one column and its rules. A primary key is explained in the next section. The full practice schema also has members and loans. Use the supplied schema rather than creating the same table twice.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-i01",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Table and constraint explorer",
          "componentType": "week14-lab",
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
          "id": "java21-w14-c01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C01",
          "prompt": "What is a single record in a table called?",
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
        "java21-w14-i01",
        "java21-w14-c01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Why do we need a database?"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w14-l01-s02",
      "title": "Give every record an identity",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w14-l01-s02-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Why names are not enough",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Two people may both be called Neo. If we identify a member only by name, we may give a book to the wrong record. A **primary key** is a column (or group of columns) that uniquely identifies a row. It cannot contain NULL. In our practice database, `member_id` identifies a member and `book_id` identifies a book.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **foreign key** is a column or group of columns whose values refer to a key in another table (or sometimes the same table). It helps prevent references to records that do not exist.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| loan_id | book_id | member_id |\n|---|---|---|\n| 101 | 1 | 10 |\n| 102 | 3 | 11 |\n| 103 | 1 | 11 |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s02-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Loan 101 refers to book 1 and member 10. A single book can have many loan records. A single member can have many loans. This is a **one-to-many relationship**. Members and books have a many-to-many relationship through the loans table.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s02-b6",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week14/relationships.svg",
          "alt": "The books and members tables connect to the loans table through keys.",
          "caption": "The books and members tables connect to the loans table through keys.",
          "equivalent": "The books and members tables connect to the loans table through keys.",
          "showEquivalent": false
        },
        {
          "id": "java21-w14-l01-s02-b7",
          "type": "code",
          "contentVersion": "1.0",
          "text": "CREATE TABLE loans (\n    loan_id INTEGER PRIMARY KEY,\n    book_id INTEGER NOT NULL REFERENCES books(book_id),\n    member_id INTEGER NOT NULL REFERENCES members(member_id),\n    borrowed_on DATE NOT NULL,\n    returned_on DATE,\n    CHECK (returned_on IS NULL OR returned_on >= borrowed_on)\n);",
          "language": "SQL",
          "highlight": false
        },
        {
          "id": "java21-w14-l01-s02-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`REFERENCES books(book_id)` means every loan must point to an existing book. Our practice application also checks that a member does not borrow the same title twice at once; a partial unique index in the supplied PostgreSQL schema enforces that rule even when requests overlap.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s02-b9",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Put each fact in the right place",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a loan table with the member's name repeated beside every loan. Changing one copy but not the others is an **update anomaly**: a problem caused by storing the same fact in several places. **Normalization** means organizing related tables to reduce unnecessary duplication and these problems.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s02-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "First normal form (1NF) asks us to avoid repeating groups and keep one value per field in this model. Instead of putting several book IDs into one text column, store separate loan rows. Second normal form (2NF) removes facts that depend on only part of a combined key. For example, if a table has a combined key `(member_id, book_id)`, the member's name depends only on member_id. Put it in members. Third normal form (3NF) removes indirect dependencies between non-key facts; for example, a category name that depends on category_id belongs in a separate category table. These are introductory rules, not a full formal treatment of functional dependencies.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l01-s02-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Separate tables are not a goal by themselves. The goal is to make each fact clear and keep the data correct. Sometimes a system intentionally duplicates derived data for performance, but it must then maintain consistency.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-i02",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Relationship explorer",
          "componentType": "week14-lab",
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
          "id": "java21-w14-c02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C02",
          "prompt": "Which key points to another table: primary or foreign?",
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
        "java21-w14-i02",
        "java21-w14-c02"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Give every record an identity"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w14-l02-s01",
      "title": "Read just the information you need",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w14-l02-s01-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Select the columns",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose someone wants to see which books are available. We do not need to display every detail about each book.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **query** is a request for information. `SELECT` chooses the columns to return, and `FROM` names the table. `WHERE` keeps only rows that satisfy a condition.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s01-b4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "SELECT title, copies\nFROM books\nWHERE copies > 0\nORDER BY book_id;",
          "language": "SQL",
          "highlight": false
        },
        {
          "id": "java21-w14-l02-s01-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| title | copies |\n|---|---:|\n| Java | 3 |\n| Networks | 2 |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The Maths row has zero copies, so it is not included. The original table is unchanged. `ORDER BY` gives a defined ordering to results. Without it, do not assume that PostgreSQL will return rows in insertion order.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s01-b7",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week14/filter.svg",
          "alt": "A filter keeps only rows with positive available copies.",
          "caption": "A filter keeps only rows with positive available copies.",
          "equivalent": "A filter keeps only rows with positive available copies.",
          "showEquivalent": false
        },
        {
          "id": "java21-w14-l02-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use `AND` when both conditions must be true, and `OR` when either may be true. Use `IS NULL` to find missing values, not `= NULL`. SQL uses a three-valued logic: comparisons with NULL normally give unknown, and WHERE keeps only true conditions.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s01-b9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "SELECT book_id, title FROM books\nWHERE copies >= 2 AND copies <= 3\nORDER BY book_id;",
          "language": "SQL",
          "highlight": false
        },
        {
          "id": "java21-w14-l02-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This returns books 1 and 3. Try changing the threshold from 2 to 3. Only book 1 remains. `SELECT *` returns all columns, but explicit column names make a program less dependent on the table's layout.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s01-b11",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Check the amount of data",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s01-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`LIMIT 2` returns at most two result rows in PostgreSQL. Combine it with a meaningful ORDER BY if the exact rows matter. A real application might use this to display part of a large catalog at a time.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-i03",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "SQL filter visualizer",
          "componentType": "week14-lab",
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
          "id": "java21-w14-c03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C03",
          "prompt": "How many books have positive copies in the seed data?",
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
        "java21-w14-i03",
        "java21-w14-c03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Read just the information you need"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w14-l02-s02",
      "title": "Connect information from two tables",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w14-l02-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We know that loan 101 contains `book_id = 1`. But someone reading the loan report wants to see the book's title rather than only a number.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **join** combines rows from related tables. An `INNER JOIN` keeps matching pairs. The `ON` condition tells the database how to match them.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s02-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "SELECT l.loan_id, b.title, m.name\nFROM loans AS l\nJOIN books AS b ON b.book_id = l.book_id\nJOIN members AS m ON m.member_id = l.member_id\nORDER BY l.loan_id;",
          "language": "SQL",
          "highlight": false
        },
        {
          "id": "java21-w14-l02-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| loan_id | title | name |\n|---|---|---|\n| 101 | Java | Ada |\n| 102 | Networks | Neo |\n| 103 | Java | Neo |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s02-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`AS l` gives the loans table a shorter name called an **alias**. It helps distinguish columns belonging to different tables. Each loan row matches one book and one member because of the keys.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s02-b6",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week14/join.svg",
          "alt": "A loan row matches the related book row to return its title.",
          "caption": "A loan row matches the related book row to return its title.",
          "equivalent": "A loan row matches the related book row to return its title.",
          "showEquivalent": false
        },
        {
          "id": "java21-w14-l02-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A `LEFT JOIN` keeps every row from the table on its left, even if no matching row exists on the right. The right-side columns are NULL for an unmatched row. This is useful when asking which books have never been borrowed.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s02-b8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Count and group",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s02-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "An **aggregate function** combines several values into a result, such as a count, sum or average. `COUNT(*)` counts rows. `SUM(copies)` adds copy counts. `AVG(copies)` calculates an average, ignoring NULL values. On an empty input, COUNT returns zero, while SUM and AVG normally return NULL.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s02-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`GROUP BY` forms groups before an aggregate is calculated.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s02-b11",
          "type": "code",
          "contentVersion": "1.0",
          "text": "SELECT b.title, COUNT(l.loan_id) AS loan_count\nFROM books b LEFT JOIN loans l ON l.book_id = b.book_id\nGROUP BY b.book_id, b.title\nORDER BY b.book_id;",
          "language": "SQL",
          "highlight": false
        },
        {
          "id": "java21-w14-l02-s02-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "| title | loan_count |\n|---|---:|\n| Java | 2 |\n| Maths | 0 |\n| Networks | 1 |",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s02-b13",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "We count `l.loan_id`, not `COUNT(*)`, because the unmatched Maths row is still present after the left join. `COUNT(l.loan_id)` ignores its NULL. Use `WHERE` before grouping to filter input rows and `HAVING` to filter groups after aggregation. These counts include historical loans; for active loans only, put the returned_on condition in the join's ON clause.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-i04",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Join and grouping explorer",
          "componentType": "week14-lab",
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
          "id": "java21-w14-c04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C04",
          "prompt": "Which aggregate counts non-NULL loan IDs: COUNT(l.loan_id) or SUM(l.loan_id)?",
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
        "java21-w14-i04",
        "java21-w14-c04"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Connect information from two tables"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w14-l02-s03",
      "title": "Add, change and remove records",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w14-l02-s03-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine a new book arrives. We need to change the stored data, not merely read it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`INSERT` adds a row. `UPDATE` changes existing rows. `DELETE` removes rows. Together with reading, these operations are commonly called **CRUD**: create, read, update and delete.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s03-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "INSERT INTO books (book_id, title, copies)\nVALUES (4, 'Databases', 4);\n\nUPDATE books SET copies = 5 WHERE book_id = 4;\n\nDELETE FROM books WHERE book_id = 4;",
          "language": "SQL",
          "highlight": false
        },
        {
          "id": "java21-w14-l02-s03-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The first command adds book 4 with four copies. The second changes only book 4 to five copies. The third removes book 4, provided no foreign key prevents removal. In the practice application, do not delete records that have loan history. Keep historical records or add an inactive flag in a future version.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s03-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Always inspect the intended rows with SELECT first. An UPDATE or DELETE without WHERE can affect the entire table. Only run these practice commands against the disposable classroom database. Constraints still apply when a row is added or changed. PostgreSQL reports an error if a rule is broken; it does not silently fix the value.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s03-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "What if the catalog grows?",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s03-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "With only three books, searching every row is fine. With a million records, we may want a faster way to find the right row. An **index** is an extra data structure that helps the database locate data without necessarily checking every row.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l02-s03-b8",
          "type": "code",
          "contentVersion": "1.0",
          "text": "CREATE INDEX idx_books_title ON books(title);",
          "language": "SQL",
          "highlight": false
        },
        {
          "id": "java21-w14-l02-s03-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Think of a book index. You look for a word in an ordered list and follow it to the page. A database index is not a copy of the whole table, and the database decides whether using it is worthwhile. Primary keys in PostgreSQL already receive a unique index. More indexes use extra storage and make some writes more expensive. Use `EXPLAIN SELECT ...` to inspect a planned query; small tables often use a sequential scan even when an index exists.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-i05",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Record change explorer",
          "componentType": "week14-lab",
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
          "id": "java21-w14-c05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C05",
          "prompt": "Which keyword limits an UPDATE to matching rows?",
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
        "java21-w14-i05",
        "java21-w14-c05"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Add, change and remove records"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w14-l03-s01",
      "title": "How does Java talk to a database?",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w14-l03-s01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "So far we have written SQL. Our Java program needs a way to send SQL to PostgreSQL and receive results. **JDBC** (Java Database Connectivity) is a standard Java API, a collection of types and methods for working with databases. A **driver** is a library that implements JDBC for a particular database.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s01-b2",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week14/jdbc.svg",
          "alt": "Java communicates through JDBC and the PostgreSQL driver.",
          "caption": "Java communicates through JDBC and the PostgreSQL driver.",
          "equivalent": "Java communicates through JDBC and the PostgreSQL driver.",
          "showEquivalent": false
        },
        {
          "id": "java21-w14-l03-s01-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **connection** represents a session with a database. A JDBC URL describes where to connect. In this course the URL is `jdbc:postgresql://localhost:5432/more_week14`. Localhost means your own computer; 5432 is PostgreSQL's usual port. The lab uses a dedicated database role with limited rights. Never use a production database or copy its credentials.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Open the Maven lab project. Its POM includes the PostgreSQL JDBC driver. Run the supplied schema and seed files as described in SETUP.md, then set the three environment variables. An **environment variable** is a named value made available to a program by its operating system. Keep passwords out of Java code, Git and screenshots.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s01-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "import java.sql.*;\n\ntry (Connection c = DriverManager.getConnection(\n        System.getenv(\"DB_URL\"),\n        System.getenv(\"DB_USER\"),\n        System.getenv(\"DB_PASSWORD\"));\n     Statement s = c.createStatement();\n     ResultSet rs = s.executeQuery(\n         \"SELECT title, copies FROM books ORDER BY book_id\")) {\n    while (rs.next()) {\n        System.out.println(rs.getString(\"title\") + \": \"\n            + rs.getInt(\"copies\"));\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w14-l03-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This is a fragment for a method that declares `throws SQLException` or handles that exception. The `Statement` sends a fixed SQL command. `executeQuery` returns a **ResultSet**, an object for reading query rows. Its **cursor** is the current position in the results. Before the first call to `next()`, it is before the first row. When next returns true, you may read the current row. When it returns false, there are no more rows.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s01-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Expected output on the original seed data:",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s01-b8",
          "type": "code",
          "contentVersion": "1.0",
          "text": "Java: 3\nMaths: 0\nNetworks: 2",
          "language": "Text",
          "highlight": false
        },
        {
          "id": "java21-w14-l03-s01-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The try-with-resources statement closes the ResultSet, Statement and Connection when we finish, including when an exception occurs. JDBC resources consume memory and database capacity; do not leave them open. Do not use a single shared Connection from several threads without a design that explicitly supports it.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-i06",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "ResultSet cursor explorer",
          "componentType": "week14-lab",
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
          "id": "java21-w14-c06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C06",
          "prompt": "Which ResultSet method advances to the next row?",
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
        "java21-w14-i06",
        "java21-w14-c06"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "How does Java talk to a database?"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w14-l03-s02",
      "title": "Keep SQL instructions separate from values",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w14-l03-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Suppose someone searches the library for a book titled `Ada's Notes`. The apostrophe is ordinary text in the title, not part of a SQL instruction. If a program simply joins user-entered text onto SQL, the database may interpret some of that text as instructions instead of data. This unsafe mixing is called **SQL injection**. It can change what the program asks the database to do.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **PreparedStatement** is a JDBC statement that can hold SQL containing placeholders for data values. A placeholder is shown as `?`. We give the SQL structure and the actual values to the driver separately. This is called **parameterization**.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s02-b3",
          "type": "code",
          "contentVersion": "1.0",
          "text": "String sql = \"SELECT book_id, title, copies FROM books WHERE title = ?\";\ntry (PreparedStatement p = c.prepareStatement(sql)) {\n    p.setString(1, \"Ada's Notes\");\n    try (ResultSet rs = p.executeQuery()) {\n        while (rs.next()) {\n            System.out.println(rs.getString(\"title\"));\n        }\n    }\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w14-l03-s02-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "`setString(1, ...)` supplies the first placeholder. JDBC parameter numbering starts at one, not zero. The database treats the supplied title as a value, including its apostrophe. It cannot change the structure of this query. Use `setInt` for integers, and use the appropriate setter for other types.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s02-b5",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week14/parameters.svg",
          "alt": "A fixed SQL statement receives a separate data value.",
          "caption": "A fixed SQL statement receives a separate data value.",
          "equivalent": "A fixed SQL statement receives a separate data value.",
          "showEquivalent": false
        },
        {
          "id": "java21-w14-l03-s02-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Placeholders are for values, not table or column names. If a program lets users choose a sort order, map a small set of allowed choices to fixed SQL fragments. Never accept arbitrary SQL text from a learner or user in the application's database connection. A prepared statement does not replace input validation, limited database permissions or access checks.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "For commands such as INSERT or UPDATE, `executeUpdate()` returns the number of affected rows. If an update is expected to change exactly one book, check that it changed exactly one row.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-i07",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Parameterized query explorer",
          "componentType": "week14-lab",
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
          "id": "java21-w14-c07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C07",
          "prompt": "What is the index of the first JDBC parameter?",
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
        "java21-w14-i07",
        "java21-w14-c07"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Keep SQL instructions separate from values"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w14-l03-s03",
      "title": "Keep several changes together",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w14-l03-s03-b1",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "A loan needs more than one change",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s03-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A library has three available copies of Java. A member borrows one. We must reduce the available count to two and create a loan record. Imagine that the first change succeeds but the second fails. Our count would be wrong: a book appears borrowed without a matching loan.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s03-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **transaction** is a group of database operations treated as one unit of work. `COMMIT` makes a successful transaction's changes permanent according to the database's durability guarantees. `ROLLBACK` cancels its uncommitted changes.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s03-b4",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week14/transaction.svg",
          "alt": "A transaction either saves both changes or cancels both.",
          "caption": "A transaction either saves both changes or cancels both.",
          "equivalent": "A transaction either saves both changes or cancels both.",
          "showEquivalent": false
        },
        {
          "id": "java21-w14-l03-s03-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "BEGIN;\nUPDATE books SET copies = copies - 1\nWHERE book_id = 1 AND copies > 0;\n-- Application must check that exactly one row changed.\nINSERT INTO loans (loan_id, book_id, member_id, borrowed_on)\nVALUES (104, 1, 10, DATE '2026-12-03');\nCOMMIT;",
          "language": "SQL",
          "highlight": false
        },
        {
          "id": "java21-w14-l03-s03-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This illustrative SQL shows the two steps; on the supplied dataset the active-loan constraint will reject a duplicate loan if member 10 already has book 1. The application must check the UPDATE result and roll back on any failure. Never continue to insert a loan if the available-stock update changed zero rows.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s03-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "JDBC connections normally start in auto-commit mode. Each statement is committed as its own transaction when complete. To group statements, turn auto-commit off and use commit or rollback explicitly.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s03-b8",
          "type": "code",
          "contentVersion": "1.0",
          "text": "c.setAutoCommit(false);\ntry {\n    // Run a checked stock update and insert a loan.\n    c.commit();\n} catch (SQLException | RuntimeException ex) {\n    c.rollback();\n    throw ex;\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w14-l03-s03-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This fragment assumes a dedicated connection that will close after the transaction; the reference repository handles rollback failures and uses prepared statements. If a commit fails due to a lost connection, its outcome may be uncertain: do not blindly retry a write. Check the database using a new connection and the operation's unique identifier.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s03-b10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Four promises: ACID",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s03-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "- **Atomicity:** all changes in a transaction succeed together or none of them remain.\n- **Consistency:** a successful transaction preserves declared constraints and the rules implemented correctly by the application.\n- **Isolation:** overlapping transactions are controlled so that they do not see or interfere with each other's work in prohibited ways. Different isolation levels allow different behaviors.\n- **Durability:** a confirmed commit survives failures within the database's configured guarantees.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l03-s03-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "The conditional stock update is important when two people try to borrow the last copy. In PostgreSQL's default Read Committed isolation, a concurrent update waits for the row and rechecks the condition against its updated version. If stock is now zero, the second update affects zero rows. An ordinary SELECT followed by an unconditional UPDATE would not provide the same guarantee. The supplied repository also uses a conditional return update so that a loan is returned only once.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-i08",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Transaction explorer",
          "componentType": "week14-lab",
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
          "id": "java21-w14-c08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C08",
          "prompt": "Which command cancels uncommitted changes?",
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
        "java21-w14-i08",
        "java21-w14-c08"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Keep several changes together"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w14-l04-s01",
      "title": "Separate storage from business rules",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w14-l04-s01-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Imagine that we put SQL inside every menu option. Changing the table design would force us to edit the entire application. Instead, let us give one part of the program the job of reading and writing data.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l04-s01-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **repository** is a component that provides operations for storing and retrieving application objects. A **DAO** (Data Access Object) is a similar pattern focused on access to a particular data source. The terms overlap; in this course our `BookRepository` and `LoanRepository` responsibilities are implemented through a small `LibraryRepository` interface.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l04-s01-b3",
          "type": "figure",
          "contentVersion": "1.0",
          "src": "/img/courses/java21/week14/layers.svg",
          "alt": "The console asks a service, which uses a repository to access PostgreSQL.",
          "caption": "The console asks a service, which uses a repository to access PostgreSQL.",
          "equivalent": "The console asks a service, which uses a repository to access PostgreSQL.",
          "showEquivalent": false
        },
        {
          "id": "java21-w14-l04-s01-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A **layer** is a group of code with a particular responsibility. The console layer reads input and displays messages. The service layer checks the rules of our application. The repository layer translates storage operations into SQL. The database itself protects important constraints. This separation lets us test a service using an in-memory repository before connecting to PostgreSQL.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l04-s01-b5",
          "type": "code",
          "contentVersion": "1.0",
          "text": "record Book(int id, String title, int copies) {}\n\ninterface BookRepository {\n    Optional<Book> findById(int id) throws SQLException;\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w14-l04-s01-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "A JDBC implementation reads rows and creates Book objects. In a test, a small fake repository can return known values. A fake is a simplified implementation used in tests, not the real database. Unit tests check a small part of the program; integration tests check that several components work together. Test SQL behavior against actual PostgreSQL as well as the fake. A fake cannot prove database constraints or transactions work.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l04-s01-b7",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Reuse connections responsibly",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l04-s01-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Opening a database session takes work. A **connection pool** keeps a limited number of reusable database connections. HikariCP is a Java library that manages such a pool. A `DataSource` is an object that supplies connections. With a pool, closing a borrowed connection normally returns it to the pool instead of shutting down the physical session immediately.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l04-s01-b9",
          "type": "code",
          "contentVersion": "1.0",
          "text": "HikariConfig config = new HikariConfig();\nconfig.setJdbcUrl(System.getenv(\"DB_URL\"));\nconfig.setUsername(System.getenv(\"DB_USER\"));\nconfig.setPassword(System.getenv(\"DB_PASSWORD\"));\nconfig.setMaximumPoolSize(4);\ntry (HikariDataSource pool = new HikariDataSource(config)) {\n    // Create repositories using pool as their DataSource.\n    // Close each borrowed connection with try-with-resources.\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w14-l04-s01-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Four is a classroom example, not a universal optimum. A pool has a limited size; if all connections are busy, another request waits up to a configured timeout. Return connections quickly. Create the pool once for an application's lifetime and close it at shutdown. The real database still has its own capacity limits.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-i09",
          "type": "interaction",
          "contentVersion": "1.0",
          "title": "Connection pool explorer",
          "componentType": "week14-lab",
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
          "id": "java21-w14-c09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C09",
          "prompt": "Which supplies reusable connections: connection pool or ResultSet?",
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
        "java21-w14-i09",
        "java21-w14-c09"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Separate storage from business rules"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w14-l04-s02",
      "title": "From database rows to Java objects",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w14-l04-s02-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "In our JDBC code, we manually read each column and call a Java constructor. For large programs that can involve a lot of repeated mapping code.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l04-s02-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**Object-relational mapping (ORM)** describes ways to map Java objects to relational tables. A class mapped to a table is often called an **entity**. A field can map to a column, and a reference between objects can map to a database relationship.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l04-s02-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "**JPA**, now Jakarta Persistence, is a specification: a set of rules and interfaces for persistence in Java. **Hibernate ORM** is one implementation of that specification. We will use these concepts more deeply in Week 15. For now, JDBC remains our main tool so we understand what the higher-level library does for us.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l04-s02-b4",
          "type": "code",
          "contentVersion": "1.0",
          "text": "// Conceptual example; needs Jakarta Persistence dependencies.\n@Entity\n@Table(name = \"books\")\nclass BookEntity {\n    @Id\n    @Column(name = \"book_id\")\n    private Integer id;\n    private String title;\n    private int copies;\n    protected BookEntity() {}\n}",
          "language": "Java",
          "highlight": true
        },
        {
          "id": "java21-w14-l04-s02-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "This is an illustration, not a standalone runnable program. It needs the jakarta.persistence imports and a configured persistence provider. The `@Entity` annotation identifies a mapped class and `@Id` identifies its primary key. An ORM can generate SQL for many common operations, but it does not make SQL knowledge unnecessary. Loading related data may trigger extra queries. A poor mapping can make a program slow. Transactions, constraints and parameterization remain important.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l04-s02-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Decide which tool to use",
          "level": 3,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-l04-s02-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Use plain JDBC when you need direct control over SQL or want to understand each statement. Consider an ORM for a larger application with many related objects. Neither is automatically the best choice for every task. Keep the application's rules separate from its storage technology so that changes remain manageable.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-c10",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "C10",
          "prompt": "Which specification describes Java persistence: JPA or JDBC driver?",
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
        "java21-w14-c10"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "From database rows to Java objects"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w14-lab01-brief",
      "title": "Practical laboratory — Connect the Library system to PostgreSQL",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w14-lab01-brief-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Your goal is to read real rows from a classroom PostgreSQL database using Java 21, then replace the file storage from Week 09 with a repository. Use your existing library code or the provided scaffold. Do not use any real student or member data.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-lab01-brief-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "1. Follow SETUP.md to create a fresh database and load schema.sql and seed.sql. Verify the three book rows using SELECT.\n2. Open lab-library in your editor. Run the unit tests using Maven. The starter has a Book record, a repository interface and an in-memory implementation for testing.\n3. Implement the JDBC repository. Start with list and find. Use a PreparedStatement for the ID and close the results and connection. Compare your output to the seed table.\n4. Add borrowing and returning operations. Keep each stock change and loan change inside a transaction. Check the affected row count and roll back on failure.\n5. Test invalid IDs, zero stock, duplicate active loans and double returns. Restore the seed data between integration runs. Use a separate disposable database for tests.\n6. Demonstrate that data remains after the Java program exits and restarts. Submit your code, schema, test report and a short explanation of why transactions and prepared statements matter.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-lab01-brief-b4",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download the PostgreSQL starter, schema and seed data",
          "href": "/img/courses/java21/week14/postgresql-library-starter.zip"
        },
        {
          "id": "java21-w14-lab01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Connect the Library system to PostgreSQL.",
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
          "filename": "JdbcLibraryRepository.java",
          "starter": "",
          "runInstructions": "Use Java 21 and the disposable classroom PostgreSQL setup from the download. Submit Java source and include your SQL and test evidence for instructor review."
        }
      ],
      "requiredActivityIds": [
        "java21-w14-lab01"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Practical laboratory — Connect the Library system to PostgreSQL"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w14-practice",
      "title": "Practice set",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w14-practice-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Work independently before checking feedback. The SQL exercises use the original seed data unless they explicitly say otherwise. Each write exercise starts from a fresh copy of the data.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-practice-b2",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "1. Write SQL to list titles ordered by book_id.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-p01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P01",
          "prompt": "Write SQL to list titles ordered by book_id.",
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
          "id": "java21-w14-practice-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "2. Which book IDs have at least two copies? Separate IDs with a comma.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-p02",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P02",
          "prompt": "Which book IDs have at least two copies? Separate IDs with a comma.",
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
          "id": "java21-w14-practice-b6",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "3. How many rows result from joining loans to members?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-p03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P03",
          "prompt": "How many rows result from joining loans to members?",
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
          "id": "java21-w14-practice-b8",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "4. Write SQL to count every book row.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-p04",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P04",
          "prompt": "Write SQL to count every book row.",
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
          "id": "java21-w14-practice-b10",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "5. How many available copies in total?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-p05",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P05",
          "prompt": "How many available copies in total?",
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
          "id": "java21-w14-practice-b12",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "6. Write SQL changing book 2 copies to 4.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-p06",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P06",
          "prompt": "Write SQL changing book 2 copies to 4.",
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
          "id": "java21-w14-practice-b14",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "7. Which executes a prepared INSERT: executeQuery() or executeUpdate()?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-p07",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P07",
          "prompt": "Which executes a prepared INSERT: executeQuery() or executeUpdate()?",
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
          "id": "java21-w14-practice-b16",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "8. Stock is 3; a failed insert rolls back a decrement. Final stock?",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-p08",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P08",
          "prompt": "Stock is 3; a failed insert rolls back a decrement. Final stock?",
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
          "id": "java21-w14-practice-b18",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "9. Explain why a service uses a repository interface.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-p09",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "P09",
          "prompt": "Explain why a service uses a repository interface.",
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
        "java21-w14-p01",
        "java21-w14-p02",
        "java21-w14-p03",
        "java21-w14-p04",
        "java21-w14-p05",
        "java21-w14-p06",
        "java21-w14-p07",
        "java21-w14-p08",
        "java21-w14-p09"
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
      "id": "java21-w14-quiz",
      "title": "Weekly quiz",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w14-quiz-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submit your answers to receive feedback.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-weekly-quiz",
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
              "prompt": "Which type holds a calendar date?"
            },
            {
              "id": "q02",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Can a primary key contain NULL?"
            },
            {
              "id": "q03",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which join retains unmatched left rows?"
            },
            {
              "id": "q04",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which clause filters groups: WHERE or HAVING?"
            },
            {
              "id": "q05",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Does the database always use an available index?"
            },
            {
              "id": "q06",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What does executeUpdate return if no rows change?"
            },
            {
              "id": "q07",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which symbol marks a JDBC placeholder?"
            },
            {
              "id": "q08",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which ACID property means all or nothing?"
            },
            {
              "id": "q09",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "What happens to a borrowed pooled connection when closed?"
            },
            {
              "id": "q10",
              "type": "short-answer",
              "objectiveId": "objective",
              "points": 1,
              "prompt": "Which implements JPA: Hibernate or SQL?"
            }
          ]
        }
      ],
      "requiredActivityIds": [
        "java21-w14-weekly-quiz"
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
      "id": "java21-w14-assignment",
      "title": "Project 03 — Database-backed application",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w14-assignment-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Rebuild your library, inventory or student-record console program using PostgreSQL and Java. The reference uses a library. Use fictional records. This project is worth 10% of the course grade.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-assignment-b2",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Milestone 1 — Plan",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-assignment-b3",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Describe the rules. Draw tables, keys and relationships. Provide schema and seed scripts for repeatable setup.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-assignment-b4",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Milestone 2 — Create the repository",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-assignment-b5",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Define an interface for data access. Implement it with JDBC. List, find, add, update and remove or safely retire records. Bind data values using prepared statements and close every resource. Do not remove records that have important history.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-assignment-b6",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Milestone 3 — Protect related changes",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-assignment-b7",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Choose an operation that requires at least two changes. For a library, borrowing and returning are good examples. Use transactions, check affected-row counts and reject invalid inputs. Test that failure leaves the prior state unchanged.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-assignment-b8",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Milestone 4 — Build the menu and test",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-assignment-b9",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Keep SQL out of the console menu. Use unit tests for business rules and integration tests for database operations. Demonstrate a successful operation, a rejected operation and a restart showing persistent data. Test zero stock, duplicate loans and double returns.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-assignment-b10",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Milestone 5 — Submit",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-assignment-b11",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Submit source, POM, schema, seed scripts, test report, ER diagram (a drawing of tables and relationships), README and a short demonstration. Never submit passwords or real personal data.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-assignment-b13",
          "type": "resource",
          "contentVersion": "1.0",
          "text": "Download the PostgreSQL starter, schema and seed data",
          "href": "/img/courses/java21/week14/postgresql-library-starter.zip"
        },
        {
          "id": "java21-w14-project03",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "Submit your work",
          "prompt": "Build a database-backed console application.",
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
          "filename": "DatabaseProject.java",
          "starter": "",
          "runInstructions": "Use Java 21 and the disposable classroom PostgreSQL setup from the download. Submit Java source and include your SQL and test evidence for instructor review.",
          "courseGradeWeight": 10
        }
      ],
      "requiredActivityIds": [
        "java21-w14-project03"
      ],
      "prerequisites": [],
      "objectives": [
        {
          "id": "objective",
          "text": "Project 03 — Database-backed application"
        }
      ],
      "contentVersion": "1.0"
    },
    {
      "id": "java21-w14-review",
      "title": "Teach-back",
      "presentation": "guided-reading",
      "blocks": [
        {
          "id": "java21-w14-review-b1",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "Explain why a loan and its stock update belong in one transaction, why a prepared statement keeps values separate, and why a repository is useful. Use your own words.",
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-t01",
          "type": "practice",
          "contentVersion": "1.0",
          "title": "T01",
          "prompt": "Explain transactions, prepared statements and repositories.",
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
          "id": "java21-w14-review-b3",
          "type": "heading",
          "contentVersion": "1.0",
          "text": "Before moving on",
          "level": 2,
          "format": "lesson-markdown"
        },
        {
          "id": "java21-w14-review-b4",
          "type": "prose",
          "contentVersion": "1.0",
          "text": "You should be able to read and change tables, explain keys and joins, map rows to Java objects, bind data values, protect multiple changes and test a database-backed application. Return to any lesson that is still unclear.",
          "format": "lesson-markdown"
        }
      ],
      "requiredActivityIds": [
        "java21-w14-t01"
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
      "id": "java21-w14-group-1",
      "title": "Week introduction",
      "screenIds": [
        "java21-w14-intro"
      ]
    },
    {
      "id": "java21-w14-group-2",
      "title": "Lesson 14.1 — Organizing information in a database",
      "screenIds": [
        "java21-w14-l01-s01",
        "java21-w14-l01-s02"
      ]
    },
    {
      "id": "java21-w14-group-3",
      "title": "Lesson 14.2 — Ask the database questions",
      "screenIds": [
        "java21-w14-l02-s01",
        "java21-w14-l02-s02",
        "java21-w14-l02-s03"
      ]
    },
    {
      "id": "java21-w14-group-4",
      "title": "Lesson 14.3 — Connect Java to PostgreSQL",
      "screenIds": [
        "java21-w14-l03-s01",
        "java21-w14-l03-s02",
        "java21-w14-l03-s03"
      ]
    },
    {
      "id": "java21-w14-group-5",
      "title": "Lesson 14.4 — Design a database-backed application",
      "screenIds": [
        "java21-w14-l04-s01",
        "java21-w14-l04-s02"
      ]
    },
    {
      "id": "java21-w14-group-6",
      "title": "Practical laboratory — Connect the Library system to PostgreSQL",
      "screenIds": [
        "java21-w14-lab01-brief"
      ]
    },
    {
      "id": "java21-w14-group-7",
      "title": "Practice set",
      "screenIds": [
        "java21-w14-practice"
      ]
    },
    {
      "id": "java21-w14-group-8",
      "title": "Weekly quiz",
      "screenIds": [
        "java21-w14-quiz"
      ]
    },
    {
      "id": "java21-w14-group-9",
      "title": "Project 03 — Database-backed application",
      "screenIds": [
        "java21-w14-assignment"
      ]
    },
    {
      "id": "java21-w14-group-10",
      "title": "Teach-back",
      "screenIds": [
        "java21-w14-review"
      ]
    }
  ]
};
