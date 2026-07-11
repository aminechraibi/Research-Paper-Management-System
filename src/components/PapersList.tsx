/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Paper } from '../types';
import { Search, Plus, Edit, Trash2, Eye, Calendar, FolderOpen, Tag, X, ArrowUpDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface PapersListProps {
  onSelectPaper: (id: string) => void;
}

type SortField = 'title' | 'id' | 'createdAt' | 'updatedAt';
type SortOrder = 'asc' | 'desc';

export default function PapersList({ onSelectPaper }: PapersListProps) {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Sorting State
  const [sortField, setSortField] = useState<SortField>('updatedAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  // Dialog State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPaper, setEditingPaper] = useState<Paper | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Form Fields
  const [slugId, setSlugId] = useState('');
  const [title, setTitle] = useState('');
  const [abstract, setAbstract] = useState('');
  const [keywords, setKeywords] = useState('');
  const [projectFolderPath, setProjectFolderPath] = useState('');

  const loadPapers = async () => {
    setLoading(true);
    try {
      const data = await api.getPapers();
      setPapers(data);
    } catch (err) {
      console.error('Failed to load papers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPapers();
  }, []);

  const openAddDialog = async () => {
    setEditingPaper(null);
    setSlugId('');
    setTitle('');
    setAbstract('');
    setKeywords('');
    setErrorMsg('');
    
    // Auto-generate a default path if settings are available
    try {
      const settings = await api.getSettings();
      setProjectFolderPath(settings.defaultProjectDir);
    } catch {
      setProjectFolderPath('~/research/papers');
    }
    setIsDialogOpen(true);
  };

  const openEditDialog = (paper: Paper) => {
    setEditingPaper(paper);
    setSlugId(paper.id);
    setTitle(paper.title);
    setAbstract(paper.abstract);
    setKeywords(paper.keywords);
    setProjectFolderPath(paper.projectFolderPath);
    setErrorMsg('');
    setIsDialogOpen(true);
  };

  // Auto-generate clean slug from title as user types if in add mode
  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!editingPaper) {
      const slug = val
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s_-]/g, '')
        .replace(/\s+/g, '-');
      setSlugId(slug);
      
      // Auto-set folder path based on slug too
      if (projectFolderPath && (projectFolderPath.endsWith('papers') || projectFolderPath.includes('/papers/'))) {
        const base = projectFolderPath.split('/papers')[0];
        setProjectFolderPath(`${base}/papers/${slug}`);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!slugId.trim() || !title.trim()) {
      setErrorMsg('Paper Slug ID and Title are required.');
      return;
    }

    try {
      if (editingPaper) {
        // Update Paper Overview
        await api.updatePaper(editingPaper.id, {
          title: title.trim(),
          abstract: abstract.trim(),
          keywords: keywords.trim(),
          projectFolderPath: projectFolderPath.trim()
        });
      } else {
        // Create Paper
        await api.createPaper({
          id: slugId.trim(),
          title: title.trim(),
          abstract: abstract.trim(),
          keywords: keywords.trim(),
          projectFolderPath: projectFolderPath.trim(),
          markdownText: `# ${title}\n\n## Abstract\n${abstract}\n\n## Introduction\nStart writing introduction here...`,
          latexText: `\\title{${title}}\n\\begin{abstract}\n${abstract}\n\\end{abstract}\n\n\\section{Introduction}\nStart writing introduction here...`,
          createdAt: '',
          updatedAt: ''
        });
      }
      setIsDialogOpen(false);
      loadPapers();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save paper record.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(`Are you sure you want to delete the paper "${id}"? This will permanently delete the structured metadata and all associated physical figure uploads from disk!`)) return;
    try {
      await api.deletePaper(id);
      loadPapers();
    } catch (err) {
      console.error('Failed to delete paper:', err);
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  // Filter & Sort Papers
  const filteredPapers = papers.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.id.toLowerCase().includes(search.toLowerCase()) ||
    p.abstract.toLowerCase().includes(search.toLowerCase()) ||
    p.keywords.toLowerCase().includes(search.toLowerCase())
  );

  const sortedPapers = [...filteredPapers].sort((a, b) => {
    let comparison = 0;
    if (sortField === 'title' || sortField === 'id') {
      comparison = a[sortField].localeCompare(b[sortField]);
    } else {
      comparison = new Date(a[sortField]).getTime() - new Date(b[sortField]).getTime();
    }
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Research Papers</h1>
          <p className="text-sm text-slate-500 mt-1">Search, sort, edit, and organize all active research publications and draft revisions.</p>
        </div>
        <button
          onClick={openAddDialog}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold shadow-sm transition-colors cursor-pointer"
        >
          <Plus size={16} />
          Create Paper
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search papers by slug, title, keyword or abstract..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
          />
        </div>
        
        <div className="text-xs font-mono text-slate-500 flex items-center gap-2">
          <span>Total count: <strong className="text-slate-800">{papers.length}</strong> papers</span>
          {search && (
            <>
              <span>•</span>
              <span>Matched: <strong className="text-slate-800">{sortedPapers.length}</strong></span>
            </>
          )}
        </div>
      </div>

      {/* Papers Table */}
      <div className="geometric-card rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 text-sm font-mono">
            <span className="inline-block animate-pulse">Loading papers catalog...</span>
          </div>
        ) : sortedPapers.length === 0 ? (
          <div className="p-16 text-center text-slate-500">
            <FolderOpen size={40} className="mx-auto text-slate-300 mb-3" />
            <p className="text-sm font-medium text-slate-700">No papers found</p>
            <p className="text-xs text-slate-400 mt-1">{search ? 'Try adjusting search inputs' : 'Register your first research project paper above'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-xs font-sans font-semibold text-slate-500 border-b border-slate-200 uppercase tracking-wider select-none">
                  <th 
                    onClick={() => handleSort('id')}
                    className="px-6 py-4 cursor-pointer hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center gap-1.5">
                      Paper ID
                      <ArrowUpDown size={12} className="text-slate-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSort('title')}
                    className="px-6 py-4 cursor-pointer hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center gap-1.5">
                      Title Overview
                      <ArrowUpDown size={12} className="text-slate-400" />
                    </div>
                  </th>
                  <th className="px-6 py-4">Project Folder</th>
                  <th 
                    onClick={() => handleSort('updatedAt')}
                    className="px-6 py-4 cursor-pointer hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center gap-1.5">
                      Last Updated
                      <ArrowUpDown size={12} className="text-slate-400" />
                    </div>
                  </th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sortedPapers.map((paper) => (
                  <tr key={paper.id} className="data-table-row hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4.5 font-mono text-xs font-semibold text-slate-600">
                      <span className="bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                        {paper.id}
                      </span>
                    </td>
                    <td className="px-6 py-4.5 max-w-md">
                      <div className="space-y-1">
                        <button
                          onClick={() => onSelectPaper(paper.id)}
                          className="font-bold text-slate-900 hover:text-blue-600 text-left hover:underline block"
                        >
                          {paper.title}
                        </button>
                        {paper.keywords && (
                          <div className="flex flex-wrap gap-1">
                            {paper.keywords.split(',').map((kw, i) => (
                              <span key={i} className="inline-flex items-center gap-0.5 bg-blue-50/55 text-blue-600 border border-blue-100 px-1.5 py-0.5 rounded text-[10px] font-medium">
                                <Tag size={8} />
                                {kw.trim()}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4.5 text-slate-500 font-mono text-xs max-w-xs truncate" title={paper.projectFolderPath}>
                      <span className="flex items-center gap-1.5">
                        <FolderOpen size={12} className="text-slate-400 shrink-0" />
                        {paper.projectFolderPath || <em className="text-slate-300">not set</em>}
                      </span>
                    </td>
                    <td className="px-6 py-4.5 text-slate-500 font-mono text-xs whitespace-nowrap">
                      <span className="flex items-center gap-1.5">
                        <Calendar size={12} className="text-slate-400" />
                        {new Date(paper.updatedAt || paper.createdAt).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="px-6 py-4.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => onSelectPaper(paper.id)}
                          className="p-1.5 hover:bg-slate-100 rounded-md text-slate-600 hover:text-slate-950 transition-colors cursor-pointer"
                          title="Open Workspace"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          onClick={() => openEditDialog(paper)}
                          className="p-1.5 hover:bg-slate-100 rounded-md text-slate-600 hover:text-slate-950 transition-colors cursor-pointer"
                          title="Edit Metadata"
                        >
                          <Edit size={15} />
                        </button>
                        <button
                          onClick={() => handleDelete(paper.id)}
                          className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-md transition-colors cursor-pointer"
                          title="Delete Paper"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Paper Dialog */}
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
              <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-200">
                <h3 className="font-bold text-slate-900 text-base">
                  {editingPaper ? 'Edit Paper Profile' : 'Add New Research Paper Workspace'}
                </h3>
                <button
                  onClick={() => setIsDialogOpen(false)}
                  className="p-1 hover:bg-slate-100 rounded-md text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto font-sans">
                {errorMsg && (
                  <div className="bg-red-50 text-red-600 border border-red-200 rounded-lg p-3 text-xs font-mono">
                    {errorMsg}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Research Paper Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Deep Neural Architectures for Material Science Simulations"
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Paper ID Slug (Durable Key) *</label>
                  <input
                    type="text"
                    required
                    disabled={!!editingPaper}
                    placeholder="e.g. deep-neural-architectures"
                    value={slugId}
                    onChange={(e) => setSlugId(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '-'))}
                    className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50/50 disabled:opacity-60 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all font-mono text-xs"
                  />
                  {!editingPaper && (
                    <p className="text-[10px] text-slate-400 leading-normal">This slug defines your physical file storage path: <strong className="font-mono bg-slate-100 px-1 rounded text-slate-600">data/{slugId || '[id]'}/</strong></p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Abstract Overview</label>
                  <textarea
                    placeholder="Paste the abstract summary of the scientific research paper..."
                    value={abstract}
                    onChange={(e) => setAbstract(e.target.value)}
                    rows={4}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Keywords (Comma separated)</label>
                    <input
                      type="text"
                      placeholder="e.g. deep learning, materials, simulation"
                      value={keywords}
                      onChange={(e) => setKeywords(e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Project Folder Path (Local computer)</label>
                    <input
                      type="text"
                      placeholder="e.g. ~/research/papers/deep-neural"
                      value={projectFolderPath}
                      onChange={(e) => setProjectFolderPath(e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsDialogOpen(false)}
                    className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    Save Paper Workspace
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
