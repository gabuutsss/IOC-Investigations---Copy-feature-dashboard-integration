// file: src/components/ui/AuthBanner.js
import Link from "next/link";
import { Shield, ChevronRight } from 'lucide-react';

export default function AuthBanner({ 
  title = "Otorisasi Terbatas", 
  description = "Anda mengakses ruang publik. Silakan otorisasi sesi Anda untuk masuk ke Vault kredensial dan Command Center.",
  buttonText = "Akses Vault",
  buttonHref = "/login"
}) {
  return (
    <div className="bg-[#17203D] rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between text-white shadow-xl mb-10 relative overflow-hidden group">
      <div className="relative z-10 md:pr-10">
        <h2 className="text-xl md:text-2xl font-black mb-2 tracking-tight italic">{title}</h2>
        <p className="text-slate-300 text-sm font-medium leading-relaxed max-w-lg">
          {description}
        </p>
      </div>
      
      {/* Ornamen Background (Shield) */}
      <Shield className="absolute right-0 -bottom-8 w-48 h-48 text-white opacity-5 group-hover:scale-110 transition-transform duration-700 pointer-events-none" />
      
      <Link href={buttonHref} className="mt-6 md:mt-0 relative z-10 bg-[#91AC4F] hover:bg-[#7d9642] text-[#17203D] px-6 py-3 rounded-xl text-sm font-black transition-all shadow-lg hover:-translate-y-1 active:translate-y-0 flex items-center gap-2 flex-shrink-0">
        {buttonText} <ChevronRight className="w-4 h-4" />
      </Link>
    </div>
  );
}