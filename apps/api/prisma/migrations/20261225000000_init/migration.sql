-- CreateTable
CREATE TABLE "Barangay" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isPoblacion" BOOLEAN NOT NULL DEFAULT false,
    "imageUrl" TEXT,
    "remoteImageUrl" TEXT,
    "wikimediaFile" TEXT,
    "imageSourceUrl" TEXT,
    "imageAttribution" TEXT,
    "imageLicense" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Event" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "organizerName" TEXT NOT NULL,
    "organizerType" TEXT NOT NULL DEFAULT 'COMMUNITY',
    "venue" TEXT NOT NULL,
    "startAt" DATETIME NOT NULL,
    "endAt" DATETIME,
    "isFree" BOOLEAN NOT NULL DEFAULT true,
    "posterUrl" TEXT,
    "sourceUrl" TEXT,
    "mapsQuery" TEXT,
    "isCityWide" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "barangayId" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Event_barangayId_fkey" FOREIGN KEY ("barangayId") REFERENCES "Barangay" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Barangay_slug_key" ON "Barangay"("slug");

-- CreateIndex
CREATE INDEX "Barangay_name_idx" ON "Barangay"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Event_slug_key" ON "Event"("slug");

-- CreateIndex
CREATE INDEX "Event_startAt_idx" ON "Event"("startAt");

-- CreateIndex
CREATE INDEX "Event_category_idx" ON "Event"("category");

-- CreateIndex
CREATE INDEX "Event_barangayId_idx" ON "Event"("barangayId");

-- CreateIndex
CREATE INDEX "Event_status_idx" ON "Event"("status");

