// file: src/proxy.js
import { NextResponse } from "next/server";
import { auth } from "@/auth";

export default auth((req) => {
  const { nextUrl, method } = req;
  const isLoggedIn = !!req.auth;
  const userRole = req.auth?.user?.role;
  const isApiRequest = nextUrl.pathname.startsWith('/api');
  const isAdminPath = nextUrl.pathname.startsWith('/admin') || nextUrl.pathname.startsWith('/api/admin');
  const isProtectedPage = nextUrl.pathname.startsWith('/dashboard') || nextUrl.pathname.startsWith('/settings');

  // ── 1. Proteksi Jalur Admin ────────────────────
  if (isAdminPath) {
    if (!isLoggedIn) {
      if (isApiRequest) {
        return NextResponse.json({ error: "Sesi tidak ditemukan. Silakan login!" }, { status: 401 });
      } else {
        return NextResponse.redirect(new URL('/', req.url));
      }
    }
    
    if (userRole !== 'ADMIN') {
      if (isApiRequest) {
        return NextResponse.json({ error: "Akses Ditolak: Khusus Admin SOC." }, { status: 403 });
      } else {
        return NextResponse.redirect(new URL('/dashboard', req.url));
      }
    }
  }

  // ── 2. Proteksi Halaman Terlindungi (Dashboard/Settings) ───────
  if (isProtectedPage && !isLoggedIn) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  // ── 3. Proteksi API Collections & Links (Write Methods) ────────
  const isWriteMethod = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
  const isProtectedApiPath = (
    nextUrl.pathname.startsWith('/api/collections') ||
    nextUrl.pathname.startsWith('/api/links')
  );

  if (isProtectedApiPath && isWriteMethod && !isLoggedIn) {
    return NextResponse.json(
      { error: "Silakan login terlebih dahulu untuk melakukan tindakan ini." },
      { status: 401 }
    );
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    '/api/admin/:path*',
    '/admin/:path*',
    '/api/collections/:path*',
    '/api/collections',
    '/api/links/:path*',
    '/api/links',
    '/dashboard/:path*',
    '/dashboard',
    '/settings/:path*',
    '/settings',
  ],
};