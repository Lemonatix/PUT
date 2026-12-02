-- CreateTable
CREATE TABLE "PlannerSettings" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'default',
    "dayStart" TEXT NOT NULL DEFAULT '08:00',
    "dayEnd" TEXT NOT NULL DEFAULT '22:00',
    "maxStudyMinutes" INTEGER NOT NULL DEFAULT 240,
    "studyBlockMinutes" INTEGER NOT NULL DEFAULT 90,
    "breakMinutes" INTEGER NOT NULL DEFAULT 15,
    "bufferMinutes" INTEGER NOT NULL DEFAULT 15,
    "hoursPerLevel" REAL NOT NULL DEFAULT 2,
    "studyFreeWeekdays" TEXT NOT NULL DEFAULT '7',
    "horizonDays" INTEGER NOT NULL DEFAULT 14
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Event" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "start" DATETIME NOT NULL,
    "end" DATETIME NOT NULL,
    "allDay" BOOLEAN NOT NULL DEFAULT false,
    "location" TEXT,
    "description" TEXT,
    "category" TEXT NOT NULL DEFAULT 'OTHER',
    "sourceId" TEXT,
    "externalId" TEXT,
    "courseId" TEXT,
    "hobbyId" TEXT,
    "topicId" TEXT,
    "planned" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Event_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "CalendarSource" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Event_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Event_hobbyId_fkey" FOREIGN KEY ("hobbyId") REFERENCES "Hobby" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Event_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Event" ("allDay", "category", "courseId", "description", "end", "externalId", "hobbyId", "id", "location", "sourceId", "start", "title") SELECT "allDay", "category", "courseId", "description", "end", "externalId", "hobbyId", "id", "location", "sourceId", "start", "title" FROM "Event";
DROP TABLE "Event";
ALTER TABLE "new_Event" RENAME TO "Event";
CREATE INDEX "Event_start_idx" ON "Event"("start");
CREATE UNIQUE INDEX "Event_sourceId_externalId_key" ON "Event"("sourceId", "externalId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
