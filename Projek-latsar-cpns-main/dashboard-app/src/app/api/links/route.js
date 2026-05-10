// file: src/app/api/links/route.js
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';
import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;
const IV_LENGTH = 16;

function encryptText(text) {
  if (!text) return null;
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY.slice(0, 32)), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

async function getSessionUser() {
  const session = await auth();
  return session?.user ?? null;
}

// GET: Ambil links berdasarkan visibilitas dan status login
export async function GET(request) {
  try {
    const user = await getSessionUser();
    const { searchParams } = new URL(request.url);
    const isTemplateOnly = searchParams.get('isTemplate') === 'true';
    const isTrash = searchParams.get('isTrash') === 'true';

    let whereClause = {};
    if (isTrash) {
      const twentyDaysAgo = new Date();
      twentyDaysAgo.setDate(twentyDaysAgo.getDate() - 20);
      whereClause.deletedAt = { gte: twentyDaysAgo };
    } else {
      whereClause.deletedAt = null;
    }

    if (isTemplateOnly) {
      // Khusus untuk Preset Store / Admin Management
      whereClause.isTemplate = true;
      if (!user) {
        whereClause.visibility = 'PUBLIC';
      } else if (user.role !== 'ADMIN') {
        whereClause.visibility = { in: ['PUBLIC', 'MEMBER'] };
      }
      // Jika ADMIN, bisa lihat semua template (PUBLIC, MEMBER, PRIVATE)
    } else {
      // Dashboard Biasa
      if (!user) {
        // Tamu: Hanya PUBLIC Template
        whereClause.visibility = 'PUBLIC';
        whereClause.isTemplate = true;
      } else {
        // User Terdaftar: Aset pribadi mereka (Clone atau Manual)
        // Master Template TIDAK BOLEH muncul di All Links (Dashboard) agar tidak terhapus manual
        whereClause.userId = user.id;
        whereClause.isTemplate = false;
      }
    }

    const links = await prisma.link.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: { 
        credentials: true, 
        collections: true, 
        masterLink: true,
        _count: {
          select: { clones: true }
        }
      }
    });

    return NextResponse.json(links);
  } catch (error) {
    return NextResponse.json({ error: "Gagal mengambil data" }, { status: 500 });
  }
}

// POST: Buat link baru atas nama user yang login
export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    const payloadCredentials = Array.isArray(body.credentials) ? body.credentials : [];
    const formattedCredentials = payloadCredentials.map(cred => ({
      label: cred.label || 'Akun Utama',
      username: cred.username || null,
      password: cred.password ? encryptText(cred.password) : null,
      isDefault: cred.isDefault || false
    }));

    const dataPayload = {
      title: body.title,
      url: body.url,
      color: body.color || 'bg-indigo-500',
      tags: body.tags || '',
      noteContent: body.noteContent ? encryptText(body.noteContent) : null,
      isGlobalPinned: body.isGlobalPinned || false,
      isCategoryPinned: body.isCategoryPinned || false,
      // Jika ini adalah Master Template, jangan hubungkan ke user tertentu (isolate) agar tidak muncul di dashboard pribadi
      userId: body.isTemplate ? null : user.id,
      
      // New Fields
      isTemplate: body.isTemplate || false,
      visibility: body.visibility || 'PRIVATE',
      masterLinkId: body.masterLinkId || null,
      
      credentials: {
        create: formattedCredentials
      }
    };

    if (body.collectionId) {
      dataPayload.collections = { connect: [{ id: parseInt(body.collectionId) }] };
    }

    const newLink = await prisma.link.create({
      data: dataPayload,
      include: { credentials: true, collections: true }
    });

    return NextResponse.json({
      message: "Link berhasil ditambahkan!",
      data: newLink
    }, { status: 201 });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}