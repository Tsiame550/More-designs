window.W19Fixtures = [
  {
    "label": "Open tasks",
    "sql": "SELECT id,title,minutes FROM tasks WHERE done=false ORDER BY minutes DESC,id ASC",
    "rows": [
      {
        "id": 3,
        "title": "Practice SQL",
        "minutes": 30
      },
      {
        "id": 1,
        "title": "Read lesson",
        "minutes": 15
      }
    ]
  },
  {
    "label": "Task/project join",
    "sql": "SELECT t.id,t.title,p.name AS project FROM tasks t JOIN projects p ON t.project_id=p.id ORDER BY t.id",
    "rows": [
      {
        "id": 1,
        "title": "Read lesson",
        "project": "Reading"
      },
      {
        "id": 2,
        "title": "Review notes",
        "project": "Reading"
      },
      {
        "id": 3,
        "title": "Practice SQL",
        "project": "Repairs"
      }
    ]
  },
  {
    "label": "Counts including empty projects",
    "sql": "SELECT p.name,COUNT(t.id) AS task_count FROM projects p LEFT JOIN tasks t ON t.project_id=p.id GROUP BY p.id,p.name ORDER BY p.id",
    "rows": [
      {
        "name": "Reading",
        "task_count": 2
      },
      {
        "name": "Repairs",
        "task_count": 1
      },
      {
        "name": "Planning",
        "task_count": 0
      }
    ]
  },
  {
    "label": "Project 1 tasks",
    "sql": "SELECT id,title FROM tasks WHERE project_id=1 ORDER BY id",
    "rows": [
      {
        "id": 1,
        "title": "Read lesson"
      },
      {
        "id": 2,
        "title": "Review notes"
      }
    ]
  }
];
