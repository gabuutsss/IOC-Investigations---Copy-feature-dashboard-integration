// file: src/app/api/register/route.js
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export async function POST(request) {
  try {
    const body = await request.json();
    const { fullName, email, username, password } = body;

    // 1. Validasi Input Dasar
    if (!fullName || !email || !username || !password) {
      return NextResponse.json({ error: "Semua kolom wajib diisi!" }, { status: 400 });
    }

    // 2. Cek apakah Username atau Email sudah terpakai
    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ email: email }, { username: username }] }
    });

    if (existingUser) {
      return NextResponse.json({ error: "Email atau Username sudah terdaftar!" }, { status: 400 });
    }

    // 3. Amankan Password (Hashing)
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Buat Akun Baru (Otomatis berstatus PENDING)
    const newUser = await prisma.user.create({
      data: {
        fullName: fullName,
        email: email,
        username: username,
        password: hashedPassword,
        role: 'USER',
        status: 'PENDING' 
      }
    });

    // 5. FITUR AUTO-COPY: Duplikasi Tampilan dari 'userdefault'
    // PERUBAHAN: Mencari berdasarkan username khusus, bukan role ADMIN
    const defaultUser = await prisma.user.findUnique({ 
      where: { username: 'userdefault' } 
    });
    
    if (defaultUser) {
      // a. Copy semua Kategori (Collections)
      const defaultCollections = await prisma.collection.findMany({ where: { userId: defaultUser.id } });
      const collectionIdMap = {}; 

      for (const col of defaultCollections) {
        const newCol = await prisma.collection.create({
          data: { name: col.name, type: col.type, userId: newUser.id }
        });
        collectionIdMap[col.id] = newCol.id; 
      }

      // b. Copy semua Link
      const defaultLinks = await prisma.link.findMany({ 
        where: { userId: defaultUser.id },
        include: { collections: true, credentials: true }
      });
      for (const link of defaultLinks) {
        const collectionsToConnect = link.collections
          .filter(c => collectionIdMap[c.id])
          .map(c => ({ id: collectionIdMap[c.id] }));

        await prisma.link.create({
          data: {
            title: link.title,
            url: link.url,
            color: link.color,
            tags: link.tags,
            isGlobalPinned: link.isGlobalPinned,
            isCategoryPinned: link.isCategoryPinned,
            userId: newUser.id,
            collections: collectionsToConnect.length > 0 ? { connect: collectionsToConnect } : undefined, 
            noteContent: link.noteContent,
            credentials: {
              create: (link.credentials || []).map(c => ({
                label: c.label,
                username: c.username,
                password: c.password,
                isDefault: c.isDefault
              }))
            }
          }
        });
      }
    }

    return NextResponse.json({ 
      message: "Registrasi berhasil! Silakan tunggu Admin meng-ACC akun Anda.",
      username: newUser.username
    }, { status: 201 });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}