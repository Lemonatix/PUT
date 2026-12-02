import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { importIcs, UPLOAD_PREFIX } from "@/lib/sync";

const MAX_BYTES = 4 * 1024 * 1024;

/**
 * ICS-Datei hochladen (z. B. TUMonline-Export, wenn es keinen Abo-Link gibt).
 * Mit `sourceId` wird eine bestehende hochgeladene Quelle durch die neue Datei ersetzt.
 */
export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Bitte eine ICS-Datei auswählen." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Die Datei ist größer als 4 MB." }, { status: 400 });
  const text = await file.text();

  const sourceId = form.get("sourceId");
  if (typeof sourceId === "string" && sourceId) {
    try {
      await db.calendarSource.update({ where: { id: sourceId }, data: { url: `${UPLOAD_PREFIX}${file.name}` } });
      return NextResponse.json(await importIcs(sourceId, text));
    } catch (err) {
      return NextResponse.json({ error: (err as Error).message }, { status: 422 });
    }
  }

  const name = String(form.get("name") ?? "").trim() || file.name;
  const category = String(form.get("category") ?? "UNI");
  const source = await db.calendarSource.create({ data: { name, url: `${UPLOAD_PREFIX}${file.name}`, category } });
  try {
    return NextResponse.json({ source, ...(await importIcs(source.id, text)) }, { status: 201 });
  } catch (err) {
    await db.calendarSource.delete({ where: { id: source.id } });
    return NextResponse.json({ error: (err as Error).message }, { status: 422 });
  }
}
