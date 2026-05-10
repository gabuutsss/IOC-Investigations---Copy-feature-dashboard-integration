// file: src/auth.js
import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) return null;

        // 1. Cari user di database
        const user = await prisma.user.findUnique({
          where: { username: credentials.username }
        });

        if (!user) throw new Error("User tidak ditemukan");
        
        // 2. CEK KEAMANAN: Apakah statusnya sudah di-ACC?
        if (user.status !== "ACTIVE") {
          if (user.status === "SUSPENDED") {
            throw new Error("Akun Anda sedang ditangguhkan (SUSPENDED). Silakan hubungi administrator.");
          }
          throw new Error("Akun masih PENDING atau ditolak. Tunggu ACC Admin.");
        }

        // 3. Verifikasi Password
        const isMatch = await bcrypt.compare(credentials.password, user.password);
        if (!isMatch) throw new Error("Password salah");

        // 4. Jika lolos semua, kembalikan data user ke dalam Session
        console.log(`[AUTH] Login BERHASIL: User "${user.username}" (Role: ${user.role})`);
        return {
          id: user.id,
          username: user.username,
          role: user.role,
          status: user.status
        };
      }
    })
  ],
  debug: true, // 🟢 AKTIFKAN LOG DETAIL DI TERMINAL
  session: { 
    strategy: "jwt",
    maxAge: 2 * 60 * 60, // Sesi hangus total dalam 2 jam (7200 detik)
    updateAge: 30 * 60,  // Opsional: Perbarui masa berlaku token setiap 30 menit jika user aktif
  },
  callbacks: {
    async signIn({ user, account, profile, email, credentials }) {
      // Log setiap kali ada yang mencoba login
      if (user) {
         console.log(`[AUTH] User "${user.username}" sedang membuat sesi baru.`);
      }
      return true;
    },
    // Menyimpan role dan username ke dalam token enkripsi
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.username = user.username;
      }
      return token;
    },
    // Mengirim token ke sesi frontend agar bisa dibaca UI
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.username = token.username;
      }
      return session;
    }
  },
  secret: process.env.AUTH_SECRET,

});