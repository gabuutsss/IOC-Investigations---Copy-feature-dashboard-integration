import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export default function ConfirmDeleteModal({ 
  isOpen, 
  title = "Hapus data?", 
  description = "Data ini akan terhapus secara permanen dan tidak dapat dipulihkan.",
  onCancel, 
  onConfirm, 
  isDeleting 
}) {
  const [countdown, setCountdown] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);
  
  // Gunakan ref untuk onConfirm agar tidak trigger ulang useEffect jika parent memakai inline function
  const onConfirmRef = useRef(onConfirm);
  useEffect(() => {
    onConfirmRef.current = onConfirm;
  }, [onConfirm]);

  // Reset countdown jika modal ditutup (misalnya oleh tombol cancel parent atau sukses hapus)
  useEffect(() => {
    if (!isOpen) {
      setCountdown(null);
    }
  }, [isOpen]);

  // Logika countdown
  useEffect(() => {
    let timer;
    if (countdown !== null && countdown > 0) {
      timer = setTimeout(() => {
        setCountdown(c => c - 1);
      }, 1000);
    } else if (countdown === 0) {
      setCountdown(null);
      onConfirmRef.current(); // Panggil fungsi hapus dari parent
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  if (!isOpen || !mounted) return null;

  const handleInitialConfirm = () => {
    setCountdown(5); // Mulai hitung mundur dari 5
  };

  const handleCancelCountdown = () => {
    setCountdown(null);
    onCancel(); // Membatalkan seluruh proses & menutup modal
  };

  const isCountingDown = countdown !== null;

  return createPortal(
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4" 
      style={{ background: 'rgba(0,0,0,0.35)' }}
      onClick={(e) => { e.stopPropagation(); onCancel(); }} 
    >
      <div
        className="relative bg-[#f2f2f7] dark:bg-[#2c2c2e] rounded-3xl w-full max-w-[280px] overflow-hidden border border-[rgba(0,0,0,0.09)] dark:border-[rgba(255,255,255,0.09)] transition-all duration-300"
        style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.28), 0 1px 0 rgba(0,0,0,0.06)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Progress Bar Indikator Waktu Mundur */}
        {isCountingDown && (
          <div 
            className="absolute top-0 left-0 h-1 bg-[#ff3b30] transition-all duration-1000 ease-linear" 
            style={{ width: `${(countdown / 5) * 100}%` }} 
          />
        )}

        <div className="px-5 pt-5 pb-4 text-center">
          {isCountingDown ? (
            <>
              <p className="text-[13px] font-semibold text-[#1c1c1e] dark:text-[#f2f2f7] mb-1.5 flex items-center justify-center gap-2">
                <svg className="animate-spin w-4 h-4 text-[#ff3b30]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Menghapus...
              </p>
              <p className="text-[12px] text-[#8e8e93] leading-relaxed">
                Data akan dihapus secara permanen dalam <strong className="text-[#ff3b30]">{countdown}</strong> detik.
              </p>
            </>
          ) : (
            <>
              <p className="text-[13px] font-semibold text-[#1c1c1e] dark:text-[#f2f2f7] mb-1.5">
                {title}
              </p>
              <p className="text-[12px] text-[#8e8e93] leading-relaxed">
                {description}
              </p>
            </>
          )}
        </div>
        
        <div className="h-px bg-[rgba(0,0,0,0.08)] dark:bg-[rgba(255,255,255,0.08)]" />
        
        {isCountingDown ? (
          <div className="flex">
            <button
              onClick={handleCancelCountdown}
              className="flex-1 py-3 text-[13px] font-bold text-[#0071e3] dark:text-[#4db8ff] hover:bg-[rgba(0,0,0,0.04)] dark:hover:bg-[rgba(255,255,255,0.04)] transition-colors"
            >
              Batalkan (Restore)
            </button>
          </div>
        ) : (
          <div className="flex">
            <button
              onClick={onCancel}
              disabled={isDeleting}
              className="flex-1 py-3 text-[13px] font-medium text-[#0071e3] dark:text-[#4db8ff] hover:bg-[rgba(0,0,0,0.04)] dark:hover:bg-[rgba(255,255,255,0.04)] transition-colors disabled:opacity-40"
            >
              Batal
            </button>
            <div className="w-px bg-[rgba(0,0,0,0.08)] dark:bg-[rgba(255,255,255,0.08)]" />
            <button
              onClick={handleInitialConfirm}
              disabled={isDeleting}
              className="flex-1 py-3 text-[13px] font-semibold text-[#ff3b30] hover:bg-[rgba(255,59,48,0.06)] dark:hover:bg-[rgba(255,59,48,0.10)] transition-colors disabled:opacity-40 flex items-center justify-center gap-1.5"
            >
              {isDeleting && (
                <svg className="animate-spin w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
              )}
              Hapus
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
