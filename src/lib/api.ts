/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Paper, Author, Reference, Journal, Snippet, AppSettings } from '../types';

export interface DetailedPaper extends Paper {
  authors: (Author & { displayOrder: number })[];
  references: Reference[];
  revisions: any[];
  submissions: any[];
  tables: any[];
  figures: any[];
}

export const api = {
  // Settings
  async getSettings(): Promise<AppSettings> {
    const res = await fetch('/api/settings');
    return res.json();
  },
  async saveSettings(settings: AppSettings): Promise<any> {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    return res.json();
  },

  // Authors
  async getAuthors(): Promise<Author[]> {
    const res = await fetch('/api/authors');
    return res.json();
  },
  async createAuthor(author: Author): Promise<Author> {
    const res = await fetch('/api/authors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(author),
    });
    return res.json();
  },
  async updateAuthor(id: number, author: Author): Promise<Author> {
    const res = await fetch(`/api/authors/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(author),
    });
    return res.json();
  },
  async deleteAuthor(id: number): Promise<any> {
    const res = await fetch(`/api/authors/${id}`, { method: 'DELETE' });
    return res.json();
  },

  // References
  async getReferences(): Promise<Reference[]> {
    const res = await fetch('/api/references');
    return res.json();
  },
  async createReference(ref: Reference): Promise<Reference> {
    const res = await fetch('/api/references', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ref),
    });
    const data = await res.json();
    if (res.status >= 400) throw new Error(data.error || 'Failed to create reference');
    return data;
  },
  async updateReference(id: number, ref: Reference): Promise<Reference> {
    const res = await fetch(`/api/references/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ref),
    });
    const data = await res.json();
    if (res.status >= 400) throw new Error(data.error || 'Failed to update reference');
    return data;
  },
  async deleteReference(id: number): Promise<any> {
    const res = await fetch(`/api/references/${id}`, { method: 'DELETE' });
    return res.json();
  },

  // Journals
  async getJournals(): Promise<Journal[]> {
    const res = await fetch('/api/journals');
    return res.json();
  },
  async createJournal(journal: Journal): Promise<Journal> {
    const res = await fetch('/api/journals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(journal),
    });
    return res.json();
  },
  async updateJournal(id: number, journal: Journal): Promise<Journal> {
    const res = await fetch(`/api/journals/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(journal),
    });
    return res.json();
  },
  async deleteJournal(id: number): Promise<any> {
    const res = await fetch(`/api/journals/${id}`, { method: 'DELETE' });
    return res.json();
  },
  async getJournalExamples(id: number): Promise<any[]> {
    const res = await fetch(`/api/journals/${id}/examples`);
    return res.json();
  },
  async uploadJournalExample(id: number, filename: string, base64Data: string): Promise<any> {
    const res = await fetch(`/api/journals/${id}/examples`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename, base64Data }),
    });
    return res.json();
  },
  async deleteJournalExample(id: number, filename: string): Promise<any> {
    const res = await fetch(`/api/journals/${id}/examples/${encodeURIComponent(filename)}`, {
      method: 'DELETE',
    });
    return res.json();
  },

  // Snippets
  async getSnippets(): Promise<Snippet[]> {
    const res = await fetch('/api/snippets');
    return res.json();
  },
  async createSnippet(snippet: Snippet): Promise<Snippet> {
    const res = await fetch('/api/snippets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(snippet),
    });
    return res.json();
  },
  async updateSnippet(id: number, snippet: Snippet): Promise<Snippet> {
    const res = await fetch(`/api/snippets/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(snippet),
    });
    return res.json();
  },
  async deleteSnippet(id: number): Promise<any> {
    const res = await fetch(`/api/snippets/${id}`, { method: 'DELETE' });
    return res.json();
  },

  // Papers
  async getPapers(query?: string): Promise<Paper[]> {
    const url = query ? `/api/papers?q=${encodeURIComponent(query)}` : '/api/papers';
    const res = await fetch(url);
    return res.json();
  },
  async getPaperDetails(id: string): Promise<DetailedPaper> {
    const res = await fetch(`/api/papers/${id}`);
    const data = await res.json();
    if (res.status >= 400) throw new Error(data.error || 'Failed to fetch paper details');
    return data;
  },
  async createPaper(paper: Paper): Promise<Paper> {
    const res = await fetch('/api/papers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(paper),
    });
    const data = await res.json();
    if (res.status >= 400) throw new Error(data.error || 'Failed to create paper');
    return data;
  },
  async updatePaper(id: string, paper: Partial<Paper>): Promise<any> {
    const res = await fetch(`/api/papers/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(paper),
    });
    return res.json();
  },
  async deletePaper(id: string): Promise<any> {
    const res = await fetch(`/api/papers/${id}`, { method: 'DELETE' });
    return res.json();
  },

  // Paper-Author associations
  async associateAuthor(paperId: string, authorId: number, displayOrder: number): Promise<any> {
    const res = await fetch(`/api/papers/${paperId}/authors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authorId, displayOrder }),
    });
    return res.json();
  },
  async removeAuthorAssociation(paperId: string, authorId: number): Promise<any> {
    const res = await fetch(`/api/papers/${paperId}/authors/${authorId}`, { method: 'DELETE' });
    return res.json();
  },

  // Paper-Reference associations
  async associateReference(paperId: string, referenceId: number): Promise<any> {
    const res = await fetch(`/api/papers/${paperId}/references`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ referenceId }),
    });
    return res.json();
  },
  async removeReferenceAssociation(paperId: string, refId: number): Promise<any> {
    const res = await fetch(`/api/papers/${paperId}/references/${refId}`, { method: 'DELETE' });
    return res.json();
  },

  // Paper Revisions
  async addRevision(paperId: string, revision: any): Promise<any> {
    const res = await fetch(`/api/papers/${paperId}/revisions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(revision),
    });
    return res.json();
  },
  async deleteRevision(paperId: string, revId: number): Promise<any> {
    const res = await fetch(`/api/papers/${paperId}/revisions/${revId}`, { method: 'DELETE' });
    return res.json();
  },

  // Paper Submissions
  async addSubmission(paperId: string, submission: any): Promise<any> {
    const res = await fetch(`/api/papers/${paperId}/submissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(submission),
    });
    return res.json();
  },
  async updateSubmission(paperId: string, subId: number, submission: any): Promise<any> {
    const res = await fetch(`/api/papers/${paperId}/submissions/${subId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(submission),
    });
    return res.json();
  },
  async deleteSubmission(paperId: string, subId: number): Promise<any> {
    const res = await fetch(`/api/papers/${paperId}/submissions/${subId}`, { method: 'DELETE' });
    return res.json();
  },

  // Paper Tables
  async saveTable(paperId: string, table: any): Promise<any> {
    const res = await fetch(`/api/papers/${paperId}/tables`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(table),
    });
    return res.json();
  },
  async deleteTable(paperId: string, tableId: number): Promise<any> {
    const res = await fetch(`/api/papers/${paperId}/tables/${tableId}`, { method: 'DELETE' });
    return res.json();
  },

  // Paper Figures
  async uploadFigure(paperId: string, filename: string, title: string, caption: string, base64Data: string): Promise<any> {
    const res = await fetch(`/api/papers/${paperId}/figures`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename, title, caption, base64Data }),
    });
    return res.json();
  },
  async deleteFigure(paperId: string, figId: number): Promise<any> {
    const res = await fetch(`/api/papers/${paperId}/figures/${figId}`, { method: 'DELETE' });
    return res.json();
  },
};
