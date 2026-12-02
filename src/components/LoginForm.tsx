"use client";

import { useActionState } from "react";
import { login } from "@/app/login/actions";
import { button, input } from "@/lib/ui";

export default function LoginForm({ next }: { next: string }) {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <label className="grid gap-1 text-sm">
        Passwort
        <input name="password" type="password" autoComplete="current-password" required autoFocus className={input} />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={pending} className={`${button} w-full`}>
        {pending ? "Prüfe…" : "Anmelden"}
      </button>
    </form>
  );
}
