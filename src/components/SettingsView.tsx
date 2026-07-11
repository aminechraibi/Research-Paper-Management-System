/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { AppSettings } from '../types';
import { Settings, Save, Terminal, Copy, Check, ShieldAlert, Cpu, Code2, Play } from 'lucide-react';
import { motion } from 'motion/react';

export default function SettingsView() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [defaultProjectDir, setDefaultProjectDir] = useState('');
  const [apiEnabled, setApiEnabled] = useState(true);
  const [apiToken, setApiToken] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Copy feedbacks
  const [copiedCurl, setCopiedCurl] = useState<string | null>(null);

  const loadSettings = async () => {
    try {
      const data = await api.getSettings();
      setSettings(data);
      setDefaultProjectDir(data.defaultProjectDir);
      setApiEnabled(data.apiEnabled);
      setApiToken(data.apiToken);
    } catch (err) {
      console.error('Failed to load settings:', err);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);
    try {
      const data = await api.saveSettings({
        defaultProjectDir,
        apiEnabled,
        apiToken
      });
      setSettings(data.settings);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save settings:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCurl(label);
    setTimeout(() => setCopiedCurl(null), 2000);
  };

  const curlList = settings ? [
    {
      title: 'List All Papers',
      method: 'GET',
      path: '/api/papers',
      curl: `curl -H "Authorization: Bearer ${apiToken}" \\
  http://localhost:3000/api/papers`
    },
    {
      title: 'Get Specific Paper',
      method: 'GET',
      path: '/api/papers/{paper_id}',
      curl: `curl -H "Authorization: Bearer ${apiToken}" \\
  http://localhost:3000/api/papers/quantum-physics-simulation`
    },
    {
      title: 'Create Paper',
      method: 'POST',
      path: '/api/papers',
      curl: `curl -X POST -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${apiToken}" \\
  -d '{
    "id": "quantum-physics-simulation",
    "title": "Quantum Physics Simulations",
    "abstract": "Analysis of quantum spin states using advanced modeling techniques...",
    "keywords": "quantum, simulation, physics",
    "projectFolderPath": "${defaultProjectDir}/quantum-sim"
  }' \\
  http://localhost:3000/api/papers`
    },
    {
      title: 'List All Authors',
      method: 'GET',
      path: '/api/authors',
      curl: `curl -H "Authorization: Bearer ${apiToken}" \\
  http://localhost:3000/api/authors`
    },
    {
      title: 'Get Specific Author',
      method: 'GET',
      path: '/api/authors/{id}',
      curl: `curl -H "Authorization: Bearer ${apiToken}" \\
  http://localhost:3000/api/authors/1`
    },
    {
      title: 'Create Author',
      method: 'POST',
      path: '/api/authors',
      curl: `curl -X POST -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${apiToken}" \\
  -d '{
    "name": "Dr. Sarah Jenkins",
    "email": "s.jenkins@university.edu",
    "institution": "Institute of Quantum Computing",
    "notes": "Co-PI on the quantum simulation project."
  }' \\
  http://localhost:3000/api/authors`
    },
    {
      title: 'List All Journals',
      method: 'GET',
      path: '/api/journals',
      curl: `curl -H "Authorization: Bearer ${apiToken}" \\
  http://localhost:3000/api/journals`
    },
    {
      title: 'Get Specific Journal',
      method: 'GET',
      path: '/api/journals/{id}',
      curl: `curl -H "Authorization: Bearer ${apiToken}" \\
  http://localhost:3000/api/journals/1`
    },
    {
      title: 'Create Journal Profile',
      method: 'POST',
      path: '/api/journals',
      curl: `curl -X POST -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${apiToken}" \\
  -d '{
    "name": "Nature Machine Intelligence",
    "generalInfo": "High impact journal focusing on machine learning and machine intelligence systems.",
    "authorGuidelines": "Font size 11pt, single-column, max 3000 words. APA style citations.",
    "requiredElements": "Title Page, Abstract, Introduction, Results, Discussion, Methods",
    "submissionRequirements": "Double-blind review. LaTeX zip package or single PDF file."
  }' \\
  http://localhost:3000/api/journals`
    },
    {
      title: 'List All Revisions',
      method: 'GET',
      path: '/api/revisions',
      curl: `curl -H "Authorization: Bearer ${apiToken}" \\
  http://localhost:3000/api/revisions`
    },
    {
      title: 'List Paper Revisions',
      method: 'GET',
      path: '/api/revisions?paperId={id}',
      curl: `curl -H "Authorization: Bearer ${apiToken}" \\
  http://localhost:3000/api/revisions?paperId=quantum-physics-simulation`
    },
    {
      title: 'Get Specific Revision',
      method: 'GET',
      path: '/api/revisions/{id}',
      curl: `curl -H "Authorization: Bearer ${apiToken}" \\
  http://localhost:3000/api/revisions/1`
    },
    {
      title: 'Create Paper Revision',
      method: 'POST',
      path: '/api/revisions',
      curl: `curl -X POST -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${apiToken}" \\
  -d '{
    "paperId": "quantum-physics-simulation",
    "name": "v1.2 Draft Review",
    "notes": "Added detailed discussion section on spin states."
  }' \\
  http://localhost:3000/api/revisions`
    },
    {
      title: 'Update Revision details',
      method: 'PUT',
      path: '/api/revisions/{id}',
      curl: `curl -X PUT -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${apiToken}" \\
  -d '{
    "name": "v1.2 Approved Draft",
    "notes": "Final feedback integrated from Sarah."
  }' \\
  http://localhost:3000/api/revisions/1`
    },
    {
      title: 'List All Submissions',
      method: 'GET',
      path: '/api/submissions',
      curl: `curl -H "Authorization: Bearer ${apiToken}" \\
  http://localhost:3000/api/submissions`
    },
    {
      title: 'Get Specific Submission',
      method: 'GET',
      path: '/api/submissions/{id}',
      curl: `curl -H "Authorization: Bearer ${apiToken}" \\
  http://localhost:3000/api/submissions/1`
    }
  ] : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Application Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Configure project storage variables, default folder layouts, and external integration tokens.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Settings Form */}
        <form onSubmit={handleSave} className="lg:col-span-1 bg-white border border-slate-200 rounded-xl p-5 space-y-5 shadow-xs">
          <h3 className="font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Settings size={18} className="text-slate-500" />
            Config Options
          </h3>

          <div className="space-y-1.5">
            <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Default Project Folder Path</label>
            <input
              type="text"
              placeholder="e.g. ~/research/papers"
              value={defaultProjectDir}
              onChange={(e) => setDefaultProjectDir(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50/50 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all font-semibold text-slate-900"
            />
            <p className="text-[10px] text-slate-400 leading-normal">System defaults to this path when configuring new research papers.</p>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <label className="text-xs font-sans font-bold text-slate-700 uppercase tracking-wider block">Enable Local Agent API</label>
                <span className="text-[10px] text-slate-400 block mt-0.5">Allows external AI agents to access records.</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={apiEnabled}
                  onChange={(e) => setApiEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {apiEnabled && (
              <div className="space-y-1.5 pt-1.5">
                <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Local Agent API Access Token</label>
                <input
                  type="text"
                  placeholder="Set secret token key"
                  value={apiToken}
                  onChange={(e) => setApiToken(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50/50 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all font-mono text-xs text-slate-900"
                />
                <p className="text-[10px] text-slate-400 leading-normal">Secure your SQLite database by requiring a Bearer auth token for AI agent requests.</p>
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4 flex flex-col gap-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer shadow-xs"
            >
              <Save size={16} />
              {saving ? 'Saving changes...' : 'Save Configuration'}
            </button>
            {saveSuccess && (
              <p className="text-center text-xs font-mono text-emerald-600 font-semibold animate-pulse mt-1">✓ Settings saved successfully</p>
            )}
          </div>
        </form>

        {/* Local API Configuration Documentation */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Cpu size={18} className="text-slate-500" />
              Local REST API for AI Agents
            </h3>
            
            <p className="text-xs text-slate-600 leading-relaxed">
              When working on scientific paper revisions, you can integrate your command-line terminal agents or custom coding scripts with this local app. Your local AI agent can read abstract data, draft text revisions in LaTeX, or retrieve bibliographic keys directly from this SQLite environment.
            </p>

            <div className="bg-amber-50/65 border border-amber-100 rounded-lg p-3.5 flex items-start gap-2.5">
              <ShieldAlert className="text-amber-600 shrink-0 mt-0.5" size={16} />
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-amber-900 font-sans">API Connectivity</h4>
                <p className="text-[11px] text-amber-700 leading-normal font-sans">
                  The API is served directly at <strong className="font-mono">http://localhost:3000/api/*</strong>. External scripts running inside your local terminal can connect seamlessly.
                </p>
              </div>
            </div>

            {/* Interactive Blueprints / Code Snippets */}
            {apiEnabled ? (
              <div className="space-y-4">
                <h4 className="text-xs font-sans font-bold text-slate-950 uppercase tracking-wider">Active cURL Snippets</h4>
                <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1 custom-scrollbar">
                  {curlList.map((endpoint, idx) => (
                    <div key={idx} className="border border-slate-150 rounded-lg overflow-hidden">
                      <div className="bg-slate-50 px-3.5 py-2 border-b border-slate-150 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold shrink-0 ${
                            endpoint.method === 'GET' ? 'bg-blue-50 border border-blue-100 text-blue-700' :
                            endpoint.method === 'POST' ? 'bg-emerald-50 border border-emerald-100 text-emerald-700' : 'bg-amber-50 border border-amber-100 text-amber-700'
                          }`}>
                            {endpoint.method}
                          </span>
                          <span className="text-xs font-bold text-slate-700 truncate">{endpoint.title}</span>
                        </div>
                        <button
                          onClick={() => handleCopyText(endpoint.curl, endpoint.title)}
                          className="text-slate-400 hover:text-slate-900 p-1 hover:bg-slate-100 rounded-md transition-colors cursor-pointer shrink-0"
                          title="Copy cURL Command"
                        >
                          {copiedCurl === endpoint.title ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                        </button>
                      </div>
                      <pre className="p-3 bg-slate-950 text-slate-300 font-mono text-[10px] overflow-x-auto leading-normal whitespace-pre custom-scrollbar">
                        {endpoint.curl}
                      </pre>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-10 text-center border border-dashed border-slate-200 rounded-lg text-slate-400 text-xs">
                Local AI Agent API is currently disabled. Toggle the API Enable switch to view and run API instructions.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
