// file: src/components/ui/Input.js
"use client";
import React from 'react';

export default function Input({ 
  label, 
  icon: Icon, 
  type = "text", 
  placeholder, 
  value = "", // Pastikan default adalah string kosong
  onChange, 
  className = "",
  ...props 
}) {
  // Fungsi helper untuk memastikan value selalu string
  const safeValue = typeof value === 'object' ? "" : value;

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label className="block text-[10px] font-black text-text2 uppercase tracking-widest mb-1.5 ml-1">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="absolute left-4 top-1/2 -translate-y-1/2 text-text2 w-4 h-4" />
        )}
        <input
          {...props}
          type={type}
          value={safeValue} 
          onChange={(e) => onChange && onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full bg-surface1 border border-surface4/20 p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-brand transition-all text-sm text-text1 placeholder:text-text2/60 ${Icon ? 'pl-11' : 'pl-4'}`}
        />
      </div>
    </div>
  );
}