-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Collection" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'GROUP',
    "position" INTEGER NOT NULL DEFAULT 0,
    "userId" TEXT NOT NULL,
    "parentId" INTEGER,
    "visibility" TEXT NOT NULL DEFAULT 'PRIVATE',
    "isTemplate" BOOLEAN NOT NULL DEFAULT false,
    "masterCollectionId" INTEGER,
    "lastSyncedAt" DATETIME,
    "deletedAt" DATETIME,
    CONSTRAINT "Collection_masterCollectionId_fkey" FOREIGN KEY ("masterCollectionId") REFERENCES "Collection" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Collection_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Collection" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Collection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Collection" ("id", "name", "parentId", "position", "type", "userId") SELECT "id", "name", "parentId", "position", "type", "userId" FROM "Collection";
DROP TABLE "Collection";
ALTER TABLE "new_Collection" RENAME TO "Collection";
CREATE TABLE "new_Link" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT 'bg-indigo-500',
    "isGlobalPinned" BOOLEAN NOT NULL DEFAULT false,
    "isCategoryPinned" BOOLEAN NOT NULL DEFAULT false,
    "pinnedCollectionIds" TEXT NOT NULL DEFAULT '',
    "noteContent" TEXT,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "tags" TEXT NOT NULL,
    "userId" TEXT,
    "visibility" TEXT NOT NULL DEFAULT 'PRIVATE',
    "isTemplate" BOOLEAN NOT NULL DEFAULT false,
    "masterLinkId" INTEGER,
    "lastSyncedAt" DATETIME,
    "deletedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Link_masterLinkId_fkey" FOREIGN KEY ("masterLinkId") REFERENCES "Link" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Link_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Link" ("clicks", "color", "createdAt", "id", "isCategoryPinned", "isGlobalPinned", "noteContent", "pinnedCollectionIds", "tags", "title", "updatedAt", "url", "userId") SELECT "clicks", "color", "createdAt", "id", "isCategoryPinned", "isGlobalPinned", "noteContent", "pinnedCollectionIds", "tags", "title", "updatedAt", "url", "userId" FROM "Link";
DROP TABLE "Link";
ALTER TABLE "new_Link" RENAME TO "Link";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
