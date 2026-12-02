-- CreateTable
CREATE TABLE "HiddenSeries" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HiddenSeries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "HiddenSeries_sourceId_title_key" ON "HiddenSeries"("sourceId", "title");

-- AddForeignKey
ALTER TABLE "HiddenSeries" ADD CONSTRAINT "HiddenSeries_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "CalendarSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

