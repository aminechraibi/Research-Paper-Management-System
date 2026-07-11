/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Journal } from '../types';
import { Search, Plus, Edit, Trash2, X, Globe, Link, FileText, CheckCircle, Upload, Trash, Info, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function JournalsList() {
  const [journals, setJournals] = useState<Journal[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Selected Journal details (for a sub-drawer or expanded view)
  const [activeJournalId, setActiveJournalId] = useState<number | null>(null);
  const [exampleFiles, setExampleFiles] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);

  // Dialog State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingJournal, setEditingJournal] = useState<Journal | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [generalInfo, setGeneralInfo] = useState('');
  const [usefulUrls, setUsefulUrls] = useState(''); // Comma separated or line-by-line
  const [authorGuidelines, setAuthorGuidelines] = useState('');
  const [requiredElements, setRequiredElements] = useState(''); // Comma-separated or line-by-line
  const [submissionRequirements, setSubmissionRequirements] = useState('');
  const [notes, setNotes] = useState('');

  const loadJournals = async () => {
    setLoading(true);
    try {
      const data = await api.getJournals();
      setJournals(data);
    } catch (err) {
      console.error('Failed to load journals:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJournals();
  }, []);

  const loadExampleFiles = async (journalId: number) => {
    try {
      const files = await api.getJournalExamples(journalId);
      setExampleFiles(files);
    } catch (err) {
      console.error('Failed to load examples:', err);
    }
  };

  useEffect(() => {
    if (activeJournalId !== null) {
      loadExampleFiles(activeJournalId);
    } else {
      setExampleFiles([]);
    }
  }, [activeJournalId]);

  const openAddDialog = () => {
    setEditingJournal(null);
    setName('');
    setGeneralInfo('');
    setUsefulUrls('');
    setAuthorGuidelines('');
    setRequiredElements('');
    setSubmissionRequirements('');
    setNotes('');
    setIsDialogOpen(true);
  };

  const openEditDialog = (journal: Journal) => {
    setEditingJournal(journal);
    setName(journal.name);
    setGeneralInfo(journal.generalInfo);
    
    // Parse URLs
    try {
      const parsedUrls = typeof journal.usefulUrls === 'string' ? JSON.parse(journal.usefulUrls) : journal.usefulUrls;
      setUsefulUrls(Array.isArray(parsedUrls) ? parsedUrls.join('\n') : '');
    } catch {
      setUsefulUrls(String(journal.usefulUrls || ''));
    }

    // Parse Required Elements
    try {
      const parsedReq = typeof journal.requiredElements === 'string' ? JSON.parse(journal.requiredElements) : journal.requiredElements;
      setRequiredElements(Array.isArray(parsedReq) ? parsedReq.join('\n') : '');
    } catch {
      setRequiredElements(String(journal.requiredElements || ''));
    }

    setAuthorGuidelines(journal.authorGuidelines);
    setSubmissionRequirements(journal.submissionRequirements);
    setNotes(journal.notes);
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    // Convert multi-line strings into arrays
    const urlsArr = usefulUrls.split('\n').map(u => u.trim()).filter(Boolean);
    const reqsArr = requiredElements.split('\n').map(r => r.trim()).filter(Boolean);

    const payload: Journal = {
      name: name.trim(),
      generalInfo: generalInfo.trim(),
      usefulUrls: JSON.stringify(urlsArr),
      authorGuidelines: authorGuidelines.trim(),
      requiredElements: JSON.stringify(reqsArr),
      submissionRequirements: submissionRequirements.trim(),
      notes: notes.trim()
    };

    try {
      if (editingJournal && editingJournal.id) {
        await api.updateJournal(editingJournal.id, payload);
      } else {
        await api.createJournal(payload);
      }
      setIsDialogOpen(false);
      loadJournals();
    } catch (err) {
      console.error('Failed to save journal:', err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this journal records? This will delete all template example papers associated with it.')) return;
    try {
      await api.deleteJournal(id);
      if (activeJournalId === id) setActiveJournalId(null);
      loadJournals();
    } catch (err) {
      console.error('Failed to delete journal:', err);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (activeJournalId === null || !e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    setUploading(true);

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        await api.uploadJournalExample(activeJournalId, file.name, base64);
        loadExampleFiles(activeJournalId);
      } catch (err) {
        console.error('Failed to upload example file:', err);
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteExampleFile = async (filename: string) => {
    if (activeJournalId === null) return;
    if (!confirm(`Are you sure you want to delete "${filename}"?`)) return;
    try {
      await api.deleteJournalExample(activeJournalId, filename);
      loadExampleFiles(activeJournalId);
    } catch (err) {
      console.error('Failed to delete example file:', err);
    }
  };

  const filteredJournals = journals.filter(j =>
    j.name.toLowerCase().includes(search.toLowerCase()) ||
    j.generalInfo.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Academic Journals</h1>
          <p className="text-sm text-slate-500 mt-1">Configure publishing scopes, author guidelines, mandatory structures, and store example submission manuscripts.</p>
        </div>
        <button
          onClick={openAddDialog}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus size={16} />
          Add Journal
        </button>
      </div>

      {/* Main Grid View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Side: Journal List */}
        <div className="lg:col-span-1 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Search journals..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 bg-white rounded-lg text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
            />
          </div>

          <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1 custom-scrollbar">
            {loading ? (
              <div className="p-8 text-center text-slate-400 text-xs font-mono animate-pulse">Loading journal catalog...</div>
            ) : filteredJournals.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs border border-dashed border-slate-200 rounded-lg">No journals found</div>
            ) : (
              filteredJournals.map((journal) => {
                const isActive = activeJournalId === journal.id;
                return (
                  <div
                    key={journal.id}
                    onClick={() => journal.id && setActiveJournalId(journal.id)}
                    className={`p-4 border rounded-xl text-left transition-all cursor-pointer ${
                      isActive 
                        ? 'border-blue-600 bg-blue-600 text-white shadow-xs' 
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="font-bold text-sm leading-snug">{journal.name}</h4>
                      <div className="flex gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditDialog(journal);
                          }}
                          className={`p-1 rounded-md transition-colors ${isActive ? 'hover:bg-blue-700 text-blue-200 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'}`}
                        >
                          <Edit size={13} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            journal.id && handleDelete(journal.id);
                          }}
                          className={`p-1 rounded-md transition-colors ${isActive ? 'hover:bg-blue-800 text-red-200' : 'hover:bg-red-50 text-slate-400 hover:text-red-600'}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <p className={`text-xs mt-1.5 line-clamp-2 ${isActive ? 'text-blue-100' : 'text-slate-500'}`}>
                      {journal.generalInfo || 'No description provided.'}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Side: Detailed View / Folder Manager */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs min-h-[50vh]">
          {activeJournalId === null ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 p-8 text-center my-auto min-h-[40vh]">
              <Info size={32} className="text-slate-300 mb-2" />
              <p className="text-sm font-bold text-slate-600">No Journal Selected</p>
              <p className="text-xs text-slate-400 mt-0.5">Select a journal from the left sidebar to view submission details, guideline checks, and templates.</p>
            </div>
          ) : (
            (() => {
              const journal = journals.find(j => j.id === activeJournalId);
              if (!journal) return null;

              // Parse list values safely
              let urls: string[] = [];
              try { urls = typeof journal.usefulUrls === 'string' ? JSON.parse(journal.usefulUrls) : journal.usefulUrls || []; } catch {}
              if (!Array.isArray(urls)) urls = [];

              let elements: string[] = [];
              try { elements = typeof journal.requiredElements === 'string' ? JSON.parse(journal.requiredElements) : journal.requiredElements || []; } catch {}
              if (!Array.isArray(elements)) elements = [];

              return (
                <div className="space-y-6">
                  {/* Title Header */}
                  <div className="border-b border-slate-150 pb-4">
                    <span className="text-[10px] font-sans font-bold text-blue-700 uppercase tracking-widest bg-blue-50 border border-blue-100 px-2 py-0.5 rounded">Journal Profile</span>
                    <h2 className="text-xl font-bold text-slate-900 mt-2">{journal.name}</h2>
                    <p className="text-sm text-slate-600 mt-1">{journal.generalInfo}</p>
                  </div>

                  {/* Two Column Layout for details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left Column */}
                    <div className="space-y-5">
                      <div>
                        <h4 className="text-xs font-sans font-bold text-slate-400 uppercase tracking-wider mb-2">Author Guidelines</h4>
                        <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-150 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto font-sans custom-scrollbar">
                          {journal.authorGuidelines || 'No author guidelines documented.'}
                        </div>
                      </div>

                      <div>
                        <h4 className="text-xs font-sans font-bold text-slate-400 uppercase tracking-wider mb-2">Submission Requirements</h4>
                        <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-150 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto font-sans custom-scrollbar">
                          {journal.submissionRequirements || 'No submission requirements documented.'}
                        </div>
                      </div>
                    </div>

                    {/* Right Column */}
                    <div className="space-y-5">
                      <div>
                        <h4 className="text-xs font-sans font-bold text-slate-400 uppercase tracking-wider mb-2">Required Paper Elements</h4>
                        {elements.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">No structured elements specified.</p>
                        ) : (
                          <div className="space-y-1.5">
                            {elements.map((el, i) => (
                              <div key={i} className="flex items-center gap-2 text-xs text-slate-700">
                                <CheckCircle size={12} className="text-blue-500 shrink-0" />
                                <span>{el}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <h4 className="text-xs font-sans font-bold text-slate-400 uppercase tracking-wider mb-2">Useful Links</h4>
                        {urls.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">No links configured.</p>
                        ) : (
                          <div className="space-y-2">
                            {urls.map((u, i) => (
                              <a
                                key={i}
                                href={u}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 font-semibold underline break-all"
                              >
                                <Globe size={11} className="shrink-0" />
                                {u}
                                <ExternalLink size={10} className="shrink-0" />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Example Papers Dedicated Folder Manager */}
                  <div className="border-t border-slate-150 pt-5 space-y-3">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h4 className="text-xs font-sans font-bold text-slate-950 uppercase tracking-wider">Example Manuscripts & Templates</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5 font-mono">Physical files saved in `data/journals/{journal.id}/` folder.</p>
                      </div>

                      <label className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors shadow-xs">
                        <Upload size={12} />
                        Upload template
                        <input
                          type="file"
                          className="hidden"
                          onChange={handleFileUpload}
                          disabled={uploading}
                        />
                      </label>
                    </div>

                    {uploading && (
                      <div className="p-3 text-center bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-500 animate-pulse">
                        Saving manuscript template to physical disk...
                      </div>
                    )}

                    {exampleFiles.length === 0 ? (
                      <div className="border border-dashed border-slate-150 rounded-xl p-8 text-center text-slate-400 text-xs">
                        No templates or reference manuscripts uploaded yet. Upload templates to save copies here.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {exampleFiles.map((file, idx) => (
                          <div key={idx} className="flex items-center justify-between p-3 border border-slate-150 bg-slate-50 rounded-xl hover:border-slate-200 transition-colors">
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText size={16} className="text-slate-400 shrink-0" />
                              <div className="min-w-0">
                                <a
                                  href={file.url}
                                  target="_blank"
                                  referrerPolicy="no-referrer"
                                  className="text-xs font-semibold text-slate-700 hover:text-blue-600 truncate block hover:underline"
                                  title="Download / Open file"
                                >
                                  {file.filename}
                                </a>
                                <p className="text-[10px] text-slate-400 font-mono">{(file.size / 1024).toFixed(1)} KB</p>
                              </div>
                            </div>
                            <button
                              onClick={() => handleDeleteExampleFile(file.filename)}
                              className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-md transition-colors cursor-pointer shrink-0"
                              title="Delete template manuscript"
                            >
                              <Trash size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Notes */}
                  {journal.notes && (
                    <div className="border-t border-slate-150 pt-5 space-y-1.5">
                      <h4 className="text-xs font-sans font-bold text-slate-400 uppercase tracking-wider">Internal Notes</h4>
                      <p className="text-xs text-slate-500 bg-amber-50/40 border border-amber-100 rounded-lg p-3.5 italic leading-relaxed">{journal.notes}</p>
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </div>
      </div>

      {/* Add / Edit Journal Dialog */}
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
              className="relative bg-white w-full max-w-2xl rounded-xl border border-slate-200 shadow-xl overflow-hidden z-10 my-8"
            >
              <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-150">
                <h3 className="font-bold text-slate-900 text-base">
                  {editingJournal ? 'Edit Journal Profile' : 'Add New Academic Journal Profile'}
                </h3>
                <button
                  onClick={() => setIsDialogOpen(false)}
                  className="p-1 hover:bg-slate-100 rounded-md text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto custom-scrollbar">
                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Journal Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Nature Machine Intelligence"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all font-semibold text-slate-900"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Scope / General Description</label>
                  <textarea
                    placeholder="Describe general scope of peer review topics, impact factor, or editorial directions..."
                    value={generalInfo}
                    onChange={(e) => setGeneralInfo(e.target.value)}
                    rows={2}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                      <span>Useful URLs</span>
                      <span className="text-[9px] text-slate-400 font-normal normal-case font-sans">One URL per line</span>
                    </label>
                    <textarea
                      placeholder="https://nature.com/natmachintell&#10;https://submission-portal.com"
                      value={usefulUrls}
                      onChange={(e) => setUsefulUrls(e.target.value)}
                      rows={3}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-xs font-mono text-slate-700 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                      <span>Required Paper Elements</span>
                      <span className="text-[9px] text-slate-400 font-normal normal-case font-sans">One element per line</span>
                    </label>
                    <textarea
                      placeholder="Title Page&#10;Abstract (max 250 words)&#10;Introduction&#10;Methods&#10;Data Availability Statement"
                      value={requiredElements}
                      onChange={(e) => setRequiredElements(e.target.value)}
                      rows={3}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-xs font-mono text-slate-700 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Author Guidelines / Review Rubrics</label>
                  <textarea
                    placeholder="Paste submission policies, citation style requirements (e.g. APA, Harvard), formatting instructions, font size rules..."
                    value={authorGuidelines}
                    onChange={(e) => setAuthorGuidelines(e.target.value)}
                    rows={3}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Submission / PDF Requirements</label>
                  <textarea
                    placeholder="Specify anonymous peer-review standards (e.g. double-blind, remove author affiliations), file formats accepted (LaTeX source package, single PDF with figures embedded)..."
                    value={submissionRequirements}
                    onChange={(e) => setSubmissionRequirements(e.target.value)}
                    rows={2}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Private Notes</label>
                  <textarea
                    placeholder="Add any internal communication logs, editor contacts, editorial advice..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all resize-none font-sans"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 font-sans">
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
                    Save Journal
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
