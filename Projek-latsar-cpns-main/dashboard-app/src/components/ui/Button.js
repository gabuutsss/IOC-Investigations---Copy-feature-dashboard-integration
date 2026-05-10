// file: src/components/ui/Button.js
import { Loader2 } from 'lucide-react';

export default function Button({ children, onClick, variant = 'primary', isLoading, className = '', ...props }) {
  const baseStyle = "flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-[0.98]";
  const variants = {
    primary: "bg-[#4E6778] hover:bg-[#3b4d5a] text-white shadow-md",
    secondary: "bg-[#91AC4F] hover:bg-[#7d9642] text-[#17203D] shadow-md",
    outline: "border border-slate-200 dark:border-[#353839] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-surface4/20"
  };

  return (
    <button onClick={onClick} disabled={isLoading} className={`${baseStyle} ${variants[variant]} ${className}`} {...props}>
      {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : children}
    </button>
  );
}