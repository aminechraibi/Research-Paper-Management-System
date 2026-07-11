/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Reference } from '../types';
import { Search, Plus, Edit, Trash2, X, Link, BookOpen, Quote, FileCode, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- BibTeX Parser Helper functions ---
const cleanBibtexValue = (val: string) => {
  if (!val) return '';
  let cleaned = val.trim();
  if (cleaned.startsWith('{') && cleaned.endsWith('}')) {
    cleaned = cleaned.slice(1, -1);
  } else if (cleaned.startsWith('"') && cleaned.endsWith('"')) {
    cleaned = cleaned.slice(1, -1);
  }
  // Strip remaining curly braces often used in LaTeX/BibTeX to preserve capitalization
  cleaned = cleaned.replace(/[\{\}]/g, '');
  cleaned = cleaned.replace(/\s+/g, ' ');
  return cleaned.trim();
};

const parseBibTeX = (bibtexStr: string) => {
  const result: {
    citationKey?: string;
    title?: string;
    authors?: string;
    journal?: string;
    year?: number;
    doi?: string;
    url?: string;
  } = {};

  const keyMatch = bibtexStr.match(/@\w+\s*\{\s*([^,\s\}]+)/);
  if (keyMatch) {
    result.citationKey = keyMatch[1];
  }

  const getField = (field: string): string | undefined => {
    const fieldIndexRx = new RegExp(`\\b${field}\\s*=\\s*`, 'i');
    const matchIndex = bibtexStr.search(fieldIndexRx);
    if (matchIndex === -1) return undefined;

    const equalIndex = bibtexStr.indexOf('=', matchIndex);
    if (equalIndex === -1) return undefined;

    const sub = bibtexStr.slice(equalIndex + 1).trim();
    
    if (sub.startsWith('{')) {
      let braceCount = 0;
      let value = '';
      for (let i = 0; i < sub.length; i++) {
        const char = sub[i];
        if (char === '{') {
          braceCount++;
        } else if (char === '}') {
          braceCount--;
          if (braceCount === 0) {
            value = sub.slice(0, i + 1);
            break;
          }
        }
      }
      return cleanBibtexValue(value);
    } else if (sub.startsWith('"')) {
      let value = '';
      for (let i = 1; i < sub.length; i++) {
        if (sub[i] === '"' && sub[i - 1] !== '\\') {
          value = sub.slice(0, i + 1);
          break;
        }
      }
      return cleanBibtexValue(value);
    } else {
      const endMatch = sub.match(/^([^,\}]+)/);
      if (endMatch) {
        return cleanBibtexValue(endMatch[1]);
      }
    }
    return undefined;
  };

  result.title = getField('title');
  
  const authorVal = getField('author') || getField('authors');
  if (authorVal) {
    result.authors = authorVal.replace(/\s+and\s+/gi, ', ');
  }

  result.journal = getField('journal') || getField('journaltitle') || getField('booktitle') || getField('publisher');
  
  const yearStr = getField('year');
  if (yearStr) {
    result.year = parseInt(yearStr, 10) || undefined;
  }

  result.doi = getField('doi');
  result.url = getField('url');

  return result;
};

export default function ReferencesList() {
  const [references, setReferences] = useState<Reference[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Dialog / Form State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRef, setEditingRef] = useState<Reference | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Form Fields
  const [citationKey, setCitationKey] = useState('');
  const [title, setTitle] = useState('');
  const [authors, setAuthors] = useState('');
  const [journal, setJournal] = useState('');
  const [year, setYear] = useState<number | ''>('');
  const [doi, setDoi] = useState('');
  const [url, setUrl] = useState('');
  const [bibtex, setBibtex] = useState('');
  
  // BibTeX quick importer paste buffer
  const [rawPaste, setRawPaste] = useState('');

  const handleImportBibtex = () => {
    if (!rawPaste.trim()) return;
    
    const parsed = parseBibTeX(rawPaste);
    
    if (parsed.citationKey) setCitationKey(parsed.citationKey);
    if (parsed.title) setTitle(parsed.title);
    if (parsed.authors) setAuthors(parsed.authors);
    if (parsed.journal) setJournal(parsed.journal);
    if (parsed.year) setYear(parsed.year);
    if (parsed.doi) setDoi(parsed.doi);
    if (parsed.url) setUrl(parsed.url);
    setBibtex(rawPaste.trim());
    
    // Clear paste box on success
    setRawPaste('');
  };

  const loadReferences = async () => {
    setLoading(true);
    try {
      const data = await api.getReferences();
      setReferences(data);
    } catch (err) {
      console.error('Failed to load references:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReferences();
  }, []);

  const openAddDialog = () => {
    setEditingRef(null);
    setCitationKey('');
    setTitle('');
    setAuthors('');
    setJournal('');
    setYear('');
    setDoi('');
    setUrl('');
    setBibtex('');
    setRawPaste('');
    setErrorMsg('');
    setIsDialogOpen(true);
  };

  const openEditDialog = (ref: Reference) => {
    setEditingRef(ref);
    setCitationKey(ref.citationKey);
    setTitle(ref.title);
    setAuthors(ref.authors);
    setJournal(ref.journal);
    setYear(ref.year || '');
    setDoi(ref.doi);
    setUrl(ref.url);
    setBibtex(ref.bibtex);
    setErrorMsg('');
    setIsDialogOpen(true);
  };

  // Helper to generate a simple Harvard-style citation key automatically if empty
  const handleAutoKey = () => {
    if (!title) return;
    const firstAuthor = authors.split(',')[0] || 'Unknown';
    const cleanAuthor = firstAuthor.trim().replace(/[^a-zA-Z]/g, '').toLowerCase();
    const cleanYear = year ? String(year) : new Date().getFullYear();
    const cleanTitleWord = title.split(' ').filter(w => w.length > 3)[0] || 'paper';
    const cleanWord = cleanTitleWord.replace(/[^a-zA-Z]/g, '').toLowerCase();
    setCitationKey(`${cleanAuthor}${cleanYear}${cleanWord}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!citationKey.trim() || !title.trim()) {
      setErrorMsg('Citation Key and Title are required');
      return;
    }

    const payload: Reference = {
      citationKey: citationKey.trim(),
      title: title.trim(),
      authors: authors.trim(),
      journal: journal.trim(),
      year: year ? Number(year) : 0,
      doi: doi.trim(),
      url: url.trim(),
      bibtex: bibtex.trim()
    };

    try {
      if (editingRef && editingRef.id) {
        await api.updateReference(editingRef.id, payload);
      } else {
        await api.createReference(payload);
      }
      setIsDialogOpen(false);
      loadReferences();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save reference. Make sure the citation key is unique.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to remove this reference?')) return;
    try {
      await api.deleteReference(id);
      loadReferences();
    } catch (err) {
      console.error('Failed to delete reference:', err);
    }
  };

  const filteredReferences = references.filter(r => 
    r.title.toLowerCase().includes(search.toLowerCase()) ||
    r.citationKey.toLowerCase().includes(search.toLowerCase()) ||
    r.authors.toLowerCase().includes(search.toLowerCase()) ||
    (r.journal && r.journal.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reusable References</h1>
          <p className="text-sm text-slate-500 mt-1">Manage bibliography citations (BibTeX/DOI) to easily link references with multiple research papers.</p>
        </div>
        <button
          onClick={openAddDialog}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Quote size={16} />
          Add Reference
        </button>
      </div>

      {/* Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search references by title, citation key, author..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
          />
        </div>
        <div className="text-xs font-mono text-slate-500 flex items-center gap-2">
          <span>Total: <strong>{references.length}</strong> references</span>
          {search && (
            <>
              <span>•</span>
              <span>Filtered: <strong>{filteredReferences.length}</strong></span>
            </>
          )}
        </div>
      </div>

      {/* References Grid / List */}
      {loading ? (
        <div className="p-12 text-center text-slate-500 text-sm">
          <span className="inline-block animate-pulse">Loading bibliography database...</span>
        </div>
      ) : filteredReferences.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center text-slate-500">
          <BookOpen size={40} className="mx-auto text-slate-300 mb-3" />
          <p className="text-sm font-bold text-slate-700">No references found</p>
          <p className="text-xs text-slate-400 mt-1">{search ? 'Try refining your query terms' : 'Add reusable paper citation references'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredReferences.map((ref) => (
            <div 
              key={ref.id} 
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                {/* Top Badge & Cite Key */}
                <div className="flex items-start justify-between gap-4">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 border border-blue-100 rounded-md font-mono text-xs font-bold text-blue-700 select-all" title="Citation Key">
                    <Quote size={10} className="text-blue-500" />
                    {ref.citationKey}
                  </span>
                  
                  <div className="inline-flex items-center gap-1.5 shrink-0">
                    {ref.url && (
                      <a 
                        href={ref.url} 
                        target="_blank" 
                        referrerPolicy="no-referrer"
                        className="p-1.5 hover:bg-slate-100 rounded-md text-slate-400 hover:text-blue-600 transition-colors"
                        title="Open Resource URL"
                      >
                        <ArrowUpRight size={14} />
                      </a>
                    )}
                    <button
                      onClick={() => openEditDialog(ref)}
                      className="p-1.5 hover:bg-slate-100 rounded-md text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                      title="Edit Reference"
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      onClick={() => ref.id && handleDelete(ref.id)}
                      className="p-1.5 hover:bg-red-50 rounded-md text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                      title="Delete Reference"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Reference Details */}
                <div className="space-y-1">
                  <h4 className="font-bold text-slate-900 leading-snug">{ref.title}</h4>
                  <p className="text-xs text-slate-500 font-medium">{ref.authors || 'Unknown Authors'}</p>
                </div>

                {/* Journal/Year and DOI */}
                <div className="text-xs flex flex-wrap gap-x-3 gap-y-1.5 font-mono text-slate-400">
                  {ref.journal && (
                    <span className="text-slate-600 font-sans font-medium">{ref.journal}</span>
                  )}
                  {ref.year && (
                    <span>({ref.year})</span>
                  )}
                  {ref.doi && (
                    <span className="text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">DOI: {ref.doi}</span>
                  )}
                </div>
              </div>

              {/* BibTeX toggle or content preview if present */}
              {ref.bibtex && (
                <div className="mt-4 border-t border-slate-100 pt-3.5">
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 font-mono text-[10px] text-slate-500 leading-normal max-h-24 overflow-y-auto whitespace-pre custom-scrollbar">
                    {ref.bibtex}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Reference Dialog */}
      <AnimatePresence>
        {isDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDialogOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative bg-white w-full max-w-xl rounded-xl border border-slate-200 shadow-xl overflow-hidden z-10 my-8"
            >
              <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-150">
                <h3 className="font-bold text-slate-900 text-base">
                  {editingRef ? 'Edit Reference Details' : 'Add Reusable Citation Reference'}
                </h3>
                <button
                  onClick={() => setIsDialogOpen(false)}
                  className="p-1 hover:bg-slate-100 rounded-md text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto custom-scrollbar">
                {errorMsg && (
                  <div className="bg-red-50 text-red-600 border border-red-200 rounded-lg p-3 text-xs font-mono">
                    {errorMsg}
                  </div>
                )}

                {/* BibTeX Quick Import Box */}
                {!editingRef && (
                  <div className="bg-blue-50/50 border border-dashed border-blue-200 rounded-lg p-3.5 space-y-2">
                    <label className="text-xs font-sans font-bold text-blue-800 flex items-center gap-1.5 uppercase tracking-wider">
                      <FileCode size={14} className="text-blue-500" />
                      Quick Import from BibTeX
                    </label>
                    <p className="text-[11px] text-slate-500 leading-normal">
                      Paste a raw BibTeX entry block below to automatically extract and populate all fields in this form.
                    </p>
                    <div className="flex gap-2">
                      <textarea
                        placeholder={`@article{exampleKey,\n  author = "Einstein, Albert",\n  title = "Relativity Theory",\n  year = 1915\n}`}
                        value={rawPaste}
                        onChange={(e) => setRawPaste(e.target.value)}
                        rows={2}
                        className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-700 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all resize-none"
                      />
                      <button
                        type="button"
                        onClick={handleImportBibtex}
                        disabled={!rawPaste.trim()}
                        className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white px-3.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0"
                      >
                        Parse & Fill
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Citation Key *</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        placeholder="e.g. knuth1984tex"
                        value={citationKey}
                        onChange={(e) => setCitationKey(e.target.value)}
                        className="flex-1 px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleAutoKey}
                        disabled={!title}
                        className="bg-slate-100 hover:bg-slate-200 disabled:opacity-40 border border-slate-200 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 transition-colors cursor-pointer shrink-0"
                      >
                        Auto-Gen
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Year</label>
                    <input
                      type="number"
                      placeholder="e.g. 1984"
                      value={year}
                      onChange={(e) => setYear(e.target.value ? Number(e.target.value) : '')}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Article / Book Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. The TeXbook"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all font-semibold text-slate-900"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Authors (Comma separated)</label>
                  <input
                    type="text"
                    placeholder="e.g. Donald E. Knuth, Leslie Lamport"
                    value={authors}
                    onChange={(e) => setAuthors(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Journal / Publisher</label>
                    <input
                      type="text"
                      placeholder="e.g. Addison-Wesley"
                      value={journal}
                      onChange={(e) => setJournal(e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">DOI Identifier</label>
                    <input
                      type="text"
                      placeholder="e.g. 10.1016/j.cosrev..."
                      value={doi}
                      onChange={(e) => setDoi(e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Resource URL</label>
                  <input
                    type="url"
                    placeholder="e.g. https://tug.org/books/"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                    <span>BibTeX Entry</span>
                    <span className="text-[10px] text-slate-400 font-normal normal-case font-sans">Strict parsing not enforced</span>
                  </label>
                  <textarea
                    placeholder={`@book{knuth1984tex,\n  author = "Donald E. Knuth",\n  title = "The TeXbook",\n  year = 1984\n}`}
                    value={bibtex}
                    onChange={(e) => setBibtex(e.target.value)}
                    rows={4}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-xs font-mono text-slate-700 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsDialogOpen(false)}
                    className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 transition-colors cursor-pointer font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    Save Reference
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
