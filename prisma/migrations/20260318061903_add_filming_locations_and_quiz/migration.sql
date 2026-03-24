-- CreateTable
CREATE TABLE "FilmingLocation" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "movieId" INTEGER NOT NULL,
    "movieTitle" TEXT NOT NULL,
    "placeName" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "description" TEXT,
    "sceneHint" TEXT,
    "spoilerLevel" INTEGER NOT NULL DEFAULT 0,
    "isApproved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "LocationReview" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "locationId" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "visitedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LocationReview_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "FilmingLocation" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "QuizAttempt" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" TEXT NOT NULL,
    "quizDate" TEXT NOT NULL,
    "quizType" TEXT NOT NULL,
    "movieId" INTEGER NOT NULL,
    "attempts" INTEGER NOT NULL,
    "hintsUsed" INTEGER NOT NULL DEFAULT 0,
    "score" INTEGER NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "QuizDailyStat" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "quizDate" TEXT NOT NULL,
    "totalAttempts" INTEGER NOT NULL DEFAULT 0,
    "totalSubmissions" INTEGER NOT NULL DEFAULT 0,
    "averageAttempts" REAL NOT NULL DEFAULT 0,
    "updatedAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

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
