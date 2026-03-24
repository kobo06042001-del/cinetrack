-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "WatchlistItem" (
    "id" SERIAL NOT NULL,
    "movieId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "posterPath" TEXT,
    "releaseDate" TEXT,
    "status" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WatchlistItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TheaterCache" (
    "id" SERIAL NOT NULL,
    "cacheKey" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TheaterCache_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FilmingLocation" (
    "id" SERIAL NOT NULL,
    "movieId" INTEGER NOT NULL,
    "movieTitle" TEXT NOT NULL,
    "placeName" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "description" TEXT,
    "sceneHint" TEXT,
    "spoilerLevel" INTEGER NOT NULL DEFAULT 0,
    "isApproved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FilmingLocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LocationReview" (
    "id" SERIAL NOT NULL,
    "locationId" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "visitedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LocationReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuizAttempt" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "quizDate" TEXT NOT NULL,
    "quizType" TEXT NOT NULL,
    "movieId" INTEGER NOT NULL,
    "attempts" INTEGER NOT NULL,
    "hintsUsed" INTEGER NOT NULL DEFAULT 0,
    "score" INTEGER NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuizAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuizDailyStat" (
    "id" SERIAL NOT NULL,
    "quizDate" TEXT NOT NULL,
    "totalAttempts" INTEGER NOT NULL DEFAULT 0,
    "totalSubmissions" INTEGER NOT NULL DEFAULT 0,
    "averageAttempts" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuizDailyStat_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WatchlistItem_status_updatedAt_idx" ON "WatchlistItem"("status", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "WatchlistItem_movieId_key" ON "WatchlistItem"("movieId");

-- CreateIndex
CREATE UNIQUE INDEX "TheaterCache_cacheKey_key" ON "TheaterCache"("cacheKey");

-- CreateIndex
CREATE INDEX "TheaterCache_expiresAt_idx" ON "TheaterCache"("expiresAt");

-- CreateIndex
CREATE INDEX "FilmingLocation_movieId_isApproved_idx" ON "FilmingLocation"("movieId", "isApproved");

-- CreateIndex
CREATE UNIQUE INDEX "FilmingLocation_movieId_placeName_address_key" ON "FilmingLocation"("movieId", "placeName", "address");

-- CreateIndex
CREATE INDEX "LocationReview_locationId_createdAt_idx" ON "LocationReview"("locationId", "createdAt");

-- CreateIndex
CREATE INDEX "QuizAttempt_quizDate_score_idx" ON "QuizAttempt"("quizDate", "score");

-- CreateIndex
CREATE UNIQUE INDEX "QuizAttempt_userId_quizDate_key" ON "QuizAttempt"("userId", "quizDate");

-- CreateIndex
CREATE UNIQUE INDEX "QuizDailyStat_quizDate_key" ON "QuizDailyStat"("quizDate");

-- AddForeignKey
ALTER TABLE "LocationReview" ADD CONSTRAINT "LocationReview_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "FilmingLocation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
