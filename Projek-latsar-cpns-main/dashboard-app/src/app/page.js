// file: src/app/page.js
"use client";

import { useSession } from "next-auth/react";
import { Loader2 } from "lucide-react";
import GuestDashboard from "@/components/dashboard/GuestDashboard";
import AuthDashboard from "@/components/dashboard/AuthDashboard";

export default function App() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0e1111]">
        <Loader2 className="animate-spin text-[#4E6778] w-10 h-10" />
      </div>
    );
  }

  // Jika belum login, render komponen Guest
  if (status === "unauthenticated") {
    return <GuestDashboard />;
  }

  // Jika sudah login, render komponen Auth dengan melemparkan data session
  return <AuthDashboard session={session} />;
}