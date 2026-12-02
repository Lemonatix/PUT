"use client";

import { useActionState, useEffect } from "react";
import { login } from "@/app/login/actions";
import { button, input } from "@/lib/ui";

export default function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, null);
  const error = state?.error;

  useEffect(() => {
    // Nach erfolgreichem Login komplett neu laden – so gibt es keine veralteten
    // zwischengespeicherten Seiten aus der Zeit vor der Anmeldung.
    if (state?.next) window.location.assign(state.next);
  }, [state]);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <label className="grid gap-1 text-sm">
        Passwort
        <input name="password" type="password" autoComplete="current-password" required autoFocus className={input} />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={pending} className={`${button} w-full`}>
        {pending || state?.next ? "Prüfe…" : "Anmelden"}
      </button>
    </form>
  );
}
