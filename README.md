# Research Paper Management System (Scholar DB)

A lightweight personal research paper and manuscript management workspace built with a custom **Express + React + Vite + TypeScript** stack, storing structured data in **SQLite**, and hosting local REST APIs designed for smooth AI agent integrations.

## Features

- **Centralized Catalog (All Papers)**: A sortable, searchable data table displaying all research projects, complete with fast filters and metadata wizards.
- **Scientific Code Preview Tabs**: Dual-pane split panels for Markdown and LaTeX drafting. The LaTeX pre-renderer is powered by **KaTeX** for publication-grade inline (`$`) and block (`$$`) equations.
- **Local SQLite Durability**: Full structured persistence inside `data/papers.db` with WAL optimizations.
- **Physical Disk Storage**: Upload and preview high-fidelity diagrams and figures, physically saved inside folder structures matching `data/[paper-id]/`.
- **Global reusable assets**: Reusable Authors registry, Bibliography citations (DOI/BibTeX), and Journal publishing guidelines.
- **Boilerplate text snippets**: A categorized collection of reusable scientific paragraphs (e.g., funding, AI statements, ethics approvals, conflict-of-interest declarations).
- **Interactive Local REST API**: Exposes robust endpoints for external AI agents to read/write LaTeX documents, update metadata, or query citation keys. Contains copy-paste cURL instructions with custom bearer tokens.

---

## Getting Started (Local Installation & Startup)

Follow these simple steps to run this application locally on your computer:

### 1. Prerequisites
Ensure you have **Node.js (version 18 or higher)** and **npm** installed on your system.

### 2. Clone the repository and Install Dependencies
Navigate into the directory and install all packages:
```bash
# Install required packages
npm install
```

### 3. Start the Development Server
Run the unified Express full-stack server on port 3000:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your web browser to access the system.

### 4. Production Build and Run
To compile the React files and bundle the TypeScript backend server for production:
```bash
# Build both frontend and CJS server bundle
npm run build

# Start the optimized server
npm start
```

---

## File System Structure

```text
├── data/                      # Local SQLite DB & physical figure uploads
│   ├── papers.db              # Active SQLite DB
│   └── [paper-id]/            # Storage folder for paper-specific figures
│   └── journals/[id]/         # Storage folder for journal template files
├── src/
│   ├── components/            # Modular React views
│   │   ├── AuthorsList.tsx    # Co-authors registry
│   │   ├── JournalsList.tsx   # Publisher guidelines & templates
│   │   ├── PaperDetail.tsx    # Central active workspace (editors, previews, revisions)
│   │   ├── PapersList.tsx     # main search/sort data table
│   │   ├── ReferencesList.tsx # Citation and Bibliography cards
│   │   ├── ReusableSnippets.tsx # Standard boilerplate clauses
│   │   └── SettingsView.tsx   # Local API configs & cURL codes
│   ├── lib/
│   │   └── api.ts             # Unified fetch API client
│   ├── App.tsx                # Layout shell & main navigator router
│   ├── types.ts               # Shared database interfaces
│   └── index.css              # Styling sheet importing Tailwind & KaTeX
├── server.ts                  # SQLite backend & Express server file
├── package.json               # Scripts, engines, and packages list
└── vite.config.ts             # Vite bundling setup
```
