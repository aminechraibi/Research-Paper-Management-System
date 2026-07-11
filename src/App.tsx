/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import PapersList from './components/PapersList';
import PaperDetail from './components/PaperDetail';
import AuthorsList from './components/AuthorsList';
import ReferencesList from './components/ReferencesList';
import JournalsList from './components/JournalsList';
import SnippetsList from './components/SnippetsList';
import SettingsView from './components/SettingsView';
import { 
  BookOpen, 
  Users, 
  Quote, 
  Send, 
  FileText, 
  Settings as SettingsIcon, 
  FileCode2, 
  Sparkles,
  Search,
  Grid,
  Library
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type ViewType = 'papers' | 'authors' | 'references' | 'journals' | 'snippets' | 'settings';

export default function App() {
  const [currentView, setCurrentView] = useState<ViewType>('papers');
  const [selectedPaperId, setSelectedPaperId] = useState<string | null>(null);

  // Sidebar navigation options
  const navItems = [
    { id: 'papers', label: 'All Papers', icon: Library },
    { id: 'authors', label: 'All Authors', icon: Users },
    { id: 'references', label: 'All References', icon: Quote },
    { id: 'journals', label: 'All Journals', icon: Send },
    { id: 'snippets', label: 'Reusable Snippets', icon: FileText },
    { id: 'settings', label: 'Settings & API', icon: SettingsIcon }
  ];

  const handleSelectPaper = (id: string) => {
    setSelectedPaperId(id);
  };

  const handleBackToCatalog = () => {
    setSelectedPaperId(null);
    setCurrentView('papers');
  };

  const handleNavClick = (viewId: ViewType) => {
    setSelectedPaperId(null);
    setCurrentView(viewId);
  };

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden font-sans text-slate-900 selection:bg-blue-600 selection:text-white">
      
      {/* SIDEBAR NAVIGATION */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between shrink-0 h-full text-slate-400">
        <div className="flex flex-col">
          {/* Brand Header */}
          <div className="p-6 flex items-center gap-3 border-b border-slate-800 text-white font-bold tracking-tight">
            <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center shrink-0">
              <div className="w-4 h-4 border-2 border-white"></div>
            </div>
            <div>
              <h2 className="font-bold text-sm tracking-tight text-white uppercase font-sans">ScholarBase</h2>
              <span className="text-[10px] text-slate-500 font-mono block leading-none mt-0.5">v1.2.0 • Local</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isSelected = selectedPaperId === null && currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id as ViewType)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-sans font-medium tracking-wide transition-all cursor-pointer ${
                    isSelected 
                      ? 'bg-blue-600 text-white font-semibold shadow-sm' 
                      : 'hover:bg-slate-800 hover:text-white text-slate-400'
                  }`}
                >
                  <Icon size={14} className={isSelected ? 'text-white' : 'text-slate-500'} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-5 border-t border-slate-800 bg-slate-950 text-center flex flex-col items-center justify-center gap-2">
          <div className="flex items-center justify-between w-full text-[10px] font-mono text-slate-500">
            <span>API: Active</span>
            <span className="text-emerald-500 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse inline-block" />
              <span>Local</span>
            </span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT WORKSPACE AREA */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-slate-100">
        
        {/* Top Minimalist Rail / Breadcrumbs */}
        <header className="px-8 h-16 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white shadow-sm text-slate-800">
          <div className="flex items-center gap-2 text-xs font-sans text-slate-400">
            <span>Scholar Workspace</span>
            <span>/</span>
            <span className="text-slate-800 capitalize font-semibold">
              {selectedPaperId ? `Paper Workspace (${selectedPaperId})` : navItems.find(n => n.id === currentView)?.label}
            </span>
          </div>
          
          <div className="text-[10px] font-mono text-slate-400 flex items-center gap-3">
            <span>Session: <strong className="text-slate-600">Local</strong></span>
            <span>•</span>
            <span>Environment: <strong className="text-slate-600">Cloud Run</strong></span>
          </div>
        </header>

        {/* Scrollable Workspace Panels */}
        <div className="flex-1 overflow-y-auto px-8 py-6 custom-scrollbar">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedPaperId ? `detail-${selectedPaperId}` : `view-${currentView}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="h-full"
            >
              {selectedPaperId ? (
                <PaperDetail 
                  paperId={selectedPaperId} 
                  onBack={handleBackToCatalog} 
                />
              ) : (
                (() => {
                  switch (currentView) {
                    case 'papers':
                      return <PapersList onSelectPaper={handleSelectPaper} />;
                    case 'authors':
                      return <AuthorsList />;
                    case 'references':
                      return <ReferencesList />;
                    case 'journals':
                      return <JournalsList />;
                    case 'snippets':
                      return <SnippetsList />;
                    case 'settings':
                      return <SettingsView />;
                    default:
                      return <PapersList onSelectPaper={handleSelectPaper} />;
                  }
                })()
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

    </div>
  );
}
