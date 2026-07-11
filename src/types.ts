/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Paper {
  id: string; // Paper unique identifier/slug
  title: string;
  abstract: string;
  keywords: string; // Comma separated or comma-split list
  projectFolderPath: string;
  markdownText: string;
  latexText: string;
  createdAt: string;
  updatedAt: string;
}

export interface Author {
  id?: number;
  name: string;
  email: string;
  institution: string;
  notes: string;
}

export interface PaperAuthor {
  paperId: string;
  authorId: number;
  displayOrder: number;
}

export interface Reference {
  id?: number;
  citationKey: string;
  title: string;
  authors: string;
  journal: string;
  year: number;
  doi: string;
  url: string;
  bibtex: string;
}

export interface PaperReference {
  paperId: string;
  referenceId: number;
}

export interface Journal {
  id?: number;
  name: string;
  generalInfo: string;
  usefulUrls: string; // JSON array of string
  authorGuidelines: string;
  requiredElements: string; // JSON array of string
  submissionRequirements: string;
  notes: string;
}

export interface Revision {
  id?: number;
  paperId: string;
  name: string; // name or number e.g. "v1", "Initial Draft"
  date: string;
  markdownText: string;
  latexText: string;
  folderPath: string;
  figures: string; // JSON string of filenames or details
  tables: string;  // JSON string of tables
  notes: string;
}

export interface Submission {
  id?: number;
  paperId: string;
  journalId: number;
  submissionDate: string;
  status: string; // e.g. "Draft", "Submitted", "Under Review", "Revision Requested", "Accepted", "Rejected"
  editorialDecision: string;
  decisionDescription: string;
  submittedRevisionId: number | null;
  usefulUrls: string; // JSON array of string
  notes: string;
}

export interface PaperTable {
  id?: number;
  paperId: string;
  name: string;
  content: string; // CSV, markdown or plain text
  notes: string;
}

export interface PaperFigure {
  id?: number;
  paperId: string;
  filename: string;
  title: string;
  caption: string;
  filePath: string; // relative to workspace/data/[paper-id]/
}

export interface Snippet {
  id?: number;
  title: string;
  category: 'Declaration' | 'AI-use' | 'Conflict-of-interest' | 'Funding' | 'Data-availability' | 'Ethics' | 'Other';
  content: string;
}

export interface AppSettings {
  defaultProjectDir: string;
  apiEnabled: boolean;
  apiToken: string;
}
