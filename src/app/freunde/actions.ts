"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { num, str } from "@/lib/form";

function personData(f: FormData) {
  // <input type="date"> liefert "YYYY-MM-DD"; ohne Jahr wird "Jahr unbekannt" angehakt
  const bday = str(f, "birthday");
  const yearUnknown = f.get("yearUnknown") === "on";
  const [y, m, d] = bday ? bday.split("-").map(Number) : [null, null, null];
  return {
    name: str(f, "name")!,
    birthDay: d,
    birthMonth: m,
    birthYear: yearUnknown ? null : y,
    reminderDays: num(f, "reminderDays") ?? 7,
    notes: str(f, "notes"),
  };
}

function refresh() {
  revalidatePath("/freunde");
  revalidatePath("/");
}

export async function createPerson(f: FormData) {
  await db.person.create({ data: personData(f) });
  refresh();
}

export async function updatePerson(id: string, f: FormData) {
  await db.person.update({ where: { id }, data: personData(f) });
  refresh();
}

export async function deletePerson(id: string) {
  await db.person.delete({ where: { id } });
  refresh();
}
