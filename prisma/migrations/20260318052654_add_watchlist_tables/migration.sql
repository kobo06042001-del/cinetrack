-- CreateTable
CREATE TABLE "WatchlistItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "movieId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "posterPath" TEXT,
    "releaseDate" TEXT,
    "status" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "TheaterCache" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cacheKey" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "WatchlistItem_status_updatedAt_idx" ON "WatchlistItem"("status", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "WatchlistItem_movieId_key" ON "WatchlistItem"("movieId");

-- CreateIndex
CREATE UNIQUE INDEX "TheaterCache_cacheKey_key" ON "TheaterCache"("cacheKey");

-- CreateIndex
CREATE INDEX "TheaterCache_expiresAt_idx" ON "TheaterCache"("expiresAt");
