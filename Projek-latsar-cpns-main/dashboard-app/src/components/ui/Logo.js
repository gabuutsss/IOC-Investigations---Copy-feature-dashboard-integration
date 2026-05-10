// file: src/components/ui/Logo.js
import { Shield } from 'lucide-react';

export default function Logo({ collapsed = false }) {
  return (
    <div className={`flex items-center gap-3 overflow-hidden transition-all ${collapsed ? 'w-auto' : 'w-full'}`}>
      <div className="bg-[#4E6778] p-2 rounded-xl shadow-md flex-shrink-0">
        <Shield className="w-5 h-5 text-white" />
      </div>
      {!collapsed && (
        <span className="font-black text-xl tracking-tight text-text1 italic">
          VAULT
        </span>
      )}
    </div>
  );
}