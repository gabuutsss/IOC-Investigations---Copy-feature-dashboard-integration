// file: src/components/ui/NewAssetCard.js
"use client";

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Pin, PinOff, RefreshCcw } from 'lucide-react';
import ConfirmDeleteModal from './ConfirmDeleteModal';

export default function NewAssetCard({
  linkData,
  currentCollectionId,
  onDeleted,
  onEdited,
  onPinChanged,
  onClick,
  readOnly = false,
  variant = null // 'compact' for gallery use
}) {
  const { 
    id, title: judul, url, color = '#6b9b7e', 
    isGlobalPinned, isCategoryPinned, pinnedCollectionIds, 
    collections, tags, credentials,
    masterLinkId, lastSyncedAt, masterLink, visibility 
  } = linkData;

  // Memastikan URL valid untuk dibuka di tab baru (mencegah localhost:3000/tautan)
  const absoluteUrl = url && url.match(/^https?:\/\//i) ? url : `https://${url}`;

  const defaultCred = credentials?.find(c => c.isDefault) || credentials?.[0] || {};
  const username = defaultCred.username || '';
  const encryptedPassword = defaultCred.password || '';
  const [lihatPassword, setLihatPassword] = useState(false);
  const [passwordTerlihat, setPasswordTerlihat] = useState('••••••••');
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Cek apakah link ini masuk dalam koleksi apa pun
  const hasCollection = collections && collections.length > 0;

  // Cek apakah di-pin di koleksi saat ini
  const isPinnedInCurrent = currentCollectionId
    ? (pinnedCollectionIds || "").includes(`,${currentCollectionId},`)
    : false; // Hapus fallback ke isCategoryPinned agar tidak membingungkan di Dashboard All Links

  // State pin lokal (optimistic update)
  const [pinGlobal, setPinGlobal] = useState(isGlobalPinned);
  const [pinCollection, setPinCollection] = useState(isPinnedInCurrent);
  const [isPinning, setIsPinning] = useState(false);

  const hasUpdate = masterLink && !masterLink.deletedAt && lastSyncedAt && new Date(masterLink.updatedAt) > new Date(lastSyncedAt);

  // Sinkronisasi state lokal dengan props saat data diperbarui dari server
  useEffect(() => {
    setPinGlobal(isGlobalPinned);
  }, [isGlobalPinned]);

  useEffect(() => {
    setPinCollection(isPinnedInCurrent);
  }, [isPinnedInCurrent]);

  // Dropdown options removed for direct toggle



  // Direct Toggle Pin based on context
  const handlePinAction = (e) => {
    e.stopPropagation();
    if (currentCollectionId) {
      togglePin('collection');
    } else {
      togglePin('global');
    }
  };

  /* ── Clipboard ────────────────────────────────────────────── */
  const salinKeClipboard = (teks, tipe) => {
    if (!teks || teks === '••••••••') return;
    navigator.clipboard.writeText(teks);
    setCopyStatus(tipe);
    setTimeout(() => setCopyStatus(''), 2000);
  };

  /* ── Dekripsi password ────────────────────────────────────── */
  const toggleLihatPassword = async () => {
    if (lihatPassword) {
      setLihatPassword(false);
      setPasswordTerlihat('••••••••');
      return;
    }
    if (!encryptedPassword) {
      setLihatPassword(true);
      setPasswordTerlihat('(tidak ada)');
      return;
    }
    setIsDecrypting(true);
    try {
      const res = await fetch('/api/decrypt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ encryptedText: encryptedPassword }),
      });
      if (res.ok) {
        const data = await res.json();
        setPasswordTerlihat(data.decryptedText);
        setLihatPassword(true);
      } else {
        setPasswordTerlihat('Gagal dekripsi');
        setLihatPassword(true);
      }
    } catch {
      setPasswordTerlihat('Gagal dekripsi');
      setLihatPassword(true);
    } finally {
      setIsDecrypting(false);
    }
  };

  /* ── Salin password ───────────────────────────────────────── */
  const salinPassword = async () => {
    if (lihatPassword && passwordTerlihat !== '••••••••') {
      salinKeClipboard(passwordTerlihat, 'pass');
      return;
    }
    if (!encryptedPassword) return;
    setIsDecrypting(true);
    try {
      const res = await fetch('/api/decrypt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ encryptedText: encryptedPassword }),
      });
      if (res.ok) {
        const data = await res.json();
        navigator.clipboard.writeText(data.decryptedText);
        setCopyStatus('pass');
        setTimeout(() => setCopyStatus(''), 2000);
      }
    } catch (err) {
      console.error('Copy password error:', err);
    } finally {
      setIsDecrypting(false);
    }
  };

  /* ── Toggle Pin via PUT /api/links/[id] ───────────────────── */
  const togglePin = async (tipe) => {
    // tipe: 'global' | 'collection'
    setIsPinning(true);

    const payload =
      tipe === 'global'
        ? { isGlobalPinned: !pinGlobal }
        : {
          isCategoryPinned: !pinCollection,
          currentCollectionId: currentCollectionId
        };

    try {
      const res = await fetch(`/api/links/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        if (tipe === 'global') setPinGlobal((p) => !p);
        else setPinCollection((p) => !p);
        if (onPinChanged) onPinChanged(id, payload);
      } else {
        alert('Gagal mengubah status pin.');
      }
    } catch {
      alert('Terjadi kesalahan saat pin.');
    } finally {
      setIsPinning(false);
    }
  };



  /* ── Hapus via DELETE /api/links/[id] ─────────────────────── */
  const konfirmasiHapus = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/links/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setShowDeleteModal(false);
        if (onDeleted) onDeleted(id);
      } else {
        alert('Gagal menghapus data!');
      }
    } catch {
      alert('Terjadi kesalahan saat menghapus data.');
    } finally {
      setIsDeleting(false);
    }
  };

  /* ── Ikon copy kecil ──────────────────────────────────────── */
  const IcnCopy = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-3.5 h-3.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" />
    </svg>
  );

  /* ── Ikon Pin ─────────────────────────────────────────────── */
  const IcnPin = ({ filled, className = 'w-5 h-5' }) => (
    filled
      ? <Pin fill="currentColor" strokeWidth={1.5} className={className} />
      : <PinOff strokeWidth={1.5} className={className} />
  );

  const isPinned = currentCollectionId ? pinCollection : pinGlobal;
  const tagList = tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [];

  /* ─────────────────────────── RENDER ─────────────────────── */
  return (
    <>
      <div className="relative group/card cursor-pointer break-inside-avoid mb-5 w-full max-w-[400px] mx-auto" onClick={onClick}>

        {/* ══════════════════════════════════════════════════
          KARTU — putih solid, rounded-3xl, shadow lapis
      ══════════════════════════════════════════════════ */}
        <div
          className="
          relative
          w-full flex flex-col
          bg-surface2
          rounded-4xl
          overflow-hidden
          transition-all duration-200
          hover:-translate-y-0.5
          
        "
          style={{
            boxShadow: '4px 6px 12px rgba(0,0,0,0.04), 8px 12px 24px rgba(0,0,0,0.03)',
          }}
          onMouseEnter={e => { e.currentTarget.style.boxShadow = '6px 8px 16px rgba(0,0,0,0.06), 12px 16px 32px rgba(0,0,0,0.05)'; }}
          onMouseLeave={e => { e.currentTarget.style.boxShadow = '4px 6px 12px rgba(0,0,0,0.04), 8px 12px 24px rgba(0,0,0,0.03)'; }}
        >

          {/* ══════════════════════════════════════════════════
            M A S K I N G   A B U - A B U (Efek Kroak) - Hanya tampil jika tidak readOnly
        ══════════════════════════════════════════════════ */}
          {!readOnly && (
            <div className="absolute left-0 top-0 h-[64px] w-[64px] rounded-br-[45px] rounded-tl-[24px] bg-surface1 z-10 box-content">
              {/* KOTAK PIN */}
              <div className="absolute left-[3px] top-[3px] flex h-[48px] w-[48px] items-center justify-center rounded-[18px] rounded-tl-[24px] ">
                <div className="relative flex-shrink-0">
                  <button
                    onClick={handlePinAction}
                    disabled={isPinning}
                    title={currentCollectionId ? "Pin di Koleksi" : "Pin Global"}
                    className={`w-[40px] h-[40px] rounded-full flex items-center justify-center transition-all duration-150 disabled:opacity-40 shadow-sm ${
                      !isPinned 
                        ? 'border border-[#4E6778] bg-transparent hover:bg-[#4E6778] dark:hover:bg-[#4E6778] text-[#8e8e93] hover:text-[#ffffff] dark:hover:text-[#f2f2f7]' 
                        : (!color?.startsWith('#') ? color : '')
                    }`}
                    style={isPinned && color?.startsWith('#')
                      ? { backgroundColor: color, color: '#ffffff' }
                      : {}
                    }
                  >
                    {isPinning
                      ? <svg className="animate-spin w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" /></svg>
                      : <IcnPin filled={isPinned} className="w-5 h-5" />
                    }
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── HEADER: Judul & URL | Aksi (kanan) ── */}
          <div className={`flex items-start gap-3 ${readOnly ? 'pl-5' : 'pl-[76px]'} pr-4 pt-4 pb-3`}>

            {/* JUDUL & URL */}
            <div className="flex-1 min-w-0 pt-0.5">
              <div className="flex items-center gap-2 mb-0.5">
                <p
                  className="text-[15px] font-semibold text-[#1c1c1e] dark:text-[#f2f2f7] truncate leading-snug tracking-[-0.01em] hover:text-[#0071e3] dark:hover:text-[#4db8ff] transition-colors"
                  title="Buka detail"
                >
                  {judul}
                </p>
                {hasUpdate && (
                  <span className="flex-shrink-0 animate-pulse bg-brand text-white text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-tighter shadow-sm">Update</span>
                )}
                {visibility && visibility !== 'PRIVATE' && (
                  <span className="flex-shrink-0 bg-slate-100 dark:bg-slate-700 text-slate-500 text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-tighter">{visibility}</span>
                )}
              </div>
              <div className="group/link flex items-center gap-1.5 mt-0.5">
                <a
                  href={absoluteUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={e => { 
                    e.stopPropagation(); 
                    fetch(`/api/links/${id}/click`, { method: 'POST' }).catch(() => {});
                  }}
                  title="Buka tautan"
                  className="text-[12px] text-[#8e8e93] group-hover/link:text-[#0071e3] dark:group-hover/link:text-[#4db8ff] hover:underline truncate transition-colors duration-150"
                >
                  {url}
                </a>
                <a
                  href={absoluteUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={e => { 
                    e.stopPropagation(); 
                    fetch(`/api/links/${id}/click`, { method: 'POST' }).catch(() => {});
                  }}
                  title="Buka tautan"
                  className="opacity-0 group-hover/link:opacity-100 flex-shrink-0 text-[#0071e3] dark:text-[#4db8ff] bg-[#0071e3]/10 dark:bg-[#4db8ff]/15 p-1 rounded-md transition-all duration-150 hover:scale-110"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3 h-3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                  </svg>
                </a>
              </div>
            </div>

            {/* TOMBOL BUKA TAUTAN, EDIT & HAPUS */}
            <div className="flex items-center gap-0.5 flex-shrink-0">
              {/* Tombol Perbesar (Hanya muncul jika onClick ada) }
              {onClick && (
                <button
                  onClick={(e) => { e.stopPropagation(); onClick(linkData); }}
                  title="Perbesar / Detail"
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-[#8e8e93] hover:text-[#0071e3] hover:bg-[#f0f6ff] dark:hover:bg-[#0071e3]/10 transition-all duration-150"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
                  </svg>
                </button>
              )}*/}
              <a
                href={absoluteUrl}
                target="_blank"
                rel="noreferrer"
                onClick={e => { 
                  e.stopPropagation(); 
                  fetch(`/api/links/${id}/click`, { method: 'POST' }).catch(() => {});
                }}
                title="Buka Tautan"
                className="w-8 h-8 rounded-xl flex items-center justify-center text-[#8e8e93] hover:text-[#0071e3] hover:bg-[#f0f6ff] dark:hover:bg-[#0071e3]/10 transition-all duration-150"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                </svg>
              </a>

              {!readOnly && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); onEdited && onEdited(linkData); }}
                    title="Edit"
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-[#8e8e93] hover:text-[#0071e3] hover:bg-[#f0f6ff] dark:hover:bg-[#0071e3]/10 transition-all duration-150"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125" />
                    </svg>
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setShowDeleteModal(true); }}
                    title="Hapus"
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-[#8e8e93] hover:text-[#ff3b30] hover:bg-[#fff1f0] dark:hover:bg-[#ff3b30]/10 transition-all duration-150"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                    </svg>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* ── GARIS PEMISAH hijau ── */}
          {variant !== 'compact' && (username || encryptedPassword) && (
            <div 
              className={`mx-4 h-px ${!color?.startsWith('#') ? color : ''}`} 
              style={color?.startsWith('#') ? { backgroundColor: color } : {}} 
            />
          )}

          {/* ── KREDENSIAL ── */}
          {variant !== 'compact' && (username || encryptedPassword) && (
            <div className="px-3 py-2 flex flex-col gap-0.5">

              {/* Baris Username */}
              {username && (
                <div className="group/row flex items-center gap-2.5 px-1.5 py-2 rounded-2xl hover:bg-[#f5faf6] dark:hover:bg-[#6b9b73]/10 transition-colors duration-100">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 text-[#8e8e93] flex-shrink-0">
                    <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0ZM3.751 20.105a8.25 8.25 0 0 1 16.498 0 .75.75 0 0 1-.437.695A18.683 18.683 0 0 1 12 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 0 1-.437-.695Z" clipRule="evenodd" />
                  </svg>
                  <span className="text-[12px] text-[#3c3c43] dark:text-[#ebebf5] flex-1 truncate">
                    {username}
                  </span>
                  <button
                    onClick={(e) => { e.stopPropagation(); salinKeClipboard(username, 'user'); }}
                    title="Salin username"
                    className="opacity-0 group-hover/row:opacity-100 w-6 h-6 rounded-lg flex items-center justify-center text-[#8e8e93] hover:text-[#0071e3] hover:bg-[#f0f6ff] dark:hover:bg-[#0071e3]/10 transition-all duration-100 flex-shrink-0"
                  >
                    {copyStatus === 'user'
                      ? <span className="text-[9px] text-[#34c759] font-bold">✓</span>
                      : <IcnCopy />}
                  </button>
                </div>
              )}

              {/* Baris Password */}
              {encryptedPassword && (
                <div className="group/row flex items-center gap-2.5 px-1.5 py-2 rounded-2xl hover:bg-[#f5faf6] dark:hover:bg-[#6b9b73]/10 transition-colors duration-100">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 text-[#8e8e93] flex-shrink-0">
                    <path fillRule="evenodd" d="M12 1.5a5.25 5.25 0 0 0-5.25 5.25v3a3 3 0 0 0-3 3v6.75a3 3 0 0 0 3 3h10.5a3 3 0 0 0 3-3v-6.75a3 3 0 0 0-3-3v-3c0-2.9-2.35-5.25-5.25-5.25Zm3.75 8.25v-3a3.75 3.75 0 1 0-7.5 0v3h7.5Z" clipRule="evenodd" />
                  </svg>
                  <span
                    className="text-[12px] text-[#3c3c43] dark:text-[#ebebf5] flex-1 truncate"
                    style={{ letterSpacing: lihatPassword ? 'normal' : '0.08em' }}
                  >
                    {isDecrypting ? <span className="text-[#8e8e93] animate-pulse">···</span> : passwordTerlihat}
                  </span>
                  <div className="opacity-0 group-hover/row:opacity-100 flex items-center gap-0.5 transition-all duration-100 flex-shrink-0">
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleLihatPassword(); }}
                      disabled={isDecrypting}
                      title={lihatPassword ? 'Sembunyikan' : 'Lihat'}
                      className="w-6 h-6 rounded-lg flex items-center justify-center text-[#8e8e93] hover:text-[#0071e3] hover:bg-[#f0f6ff] dark:hover:bg-[#0071e3]/10 transition-all duration-100 disabled:opacity-30"
                    >
                      {lihatPassword
                        ? <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
                        : <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>
                      }
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); salinPassword(); }}
                      disabled={isDecrypting}
                      title="Salin password"
                      className="w-6 h-6 rounded-lg flex items-center justify-center text-[#8e8e93] hover:text-[#0071e3] hover:bg-[#f0f6ff] dark:hover:bg-[#0071e3]/10 transition-all duration-100 disabled:opacity-30"
                    >
                      {copyStatus === 'pass'
                        ? <span className="text-[9px] text-[#34c759] font-bold">✓</span>
                        : <IcnCopy />}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── GARIS PEMISAH bawah (sebelum tag) ── */}
          {tagList.length > 0 && (
            <div 
              className={`mx-4 h-px ${!color?.startsWith('#') ? color : ''}`} 
              style={color?.startsWith('#') ? { backgroundColor: color } : {}} 
            />
          )}

          {/* ── TAG ── */}
          {tagList.length > 0 && (
            <div className="px-4 py-2.5 flex flex-wrap gap-1.5">
              {tagList.map((t) => (
                <span
                  key={t}
                  className="text-[10.5px] font-medium px-2.5 py-0.5 rounded-full bg-[#f2f2f7] dark:bg-[#3a3a3c] text-[#3c3c43] dark:text-[#ebebf5]"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* ══════════════════════════════════════════════════
          MODAL HAPUS — macOS Alert Dialog style
      ══════════════════════════════════════════════════ */}
        <ConfirmDeleteModal
          isOpen={showDeleteModal}
          title={`Hapus "${judul}"?`}
          onCancel={(e) => { e?.stopPropagation(); setShowDeleteModal(false); }}
          onConfirm={(e) => { e?.stopPropagation(); konfirmasiHapus(); }}
          isDeleting={isDeleting}
        />
      </div>

    </>
  );

}
