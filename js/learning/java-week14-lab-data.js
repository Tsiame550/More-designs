export const labs = [
  {
    "id": "I01",
    "title": "Table and constraint explorer",
    "options": [
      {
        "id": "s1",
        "label": "Valid book",
        "question": "Will the new row satisfy the rules? Enter accepted or rejected."
      },
      {
        "id": "s2",
        "label": "Duplicate ID",
        "question": "Will the new row satisfy the rules? Enter accepted or rejected."
      },
      {
        "id": "s3",
        "label": "Negative copies",
        "question": "Will the new row satisfy the rules? Enter accepted or rejected."
      }
    ]
  },
  {
    "id": "I02",
    "title": "Relationship explorer",
    "options": [
      {
        "id": "s1",
        "label": "Existing keys",
        "question": "Do both foreign keys refer to existing rows? Enter yes or no."
      },
      {
        "id": "s2",
        "label": "Missing book",
        "question": "Do both foreign keys refer to existing rows? Enter yes or no."
      },
      {
        "id": "s3",
        "label": "Missing member",
        "question": "Do both foreign keys refer to existing rows? Enter yes or no."
      }
    ]
  },
  {
    "id": "I03",
    "title": "SQL filter visualizer",
    "options": [
      {
        "id": "s1",
        "label": "Copies >= 0",
        "question": "How many rows will match?"
      },
      {
        "id": "s2",
        "label": "Copies >= 2",
        "question": "How many rows will match?"
      },
      {
        "id": "s3",
        "label": "Copies >= 4",
        "question": "How many rows will match?"
      }
    ]
  },
  {
    "id": "I04",
    "title": "Join and grouping explorer",
    "options": [
      {
        "id": "s1",
        "label": "Inner join",
        "question": "How many matching rows?"
      },
      {
        "id": "s2",
        "label": "Left join",
        "question": "How many rows?"
      },
      {
        "id": "s3",
        "label": "Group and count",
        "question": "What is the loan count for Maths?"
      }
    ]
  },
  {
    "id": "I05",
    "title": "Record change explorer",
    "options": [
      {
        "id": "s1",
        "label": "Insert",
        "question": "How many book rows remain?"
      },
      {
        "id": "s2",
        "label": "Update",
        "question": "How many rows change?"
      },
      {
        "id": "s3",
        "label": "Delete",
        "question": "How many book rows remain?"
      }
    ]
  },
  {
    "id": "I06",
    "title": "ResultSet cursor explorer",
    "options": [
      {
        "id": "s1",
        "label": "3 returned rows",
        "question": "How many times does next() return true?"
      },
      {
        "id": "s2",
        "label": "1 returned rows",
        "question": "How many times does next() return true?"
      },
      {
        "id": "s3",
        "label": "0 returned rows",
        "question": "How many times does next() return true?"
      }
    ]
  },
  {
    "id": "I07",
    "title": "Parameterized query explorer",
    "options": [
      {
        "id": "s1",
        "label": "Ordinary title",
        "question": "What is the first JDBC parameter index?"
      },
      {
        "id": "s2",
        "label": "Apostrophe in title",
        "question": "What is the first JDBC parameter index?"
      },
      {
        "id": "s3",
        "label": "Missing title",
        "question": "What is the first JDBC parameter index?"
      }
    ]
  },
  {
    "id": "I08",
    "title": "Transaction explorer",
    "options": [
      {
        "id": "s1",
        "label": "Successful loan",
        "question": "What is the final available count?"
      },
      {
        "id": "s2",
        "label": "Duplicate active loan",
        "question": "What is the final available count?"
      },
      {
        "id": "s3",
        "label": "No copies",
        "question": "What is the final available count?"
      }
    ]
  },
  {
    "id": "I09",
    "title": "Connection pool explorer",
    "options": [
      {
        "id": "s1",
        "label": "Two slots, one request",
        "question": "How many requests must wait before a connection is returned?"
      },
      {
        "id": "s2",
        "label": "Two slots, three requests",
        "question": "How many requests must wait before a connection is returned?"
      },
      {
        "id": "s3",
        "label": "Four slots, six requests",
        "question": "How many requests must wait before a connection is returned?"
      }
    ]
  }
];
