import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { syncSource } from "@/lib/sync";

export async function GET() {
  const sources = await db.calendarSource.findMany({
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { events: true } } },
  });
  return NextResponse.json(sources);
}

export async function POST(req: Request) {
  const { name, url, category } = await req.json();
  if (!name || !url) {
    return NextResponse.json({ error: "Name und URL sind Pflicht." }, { status: 400 });
  }
  const source = await db.calendarSource.create({
    data: { name, url, category: category || "UNI" },
  });
  try {
    const result = await syncSource(source.id);
    return NextResponse.json({ source, ...result }, { status: 201 });
  } catch (err) {
    await db.calendarSource.delete({ where: { id: source.id } });
    return NextResponse.json({ error: (err as Error).message }, { status: 422 });
  }
}
