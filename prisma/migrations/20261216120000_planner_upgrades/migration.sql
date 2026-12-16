-- AlterTable
ALTER TABLE "Course" ADD COLUMN     "examRoom" TEXT,
ADD COLUMN     "examTime" TEXT,
ADD COLUMN     "grade" DOUBLE PRECISION,
ADD COLUMN     "retakeDate" TIMESTAMP(3),
ADD COLUMN     "retakeRoom" TEXT,
ADD COLUMN     "retakeTime" TEXT,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'OPEN';

-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "tentative" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Hobby" ADD COLUMN     "lastWorkedAt" TIMESTAMP(3),
ADD COLUMN     "milestone" TEXT;

-- CreateTable
CREATE TABLE "StudySettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "priorEcts" INTEGER NOT NULL DEFAULT 0,
    "degreeEcts" INTEGER NOT NULL DEFAULT 180,
    "thesisEcts" INTEGER NOT NULL DEFAULT 110,
    "masterEcts" INTEGER NOT NULL DEFAULT 130,

    CONSTRAINT "StudySettings_pkey" PRIMARY KEY ("id")
);

