/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Author } from '../types';
import { Search, Plus, Edit, Trash2, X, Check, Mail, Landmark, FileText, UserPlus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function AuthorsList() {
  const [authors, setAuthors] = useState<Author[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Dialog / Edit state
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAuthor, setEditingAuthor] = useState<Author | null>(null);
  
  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [institution, setInstitution] = useState('');
  const [notes, setNotes] = useState('');

  const loadAuthors = async () => {
    setLoading(true);
    try {
      const data = await api.getAuthors();
      setAuthors(data);
    } catch (err) {
      console.error('Failed to load authors:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAuthors();
  }, []);

  const openAddDialog = () => {
    setEditingAuthor(null);
    setName('');
    setEmail('');
    setInstitution('');
    setNotes('');
    setIsDialogOpen(true);
  };

  const openEditDialog = (author: Author) => {
    setEditingAuthor(author);
    setName(author.name);
    setEmail(author.email);
    setInstitution(author.institution);
    setNotes(author.notes);
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const payload: Author = { name, email, institution, notes };
    try {
      if (editingAuthor && editingAuthor.id) {
        await api.updateAuthor(editingAuthor.id, payload);
      } else {
        await api.createAuthor(payload);
      }
      setIsDialogOpen(false);
      loadAuthors();
    } catch (err) {
      console.error('Failed to save author:', err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this author? This will remove them from all papers.')) return;
    try {
      await api.deleteAuthor(id);
      loadAuthors();
    } catch (err) {
      console.error('Failed to delete author:', err);
    }
  };

  const filteredAuthors = authors.filter(a => 
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.email.toLowerCase().includes(search.toLowerCase()) ||
    a.institution.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reusable Authors</h1>
          <p className="text-sm text-slate-500 mt-1">Manage institutional and collaborative author profiles that you can reuse across multiple papers.</p>
        </div>
        <button
          onClick={openAddDialog}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <UserPlus size={16} />
          Add Author
        </button>
      </div>

      {/* Search & Statistics */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search authors by name, email, institution..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
          />
        </div>
        <div className="text-xs font-mono text-slate-500 flex items-center gap-2">
          <span>Total: <strong>{authors.length}</strong> authors</span>
          {search && (
            <>
              <span>•</span>
              <span>Filtered: <strong>{filteredAuthors.length}</strong></span>
            </>
          )}
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            <span className="inline-block animate-pulse">Loading authors dataset...</span>
          </div>
        ) : filteredAuthors.length === 0 ? (
          <div className="p-16 text-center text-slate-500">
            <Landmark size={40} className="mx-auto text-slate-300 mb-3" />
            <p className="text-sm font-bold text-slate-700">No authors found</p>
            <p className="text-xs text-slate-400 mt-1">{search ? 'Try adjusting your search filters' : 'Get started by creating your first author'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-xs font-sans font-bold text-slate-500 border-b border-slate-200 uppercase tracking-wider">
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Institution</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Notes</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAuthors.map((author) => (
                  <tr key={author.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4.5 font-bold text-slate-900">{author.name}</td>
                    <td className="px-6 py-4.5 text-slate-600">
                      {author.institution ? (
                        <span className="inline-flex items-center gap-1.5 bg-slate-50 text-slate-700 px-2.5 py-1 rounded-full text-xs font-semibold border border-slate-200">
                          <Landmark size={12} className="text-slate-400" />
                          {author.institution}
                        </span>
                      ) : (
                        <span className="text-slate-300 font-mono text-xs">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4.5 text-slate-600 font-mono text-xs">
                      {author.email ? (
                        <a href={`mailto:${author.email}`} className="hover:underline flex items-center gap-1.5 text-blue-600">
                          <Mail size={12} className="text-slate-400" />
                          {author.email}
                        </a>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4.5 text-slate-500 max-w-xs truncate" title={author.notes}>
                      {author.notes || <span className="text-slate-300 font-mono text-xs">—</span>}
                    </td>
                    <td className="px-6 py-4.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => openEditDialog(author)}
                          className="p-1.5 hover:bg-slate-100 rounded-md text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                          title="Edit Profile"
                        >
                          <Edit size={15} />
                        </button>
                        <button
                          onClick={() => author.id && handleDelete(author.id)}
                          className="p-1.5 hover:bg-red-50 rounded-md text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                          title="Delete Author"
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

      {/* Add / Edit Dialog */}
      <AnimatePresence>
        {isDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDialogOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            {/* Content Container */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-xl overflow-hidden z-10"
            >
              <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-150">
                <h3 className="font-bold text-slate-900 text-base">
                  {editingAuthor ? 'Edit Author Profile' : 'Add New Reusable Author'}
                </h3>
                <button
                  onClick={() => setIsDialogOpen(false)}
                  className="p-1 hover:bg-slate-100 rounded-md text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Ada Lovelace"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Institution / Affiliation</label>
                  <input
                    type="text"
                    placeholder="e.g. University of Oxford"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Email Address</label>
                  <input
                    type="email"
                    placeholder="e.g. ada@oxford.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">Profile Notes / Orchid ID</label>
                  <textarea
                    placeholder="Add research interests, ORCID iD, or contact information..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all resize-none"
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
                    Save Profile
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
