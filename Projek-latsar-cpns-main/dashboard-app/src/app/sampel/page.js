"use client";

import React, { useState } from 'react';

export default function NewAssetCard() {
  const [lihatPassword, setLihatPassword] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");

  // STATE BARU: Untuk mengontrol popup konfirmasi hapus muncul atau tidak
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const dataCard = {
    judul: "Portal BSSN",
    url: "https://bssn.go.id",
    username: "admin_soc",
    password: "SuperSecret123!"
  };

  const salinKeClipboard = (teks, tipe) => {
    navigator.clipboard.writeText(teks);
    setCopyStatus(tipe);
    setTimeout(() => setCopyStatus(""), 2000);
  };

  // FUNGSI BARU: Untuk mengeksekusi penghapusan beneran
  const konfirmasiHapus = () => {
    // Di sinilah nanti kamu memanggil API backend (misal: axios.delete)
    alert("Proses API berjalan: Data berhasil dihapus dari database!");
    setShowDeleteModal(false); // Tutup popup setelah selesai
  };

  return (
    // Tambahkan relative agar popup bisa menutupi layar dengan pas
    <div className="relative flex justify-center items-center p-12 bg-white min-h-screen font-sans">

      {/* ========================================= */}
      {/* KARTU UTAMA (Tetap sama seperti sebelumnya) */}
      {/* ========================================= */}
      <div className="w-[320px] bg-[#f4f7f6] rounded-[32px] p-6 shadow-sm border border-white/50 flex flex-col gap-5 transition-transform hover:-translate-y-1">

        {/* HEADER */}
        <div className="flex justify-between items-start">
          <div className="w-14 h-14 bg-[#6b9b7e] rounded-2xl flex items-center justify-center text-white shadow-sm">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0 1 12 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 0 1 3 12c0-1.605.42-3.113 1.157-4.418" />
            </svg>
          </div>

          {/* Aksi Edit & Hapus */}
          <div className="flex gap-2">
            <button className="text-slate-400 hover:text-blue-600 transition-colors p-1" title="Edit">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125" /></svg>
            </button>

            {/* SAAT DIKLIK: Ubah state jadi true agar popup muncul */}
            <button onClick={() => setShowDeleteModal(true)} className="text-slate-400 hover:text-red-500 transition-colors p-1" title="Hapus">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
            </button>
          </div>
        </div>

        {/* JUDUL */}
        <div className="mt-2">
          <h2 className="text-[22px] font-bold text-[#1e293b] tracking-tight">{dataCard.judul}</h2>
          <a href={dataCard.url} target="_blank" rel="noreferrer" className="text-[15px] text-slate-500 hover:text-[#6b9b7e] transition-colors mt-0.5 block">
            {dataCard.url}
          </a>
        </div>

        {/* KREDENSIAL */}
        <div className="flex flex-col gap-2 mt-2">
          <div className="flex items-center justify-between bg-white/70 p-2.5 rounded-xl border border-white/60 shadow-sm">
            <div className="flex items-center gap-2.5">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-slate-400"><path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0ZM3.751 20.105a8.25 8.25 0 0 1 16.498 0 .75.75 0 0 1-.437.695A18.683 18.683 0 0 1 12 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 0 1-.437-.695Z" clipRule="evenodd" /></svg>
              <span className="text-sm font-semibold text-slate-700">{dataCard.username}</span>
            </div>
            <button onClick={() => salinKeClipboard(dataCard.username, 'user')} className="text-slate-400 hover:text-[#6b9b7e] transition-colors p-1">
              {copyStatus === 'user' ? <span className="text-xs text-[#6b9b7e] font-bold">✓</span> : <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" /></svg>}
            </button>
          </div>

          <div className="flex items-center justify-between bg-white/70 p-2.5 rounded-xl border border-white/60 shadow-sm">
            <div className="flex items-center gap-2.5">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-slate-400"><path fillRule="evenodd" d="M12 1.5a5.25 5.25 0 0 0-5.25 5.25v3a3 3 0 0 0-3 3v6.75a3 3 0 0 0 3 3h10.5a3 3 0 0 0 3-3v-6.75a3 3 0 0 0-3-3v-3c0-2.9-2.35-5.25-5.25-5.25Zm3.75 8.25v-3a3.75 3.75 0 1 0-7.5 0v3h7.5Z" clipRule="evenodd" /></svg>
              <span className={`text-sm font-semibold text-slate-700 ${!lihatPassword && 'tracking-widest'}`}>
                {lihatPassword ? dataCard.password : '••••••••'}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setLihatPassword(!lihatPassword)} className="text-slate-400 hover:text-[#6b9b7e] transition-colors p-1">
                {lihatPassword ?
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" /></svg> :
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>
                }
              </button>
              <button onClick={() => salinKeClipboard(dataCard.password, 'pass')} className="text-slate-400 hover:text-[#6b9b7e] transition-colors p-1">
                {copyStatus === 'pass' ? <span className="text-xs text-[#6b9b7e] font-bold">✓</span> : <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" /></svg>}
              </button>
            </div>
          </div>
        </div>

        {/* TAG BAWAH */}
        <div className="mt-2">
          <span className="inline-block bg-white text-[#6b9b7e] text-[11px] font-extrabold px-3 py-1.5 rounded-full tracking-wider shadow-sm">
            #INFORMASI
          </span>
        </div>
      </div>

      {/* ========================================= */}
      {/* KODE BARU: MODAL POPUP KONFIRMASI HAPUS   */}
      {/* ========================================= */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          {/* Kotak Putih Modal */}
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl animate-in fade-in zoom-in duration-200">

            {/* Header Modal */}
            <div className="flex items-center gap-3 mb-3">
              <div className="bg-red-100 text-red-500 p-2 rounded-full">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              </div>
              <h3 className="text-xl font-bold text-slate-800">Hapus Data?</h3>
            </div>

            {/* Isi Pesan Modal */}
            <p className="text-slate-500 text-sm mb-6 leading-relaxed">
              Apakah Anda yakin ingin menghapus tautan <span className="font-semibold text-slate-700">{dataCard.judul}</span>? Kredensial ini akan terhapus secara permanen.
            </p>

            {/* Tombol Aksi Modal */}
            <div className="flex justify-end gap-3">
              {/* Tombol Batal -> Ubah state kembali ke false */}
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                Batal
              </button>

              {/* Tombol Ya -> Jalankan fungsi hapus */}
              <button
                onClick={konfirmasiHapus}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 transition-colors shadow-sm"
              >
                Ya, Hapus
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}