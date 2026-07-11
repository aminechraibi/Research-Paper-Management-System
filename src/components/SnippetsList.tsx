/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Snippet } from '../types';
import { Search, Plus, Edit, Trash2, X, Clipboard, Check, FileText, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const CATEGORIES = [
  { value: 'Declaration', label: 'Declaration Statements' },
  { value: 'AI-use', label: 'AI-Use & Disclosure' },
  { value: 'Conflict-of-interest', label: 'Conflict of Interest' },
  { value: 'Funding', label: 'Funding & Grants' },
  { value: 'Data-availability', label: 'Data Availability' },
  { value: 'Ethics', label: 'Ethics & Approvals' },
  { value: 'Other', label: 'Other Reusable Texts' }
];

export default function SnippetsList() {
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  // Clipboard copy feedback
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Dialog State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSnippet, setEditingSnippet] = useState<Snippet | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Snippet['category']>('Declaration');
  const [content, setContent] = useState('');

  const loadSnippets = async () => {
    setLoading(true);
    try {
      const data = await api.getSnippets();
      setSnippets(data);
    } catch (err) {
      console.error('Failed to load snippets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSnippets();
  }, []);

  const openAddDialog = () => {
    setEditingSnippet(null);
    setTitle('');
    setCategory('Declaration');
    setContent('');
    setIsDialogOpen(true);
  };

  const openEditDialog = (snippet: Snippet) => {
    setEditingSnippet(snippet);
    setTitle(snippet.title);
    setCategory(snippet.category);
    setContent(snippet.content);
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    const payload: Snippet = { title: title.trim(), category, content: content.trim() };
    try {
      if (editingSnippet && editingSnippet.id) {
        await api.updateSnippet(editingSnippet.id, payload);
      } else {
        await api.createSnippet(payload);
      }
      setIsDialogOpen(false);
      loadSnippets();
    } catch (err) {
      console.error('Failed to save snippet:', err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this text snippet?')) return;
    try {
      await api.deleteSnippet(id);
      loadSnippets();
    } catch (err) {
      console.error('Failed to delete snippet:', err);
    }
  };

  const handleCopyToClipboard = (text: string, id?: number) => {
    if (!id) return;
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredSnippets = snippets.filter(s => {
    const matchesSearch = s.title.toLowerCase().includes(search.toLowerCase()) || 
                          s.content.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || s.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reusable Snippets</h1>
          <p className="text-sm text-slate-500 mt-1">Manage reusable text blocks frequently used in scientific writing, declarations, ethics disclosures, and funding summaries.</p>
        </div>
        <button
          onClick={openAddDialog}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus size={16} />
          Create Snippet
        </button>
      </div>

      {/* Search & Category Filter bar */}
      <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search snippet titles or contents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
          />
        </div>
        
        <div className="flex gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map(cat => (
              <option key={cat.value} value={cat.value}>{cat.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Grid View */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 text-xs font-mono animate-pulse">Loading snippets folder...</div>
      ) : filteredSnippets.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center text-slate-500">
          <FileText size={40} className="mx-auto text-slate-300 mb-3" />
          <p className="text-sm font-bold text-slate-700">No snippets found</p>
          <p className="text-xs text-slate-400 mt-1">Add reusable disclosures, acknowledgements, or declarations.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredSnippets.map((snippet) => (
            <div 
              key={snippet.id} 
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1 bg-blue-50 border border-blue-100 text-blue-700 px-2 py-0.5 rounded-md text-[10px] font-sans font-bold uppercase tracking-wider">
                      <Tag size={10} />
                      {CATEGORIES.find(c => c.value === snippet.category)?.label || snippet.category}
                    </span>
                    <h4 className="font-bold text-slate-900 mt-1.5 leading-snug">{snippet.title}</h4>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleCopyToClipboard(snippet.content, snippet.id)}
                      className={`p-1.5 rounded-md border transition-all cursor-pointer ${
                        copiedId === snippet.id
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                          : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-900'
                      }`}
                      title="Copy to clipboard"
                    >
                      {copiedId === snippet.id ? <Check size={13} /> : <Clipboard size={13} />}
                    </button>
                    <button
                      onClick={() => openEditDialog(snippet)}
                      className="p-1.5 hover:bg-slate-100 rounded-md border border-slate-200 text-slate-500 hover:text-slate-950 transition-colors cursor-pointer"
                      title="Edit Snippet"
                    >
                      <Edit size={13} />
                    </button>
                    <button
                      onClick={() => snippet.id && handleDelete(snippet.id)}
                      className="p-1.5 hover:bg-red-50 rounded-md border border-slate-200 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                      title="Delete Snippet"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed font-sans bg-slate-50/50 rounded-lg p-3 border border-slate-150 select-all whitespace-pre-wrap custom-scrollbar">
                  {snippet.content}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Snippet Dialog */}
      <AnimatePresence>
        {isDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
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
              className="relative bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-xl overflow-hidden z-10"
            >
              <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-150">
                <h3 className="font-bold text-slate-900 text-base">
                  {editingSnippet ? 'Edit Reusable Snippet' : 'Create New Reusable Snippet'}
                </h3>
                <button
                  onClick={() => setIsDialogOpen(false)}
                  className="p-1 hover:bg-slate-100 rounded-md text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4 font-sans">
                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Snippet Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Elsevier Conflict of Interest Declarations"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all font-semibold text-slate-900"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Category Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Snippet['category'])}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
                  >
                    {CATEGORIES.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                    <span>Snippet Text Content *</span>
                    <span className="text-[10px] text-slate-400 font-normal normal-case">Supports placeholders like [NAME]</span>
                  </label>
                  <textarea
                    required
                    placeholder="Describe disclosures or frequently inserted paragraphs..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={6}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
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
                    Save Snippet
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
