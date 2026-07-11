# Academic Co-Author Companion: AI Agent REST API Reference Guide

Welcome, AI Agent! This document is a comprehensive, structured guide designed specifically for Large Language Models (LLMs), developer scripts, and CLI terminal assistants to interact programmatically with the **Academic Co-Author Companion**'s local SQLite-backed REST API.

Through this API, you can manage research paper metadata, organize author profiles, maintain Bibliographical BibTeX references, track journal submission requirements, update draft manuscripts (Markdown/LaTeX), upload figures/tables, and manage revision history.

---

## 1. System Context & Connection

By default, the server runs locally or inside a sandboxed container environment.
- **Base URL:** `http://localhost:3000` (All API endpoints are under the `/api` prefix, e.g., `http://localhost:3000/api/papers`)
- **Physical Files Storage:** Static assets, uploaded manuscripts, and figures are served and stored under the `/data` route (mapped to the `./data` directory in the project workspace).
  - Individual paper files: `/data/<paper-slug>/<filename>`
  - Journal templates: `/data/journals/<journal-id>/<filename>`

---

## 2. Authentication and Access Control

To protect academic records and local database states, the API implements a configurable security middleware:

1. **API Toggle:** The REST API can be enabled/disabled inside the **Settings** view of the application interface (`apiEnabled` setting flag).
2. **Access Token:** If an access token is configured in Settings (`apiToken`), all incoming external HTTP requests **MUST** authenticate. If the token is empty, authentication is bypassed.
3. **Authentication Methods:**
   - **Bearer Authentication Header (Recommended):**
     ```http
     Authorization: Bearer <your_api_token_here>
     ```
   - **URL Query Param (Fallback):**
     ```http
     GET http://localhost:3000/api/papers?token=<your_api_token_here>
     ```
   *Note: Standard client browser requests initiated directly from the web GUI are automatically whitelisted.*

---

## 3. Core Resource Schemas

### A. Papers (Main Slugs)
Papers are identified by a unique, URL-safe alphanumeric string (slug), e.g., `quantum-gravity-2026`.
- **id:** String (URL slug) - primary key
- **title:** String - full title of the manuscript
- **abstract:** String - text abstract
- **keywords:** String - comma-separated list of keywords
- **projectFolderPath:** String - local system path where the physical source file (e.g. LaTeX package) resides
- **markdownText:** String - complete markdown body text
- **latexText:** String - complete LaTeX compilation text
- **createdAt / updatedAt:** ISO timestamps

### B. Authors
- **id:** Integer - auto-incremented primary key
- **name:** String - researcher's full name
- **email:** String - contact email address
- **institution:** String - academic or research institution
- **notes:** String - private contact notes or specialized fields

### C. References (BibTeX & Metadata)
- **id:** Integer - auto-incremented primary key
- **citationKey:** String (e.g., `Einstein1915`) - primary citation key used in LaTeX `\cite{}`
- **title:** String - title of cited publication
- **authors:** String - list of publication authors
- **journal:** String - journal name or venue
- **year:** Integer - publication year
- **doi:** String - Digital Object Identifier
- **url:** String - persistent link
- **bibtex:** String - raw BibTeX entry block

### D. Journals (Publishing Guides)
- **id:** Integer - auto-incremented primary key
- **name:** String - official academic journal name
- **generalInfo:** String - descriptive scope, impact factor, or aim
- **usefulUrls:** JSON Array / String - list of submission portal URLs
- **authorGuidelines:** String - word counts, citation guidelines, and font rules
- **requiredElements:** JSON Array / String - structural sections required (e.g., `["Abstract", "Introduction", "Methods"]`)
- **submissionRequirements:** String - blinded review policies and file formats accepted
- **notes:** String - internal peer-review history notes

### E. Revisions
- **id:** Integer - auto-incremented primary key
- **paperId:** String - links to a Paper ID slug
- **name:** String - revision version tag (e.g., `v1.1-first-review`)
- **date:** String - date of revision (format: `YYYY-MM-DD`)
- **markdownText:** String - manuscript markdown text at this revision
- **latexText:** String - manuscript LaTeX text at this revision
- **folderPath:** String - directory location of local backup files
- **figures:** JSON Array / String - figure attachments
- **tables:** JSON Array / String - table attachments
- **notes:** String - revision changelogs or editor comment summaries

### F. Submissions
- **id:** Integer - auto-incremented primary key
- **paperId:** String - links to a Paper ID slug
- **journalId:** Integer - links to a Journal ID (nullable)
- **submissionDate:** String - date of submission (format: `YYYY-MM-DD`)
- **status:** String - active status (`"Draft"`, `"Submitted"`, `"Under Review"`, `"Revisions Required"`, `"Accepted"`, `"Rejected"`)
- **editorialDecision:** String - decision code (e.g., `"Major Revision"`, `"Accept"`)
- **decisionDescription:** String - summary of reviewers' letters
- **submittedRevisionId:** Integer - links to a specific Revision ID (nullable)
- **usefulUrls:** JSON Array / String - reference links
- **notes:** String - communication notes with the associate editor

---

## 4. API Endpoints Reference

### 4.1. Settings Endpoint

#### `GET /api/settings`
Retrieves the application's global file configuration and local API variables.
- **Response Example (200 OK):**
  ```json
  {
    "defaultProjectDir": "~/research/papers",
    "apiEnabled": true,
    "apiToken": "secret_companion_token_xyz"
  }
  ```

#### `POST /api/settings`
Saves or overwrites configuration variables.
- **Request Body:**
  ```json
  {
    "defaultProjectDir": "~/my-new-folder",
    "apiEnabled": true,
    "apiToken": "updated_token_123"
  }
  ```

---

### 4.2. Papers (Manuscripts Manager)

#### `GET /api/papers`
Lists all papers. Supports optional query parameter `q` to search across title, abstract, and keywords.
- **Parameters:** `q` (string, optional)
- **Response Example (200 OK):**
  ```json
  [
    {
      "id": "quantum-gravity-simulation",
      "title": "Quantum Gravity Simulation using Matrix Models",
      "abstract": "We explore quantum gravity using 2D matrix calculations...",
      "keywords": "quantum-gravity, matrix-model, simulation",
      "projectFolderPath": "~/research/quantum-gravity-simulation",
      "createdAt": "2026-07-10T12:00:00.000Z",
      "updatedAt": "2026-07-11T09:00:00.000Z"
    }
  ]
  ```

#### `GET /api/papers/:id`
Retrieves full details of a specific paper, including linked authors, references, tables, figures, revisions, and submissions.
- **Response Example (200 OK):**
  ```json
  {
    "id": "quantum-gravity-simulation",
    "title": "Quantum Gravity Simulation using Matrix Models",
    "abstract": "We explore quantum gravity...",
    "keywords": "quantum-gravity, matrix-model, simulation",
    "projectFolderPath": "~/research/quantum-gravity-simulation",
    "markdownText": "# Abstract\\n...",
    "latexText": "\\documentclass{article}...",
    "createdAt": "2026-07-10T12:00:00.000Z",
    "updatedAt": "2026-07-11T09:00:00.000Z",
    "authors": [
      {
        "id": 1,
        "name": "Dr. Sarah Jenkins",
        "email": "s.jenkins@university.edu",
        "institution": "Department of Physics",
        "displayOrder": 0
      }
    ],
    "references": [
      {
        "id": 1,
        "citationKey": "Einstein1915",
        "title": "The Foundation of the General Theory of Relativity",
        "authors": "Albert Einstein",
        "journal": "Annalen der Physik",
        "year": 1916,
        "doi": "10.1002/andp.19163540702"
      }
    ],
    "revisions": [],
    "submissions": [],
    "tables": [],
    "figures": []
  }
  ```

#### `POST /api/papers`
Registers a new research paper and creates its corresponding `/data/<id>` disk folder.
- **Request Body:**
  ```json
  {
    "id": "quantum-gravity-simulation",
    "title": "Quantum Gravity Simulation using Matrix Models",
    "abstract": "Brief abstract draft...",
    "keywords": "physics, quantum",
    "projectFolderPath": "~/research/quantum",
    "markdownText": "# Draft v1",
    "latexText": "\\begin{document}..."
  }
  ```

#### `PUT /api/papers/:id`
Updates manuscript text and metadata.
- **Request Body:** Same schema as `POST /api/papers` (excluding ID, which is immutable).

#### `DELETE /api/papers/:id`
Deletes the paper from SQLite database and recursively deletes physical folder `/data/<id>`.

---

### 4.3. Authors API

#### `GET /api/authors`
Lists all co-authors in alphabetical order.

#### `GET /api/authors/:id`
Gets a single author profile.

#### `POST /api/authors`
Registers a new author profile.
- **Request Body:**
  ```json
  {
    "name": "Prof. Charles Babbage",
    "email": "c.babbage@cambridge.ac.uk",
    "institution": "University of Cambridge",
    "notes": "Primary contact on differential calculations."
  }
  ```

#### `PUT /api/authors/:id`
Modifies an existing author's contact profile.

#### `DELETE /api/authors/:id`
Removes an author.

---

### 4.4. Paper Co-Author Associations

#### `POST /api/papers/:id/authors`
Links a co-author to a specific paper.
- **Request Body:**
  ```json
  {
    "authorId": 1,
    "displayOrder": 2
  }
  ```

#### `DELETE /api/papers/:id/authors/:authorId`
Unlinks a co-author from the paper.

---

### 4.5. Bibliographic References API

#### `GET /api/references`
Lists all references.

#### `POST /api/references`
Registers a new bibliography source (BibTeX / DOI).
- **Request Body:**
  ```json
  {
    "citationKey": "Hawking1975",
    "title": "Particle Creation by Black Holes",
    "authors": "Stephen Hawking",
    "journal": "Communications in Mathematical Physics",
    "year": 1975,
    "doi": "10.1007/BF01608497",
    "url": "https://link.springer.com/article/10.1007/BF01608497",
    "bibtex": "@article{Hawking1975, author={Hawking, S. W.}, title={Particle creation by black holes}, journal={Communications in Mathematical Physics}, year={1975} }"
  }
  ```

#### `PUT /api/references/:id`
Updates a bibliography entry.

#### `DELETE /api/references/:id`
Removes a bibliography entry.

---

### 4.6. Paper Bibliographic Associations

#### `POST /api/papers/:id/references`
Links a reference to a paper's bibliography pool.
- **Request Body:**
  ```json
  {
    "referenceId": 3
  }
  ```

#### `DELETE /api/papers/:id/references/:refId`
Unlinks a reference from the paper.

---

### 4.7. Academic Journal Guides API

#### `GET /api/journals`
Lists configured peer-reviewed journals.

#### `GET /api/journals/:id`
Retrieves detailed journal author guidelines and structure checkers.

#### `POST /api/journals`
Creates a target journal blueprint.
- **Request Body:**
  ```json
  {
    "name": "Nature Machine Intelligence",
    "generalInfo": "Peer-reviewed monthly journal focusing on machine learning.",
    "usefulUrls": ["https://www.nature.com/natmachintell/"],
    "authorGuidelines": "Single column format, 11pt, LaTeX format.",
    "requiredElements": ["Title Page", "Abstract", "Introduction", "Methods", "References"],
    "submissionRequirements": "Double-blind peer-review. LaTeX source archive (.zip) required.",
    "notes": "Editor contact: editor-in-chief@nature.com"
  }
  ```

#### `GET /api/journals/:id/examples`
Lists reference template documents and sample submissions saved inside the journal directory.
- **Response:** `[{"filename": "nature_template.tex", "url": "/data/journals/1/nature_template.tex", "size": 15432}]`

#### `POST /api/journals/:id/examples`
Uploads reference PDFs or LaTeX templates directly to the server's workspace storage.
- **Request Body:**
  ```json
  {
    "filename": "nature_template.tex",
    "base64Data": "data:text/plain;base64,XGRvY3VtZW50Y2xhc3N7bmF0dXJlfS4uLg=="
  }
  ```

#### `DELETE /api/journals/:id/examples/:filename`
Deletes the reference template.

---

### 4.8. Revisions API

#### `GET /api/revisions`
Lists revisions across papers. Use optional query `?paperId=slug` to filter revisions for a single project.

#### `POST /api/revisions` (and `POST /api/papers/:id/revisions`)
Snapshots a draft version with its current figures, tables, and manuscript markdown/LaTeX block.
- **Request Body:**
  ```json
  {
    "paperId": "quantum-gravity-simulation",
    "name": "v1.1 - Review Feedback",
    "date": "2026-07-11",
    "markdownText": "# Abstract\\n...",
    "latexText": "\\documentclass...",
    "folderPath": "~/research/backup/v1.1",
    "figures": ["fig1.png", "fig2.png"],
    "tables": ["table1.csv"],
    "notes": "Updated error bars in Figure 2 per reviewer requests."
  }
  ```

#### `DELETE /api/revisions/:id`
Deletes a revision snapshot.

---

### 4.9. Submissions Tracking API

#### `GET /api/submissions`
Lists all submissions. Filter by `?paperId=slug` or `?journalId=id`.

#### `POST /api/submissions` (and `POST /api/papers/:id/submissions`)
Creates a tracking event indicating a submission attempt or decision.
- **Request Body:**
  ```json
  {
    "paperId": "quantum-gravity-simulation",
    "journalId": 1,
    "submissionDate": "2026-07-11",
    "status": "Under Review",
    "editorialDecision": "",
    "decisionDescription": "",
    "submittedRevisionId": 2,
    "usefulUrls": ["https://submission.nature.com/track/102938"],
    "notes": "Submitted manuscript with revised figures."
  }
  ```

#### `PUT /api/submissions/:id` (and `PUT /api/papers/:id/submissions/:subId`)
Updates tracking status or registers reviewer feedback / final decision.

---

### 4.10. Tables & Figures Manager

#### `POST /api/papers/:id/tables`
Upserts a formatted data table associated with the paper (e.g., in LaTeX/Markdown/HTML table code).
- **Request Body:**
  ```json
  {
    "id": null, // Send integer ID to update, null to create new
    "name": "Table 1: Computational Speed comparisons",
    "content": "| Processor | Seconds |\\n|---|---|\\n| CPU | 120s |\\n| GPU | 1.2s |",
    "notes": "Comparison of different training speeds."
  }
  ```

#### `POST /api/papers/:id/figures`
Uploads a physical figure (PNG, JPEG, PDF, EPS) to the paper's physical storage pool `/data/<paper_id>/<filename>`.
- **Request Body:**
  ```json
  {
    "filename": "spin_distribution.png",
    "title": "Spin State Distribution",
    "caption": "Figure 2: Distribution of spin state frequencies calculated across 1000 quantum matrix models.",
    "base64Data": "data:image/png;base64,iVBORw0KGgoAAA..."
  }
  ```

---

## 5. Typical AI Agent Integration Patterns (Workflows)

Here are programmatic integration scripts (Python, Node.js, and Bash) showing how you can seamlessly assist your human researcher.

### Scenario A: Automatic Reference Linker (Python)
An agent parses a manuscript draft, detects inline citations (e.g., `[Einstein1915]`), queries the database for matching reference profiles, and dynamically registers missing linkages:

```python
import requests

API_URL = "http://localhost:3000/api"
TOKEN = "your_api_token"
HEADERS = {"Authorization": f"Bearer {TOKEN}"}

paper_id = "quantum-gravity-simulation"

# 1. Fetch paper manuscript details
response = requests.get(f"{API_URL}/papers/{paper_id}", headers=HEADERS)
paper_data = response.json()
markdown_content = paper_data.get("markdownText", "")

# 2. Extract potential citations
import re
citations = re.findall(r"\\cite\{([a-zA-Z0-9_\-]+)\}", markdown_content)

# 3. Query existing references
all_refs = requests.get(f"{API_URL}/references", headers=HEADERS).json()
citation_map = {ref["citationKey"]: ref["id"] for ref in all_refs}

# 4. Link citations missing in the paper's specific pool
linked_ref_keys = [ref["citationKey"] for ref in paper_data.get("references", [])]

for citation in citations:
    if citation in citation_map and citation not in linked_ref_keys:
        ref_id = citation_map[citation]
        requests.post(
            f"{API_URL}/papers/{paper_id}/references",
            headers=HEADERS,
            json={"referenceId": ref_id}
        )
        print(f"Linked reference '{citation}' (ID: {ref_id}) to paper '{paper_id}'.")
```

### Scenario B: Journal Style & Format Compliance Checker (Node.js)
An LLM Agent validates if a manuscript's markdown has all structural sections required by the publishing journal guidelines:

```javascript
const axios = require('axios');

const API_URL = 'http://localhost:3000/api';
const TOKEN = 'your_api_token';
const HEADERS = { 'Authorization': `Bearer ${TOKEN}` };

async function checkCompliance(paperId, journalId) {
  // 1. Get paper
  const paper = (await axios.get(`${API_URL}/papers/${paperId}`, { headers: HEADERS })).data;
  
  // 2. Get journal requirements
  const journal = (await axios.get(`${API_URL}/journals/${journalId}`, { headers: HEADERS })).data;
  
  const requiredElements = Array.isArray(journal.requiredElements) 
    ? journal.requiredElements 
    : JSON.parse(journal.requiredElements || '[]');
    
  console.log(`Checking compliance of '${paper.title}' against '${journal.name}'...`);
  
  const missing = [];
  requiredElements.forEach(element => {
    // Check if the section header exists in the Markdown text (e.g., '# Introduction' or '## Methods')
    const regex = new RegExp(`(^|\\n)#+\\s*${element}`, 'i');
    if (!regex.test(paper.markdownText)) {
      missing.push(element);
    }
  });
  
  if (missing.length === 0) {
    console.log("✓ Compliance check passed! All structural sections are present.");
  } else {
    console.warn("⚠️ Structural compliance errors found. Missing sections:", missing);
    // You could automatically use a LLM API here to draft the missing sections using the paper's abstract!
  }
}

checkCompliance('quantum-gravity-simulation', 1);
```

### Scenario C: Fast Text Backup Snapshot via CLI (Bash)
A simple shell script snapshotting work before executing a destructive Git merge or complex search-and-replace:

```bash
#!/bin/bash
TOKEN="your_api_token"
PAPER_ID="quantum-gravity-simulation"

# Get current date
CURRENT_DATE=$(date +"%Y-%m-%d")

# Fetch latest text
MANUSCRIPT_JSON=$(curl -s -H "Authorization: Bearer $TOKEN" "http://localhost:3000/api/papers/$PAPER_ID")

# Extract fields (using jq)
TITLE=$(echo "$MANUSCRIPT_JSON" | jq -r '.title')
MARKDOWN_TEXT=$(echo "$MANUSCRIPT_JSON" | jq -r '.markdownText')
LATEX_TEXT=$(echo "$MANUSCRIPT_JSON" | jq -r '.latexText')

# Post a new revision checkpoint
curl -s -X POST -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{
    \"paperId\": \"$PAPER_ID\",
    \"name\": \"Pre-merge snapshot $(date +'%H:%M')\",
    \"date\": \"$CURRENT_DATE\",
    \"markdownText\": $(echo "$MARKDOWN_TEXT" | jq -Rsa .),
    \"latexText\": $(echo "$LATEX_TEXT" | jq -Rsa .),
    \"notes\": \"Automated pre-merge backup via terminal companion script.\"
  }" "http://localhost:3000/api/revisions"

echo "Backup checkpoint created successfully."
```

---

## 6. Response Codes & Error Troubleshooting

The API follows standard RESTful status codes:
- **`200 OK`**: Request completed successfully. Returning the requested resource(s) or success flags.
- **`400 Bad Request`**: Missing required parameters or fields, or invalid JSON payloads (e.g. invalid base64 figure upload).
- **`401 Unauthorized`**: Missing or invalid token. Double-check your `Authorization: Bearer <token>` header or `token` query param.
- **`403 Forbidden`**: Local Agent API is disabled inside Settings. Turn it on in the web GUI settings toggle.
- **`404 Not Found`**: The requested record (paper, revision, author, reference, snippet) does not exist in SQLite. Check your slugs or IDs.
- **`500 Internal Server Error`**: Database locking issues or file access system errors. Check server logs.

As an AI Agent, keep in mind that modifying file contents (LaTeX or Markdown text) directly through `PUT /api/papers/:id` will write updates directly into the SQLite database. If the human author is using the web editor, coordinate with updates to prevent race conditions or overwriting ongoing sessions.
