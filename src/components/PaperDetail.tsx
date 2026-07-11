/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { api, DetailedPaper } from '../lib/api';
import { Author, Reference, Journal } from '../types';
import { marked } from 'marked';
import katex from 'katex';
import { 
  ArrowLeft, Calendar, FolderOpen, Tag, Users, Quote, Files, HelpCircle, 
  Settings, Save, BookOpen, Layers, Send, Table, Image as ImageIcon, 
  Plus, Trash2, Edit, Check, CheckCircle2, ChevronRight, Download, Upload, ExternalLink, RefreshCw,
  Code2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface PaperDetailProps {
  paperId: string;
  onBack: () => void;
}

// LaTeX block & inline formula parser
function renderLaTeX(text: string): string {
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Replace $$ block formulas $$
  html = html.replace(/\$\$(.*?)\$\$/gs, (match, formula) => {
    try {
      const rendered = katex.renderToString(formula.trim(), { displayMode: true, throwOnError: false });
      return `<div class="my-6 overflow-x-auto py-2 text-center bg-zinc-50/40 rounded border border-zinc-100">${rendered}</div>`;
    } catch (e) {
      return `<pre class="text-red-500 text-xs bg-red-50 p-2 border border-red-100 rounded">${formula}</pre>`;
    }
  });

  // Replace $ inline formulas $
  html = html.replace(/\$(.*?)\$/g, (match, formula) => {
    try {
      return katex.renderToString(formula.trim(), { displayMode: false, throwOnError: false });
    } catch (e) {
      return `<span class="text-red-500 font-mono">${formula}</span>`;
    }
  });

  // Preserve double linebreaks as paragraph tags
  html = html.split('\n\n').map(p => `<p class="mb-4 leading-relaxed">${p.replace(/\n/g, '<br/>')}</p>`).join('');

  return html;
}

export default function PaperDetail({ paperId, onBack }: PaperDetailProps) {
  const [paper, setPaper] = useState<DetailedPaper | null>(null);
  const [globalAuthors, setGlobalAuthors] = useState<Author[]>([]);
  const [globalRefs, setGlobalRefs] = useState<Reference[]>([]);
  const [globalJournals, setGlobalJournals] = useState<Journal[]>([]);
  const [loading, setLoading] = useState(true);

  // Workspace sub-tabs
  const [activeTab, setActiveTab] = useState<'overview' | 'text' | 'revisions' | 'submissions' | 'tables' | 'figures' | 'authors' | 'references'>('overview');
  
  // Latest Text tab sub-tabs
  const [textMode, setTextMode] = useState<'markdown' | 'latex'>('markdown');
  const [markdownInput, setMarkdownInput] = useState('');
  const [latexInput, setLatexInput] = useState('');
  const [savingText, setSavingText] = useState(false);

  // Association Forms / Dialog State
  const [isAuthorModalOpen, setIsAuthorModalOpen] = useState(false);
  const [selectedAuthorId, setSelectedAuthorId] = useState<string>('');
  const [authorOrder, setAuthorOrder] = useState('1');

  const [isReferenceModalOpen, setIsReferenceModalOpen] = useState(false);
  const [selectedRefId, setSelectedRefId] = useState<string>('');

  // Revisions Modal / Form State
  const [isRevModalOpen, setIsRevModalOpen] = useState(false);
  const [revName, setRevName] = useState('');
  const [revNotes, setRevNotes] = useState('');
  const [revFolder, setRevFolder] = useState('');

  // Submissions Modal / Form State
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<any | null>(null);
  const [subJournalId, setSubJournalId] = useState('');
  const [subDate, setSubDate] = useState('');
  const [subStatus, setSubStatus] = useState('Draft');
  const [subDecision, setSubDecision] = useState('');
  const [subDecisionDesc, setSubDecisionDesc] = useState('');
  const [subRevisionId, setSubRevisionId] = useState('');
  const [subUrls, setSubUrls] = useState('');
  const [subNotes, setSubNotes] = useState('');

  // Tables Modal / Form State
  const [isTableModalOpen, setIsTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<any | null>(null);
  const [tableName, setTableName] = useState('');
  const [tableContent, setTableContent] = useState('');
  const [tableNotes, setTableNotes] = useState('');

  // Figures upload state
  const [isFigModalOpen, setIsFigModalOpen] = useState(false);
  const [figFile, setFigFile] = useState<File | null>(null);
  const [figTitle, setFigTitle] = useState('');
  const [figCaption, setFigCaption] = useState('');
  const [uploadingFig, setUploadingFig] = useState(false);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const paperData = await api.getPaperDetails(paperId);
      setPaper(paperData);
      setMarkdownInput(paperData.markdownText || '');
      setLatexInput(paperData.latexText || '');

      const [authors, refs, journals] = await Promise.all([
        api.getAuthors(),
        api.getReferences(),
        api.getJournals()
      ]);
      setGlobalAuthors(authors);
      setGlobalRefs(refs);
      setGlobalJournals(journals);
    } catch (err) {
      console.error('Failed to load paper details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [paperId]);

  if (loading || !paper) {
    return (
      <div className="p-12 text-center text-zinc-500 text-sm font-mono animate-pulse">
        Fetching research workspace environment...
      </div>
    );
  }

  // Save Latest Text
  const handleSaveText = async () => {
    setSavingText(true);
    try {
      await api.updatePaper(paper.id, {
        markdownText: markdownInput,
        latexText: latexInput
      });
      // Refresh paper state
      const updated = await api.getPaperDetails(paper.id);
      setPaper(updated);
    } catch (e) {
      console.error(e);
    } finally {
      setSavingText(false);
    }
  };

  // Associate Author
  const handleAddAuthor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAuthorId) return;
    try {
      await api.associateAuthor(paper.id, Number(selectedAuthorId), Number(authorOrder));
      setIsAuthorModalOpen(false);
      setSelectedAuthorId('');
      setAuthorOrder('1');
      loadAllData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemoveAuthor = async (authorId: number) => {
    if (!confirm('Are you sure you want to dissociate this author from this paper?')) return;
    try {
      await api.removeAuthorAssociation(paper.id, authorId);
      loadAllData();
    } catch (err) {
      console.error(err);
    }
  };

  // Associate Reference
  const handleAddReference = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRefId) return;
    try {
      await api.associateReference(paper.id, Number(selectedRefId));
      setIsReferenceModalOpen(false);
      setSelectedRefId('');
      loadAllData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemoveReference = async (refId: number) => {
    if (!confirm('Remove this citation key association?')) return;
    try {
      await api.removeReferenceAssociation(paper.id, refId);
      loadAllData();
    } catch (err) {
      console.error(err);
    }
  };

  // Revisions Saving
  const handleAddRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName) return;

    try {
      await api.addRevision(paper.id, {
        name: revName,
        date: new Date().toISOString().split('T')[0],
        markdownText: markdownInput,
        latexText: latexInput,
        folderPath: revFolder || `${paper.projectFolderPath}/revisions/${revName.toLowerCase().replace(/\s+/g, '-')}`,
        figures: JSON.stringify(paper.figures || []),
        tables: JSON.stringify(paper.tables || []),
        notes: revNotes
      });
      setIsRevModalOpen(false);
      setRevName('');
      setRevNotes('');
      setRevFolder('');
      loadAllData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteRevision = async (revId: number) => {
    if (!confirm('Are you sure you want to delete this revision? This is irreversible.')) return;
    try {
      await api.deleteRevision(paper.id, revId);
      loadAllData();
    } catch (e) {
      console.error(e);
    }
  };

  // Submissions Saving
  const handleAddOrEditSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subJournalId) return;

    const urlsArr = subUrls.split('\n').map(u => u.trim()).filter(Boolean);
    const payload = {
      journalId: Number(subJournalId),
      submissionDate: subDate || new Date().toISOString().split('T')[0],
      status: subStatus,
      editorialDecision: subDecision,
      decisionDescription: subDecisionDesc,
      submittedRevisionId: subRevisionId ? Number(subRevisionId) : null,
      usefulUrls: JSON.stringify(urlsArr),
      notes: subNotes
    };

    try {
      if (editingSub && editingSub.id) {
        await api.updateSubmission(paper.id, editingSub.id, payload);
      } else {
        await api.addSubmission(paper.id, payload);
      }
      setIsSubModalOpen(false);
      setEditingSub(null);
      setSubJournalId('');
      setSubDate('');
      setSubStatus('Draft');
      setSubDecision('');
      setSubDecisionDesc('');
      setSubRevisionId('');
      setSubUrls('');
      setSubNotes('');
      loadAllData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenEditSub = (sub: any) => {
    setEditingSub(sub);
    setSubJournalId(String(sub.journalId));
    setSubDate(sub.submissionDate);
    setSubStatus(sub.status);
    setSubDecision(sub.editorialDecision);
    setSubDecisionDesc(sub.decisionDescription);
    setSubRevisionId(sub.submittedRevisionId ? String(sub.submittedRevisionId) : '');
    try {
      const parsedUrls = typeof sub.usefulUrls === 'string' ? JSON.parse(sub.usefulUrls) : sub.usefulUrls;
      setSubUrls(Array.isArray(parsedUrls) ? parsedUrls.join('\n') : '');
    } catch {
      setSubUrls('');
    }
    setSubNotes(sub.notes);
    setIsSubModalOpen(true);
  };

  const handleDeleteSub = async (subId: number) => {
    if (!confirm('Are you sure you want to delete this submission entry?')) return;
    try {
      await api.deleteSubmission(paper.id, subId);
      loadAllData();
    } catch (e) {
      console.error(e);
    }
  };

  // Tables Saving
  const handleAddOrEditTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableName || !tableContent) return;

    try {
      await api.saveTable(paper.id, {
        id: editingTable ? editingTable.id : undefined,
        name: tableName,
        content: tableContent,
        notes: tableNotes
      });
      setIsTableModalOpen(false);
      setEditingTable(null);
      setTableName('');
      setTableContent('');
      setTableNotes('');
      loadAllData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteTable = async (tableId: number) => {
    if (!confirm('Are you sure you want to delete this table?')) return;
    try {
      await api.deleteTable(paper.id, tableId);
      loadAllData();
    } catch (e) {
      console.error(e);
    }
  };

  // Figures uploading
  const handleUploadFigure = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!figFile || !figTitle) return;
    setUploadingFig(true);

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        await api.uploadFigure(paper.id, figFile.name, figTitle, figCaption, base64);
        setIsFigModalOpen(false);
        setFigFile(null);
        setFigTitle('');
        setFigCaption('');
        loadAllData();
      } catch (err) {
        console.error(err);
      } finally {
        setUploadingFig(false);
      }
    };
    reader.readAsDataURL(figFile);
  };

  const handleDeleteFigure = async (figId: number) => {
    if (!confirm('Delete this figure upload physically from disk?')) return;
    try {
      await api.deleteFigure(paper.id, figId);
      loadAllData();
    } catch (err) {
      console.error(err);
    }
  };

  // Render markdown with Marked
  const getMarkdownHtml = (text: string) => {
    try {
      return { __html: marked.parse(text) as string };
    } catch {
      return { __html: text };
    }
  };

  // Render LaTeX formulas with custom KaTeX parser
  const getLaTeXHtml = (text: string) => {
    return { __html: renderLaTeX(text) };
  };

  // Convert CSV/Markdown into visual HTML tables
  const renderVisualTable = (rawContent: string) => {
    const lines = rawContent.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    // Detect separator (CSV comma vs Tab vs Markdown Pipe)
    let rows: string[][] = [];
    if (lines[0].includes('|')) {
      // Markdown pipe table
      rows = lines
        .filter(line => !line.startsWith('|-') && !line.startsWith('| -')) // ignore divider row
        .map(line => {
          return line
            .split('|')
            .map(cell => cell.trim())
            .filter((cell, i, arr) => i > 0 && i < arr.length - 1); // strip leading/trailing pipes
        })
        .filter(row => row.length > 0);
    } else {
      // Standard CSV comma table
      rows = lines.map(line => line.split(',').map(cell => cell.trim()));
    }

    if (rows.length === 0) return null;

    const headers = rows[0];
    const dataRows = rows.slice(1);

    return (
      <div className="overflow-x-auto border border-zinc-200 rounded-xl max-h-96">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-700 font-semibold uppercase font-mono tracking-wide">
              {headers.map((h, i) => (
                <th key={i} className="px-4 py-3">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-150">
            {dataRows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-zinc-50/50 transition-colors">
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-4 py-3 text-zinc-600">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // Available authors list to select (excluding already associated)
  const availableAuthors = globalAuthors.filter(
    a => !paper.authors.some(pa => pa.id === a.id)
  );

  // Available refs to select
  const availableRefs = globalRefs.filter(
    r => !paper.references.some(pr => pr.id === r.id)
  );

  return (
    <div className="space-y-6 font-sans">
      {/* Back button and Meta header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-500 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
            title="Back to Catalog"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-blue-55 text-blue-700 px-2.5 py-0.5 rounded text-[10px] font-sans font-bold uppercase border border-blue-200">Paper Workspace</span>
              <span className="font-mono text-xs text-slate-400">/{paper.id}</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 mt-1">{paper.title}</h1>
          </div>
        </div>
        
        {/* Workspace Quick Actions */}
        <div className="inline-flex items-center gap-2">
          {activeTab === 'text' && (
            <button
              onClick={handleSaveText}
              disabled={savingText}
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-all shadow-sm cursor-pointer"
            >
              <Save size={14} />
              {savingText ? 'Saving changes...' : 'Save Draft'}
            </button>
          )}
          <button
            onClick={loadAllData}
            className="p-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-500 hover:text-slate-900 rounded-lg transition-colors cursor-pointer"
            title="Sync Database"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* Tabs list navigation */}
      <div className="flex items-center gap-1 border-b border-slate-200 overflow-x-auto pb-px">
        {[
          { id: 'overview', label: 'Paper Overview', icon: BookOpen },
          { id: 'text', label: 'Latest Text Code', icon: Code2 },
          { id: 'revisions', label: 'Revisions Catalog', icon: Layers },
          { id: 'submissions', label: 'Journal Submissions', icon: Send },
          { id: 'tables', label: 'Tables Folder', icon: Table },
          { id: 'figures', label: 'Figures Storage', icon: ImageIcon },
          { id: 'authors', label: 'Authors Matrix', icon: Users },
          { id: 'references', label: 'Bibliography citations', icon: Quote }
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-sans font-semibold border-b-2 tracking-wide transition-all cursor-pointer shrink-0 ${
                isActive 
                  ? 'border-blue-600 text-blue-600 bg-blue-50/50 font-bold' 
                  : 'border-transparent text-slate-400 hover:text-slate-900 hover:border-slate-200'
              }`}
            >
              <Icon size={13} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="bg-white min-h-[50vh] p-1">
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Main Overview Info */}
              <div className="lg:col-span-2 space-y-6">
                <div className="space-y-2">
                  <h3 className="text-xs font-sans font-bold text-slate-400 uppercase tracking-wider">Abstract Text</h3>
                  <p className="text-sm text-slate-700 bg-white p-5 rounded-xl border border-slate-200 leading-relaxed whitespace-pre-wrap shadow-xs">
                    {paper.abstract || <em className="text-slate-400 font-sans">No abstract description configured for this paper.</em>}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-white border border-slate-200 p-5 rounded-xl space-y-2 shadow-xs">
                    <span className="text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wider block">Physical Local Storage Workspace</span>
                    <span className="font-mono text-xs text-slate-700 bg-slate-50 border border-slate-150 px-2 py-1 rounded block truncate" title={paper.projectFolderPath}>
                      <FolderOpen size={12} className="inline mr-1 text-slate-400" />
                      {paper.projectFolderPath || 'Not configured'}
                    </span>
                  </div>

                  <div className="bg-white border border-slate-200 p-5 rounded-xl space-y-2 shadow-xs">
                    <span className="text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wider block">Keyword Tags</span>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {paper.keywords ? (
                        paper.keywords.split(',').map((kw, i) => (
                          <span key={i} className="inline-flex items-center gap-1 bg-blue-50/50 text-blue-700 px-2 py-0.5 rounded text-xs font-semibold border border-blue-100">
                            <Tag size={10} className="text-blue-500" />
                            {kw.trim()}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-400 italic">No keywords added.</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Sidebar stats */}
              <div className="lg:col-span-1 bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
                <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2 text-sm">Paper Workspace Properties</h4>
                
                <div className="divide-y divide-slate-100 text-xs">
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500 font-medium">Revisions Snapshots</span>
                    <span className="font-mono font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-md">{paper.revisions.length}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500 font-medium">Core Authors</span>
                    <span className="font-mono font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-md">{paper.authors.length}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500 font-medium">Bibliography citations</span>
                    <span className="font-mono font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-md">{paper.references.length}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500 font-medium">Figures Count</span>
                    <span className="font-mono font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-md">{paper.figures.length}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500 font-medium">Tables Count</span>
                    <span className="font-mono font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-md">{paper.tables.length}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500 font-medium">Registered Submissions</span>
                    <span className="font-mono font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-md">{paper.submissions.length}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500 font-medium">Created On</span>
                    <span className="font-mono text-slate-600 font-semibold">{new Date(paper.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500 font-medium">Last Modified</span>
                    <span className="font-mono text-slate-600 font-semibold">{new Date(paper.updatedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LATEST TEXT */}
        {activeTab === 'text' && (
          <div className="space-y-4">
            {/* Sub headers to select markdown vs LaTeX */}
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-2">
              <div className="flex gap-1.5 bg-slate-100 p-1 rounded-lg">
                <button
                  onClick={() => setTextMode('markdown')}
                  className={`px-3.5 py-1.5 text-xs font-sans font-bold rounded-md transition-colors cursor-pointer ${textMode === 'markdown' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  Markdown (.md)
                </button>
                <button
                  onClick={() => setTextMode('latex')}
                  className={`px-3.5 py-1.5 text-xs font-sans font-bold rounded-md transition-colors cursor-pointer ${textMode === 'latex' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  LaTeX (.tex)
                </button>
              </div>

              <div className="text-[10px] font-mono text-slate-400">
                Draft auto-saves are written physically inside SQLite DB storage.
              </div>
            </div>

            {/* Split Panel: Editor and Preview */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Code Editor */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-sans font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                  <span>Source Text Editor</span>
                  <span className="text-[10px] lowercase normal-case font-mono">{textMode === 'markdown' ? 'plain markdown' : 'LaTeX script with math blocks'}</span>
                </h4>
                <textarea
                  value={textMode === 'markdown' ? markdownInput : latexInput}
                  onChange={(e) => textMode === 'markdown' ? setMarkdownInput(e.target.value) : setLatexInput(e.target.value)}
                  placeholder={textMode === 'markdown' ? '# Abstract\n\nWrite abstract here...' : '\\begin{abstract}\nWrite LaTeX text...\n\\end{abstract}'}
                  rows={20}
                  className="w-full p-4 border border-slate-200 rounded-xl font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 leading-relaxed bg-slate-50 resize-y"
                />
              </div>

              {/* Rendered Preview */}
              <div className="space-y-1.5 flex flex-col">
                <h4 className="text-xs font-sans font-bold text-slate-400 uppercase tracking-wider">Rendered Live Preview</h4>
                <div 
                  className="flex-1 w-full p-6 border border-slate-200 rounded-xl overflow-y-auto max-h-[500px] bg-white text-sm text-slate-800 leading-relaxed shadow-inner font-serif prose prose-slate custom-scrollbar"
                  dangerouslySetInnerHTML={textMode === 'markdown' ? getMarkdownHtml(markdownInput) : getLaTeXHtml(latexInput)}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: REVISIONS */}
        {activeTab === 'revisions' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Revisions & Draft Snapshots</h3>
                <p className="text-xs text-slate-400 mt-0.5">Maintain periodic archive files and versions of your drafts.</p>
              </div>
              <button
                onClick={() => setIsRevModalOpen(true)}
                className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer"
              >
                <Plus size={12} />
                Snapshot current Draft
              </button>
            </div>

            {paper.revisions.length === 0 ? (
              <div className="border border-dashed border-slate-200 rounded-xl p-16 text-center text-slate-400 text-xs bg-white shadow-xs">
                No archived revisions yet. Create your first snapshot to save the current Markdown/LaTeX texts into physical history storage.
              </div>
            ) : (
              <div className="space-y-4">
                {paper.revisions.map((rev) => (
                  <details key={rev.id} className="group border border-slate-200 rounded-xl bg-white overflow-hidden transition-all hover:border-slate-300">
                    <summary className="p-4 flex items-center justify-between gap-4 cursor-pointer select-none bg-slate-50/30 hover:bg-slate-50">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded">
                          {rev.name}
                        </span>
                        <div>
                          <span className="text-xs text-slate-400 font-mono">{rev.date}</span>
                          {rev.notes && <p className="text-xs text-slate-500 mt-0.5 font-sans italic">{rev.notes}</p>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteRevision(rev.id);
                          }}
                          className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-md transition-colors"
                          title="Delete snapshot"
                        >
                          <Trash2 size={13} />
                        </button>
                        <ChevronRight size={14} className="text-slate-400 group-open:rotate-90 transition-transform" />
                      </div>
                    </summary>

                    <div className="p-5 border-t border-slate-200 space-y-4 text-xs font-sans">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Backup folder directory</span>
                          <span className="font-mono text-[11px] bg-slate-50 p-1.5 rounded border border-slate-200 block truncate">{rev.folderPath || 'not specified'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">State Assets Archived</span>
                          <span className="text-slate-500">Includes snapshots of active Markdown and LaTeX editors.</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-slate-100 font-sans">
                        <div className="space-y-1">
                          <span className="text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wider block">Markdown Text Snapshot</span>
                          <pre className="p-3 bg-slate-50 border border-slate-200 rounded-lg max-h-48 overflow-y-auto font-mono text-[10px] leading-relaxed text-slate-600 whitespace-pre custom-scrollbar">
                            {rev.markdownText || 'empty'}
                          </pre>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wider block">LaTeX Text Snapshot</span>
                          <pre className="p-3 bg-slate-50 border border-slate-200 rounded-lg max-h-48 overflow-y-auto font-mono text-[10px] leading-relaxed text-slate-600 whitespace-pre custom-scrollbar">
                            {rev.latexText || 'empty'}
                          </pre>
                        </div>
                      </div>
                    </div>
                  </details>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SUBMISSIONS */}
        {activeTab === 'submissions' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Journal Submission History</h3>
                <p className="text-xs text-slate-400 mt-0.5">Log submissions, reviewer comments, editorial decisions, and associated web URLs.</p>
              </div>
              <button
                onClick={() => {
                  setEditingSub(null);
                  setSubJournalId('');
                  setSubDate('');
                  setSubStatus('Submitted');
                  setSubDecision('');
                  setSubDecisionDesc('');
                  setSubRevisionId('');
                  setSubUrls('');
                  setSubNotes('');
                  setIsSubModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer"
              >
                <Plus size={12} />
                Add Submission Log
              </button>
            </div>

            {paper.submissions.length === 0 ? (
              <div className="border border-dashed border-slate-200 rounded-xl p-16 text-center text-slate-400 text-xs bg-white shadow-xs">
                No submissions tracked yet. Add submission logs to track where you have sent this paper manuscript.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {paper.submissions.map((sub) => {
                  let urls: string[] = [];
                  try {
                    urls = typeof sub.usefulUrls === 'string' ? JSON.parse(sub.usefulUrls) : sub.usefulUrls || [];
                  } catch {}
                  return (
                    <div key={sub.id} className="border border-slate-200 bg-white rounded-xl p-5 shadow-xs space-y-4">
                      <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
                        <div className="space-y-1">
                          <span className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${
                            sub.status === 'Accepted' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                            sub.status === 'Rejected' ? 'bg-rose-50 text-rose-700 border-rose-100' :
                            sub.status === 'Under Review' ? 'bg-blue-50 text-blue-700 border-blue-100' : 'bg-slate-50 text-slate-600 border-slate-200'
                          }`}>
                            {sub.status}
                          </span>
                          <h4 className="font-bold text-slate-900 text-sm">{sub.journalName || 'Unknown Journal'}</h4>
                          <span className="text-[10px] font-mono text-slate-400">Submission Date: {sub.submissionDate}</span>
                        </div>

                        <div className="flex gap-1.5">
                          <button
                            onClick={() => handleOpenEditSub(sub)}
                            className="p-1.5 hover:bg-slate-100 rounded-md border border-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                            title="Edit Log"
                          >
                            <Edit size={12} />
                          </button>
                          <button
                            onClick={() => handleDeleteSub(sub.id)}
                            className="p-1.5 hover:bg-red-55 rounded-md border border-slate-200 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                            title="Delete Log"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>

                      {/* Editorial Decision */}
                      {(sub.editorialDecision || sub.decisionDescription) && (
                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1 text-xs">
                          <h5 className="font-sans font-bold text-slate-400 uppercase tracking-wider text-[10px]">Editorial Decision</h5>
                          <p className="font-semibold text-slate-800">{sub.editorialDecision || 'None specified'}</p>
                          <p className="text-slate-500 font-sans leading-relaxed mt-0.5">{sub.decisionDescription}</p>
                        </div>
                      )}

                      {/* Details of Submitted revision */}
                      {sub.submittedRevisionId && (
                        <div className="text-xs text-slate-500 flex items-center gap-1">
                          <Layers size={11} className="text-slate-400" />
                          <span>Submitted Revision: <strong>{paper.revisions.find(r => r.id === sub.submittedRevisionId)?.name || `id:${sub.submittedRevisionId}`}</strong></span>
                        </div>
                      )}

                      {/* Useful URL and notes */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs">
                        {urls.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Useful Submission links</span>
                            {urls.map((u, i) => (
                              <a
                                key={i}
                                href={u}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-blue-600 hover:text-blue-800 hover:underline truncate block max-w-xs font-mono"
                              >
                                {u}
                              </a>
                            ))}
                          </div>
                        )}

                        {sub.notes && (
                          <div className="space-y-1">
                            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Submission Notes</span>
                            <p className="text-slate-500 italic whitespace-pre-wrap font-sans">{sub.notes}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: TABLES */}
        {activeTab === 'tables' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Research Tables</h3>
                <p className="text-xs text-slate-400 mt-0.5">Manage data tables in Markdown Pipe format or CSV lists.</p>
              </div>
              <button
                onClick={() => {
                  setEditingTable(null);
                  setTableName('');
                  setTableContent('');
                  setTableNotes('');
                  setIsTableModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer"
              >
                <Plus size={12} />
                Create Table
              </button>
            </div>

            {paper.tables.length === 0 ? (
              <div className="border border-dashed border-slate-200 rounded-xl p-16 text-center text-slate-400 text-xs bg-white shadow-xs">
                No active tables registered yet. Create table scripts to compile beautiful rendered data matrices.
              </div>
            ) : (
              <div className="space-y-6">
                {paper.tables.map((tbl) => (
                  <div key={tbl.id} className="border border-slate-200 rounded-xl bg-white p-5 shadow-xs space-y-4">
                    <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3.5">
                      <div className="space-y-1">
                        <h4 className="font-bold text-slate-900 text-sm">{tbl.name}</h4>
                        {tbl.notes && <p className="text-xs text-slate-400 font-sans italic">{tbl.notes}</p>}
                      </div>
                      
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => {
                            setEditingTable(tbl);
                            setTableName(tbl.name);
                            setTableContent(tbl.content);
                            setTableNotes(tbl.notes);
                            setIsTableModalOpen(true);
                          }}
                          className="p-1.5 hover:bg-slate-100 rounded-md border border-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                        >
                          <Edit size={12} />
                        </button>
                        <button
                          onClick={() => handleDeleteTable(tbl.id)}
                          className="p-1.5 hover:bg-red-55 rounded-md border border-slate-200 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>

                    {/* Table visual display */}
                    {renderVisualTable(tbl.content)}

                    {/* Raw edit toggler */}
                    <details className="text-xs">
                      <summary className="text-[10px] font-mono font-bold text-slate-400 cursor-pointer select-none hover:text-slate-900">View Raw Source Syntax</summary>
                      <pre className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded-lg text-[10px] font-mono overflow-x-auto text-slate-600 leading-normal custom-scrollbar">
                        {tbl.content}
                      </pre>
                    </details>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: FIGURES */}
        {activeTab === 'figures' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Paper Figures & Graphics</h3>
                <p className="text-xs text-slate-400 mt-0.5">Track graphics, diagrams, and figures. Files reside locally inside `data/{paper.id}/` folder.</p>
              </div>
              <button
                onClick={() => setIsFigModalOpen(true)}
                className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer"
              >
                <Plus size={12} />
                Upload Figure
              </button>
            </div>

            {paper.figures.length === 0 ? (
              <div className="border border-dashed border-slate-200 rounded-xl p-16 text-center text-slate-400 text-xs bg-white shadow-xs">
                No active diagrams uploaded yet. Add figure cards to map physical files inside this workspace directory.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paper.figures.map((fig) => (
                  <div key={fig.id} className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between">
                    <div className="aspect-video bg-slate-50 border-b border-slate-100 relative flex items-center justify-center p-2">
                      <img 
                        src={fig.filePath} 
                        alt={fig.title} 
                        className="max-h-full max-w-full object-contain rounded select-all"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    
                    <div className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <h4 className="font-bold text-slate-900 text-sm leading-snug">{fig.title}</h4>
                        <button
                          onClick={() => handleDeleteFigure(fig.id)}
                          className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-md transition-colors cursor-pointer shrink-0"
                          title="Delete Figure"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      
                      {fig.caption && <p className="text-xs text-slate-500 leading-normal font-sans">{fig.caption}</p>}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] font-mono text-slate-400">
                        <span>{fig.filename}</span>
                        <a href={fig.filePath} target="_blank" referrerPolicy="no-referrer" className="underline hover:text-blue-600 inline-flex items-center gap-0.5">
                          Open <ExternalLink size={10} />
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 7: AUTHORS */}
        {activeTab === 'authors' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Paper Co-Authors Matrix</h3>
                <p className="text-xs text-slate-400 mt-0.5">Add and order paper authors from your global reusable authors roster.</p>
              </div>
              <button
                onClick={() => setIsAuthorModalOpen(true)}
                className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer"
              >
                <Plus size={12} />
                Associate Author
              </button>
            </div>

            {paper.authors.length === 0 ? (
              <div className="border border-dashed border-slate-200 rounded-xl p-16 text-center text-slate-400 text-xs bg-white shadow-xs">
                No authors associated with this paper yet. Link author cards to configure publication credits.
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs font-sans">
                    <thead>
                      <tr className="bg-slate-50 font-sans font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                        <th className="px-5 py-3">Order</th>
                        <th className="px-5 py-3">Full Name</th>
                        <th className="px-5 py-3">Institution</th>
                        <th className="px-5 py-3">Email Address</th>
                        <th className="px-5 py-3 text-right">Dissociate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {paper.authors.map((author, idx) => (
                        <tr key={author.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-5 py-3.5 font-mono text-slate-500 font-semibold">#{author.displayOrder || idx + 1}</td>
                          <td className="px-5 py-3.5 font-bold text-slate-900">{author.name}</td>
                          <td className="px-5 py-3.5 text-slate-600">{author.institution || <span className="text-slate-300 font-mono text-xs">—</span>}</td>
                          <td className="px-5 py-3.5 text-slate-500 font-mono text-xs">{author.email || <span className="text-slate-300">—</span>}</td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <button
                              onClick={() => author.id && handleRemoveAuthor(author.id)}
                              className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-md transition-colors cursor-pointer"
                              title="Dissociate Author"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 8: REFERENCES */}
        {activeTab === 'references' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Paper Reference citations</h3>
                <p className="text-xs text-slate-400 mt-0.5">Link reusable bibliographic citations and copy their citation keys directly for Markdown or LaTeX insertion.</p>
              </div>
              <button
                onClick={() => setIsReferenceModalOpen(true)}
                className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer"
              >
                <Plus size={12} />
                Link Citation reference
              </button>
            </div>

            {paper.references.length === 0 ? (
              <div className="border border-dashed border-slate-200 rounded-xl p-16 text-center text-slate-400 text-xs bg-white shadow-xs">
                No citation references linked with this paper yet. Link citation keys to organize paper bibliographies.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paper.references.map((ref) => (
                  <div key={ref.id} className="border border-slate-200 bg-white p-4 rounded-xl flex items-start justify-between gap-4 hover:border-slate-300 hover:shadow-xs transition-all">
                    <div className="space-y-2 min-w-0">
                      <span className="inline-block px-2.5 py-1 bg-blue-50 border border-blue-100 rounded-md font-mono text-[10px] font-bold text-blue-700 select-all" title="Click to select Citation Key">
                        @{ref.citationKey}
                      </span>
                      <h4 className="font-bold text-slate-900 text-xs truncate leading-snug">{ref.title}</h4>
                      <p className="text-[10px] text-slate-400 font-sans truncate">{ref.authors}</p>
                    </div>

                    <button
                      onClick={() => ref.id && handleRemoveReference(ref.id)}
                      className="p-1 hover:bg-red-55 text-slate-400 hover:text-red-600 rounded-md transition-colors cursor-pointer shrink-0"
                      title="Remove Reference linkage"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ======================================= */}
      {/* DIALOGS AND MODALS */}
      {/* ======================================= */}

      {/* Modal 1: Associate Author */}
      <AnimatePresence>
        {isAuthorModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsAuthorModalOpen(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white w-full max-w-sm rounded-xl border border-slate-200 shadow-xl overflow-hidden z-10 p-5 space-y-4">
              <h3 className="font-bold text-slate-900 text-base">Associate Roster Author</h3>
              <form onSubmit={handleAddAuthor} className="space-y-4 font-sans text-xs">
                <div className="space-y-1.5">
                  <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Select Author *</label>
                  <select
                    required
                    value={selectedAuthorId}
                    onChange={(e) => setSelectedAuthorId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50"
                  >
                    <option value="">-- Choose Author --</option>
                    {availableAuthors.map(a => (
                      <option key={a.id} value={a.id}>{a.name} ({a.institution || 'No affiliation'})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Authorship Order *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={authorOrder}
                    onChange={(e) => setAuthorOrder(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => setIsAuthorModalOpen(false)} className="px-3.5 py-2 hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer font-semibold text-slate-700">Cancel</button>
                  <button type="submit" disabled={!selectedAuthorId} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-lg transition-colors cursor-pointer font-semibold">Link Author</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal 2: Associate Reference */}
      <AnimatePresence>
        {isReferenceModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsReferenceModalOpen(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white w-full max-w-sm rounded-xl border border-slate-200 shadow-xl overflow-hidden z-10 p-5 space-y-4">
              <h3 className="font-bold text-slate-900 text-base">Link Citation key</h3>
              <form onSubmit={handleAddReference} className="space-y-4 font-sans text-xs">
                <div className="space-y-1.5">
                  <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Select Reference *</label>
                  <select
                    required
                    value={selectedRefId}
                    onChange={(e) => setSelectedRefId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50"
                  >
                    <option value="">-- Choose Citation Reference --</option>
                    {availableRefs.map(r => (
                      <option key={r.id} value={r.id}>@{r.citationKey} - {r.title}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => setIsReferenceModalOpen(false)} className="px-3.5 py-2 hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer font-semibold text-slate-700">Cancel</button>
                  <button type="submit" disabled={!selectedRefId} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-lg transition-colors cursor-pointer font-semibold">Link Citation</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal 3: Add Revision Snapshot */}
      <AnimatePresence>
        {isRevModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsRevModalOpen(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-xl overflow-hidden z-10 p-5 space-y-4">
              <h3 className="font-bold text-slate-900 text-base">Snapshot Revision</h3>
              <form onSubmit={handleAddRevision} className="space-y-4 font-sans text-xs text-left">
                <div className="space-y-1.5">
                  <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Revision name or number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. v1.0, peer-review-draft"
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Archived Folder directory path</label>
                  <input
                    type="text"
                    placeholder={`e.g. ${paper.projectFolderPath}/revisions/v1`}
                    value={revFolder}
                    onChange={(e) => setRevFolder(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-mono text-xs bg-slate-50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Revision notes / logs</label>
                  <textarea
                    placeholder="Describe edits done in this revision..."
                    value={revNotes}
                    onChange={(e) => setRevNotes(e.target.value)}
                    rows={3}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => setIsRevModalOpen(false)} className="px-3.5 py-2 hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer font-semibold text-slate-700">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors cursor-pointer font-semibold">Archive Snapshot</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal 4: Add / Edit Submission */}
      <AnimatePresence>
        {isSubModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsSubModalOpen(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-xl overflow-hidden z-10 p-6 space-y-4 my-8">
              <h3 className="font-bold text-slate-900 text-base">
                {editingSub ? 'Edit Submission Logs' : 'Add Submission Log'}
              </h3>
              <form onSubmit={handleAddOrEditSubmission} className="space-y-4 font-sans text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Target Journal *</label>
                    <select
                      required
                      value={subJournalId}
                      onChange={(e) => setSubJournalId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50"
                    >
                      <option value="">-- Target Journal --</option>
                      {globalJournals.map(j => (
                        <option key={j.id} value={j.id}>{j.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Submission Date</label>
                    <input
                      type="date"
                      value={subDate}
                      onChange={(e) => setSubDate(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Submission Status</label>
                    <select
                      value={subStatus}
                      onChange={(e) => setSubStatus(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Submitted">Submitted</option>
                      <option value="Under Review">Under Review</option>
                      <option value="Revision Requested">Revision Requested</option>
                      <option value="Accepted">Accepted</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Submitted Revision Snapshot</label>
                    <select
                      value={subRevisionId}
                      onChange={(e) => setSubRevisionId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50"
                    >
                      <option value="">-- Choose Revision snapshot --</option>
                      {paper.revisions.map(r => (
                        <option key={r.id} value={r.id}>{r.name} ({r.date})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Editorial Decision (e.g. Major Revision)</label>
                  <input
                    type="text"
                    placeholder="e.g. Accepted with minor revisions"
                    value={subDecision}
                    onChange={(e) => setSubDecision(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Decision description Details</label>
                  <textarea
                    placeholder="Paste editorial reviewer comments, remarks, instructions..."
                    value={subDecisionDesc}
                    onChange={(e) => setSubDecisionDesc(e.target.value)}
                    rows={3}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-500 font-sans font-bold uppercase tracking-wide flex items-center justify-between">
                    <span>Useful URLs</span>
                    <span className="text-[9px] text-slate-400 font-normal normal-case font-sans">One URL per line</span>
                  </label>
                  <textarea
                    placeholder="https://submission-portal-ref-url.com"
                    value={subUrls}
                    onChange={(e) => setSubUrls(e.target.value)}
                    rows={2}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-xs font-mono bg-slate-50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Submission Notes</label>
                  <textarea
                    placeholder="Add tracking reference, internal journal correspondence passwords..."
                    value={subNotes}
                    onChange={(e) => setSubNotes(e.target.value)}
                    rows={2}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => setIsSubModalOpen(false)} className="px-3.5 py-2 hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer font-semibold text-slate-700">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors cursor-pointer font-semibold">Save Submission</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal 5: Add / Edit Table */}
      <AnimatePresence>
        {isTableModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsTableModalOpen(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-xl overflow-hidden z-10 p-5 space-y-4">
              <h3 className="font-bold text-slate-900 text-base">
                {editingTable ? 'Edit Table Data' : 'Create New Table Data'}
              </h3>
              <form onSubmit={handleAddOrEditTable} className="space-y-4 font-sans text-xs text-left">
                <div className="space-y-1.5">
                  <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Table Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Table 1. Performance metrics comparing spin states"
                    value={tableName}
                    onChange={(e) => setTableName(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-500 font-sans font-bold uppercase tracking-wide flex items-center justify-between">
                    <span>Table Content Syntax *</span>
                    <span className="text-[9px] text-slate-400 font-normal normal-case font-sans">Supports standard CSV (commas) or Markdown pipe tables</span>
                  </label>
                  <textarea
                    required
                    placeholder={`Method, Accuracy, Precision\nBaseline, 84.5%, 82.1%\nOurs, 94.2%, 93.8%`}
                    value={tableContent}
                    onChange={(e) => setTableContent(e.target.value)}
                    rows={6}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-xs font-mono bg-slate-50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Table Notes</label>
                  <textarea
                    placeholder="Add descriptive footnote or source credit..."
                    value={tableNotes}
                    onChange={(e) => setTableNotes(e.target.value)}
                    rows={2}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => setIsTableModalOpen(false)} className="px-4 py-2 hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer font-semibold text-slate-700">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors cursor-pointer font-semibold">Save Table</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal 6: Upload Figure */}
      <AnimatePresence>
        {isFigModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsFigModalOpen(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-xl overflow-hidden z-10 p-5 space-y-4">
              <h3 className="font-bold text-slate-900 text-base">Upload figure graphic</h3>
              <form onSubmit={handleUploadFigure} className="space-y-4 font-sans text-xs text-left">
                <div className="space-y-1.5">
                  <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Figure Title / Label *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Figure 1. Block diagram of simulation workflow"
                    value={figTitle}
                    onChange={(e) => setFigTitle(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 font-semibold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Choose Graphic File *</label>
                  <input
                    type="file"
                    required
                    accept="image/*"
                    onChange={(e) => setFigFile(e.target.files ? e.target.files[0] : null)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 cursor-pointer"
                  />
                  <p className="text-[9px] text-slate-400">File will be physically stored inside <strong className="font-mono bg-slate-100 px-1 rounded text-slate-600">data/{paper.id}/</strong></p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-500 font-sans font-bold uppercase tracking-wide">Descriptive Caption</label>
                  <textarea
                    placeholder="Add details, diagram labels, error margin explanations..."
                    value={figCaption}
                    onChange={(e) => setFigCaption(e.target.value)}
                    rows={3}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => setIsFigModalOpen(false)} className="px-4 py-2 hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer font-semibold text-slate-700">Cancel</button>
                  <button type="submit" disabled={uploadingFig || !figFile || !figTitle} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-lg transition-colors cursor-pointer font-semibold">
                    {uploadingFig ? 'Uploading image...' : 'Save Figure'}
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
