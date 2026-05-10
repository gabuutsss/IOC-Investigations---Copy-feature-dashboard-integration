"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ExternalLink, Key, User, Calendar, Copy, Check, Eye, EyeOff, Loader2, Edit, Trash2, ShieldCheck, Tag, RefreshCcw } from 'lucide-react';
import ConfirmDeleteModal from './ConfirmDeleteModal';

export default function AssetDetailModal({ isOpen, onClose, linkData, onEdit, onDelete, onRefresh, readOnly = false }) {
  const [decryptedPasswords, setDecryptedPasswords] = useState({});
  const [isDecryptingPass, setIsDecryptingPass] = useState({});

  const [showPass, setShowPass] = useState({});
  const [copyStatus, setCopyStatus] = useState('');

  const [decryptedNote, setDecryptedNote] = useState('');
  const [isDecryptingNote, setIsDecryptingNote] = useState(false);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showSyncMenu, setShowSyncMenu] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  useEffect(() => {
    if (isOpen && linkData?.noteContent) {
      decryptNote(linkData.noteContent);
    } else {
      setDecryptedNote('');
    }

    // Solusi: Reset cache state kredensial setiap kali modal dibuka/ditutup 
    // atau ketika linkData diperbarui dari luar setelah edit.
    setDecryptedPasswords({});
    setShowPass({});
    setCopyStatus('');
  }, [isOpen, linkData]);

  if (!isOpen || !linkData || !mounted) return null;

  // Memastikan URL memiliki protokol agar browser tidak menganggapnya sebagai link lokal
  const absoluteUrl = linkData.url && linkData.url.match(/^https?:\/\//i) ? linkData.url : `https://${linkData.url}`;

  const decryptNote = async (encryptedNote) => {
    setIsDecryptingNote(true);
    try {
      const res = await fetch('/api/decrypt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ encryptedText: encryptedNote }),
      });
      if (res.ok) {
        const data = await res.json();
        setDecryptedNote(data.decryptedText);
      } else {
        setDecryptedNote('Gagal dekripsi catatan.');
      }
    } catch (err) {
      setDecryptedNote('Error koneksi.');
    } finally {
      setIsDecryptingNote(false);
    }
  };

  const copyToClipboard = async (text, id, type) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopyStatus(`${type}-${id}`);
    setTimeout(() => setCopyStatus(''), 2000);
  };

  const handleCopyPassword = async (cred) => {
    if (decryptedPasswords[cred.id]) {
      copyToClipboard(decryptedPasswords[cred.id], cred.id, 'pass');
      return;
    }
    await decryptAndSet(cred);
    if (decryptedPasswords[cred.id]) {
      copyToClipboard(decryptedPasswords[cred.id], cred.id, 'pass');
    }
  };

  const decryptAndSet = async (cred) => {
    if (!cred.password) return;
    setIsDecryptingPass(prev => ({ ...prev, [cred.id]: true }));
    try {
      const res = await fetch('/api/decrypt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ encryptedText: cred.password }),
      });
      if (res.ok) {
        const data = await res.json();
        setDecryptedPasswords(prev => ({ ...prev, [cred.id]: data.decryptedText }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsDecryptingPass(prev => ({ ...prev, [cred.id]: false }));
    }
  };

  const togglePasswordVisibility = async (cred) => {
    if (showPass[cred.id]) {
      setShowPass(prev => ({ ...prev, [cred.id]: false }));
      return;
    }

    if (!decryptedPasswords[cred.id]) {
      await decryptAndSet(cred);
    }
    setShowPass(prev => ({ ...prev, [cred.id]: true }));
  };

  const setAsDefault = async (credId) => {
    try {
      // Hanya kirim credentials yang diperlukan, TANPA noteContent
      // agar API tidak mengenkripsi ulang data yang sudah terenkripsi
      const updatedCreds = linkData.credentials.map(c => ({
        id: c.id,
        label: c.label,
        username: c.username,
        password: '',        // Kosongkan → backend akan pakai password lama dari DB
        isDefault: c.id === credId
      }));

      // Jangan kirim noteContent agar tidak double-encrypt
      const { noteContent, ...linkWithoutNote } = linkData;

      const payload = { ...linkWithoutNote, credentials: updatedCreds };

      const res = await fetch(`/api/links/${linkData.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        if (onRefresh) onRefresh();
      } else {
        alert('Gagal mengubah default.');
      }
    } catch (err) {
      alert("Gagal merubah default.");
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      day: 'numeric', month: 'long', year: 'numeric'
    });
  };

  const handleSync = async (mode = 'reset') => {
    const confirmMsg = mode === 'reset' 
      ? "Reset aset ini ke versi Master terbaru? Perubahan manual Anda pada judul, URL, catatan, dan kredensial akan ditimpa."
      : "Sinkronisasi dengan Master? Judul & URL akan diperbarui, tapi Catatan & Kredensial tambahan Anda akan tetap aman.";
      
    if (!confirm(confirmMsg)) return;
    
    setIsSyncing(true);
    setShowSyncMenu(false);
    try {
      const res = await fetch(`/api/links/${linkData.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'sync_master',
          masterLinkId: linkData.masterLinkId,
          mode: mode
        }),
      });

      if (res.ok) {
        const result = await res.json();
        alert(result.message || "Berhasil disinkronkan!");
        if (onRefresh) onRefresh();
      } else {
        const err = await res.json();
        alert("Gagal sinkronisasi: " + (err.error || "Unknown error"));
      }
    } catch (e) {
      alert("Terjadi kesalahan saat sinkronisasi.");
    } finally {
      setIsSyncing(false);
    }
  };

  return createPortal(
    <>
      {/* Invisible Overlay for click-outside */}
      <div className="fixed inset-0 z-[90]" onClick={onClose}></div>

      <div
        className="fixed left-[280px] bottom-8 w-full max-w-xl bg-surface2/90 backdrop-blur-2xl rounded-[3rem] shadow-2xl border border-surface4/20 overflow-hidden max-h-[80vh] flex flex-col z-[100]"
        onClick={e => e.stopPropagation()}
      >

        {/* HEADER */}
        <div className="relative p-8 pb-6 border-b border-surface4/20 flex items-start gap-5 flex-shrink-0">
          <div 
            className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg transform -rotate-3 ${!linkData.color?.startsWith('#') ? linkData.color : ''}`} 
            style={{ 
              backgroundColor: linkData.color?.startsWith('#') ? linkData.color : undefined, 
              color: 'white' 
            }}
          >
            <span className="text-3xl font-black">{linkData.title.charAt(0).toUpperCase()}</span>
          </div>
          <div className="flex-1">
            <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight">{linkData.title}</h2>
            <div className="flex items-center gap-2 mt-1">
              <a 
                href={absoluteUrl} 
                target="_blank" 
                rel="noopener noreferrer" 
                onClick={() => fetch(`/api/links/${linkData.id}/click`, { method: 'POST' }).catch(() => {})}
                className="text-sm font-medium text-[#0071e3] hover:underline flex items-center gap-1.5 bg-[#0071e3]/10 px-3 py-1 rounded-full"
              >
                {linkData.url} <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {linkData.tags && (
              <div className="flex items-center gap-2 mt-3">
                <Tag className="w-3.5 h-3.5 text-slate-400" />
                <div className="flex gap-1 flex-wrap">
                  {linkData.tags.split(',').map((tag, i) => (
                    <span key={i} className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#2c3535] text-slate-500 uppercase">
                      {tag.trim()}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button onClick={onClose} className="p-2 bg-surface4/20 rounded-full hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-500 transition-colors text-text2 shadow-sm">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* CONTENT */}
        <div className="p-8 overflow-y-auto w-full space-y-8 flex-1">

          {/* CREDENTIALS SECTION */}
          <div>
            <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4">Credentials ({linkData.credentials?.length || 0})</h3>
            <div className="space-y-3">
              {linkData.credentials?.length === 0 && (
                <p className="text-sm text-slate-400 italic">Belum ada akun tersimpan.</p>
              )}
              {linkData.credentials?.map((cred) => (
                <div key={cred.id} className={`p-5 rounded-3xl border transition-all ${cred.isDefault ? 'border-brand bg-brand/5' : 'border-surface4/20 bg-surface3'}`}>
                  <div className="flex justify-between items-center mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                      {cred.label}
                      {cred.isDefault && <ShieldCheck className="w-4 h-4 text-[#4E6778]" />}
                    </span>
                    {!cred.isDefault && !readOnly && (
                      <button onClick={() => setAsDefault(cred.id)} className="text-[10px] font-bold bg-slate-100 dark:bg-surface4/20 text-slate-500 hover:text-[#4E6778] py-1 px-3 rounded-lg uppercase tracking-widest transition-colors">
                        Set Default
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* User Field */}
                    <div className="bg-surface4/20 border border-surface4/10 rounded-2xl p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        <User className="w-5 h-5 text-text2 flex-shrink-0" />
                        <div className="min-w-0 pr-2">
                          <p className="text-[10px] font-black text-text2 uppercase tracking-widest">Username</p>
                          <p className="font-semibold text-text1 text-sm mt-0.5 break-all">{cred.username || '-'}</p>
                        </div>
                      </div>
                      <button onClick={() => copyToClipboard(cred.username, cred.id, 'user')} className="p-2 rounded-xl bg-surface4/40 text-text2 hover:text-brand transition-colors shadow-sm flex-shrink-0">
                        {copyStatus === `user-${cred.id}` ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* Pass Field */}
                    <div className="bg-surface4/20 border border-surface4/10 rounded-2xl p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3 w-full border-r border-surface4/10 min-w-0">
                        <Key className="w-5 h-5 text-text2 flex-shrink-0" />
                        <div className="w-full min-w-0 pr-4">
                          <p className="text-[10px] font-black text-text2 uppercase tracking-widest flex items-center justify-between w-full">
                            <span>Password</span>
                            <button onClick={() => togglePasswordVisibility(cred)} className="hover:text-brand flex-shrink-0 ml-2">
                              {isDecryptingPass[cred.id] ? <Loader2 className="w-3 h-3 animate-spin" /> : showPass[cred.id] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            </button>
                          </p>
                          <p className="font-medium text-text1 text-sm mt-0.5 font-mono tracking-widest break-all">
                            {cred.password ? (showPass[cred.id] ? decryptedPasswords[cred.id] : '••••••••') : '-'}
                          </p>
                        </div>
                      </div>
                      <button onClick={() => handleCopyPassword(cred)} className="p-2 ml-4 mr-2 rounded-xl bg-surface4/40 text-text2 hover:text-brand transition-colors shadow-sm flex-shrink-0">
                        {copyStatus === `pass-${cred.id}` ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* NOTES SECTION */}
          {linkData.noteContent && (
            <div>
              <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4">Catatan Pribadi</h3>
              <div className="bg-surface3 border border-surface4/20 p-5 rounded-3xl relative">
                {isDecryptingNote ? (
                  <div className="flex items-center gap-2 text-text2 text-sm">
                    <Loader2 className="w-4 h-4 animate-spin" /> Mendekripsi catatan...
                  </div>
                ) : (
                  <p className="text-text1 text-sm whitespace-pre-wrap leading-relaxed">{decryptedNote || 'Kosong'}</p>
                )}
              </div>
            </div>
          )}

        </div>

        {/* FOOTER ACTIONS */}
        {!readOnly && (
          <div className="p-6 bg-surface2 border-t border-surface4/20 flex justify-between items-center flex-shrink-0">
            <div className="flex items-center gap-2 text-slate-400 text-[10px] uppercase font-bold tracking-widest">
              <Calendar className="w-3.5 h-3.5" />
              Ditambahkan: {formatDate(linkData.createdAt)}
            </div>

            <div className="flex gap-2">
              <button onClick={() => setShowDeleteConfirm(true)} className="flex items-center gap-2 px-4 py-2 text-sm font-bold bg-white dark:bg-[#2c3535] border border-slate-200 dark:border-[#353839] text-red-500 rounded-xl hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
                <Trash2 className="w-4 h-4" /> <span className="hidden sm:inline">Hapus</span>
              </button>
              {linkData.masterLinkId && linkData.masterLink && !linkData.masterLink.deletedAt && (
                <div className="relative">
                  <button 
                    onClick={() => setShowSyncMenu(!showSyncMenu)}
                    disabled={isSyncing}
                    className={`flex items-center gap-2 px-4 py-2 text-sm font-bold bg-white dark:bg-[#2c3535] border border-slate-200 dark:border-[#353839] rounded-xl transition-all ${
                      isSyncing ? 'opacity-50 cursor-not-allowed' : 'hover:bg-brand/10 hover:text-brand'
                    } text-slate-600 dark:text-slate-300`}
                    title="Opsi Sinkronisasi"
                  >
                    <RefreshCcw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">{isSyncing ? 'Processing...' : 'Sync Master'}</span>
                  </button>

                  {showSyncMenu && (
                    <div className="absolute bottom-full right-0 mb-2 w-56 bg-white dark:bg-[#1c1c1e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-2 z-[80] animate-in slide-in-from-bottom-2">
                      <button 
                        onClick={() => handleSync('sync')}
                        className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors group"
                      >
                        <p className="text-xs font-black text-slate-800 dark:text-slate-200">Smart Sync</p>
                        <p className="text-[9px] font-medium text-slate-500 mt-0.5">Hanya update metadata & tambah kredensial baru. Data Anda aman.</p>
                      </button>
                      <div className="h-px bg-slate-100 dark:bg-slate-800 my-1" />
                      <button 
                        onClick={() => handleSync('reset')}
                        className="w-full text-left px-4 py-3 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors group"
                      >
                        <p className="text-xs font-black text-red-500">Reset Total</p>
                        <p className="text-[9px] font-medium text-red-500/60 mt-0.5">Timpa semua data lokal Anda dengan versi Master murni.</p>
                      </button>
                    </div>
                  )}
                </div>
              )}
              <button onClick={() => { onClose(); onEdit(); }} className="flex items-center gap-2 px-4 py-2 text-sm font-bold bg-white dark:bg-[#2c3535] border border-slate-200 dark:border-[#353839] text-slate-600 dark:text-slate-300 rounded-xl hover:bg-slate-50 dark:hover:bg-surface4/20 transition-colors hover:text-[#0071e3]">
                <Edit className="w-4 h-4" /> Edit
              </button>
            </div>
          </div>
        )}

      </div>

      <ConfirmDeleteModal
        isOpen={showDeleteConfirm}
        title={`Hapus "${linkData.title}"?`}
        onCancel={() => setShowDeleteConfirm(false)}
        onConfirm={() => {
          setShowDeleteConfirm(false);
          onClose();
          onDelete();
        }}
        isDeleting={false}
      />
    </>,
    document.body
  );
}
