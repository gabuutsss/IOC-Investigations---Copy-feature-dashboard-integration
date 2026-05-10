import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Globe, User, Key, Loader2, Eye, EyeOff } from 'lucide-react';
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

export default function AssetFormModal({ isOpen, onClose, initialData, onSuccess, isMasterMode = false }) {
  const defaultForm = {
    title: '',
    url: '',
    tags: '',
    noteContent: '',
    color: '#4E6778',
    credentials: [],
    visibility: 'PRIVATE',
    isTemplate: isMasterMode
  };

  const [formData, setFormData] = useState(defaultForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingNote, setIsLoadingNote] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  const addCredential = () => {
    setFormData({
      ...formData,
      credentials: [...formData.credentials, { id: null, label: 'Akun Lain', username: '', password: '', isDefault: false }]
    });
  };

  const removeCredential = (index) => {
    const newCreds = [...formData.credentials];
    newCreds.splice(index, 1);
    setFormData({ ...formData, credentials: newCreds });
  };

  const updateCredential = (index, key, value) => {
    const newCreds = [...formData.credentials];
    newCreds[index][key] = value;
    setFormData({ ...formData, credentials: newCreds });
  };

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        // Ambil data asli dan bersihkan password agar tidak tampil terenkripsi di UI
        const credentials = (initialData.credentials || []).map(c => ({
          ...c,
          password: ''
        }));

        setFormData({
          ...defaultForm,
          ...initialData,
          credentials,
          noteContent: '' // Akan diisi setelah proses dekripsi selesai
        });

        // Dekripsi noteContent jika ada
        if (initialData.noteContent) {
          setIsLoadingNote(true);
          fetch('/api/decrypt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ encryptedText: initialData.noteContent }),
          })
            .then(res => res.ok ? res.json() : Promise.reject())
            .then(data => setFormData(prev => ({ ...prev, noteContent: data.decryptedText || '' })))
            .catch(() => setFormData(prev => ({ ...prev, noteContent: '' })))
            .finally(() => setIsLoadingNote(false));
        }
      } else {
        setFormData(defaultForm);
      }
    }
  }, [isOpen, initialData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const isEditing = !!initialData?.id;
      const endpoint = isEditing ? `/api/links/${initialData.id}` : '/api/links';
      const method = isEditing ? 'PUT' : 'POST';

      // Hanya kirim field yang relevan — hindari field DB (createdAt, updatedAt, dll)
      const payload = {
        title: formData.title,
        url: formData.url,
        tags: formData.tags,
        color: formData.color,
        noteContent: formData.noteContent,   // plaintext hasil dekripsi
        isGlobalPinned: formData.isGlobalPinned,
        isCategoryPinned: formData.isCategoryPinned,
        collectionId: formData.collectionId,
        credentials: formData.credentials,   // password kosong → backend pakai lama
        visibility: formData.visibility,
        isTemplate: formData.isTemplate
      };

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        onSuccess();
      } else {
        const err = await res.json();
        alert(`Gagal menyimpan data: ${err.error || 'Server error'}`);
      }
    } catch (error) {
      alert("Terjadi kesalahan jaringan saat menyimpan data.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <>
      {/* Invisible Overlay for click-outside */}
      <div className="fixed inset-0 z-[90]" onClick={onClose}></div>

      <div
        className="fixed right-8 top-[100px] w-full max-w-lg bg-surface2/90 backdrop-blur-xl rounded-[3rem] shadow-2xl border border-surface4/20 overflow-hidden max-h-[calc(100vh-140px)] flex flex-col z-[100]"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-8 pb-4 flex justify-between items-center flex-shrink-0">
          <h2 className="text-xl font-black text-slate-800 dark:text-slate-100 tracking-tight">
            {initialData ? "Edit Vault Entry" : "New Vault Entry"}
          </h2>
          <button
            onClick={onClose}
            className="bg-white/40 dark:bg-[#353839] hover:bg-red-50 dark:hover:bg-red-900/30 p-2 rounded-full transition-colors text-slate-500 hover:text-red-500 shadow-sm"
            disabled={isSubmitting}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 pt-4 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
          {/* Trik Honeypot: Mengalihkan perhatian autofill browser */}
          <div style={{ position: 'absolute', opacity: 0, height: 0, width: 0, overflow: 'hidden' }} aria-hidden="true">
            <input type="text" name="fake_id_number" tabIndex="-1" />
            <input type="password" name="fake_password_secure" tabIndex="-1" />
          </div>

          <div className="space-y-4">
            <Input
              label="Label Asset"
              placeholder="Contoh: AWS Console"
              value={formData.title}
              onChange={val => setFormData({ ...formData, title: val })}
              required
            />

            <Input
              label="Endpoint URL"
              icon={Globe}
              placeholder="https://..."
              value={formData.url}
              onChange={val => setFormData({ ...formData, url: val })}
              required
            />

            <Input
              label="Tags / Kategori"
              placeholder="Pisahkan dengan koma (Cth: server, cloud)"
              value={formData.tags}
              onChange={val => setFormData({ ...formData, tags: val })}
            />

            {isMasterMode && (
              <div className="bg-brand/5 border border-brand/10 p-4 rounded-2xl space-y-3">
                <label className="block text-[10px] font-black text-brand uppercase tracking-widest ml-1">Preset Visibility</label>
                <div className="flex gap-2">
                  {['PRIVATE', 'MEMBER', 'PUBLIC'].map(v => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setFormData({ ...formData, visibility: v })}
                      className={`flex-1 py-2 rounded-xl text-[10px] font-black tracking-widest transition-all ${
                        formData.visibility === v 
                          ? 'bg-brand text-white shadow-md scale-[1.02]' 
                          : 'bg-surface2 text-text2 hover:text-text1 border border-surface4/20'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] font-medium text-text2 opacity-60 italic px-1">
                  {formData.visibility === 'PUBLIC' && "* Muncul di Guest Dashboard & Library User."}
                  {formData.visibility === 'MEMBER' && "* Hanya muncul di Library User Terdaftar."}
                  {formData.visibility === 'PRIVATE' && "* Hanya terlihat oleh Admin di Master Manager."}
                </p>
              </div>
            )}

            {/* Kredensial Area */}
            <div className="bg-surface3 rounded-2xl p-4 space-y-4">
              <div className="flex justify-between items-center mb-2">
                <label className="block text-[10px] font-black text-text2 uppercase tracking-widest ml-1">Kredensial Akses</label>
                <button type="button" onClick={addCredential} className="text-[10px] font-bold bg-surface4/40 px-3 py-1.5 rounded-lg text-brand hover:bg-brand hover:text-white transition-colors uppercase tracking-widest">+ Akun Lain</button>
              </div>

              {formData.credentials.length === 0 ? (
                <div className="py-8 text-center border-2 border-dashed border-surface4/20 rounded-2xl">
                  <p className="text-xs font-bold text-text2 opacity-40 uppercase tracking-widest">Tidak ada kredensial. Klik "+ Akun Lain" untuk menambah.</p>
                </div>
              ) : (
                formData.credentials.map((cred, idx) => (
                  <div key={idx} className="relative pb-6 mb-6 border-b border-surface4/20 last:border-0 last:pb-0 last:mb-0 animate-in fade-in slide-in-from-top-2">
                    <button 
                      type="button" 
                      onClick={() => removeCredential(idx)} 
                      className="absolute -top-1 -right-1 p-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-xl transition-all z-10 shadow-sm"
                      title="Hapus Kredensial Ini"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <div className="space-y-4">
                      <Input
                        label={`Label Akun ${idx + 1}`}
                        placeholder="Cth: Admin Panel"
                        value={cred.label}
                        onChange={v => updateCredential(idx, 'label', v)}
                      />
                      <div className="grid grid-cols-2 gap-4">
                        <Input
                          label="Username"
                          icon={User}
                          placeholder="admin"
                          value={cred.username}
                          onChange={v => updateCredential(idx, 'username', v)}
                        />
                        <CredentialPasswordInput
                          value={cred.password}
                          onChange={v => updateCredential(idx, 'password', v)}
                          hasExistingId={!!cred.id}
                        />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div>
              <label className="block text-[10px] font-black text-text2 uppercase tracking-widest mb-1.5 ml-1">Catatan Pribadi</label>
              <div className="relative">
                <textarea
                  value={formData.noteContent || ''}
                  onChange={e => setFormData({ ...formData, noteContent: e.target.value })}
                  placeholder={isLoadingNote ? 'Mendekripsi catatan...' : 'Simpan catatan rahasia seperti license key, port, dsb (Akan dienkripsi)'}
                  disabled={isLoadingNote}
                  className="w-full bg-surface1 border border-surface4/20 p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-brand transition-all text-sm text-text1 placeholder:text-text2/60 min-h-[80px] disabled:opacity-60 disabled:cursor-wait"
                />
                {isLoadingNote && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-surface1/60">
                    <Loader2 className="w-5 h-5 animate-spin text-brand" />
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-text2 uppercase tracking-widest mb-2 ml-1">
                Color Tag (Wajib)
              </label>
              <div className="flex gap-3">
                {['#4E6778', '#4F6F52', '#A67B5B', '#6D5D6E', '#9A8B4F'].map(color => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setFormData({ ...formData, color })}
                    style={{ backgroundColor: color }}
                    className={`w-8 h-8 rounded-full transition-transform ${formData.color === color ? 'ring-2 ring-offset-2 ring-slate-400 scale-110' : 'hover:scale-110'}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <Button type="submit" variant="primary" className="w-full mt-4 py-4" disabled={isSubmitting}>
            {isSubmitting ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Menyimpan...
              </span>
            ) : "Enkripsi & Simpan"}
          </Button>
        </form>

      </div>
    </>,
    document.body
  );
}

// Sub-komponen untuk memisahkan state mata password per-baris
function CredentialPasswordInput({ value, onChange, hasExistingId }) {
  const [isManualShow, setIsManualShow] = useState(false);
  const [spillIndex, setSpillIndex] = useState(null);
  const timerRef = useRef(null);

  const getDisplayPassword = () => {
    if (isManualShow) return value;
    let display = "";
    const pass = value || "";
    for (let i = 0; i < pass.length; i++) {
      display += (i === spillIndex) ? pass[i] : "•";
    }
    return display;
  };

  const handlePasswordChange = (e) => {
    const val = e.target.value;
    if (val === "") {
      onChange("");
      setSpillIndex(null);
      return;
    }
    if (isManualShow) {
      onChange(val);
      return;
    }
    if (!val.includes("•")) {
      onChange(val);
      setSpillIndex(val.length - 1);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setSpillIndex(null), 400);
      return;
    }

    const oldPass = value || "";
    const oldLen = oldPass.length;
    const newLen = val.length;

    if (newLen > oldLen) {
      const newChars = val.slice(oldLen);
      const newPass = oldPass + newChars;
      onChange(newPass);

      setSpillIndex(newPass.length - 1);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setSpillIndex(null), 400);
    } else if (newLen < oldLen) {
      const newPass = oldPass.slice(0, newLen);
      onChange(newPass);

      setSpillIndex(null);
      if (timerRef.current) clearTimeout(timerRef.current);
    }
  };

  const toggleManualShow = () => {
    setIsManualShow(!isManualShow);
    setSpillIndex(null);
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  return (
    <div className="w-full">
      <label className="block text-[10px] font-black text-text2 uppercase tracking-widest mb-1.5 ml-1">
        {hasExistingId ? "Update Password" : "Password"}
      </label>
      <div className="relative">
        <Key className="absolute left-4 top-1/2 -translate-y-1/2 text-text2 w-4 h-4" />
        <input
          type="text"
          autoComplete="one-time-code"
          value={getDisplayPassword()}
          onChange={handlePasswordChange}
          placeholder={hasExistingId ? "(Opsional)" : "••••••••"}
          className="w-full bg-surface1 border border-surface4/20 p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-brand transition-all text-sm text-text1 placeholder:text-text2/60 placeholder:tracking-normal pl-11 pr-12 font-medium tracking-widest"
        />
        <button
          type="button"
          onClick={toggleManualShow}
          className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-text2 hover:text-brand transition-colors"
        >
          {isManualShow ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
