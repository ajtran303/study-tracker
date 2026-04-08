# Syllabus Import Template

## Purpose

This template defines the expected JSON format for importing a course syllabus into the Study Tracker app via `POST /api/v1/import`. Use this as a reference when extracting syllabus data from PDFs, images, or text and converting it to structured JSON.

## Instructions for Claude

When given a course syllabus (PDF, text, or image), extract the following information and format it as JSON matching the schema below. The JSON will be POSTed directly to the Study Tracker API. Be thorough: capture all topics, assignments, and exams listed in the syllabus. Infer chapter numbers from the order of topics if they are not explicitly numbered.

---

## JSON Schema

```json
{
  "code": "(required) string - course code, e.g. \"CIST 1001\"",
  "title": "(required) string - course title, e.g. \"Computer Concepts\"",
  "instructor": "(optional) string - instructor name",
  "term": "(optional) string - semester/term, e.g. \"Spring 2026 C-Term\"",
  "topics": [
    {
      "title": "(required) string - topic or chapter title",
      "chapter": "(required) integer - chapter number, must be unique and positive",
      "assignedDate": "(optional) string - date assigned, format YYYY-MM-DD"
    }
  ],
  "assignments": [
    {
      "title": "(required) string - assignment name",
      "type": "(required) string - one of: lab, project, discussion, homework",
      "dueDate": "(optional) string - due date, format YYYY-MM-DD"
    }
  ],
  "exams": [
    {
      "title": "(required) string - exam name",
      "type": "(required) string - one of: quiz, midterm, final",
      "topicChapters": "(optional) array of integers - chapter numbers this exam covers",
      "dueDate": "(optional) string - exam date, format YYYY-MM-DD"
    }
  ]
}
```

### Field Details

| Field | Required | Type | Description |
|-------|----------|------|-------------|
| `code` | Yes | string | Course code (e.g., "CIST 1001") |
| `title` | Yes | string | Course title (e.g., "Computer Concepts") |
| `instructor` | No | string | Instructor name |
| `term` | No | string | Semester or term (e.g., "Spring 2026 C-Term") |
| `topics` | No | array | List of topics/chapters. Defaults to empty array. |
| `topics[].title` | Yes | string | Topic or chapter title |
| `topics[].chapter` | Yes | integer | Positive chapter number, must be unique within the course |
| `topics[].assignedDate` | No | string | Date assigned in `YYYY-MM-DD` format |
| `assignments` | No | array | List of assignments. Defaults to empty array. |
| `assignments[].title` | Yes | string | Assignment name |
| `assignments[].type` | Yes | string | One of: `lab`, `project`, `discussion`, `homework` |
| `assignments[].dueDate` | No | string | Due date in `YYYY-MM-DD` format |
| `exams` | No | array | List of exams. Defaults to empty array. |
| `exams[].title` | Yes | string | Exam name |
| `exams[].type` | Yes | string | One of: `quiz`, `midterm`, `final` |
| `exams[].topicChapters` | No | array of int | Chapter numbers this exam covers. Must reference chapters defined in `topics`. |
| `exams[].dueDate` | No | string | Exam date in `YYYY-MM-DD` format |

---

## Examples

### Example 1 -- Week-based course (CIST 1001)

A course organized by weekly topic assignments with labs, homework, and periodic exams.

```json
{
  "code": "CIST 1001",
  "title": "Computer Concepts",
  "instructor": "Dr. Smith",
  "term": "Spring 2026 C-Term",
  "topics": [
    { "title": "Understanding Tech Basics", "chapter": 1, "assignedDate": "2026-03-16" },
    { "title": "Data and Privacy", "chapter": 2, "assignedDate": "2026-03-16" },
    { "title": "Internet Technologies", "chapter": 3, "assignedDate": "2026-03-23" },
    { "title": "Cybersecurity", "chapter": 4, "assignedDate": "2026-03-23" },
    { "title": "Networking", "chapter": 5, "assignedDate": "2026-03-30" },
    { "title": "Applications and Software", "chapter": 6, "assignedDate": "2026-03-30" },
    { "title": "Operating Systems", "chapter": 7, "assignedDate": "2026-04-13" },
    { "title": "Hardware", "chapter": 8, "assignedDate": "2026-04-20" },
    { "title": "Databases", "chapter": 9, "assignedDate": "2026-04-20" },
    { "title": "Coding", "chapter": 10, "assignedDate": "2026-04-27" },
    { "title": "The Future of Tech", "chapter": 11, "assignedDate": "2026-04-27" }
  ],
  "assignments": [
    { "title": "Work Ethics Assignment", "type": "homework", "dueDate": "2026-03-15" },
    { "title": "Lab #1 - Resetting a Password", "type": "lab", "dueDate": "2026-03-22" },
    { "title": "Lab #2 - Clear Browser Cache", "type": "lab", "dueDate": "2026-03-29" },
    { "title": "Binary Game Assignment", "type": "homework", "dueDate": "2026-04-05" },
    { "title": "Lab #3 - Secure a Small Wireless Network", "type": "lab", "dueDate": "2026-04-05" },
    { "title": "Lab #4 - Manage Files and Folders", "type": "lab", "dueDate": "2026-04-19" },
    { "title": "Lab #5 - Connect to a Printer", "type": "lab", "dueDate": "2026-04-26" },
    { "title": "Lab #6 - Add a Record", "type": "lab", "dueDate": "2026-05-03" }
  ],
  "exams": [
    { "title": "Exam #1", "type": "quiz", "topicChapters": [1, 2], "dueDate": "2026-03-22" },
    { "title": "Exam #2", "type": "quiz", "topicChapters": [3, 4], "dueDate": "2026-03-29" },
    { "title": "Exam #3", "type": "quiz", "topicChapters": [5, 6], "dueDate": "2026-04-05" },
    { "title": "Midterm Exam", "type": "midterm", "topicChapters": [1, 2, 3, 4, 5, 6], "dueDate": "2026-04-19" },
    { "title": "Exam #4", "type": "quiz", "topicChapters": [7, 8], "dueDate": "2026-04-26" },
    { "title": "Exam #5", "type": "quiz", "topicChapters": [9, 10, 11], "dueDate": "2026-05-03" },
    { "title": "Final Exam", "type": "final", "topicChapters": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], "dueDate": "2026-05-09" }
  ]
}
```

### Example 2 -- Lesson-based course (CIST 1122)

A course organized by lessons with labs, projects, and quizzes.

```json
{
  "code": "CIST 1122",
  "title": "Hardware Install & Maintenance",
  "instructor": "Prof. Johnson",
  "term": "Spring 2026 C-Term",
  "topics": [
    { "title": "Introduction to IT Specialist Role", "chapter": 1, "assignedDate": "2026-03-15" },
    { "title": "Installing Motherboards and Connectors", "chapter": 2, "assignedDate": "2026-03-20" },
    { "title": "Install System Devices", "chapter": 3, "assignedDate": "2026-03-27" },
    { "title": "Troubleshooting PC Hardware", "chapter": 4, "assignedDate": "2026-03-27" },
    { "title": "Comparing Local Networking Hardware", "chapter": 5, "assignedDate": "2026-04-03" },
    { "title": "Configuring Network Addressing and Internet Connection", "chapter": 6, "assignedDate": "2026-04-17" },
    { "title": "Supporting Network Services", "chapter": 7, "assignedDate": "2026-04-17" },
    { "title": "Virtualization and Cloud Concepts", "chapter": 8, "assignedDate": "2026-04-24" },
    { "title": "Supporting Mobile Devices", "chapter": 9, "assignedDate": "2026-04-24" },
    { "title": "Supporting Print Devices", "chapter": 10, "assignedDate": "2026-05-01" }
  ],
  "assignments": [
    { "title": "Lab 2.1.16 - Set up a Desktop Computer", "type": "lab", "dueDate": "2026-03-15" },
    { "title": "Lab 2.2.11 - Choose and Install a Motherboard", "type": "lab", "dueDate": "2026-03-20" },
    { "title": "Lab 3.1.2 - Install a Power Supply", "type": "lab", "dueDate": "2026-03-20" },
    { "title": "Project 1 - Build a Cable Chart Capstone", "type": "project", "dueDate": "2026-04-03" },
    { "title": "Lab 5.2.2 - Select and Install a Network Adapter", "type": "lab", "dueDate": "2026-04-03" },
    { "title": "Lab 6.5 - Install a SoHo Network", "type": "lab", "dueDate": "2026-04-17" },
    { "title": "Lab 8.2.4 - Use the Azure Interface", "type": "lab", "dueDate": "2026-04-24" },
    { "title": "Lab 10.1.10 - Configure Network Printing", "type": "lab", "dueDate": "2026-05-01" },
    { "title": "Final Project", "type": "project", "dueDate": "2026-05-01" }
  ],
  "exams": [
    { "title": "Quiz #1", "type": "quiz", "topicChapters": [1, 2], "dueDate": "2026-03-20" },
    { "title": "Quiz #2", "type": "quiz", "topicChapters": [3], "dueDate": "2026-03-20" },
    { "title": "Quiz #3", "type": "quiz", "topicChapters": [3, 4], "dueDate": "2026-03-27" },
    { "title": "Quiz #4", "type": "quiz", "topicChapters": [5, 6], "dueDate": "2026-04-17" },
    { "title": "Quiz #5", "type": "quiz", "topicChapters": [7, 8], "dueDate": "2026-04-24" },
    { "title": "Quiz #6", "type": "quiz", "topicChapters": [9, 10], "dueDate": "2026-05-01" },
    { "title": "Final Exam", "type": "final", "topicChapters": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], "dueDate": "2026-05-08" }
  ]
}
```

---

## Important Notes

- **Unique chapters**: Chapter numbers must be unique within a course. The API will reject the import if duplicates are found.
- **Valid chapter references**: Exam `topicChapters` must reference chapter numbers that exist in the `topics` array. The API validates this and will return an error for invalid references.
- **Date format**: All dates must be in `YYYY-MM-DD` format. Full ISO 8601 datetime strings (e.g., `2026-03-16T12:00:00Z`) are also accepted.
- **Assignment types**: Must be one of: `lab`, `project`, `discussion`, `homework`. Case-insensitive -- the API normalizes to uppercase automatically.
- **Exam types**: Must be one of: `quiz`, `midterm`, `final`. Case-insensitive -- the API normalizes to uppercase automatically.
- **Timezone handling**: All dates are stored as noon UTC to prevent timezone boundary issues. You do not need to account for this -- just provide the calendar date.
- **Optional arrays**: The `topics`, `assignments`, and `exams` arrays are optional and default to empty arrays if omitted.

---

## API Usage

```bash
curl -X POST https://your-app.com/api/v1/import \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d @syllabus.json
```

The endpoint creates a new course with all topics, assignments, and exams in a single request. On success, it returns the created course object with generated IDs for all entities.
