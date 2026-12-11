-- CreateTable
CREATE TABLE "SandaiEntry" (
    "id" TEXT NOT NULL,
    "topics" TEXT[],
    "durationMinutes" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "wordCount" INTEGER NOT NULL DEFAULT 0,
    "summary" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SandaiEntry_pkey" PRIMARY KEY ("id")
);
