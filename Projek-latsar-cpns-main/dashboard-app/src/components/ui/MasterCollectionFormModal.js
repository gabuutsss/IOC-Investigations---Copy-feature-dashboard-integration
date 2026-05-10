'use client';
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Folder, Globe, Shield, Loader2, Layers, PlusCircle, Search, Lock } from 'lucide-react';
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

export default function MasterCollectionFormModal({ isOpen, onClose, initialData, onSuccess }) {
  const [formData, setFormData] = useState({
    name: '',
    type: 'GROUP',
    visibility: 'PUBLIC',
    parentId: null,
    isTemplate: true
  });

  const [isCreatingNewCategory, setIsCreatingNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categories, setCategories] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setFormData({
          name: initialData.name || '',
          type: initialData.type || 'GROUP',
          visibility: initialData.visibility || 'PUBLIC',
          parentId: initialData.parentId || null,
          isTemplate: true
        });
        setIsCreatingNewCategory(false);
        setNewCategoryName('');
      } else {
        setFormData({
          name: '',
          type: 'GROUP',
          visibility: 'PUBLIC',
          parentId: null,
          isTemplate: true
        });
        setIsCreatingNewCategory(false);
        setNewCategoryName('');
      }
      fetchCategories();
    }
  }, [isOpen, initialData]);

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/collections?isTemplate=true');
      const data = await res.json();
      setCategories(data.filter(c => c.type === 'CATEGORY'));
    } catch (err) {
      console.error("Gagal mengambil kategori", err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      let finalParentId = formData.parentId;

      // Jika user ingin membuat kategori baru di tempat
      if (formData.type === 'GROUP' && isCreatingNewCategory && newCategoryName.trim()) {
        const catRes = await fetch('/api/collections', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: newCategoryName.trim(),
            type: 'CATEGORY',
            visibility: formData.visibility,
            isTemplate: true
          }),
        });
        if (catRes.ok) {
          const catData = await catRes.json();
          finalParentId = catData.data.id;
        } else {
          throw new Error("Gagal membuat kategori baru");
        }
      }

      const isEditing = !!initialData?.id;
      const endpoint = isEditing ? `/api/collections/${initialData.id}` : '/api/collections';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          parentId: finalParentId
        }),
      });

      if (res.ok) {
        onSuccess();
      } else {
        const err = await res.json();
        alert(`Gagal menyimpan: ${err.error || 'Server error'}`);
      }
    } catch (error) {
      alert(error.message || "Terjadi kesalahan jaringan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <>
      <div className="fixed inset-0 z-[55] bg-surface1/20 backdrop-blur-sm" onClick={onClose}></div>
      <div className="fixed right-8 top-8 w-full max-w-md bg-surface2/90 backdrop-blur-xl rounded-[3rem] shadow-2xl border border-surface4/20 overflow-hidden z-[60]" onClick={e => e.stopPropagation()}>
        <div className="p-8 pb-4 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-black text-text1 tracking-tight">
              {initialData ? "Edit Master Collection" : "New Master Collection"}
            </h2>
            <p className="text-[10px] font-bold text-text2 uppercase tracking-widest mt-1 opacity-60">Preset Store Configuration</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-red-500/10 text-text2 hover:text-red-500 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 pt-4 space-y-6">
          <div className="bg-brand/5 border border-brand/10 p-4 rounded-2xl space-y-4">
             <div className="flex gap-2">
                {['GROUP', 'CATEGORY'].map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFormData({ ...formData, type: t, parentId: t === 'CATEGORY' ? null : formData.parentId })}
                    className={`flex-1 py-3 rounded-xl text-[10px] font-black tracking-widest transition-all flex flex-col items-center gap-1.5 ${formData.type === t ? 'bg-brand text-white shadow-lg scale-[1.02]' : 'bg-surface3 text-text2 border border-surface4/10'}`}
                  >
                    {t === 'CATEGORY' ? <Layers className="w-4 h-4" /> : <Folder className="w-4 h-4" />}
                    {t === 'CATEGORY' ? 'KATEGORI (ROOT)' : 'GROUP (COLLECTION)'}
                  </button>
                ))}
             </div>
             <p className="text-[9px] font-bold text-brand/60 text-center uppercase tracking-tighter">
                {formData.type === 'CATEGORY' 
                  ? "Kategori berfungsi sebagai folder utama atau judul besar di library." 
                  : "Group adalah paket aset yang bisa dimasukkan ke dalam sebuah kategori."}
             </p>
          </div>

          <Input 
            label={formData.type === 'CATEGORY' ? "Nama Kategori Utama" : "Nama Paket Koleksi"}
            placeholder={formData.type === 'CATEGORY' ? "Cth: Tool Perkantoran" : "Cth: Akun Google Workspace"}
            value={formData.name}
            onChange={v => setFormData({ ...formData, name: v })}
            required
          />

          {formData.type === 'GROUP' && (
            <div className="space-y-3 bg-surface3/30 p-4 rounded-2xl border border-surface4/10">
              <div className="flex items-center justify-between px-1">
                <label className="block text-[10px] font-black text-text2 uppercase tracking-widest">Parent Category</label>
                <button 
                  type="button" 
                  onClick={() => {
                    setIsCreatingNewCategory(!isCreatingNewCategory);
                    if (!isCreatingNewCategory) setFormData({...formData, parentId: null});
                  }}
                  className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-md transition-all ${isCreatingNewCategory ? 'bg-brand text-white' : 'text-brand hover:bg-brand/10'}`}
                >
                  {isCreatingNewCategory ? "Batal Buat Baru" : "+ Buat Kategori Baru"}
                </button>
              </div>

              {isCreatingNewCategory ? (
                <div className="animate-in fade-in slide-in-from-top-1">
                  <Input 
                    placeholder="Ketik nama kategori baru..."
                    value={newCategoryName}
                    onChange={v => setNewCategoryName(v)}
                    className="bg-surface2"
                  />
                </div>
              ) : (
                <select 
                  value={formData.parentId || ''} 
                  onChange={e => setFormData({ ...formData, parentId: e.target.value ? parseInt(e.target.value) : null })}
                  className="w-full bg-surface2 border border-surface4/20 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:ring-2 focus:ring-brand/20 text-text1"
                >
                  <option value="">None (Stand-alone Package)</option>
                  {categories.map(cat => (
                    cat.id !== initialData?.id && (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    )
                  ))}
                </select>
              )}
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-[10px] font-black text-text2 uppercase tracking-widest ml-1">Store Visibility</label>
            <div className="flex gap-2">
              {[
                {id: 'PUBLIC', icon: Globe}, 
                {id: 'MEMBER', icon: Shield}, 
                {id: 'PRIVATE', icon: Lock}
              ].map(v => {
                const Icon = v.icon;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setFormData({ ...formData, visibility: v.id })}
                    className={`flex-1 py-2.5 rounded-xl text-[9px] font-black tracking-widest transition-all flex items-center justify-center gap-1.5 ${formData.visibility === v.id ? 'bg-brand text-white shadow-md' : 'bg-surface3 text-text2 border border-surface4/20'}`}
                  >
                    <Icon className="w-3 h-3" />
                    {v.id}
                  </button>
                );
              })}
            </div>
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full py-5 rounded-[2rem] shadow-xl shadow-brand/20 text-sm font-black uppercase tracking-widest">
            {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : (initialData ? "Update Master Collection" : "Save Master Collection")}
          </Button>
        </form>
      </div>
    </>,
    document.body
  );
}
