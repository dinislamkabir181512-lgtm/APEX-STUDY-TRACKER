import React, { useState, useEffect } from 'react';
import { 
  Library as LibraryIcon, 
  Plus, 
  Search, 
  Trash2, 
  Edit3, 
  BookOpen, 
  Tag, 
  Clock,
  ChevronRight,
  Save,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  deleteDoc, 
  doc, 
  updateDoc 
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { format } from 'date-fns';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export default function Library() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [search, setSearch] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [newNote, setNewNote] = useState({ title: '', content: '', tags: '' });

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'users', auth.currentUser.uid, 'notes'),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Note[];
      setNotes(notesData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${auth.currentUser?.uid}/notes`);
    });

    return () => unsubscribe();
  }, []);

  const handleAddNote = async () => {
    if (!auth.currentUser || !newNote.title.trim()) return;

    const noteData = {
      title: newNote.title,
      content: newNote.content,
      tags: newNote.tags.split(',').map(t => t.trim()).filter(t => t),
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    await addDoc(collection(db, 'users', auth.currentUser.uid, 'notes'), noteData);
    setNewNote({ title: '', content: '', tags: '' });
    setIsAdding(false);
  };

  const handleUpdateNote = async () => {
    if (!auth.currentUser || !editingNote || !editingNote.title.trim()) return;

    await updateDoc(doc(db, 'users', auth.currentUser.uid, 'notes', editingNote.id), {
      ...editingNote,
      updatedAt: Date.now()
    });
    setEditingNote(null);
  };

  const handleDeleteNote = async (id: string) => {
    if (!auth.currentUser) return;
    await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'notes', id));
  };

  const filteredNotes = notes.filter(n => 
    n.title.toLowerCase().includes(search.toLowerCase()) || 
    n.content.toLowerCase().includes(search.toLowerCase()) ||
    n.tags.some(t => t.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-black text-white tracking-tight uppercase italic flex items-center gap-4">
            <LibraryIcon className="text-rose-500 w-8 h-8" />
            Library of Alexandria
          </h2>
          <p className="text-slate-500 font-medium mt-1">Your eternal repository of knowledge</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="px-6 py-4 bg-rose-500 text-white rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-3 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-rose-500/20"
        >
          <Plus size={18} />
          New Knowledge Nugget
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
        <input 
          type="text" 
          placeholder="Search your knowledge base..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white/5 border border-white/5 rounded-3xl pl-16 pr-6 py-5 text-white placeholder:text-slate-600 focus:outline-none focus:border-rose-500/50 transition-all font-medium"
        />
      </div>

      {/* Notes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredNotes.map((note, index) => (
            <motion.div
              key={note.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: index * 0.05 }}
              className="group relative bg-[#0F0F0F] border border-white/5 p-8 rounded-[40px] hover:border-rose-500/30 transition-all duration-500 flex flex-col h-[320px] overflow-hidden"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-rose-500/10 rounded-2xl flex items-center justify-center text-rose-500 group-hover:scale-110 transition-transform">
                  <BookOpen size={24} />
                </div>
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => setEditingNote(note)}
                    className="p-2 hover:bg-white/5 rounded-xl text-slate-400 hover:text-white transition-all"
                  >
                    <Edit3 size={18} />
                  </button>
                  <button 
                    onClick={() => handleDeleteNote(note.id)}
                    className="p-2 hover:bg-white/5 rounded-xl text-slate-400 hover:text-rose-500 transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <h3 className="text-xl font-black text-white tracking-tight leading-tight mb-3 line-clamp-2 italic uppercase">
                {note.title}
              </h3>
              
              <p className="text-slate-500 text-sm font-medium leading-relaxed line-clamp-4 flex-1">
                {note.content}
              </p>

              <div className="mt-6 pt-6 border-t border-white/5 flex items-center justify-between">
                <div className="flex flex-wrap gap-2">
                  {note.tags.slice(0, 2).map(tag => (
                    <span key={tag} className="px-2 py-1 bg-white/5 rounded-lg text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      #{tag}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2 text-[10px] font-black text-slate-600 uppercase tracking-widest">
                  <Clock size={12} />
                  {format(note.updatedAt, 'MMM d')}
                </div>
              </div>

              {/* Decorative Background Element */}
              <div className="absolute -bottom-6 -right-6 text-8xl font-black text-white/[0.02] select-none pointer-events-none italic tracking-tighter group-hover:text-white/[0.04] transition-colors uppercase">
                {note.title.split(' ')[0]}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {(isAdding || editingNote) && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setIsAdding(false); setEditingNote(null); }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-[#0F0F0F] border border-white/10 rounded-[48px] p-10 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-rose-500 rounded-2xl flex items-center justify-center shadow-lg shadow-rose-500/20">
                    <Edit3 className="text-white w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-white tracking-tight uppercase italic">
                      {editingNote ? 'Refine Knowledge' : 'New Knowledge Nugget'}
                    </h2>
                    <p className="text-xs text-slate-500 font-medium tracking-wide">Capture your insights for eternity</p>
                  </div>
                </div>
                <button 
                  onClick={() => { setIsAdding(false); setEditingNote(null); }}
                  className="p-3 hover:bg-white/5 rounded-2xl text-slate-500 hover:text-white transition-all"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-2">Nugget Title</label>
                  <input 
                    type="text" 
                    placeholder="e.g., The Pareto Principle in Study"
                    value={editingNote ? editingNote.title : newNote.title}
                    onChange={(e) => editingNote 
                      ? setEditingNote({...editingNote, title: e.target.value})
                      : setNewNote({...newNote, title: e.target.value})
                    }
                    className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-white placeholder:text-slate-700 focus:outline-none focus:border-rose-500/50 transition-all font-bold italic"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-2">Insights & Content</label>
                  <textarea 
                    placeholder="Describe your discovery..."
                    rows={6}
                    value={editingNote ? editingNote.content : newNote.content}
                    onChange={(e) => editingNote 
                      ? setEditingNote({...editingNote, content: e.target.value})
                      : setNewNote({...newNote, content: e.target.value})
                    }
                    className="w-full bg-black/40 border border-white/5 rounded-3xl px-6 py-4 text-white placeholder:text-slate-700 focus:outline-none focus:border-rose-500/50 transition-all font-medium resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-2">Tags (comma separated)</label>
                  <div className="relative">
                    <Tag className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
                    <input 
                      type="text" 
                      placeholder="productivity, focus, science"
                      value={editingNote ? editingNote.tags.join(', ') : newNote.tags}
                      onChange={(e) => editingNote 
                        ? setEditingNote({...editingNote, tags: e.target.value.split(',').map(t => t.trim())})
                        : setNewNote({...newNote, tags: e.target.value})
                      }
                      className="w-full bg-black/40 border border-white/5 rounded-2xl pl-12 pr-6 py-4 text-white placeholder:text-slate-700 focus:outline-none focus:border-rose-500/50 transition-all text-xs font-black uppercase tracking-widest"
                    />
                  </div>
                </div>

                <button 
                  onClick={editingNote ? handleUpdateNote : handleAddNote}
                  className="w-full py-5 bg-rose-500 text-white rounded-2xl font-black uppercase tracking-[0.3em] text-sm flex items-center justify-center gap-4 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-rose-500/30 mt-4"
                >
                  <Save size={20} />
                  {editingNote ? 'Update Repository' : 'Seal in Library'}
                </button>
              </div>

              {/* Decorative Background Element */}
              <div className="absolute -bottom-10 -right-10 text-[12rem] font-black text-white/[0.01] select-none pointer-events-none italic tracking-tighter uppercase">
                APEX
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
