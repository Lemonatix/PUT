"use client";

import { useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { button } from "@/lib/ui";

/**
 * Speichern-Button für Formulare mit Server-Action.
 * Zeigt während des Speicherns einen Ladezustand und klappt danach den
 * umgebenden „Bearbeiten“-/„Hinzufügen“-Bereich (<details>) wieder zu.
 */
export default function SubmitButton({
  children,
  className = button,
  keepOpen = false,
}: {
  children: React.ReactNode;
  className?: string;
  keepOpen?: boolean;
}) {
  const { pending } = useFormStatus();
  const ref = useRef<HTMLButtonElement>(null);
  const wasPending = useRef(false);

  useEffect(() => {
    if (pending) {
      wasPending.current = true;
      return;
    }
    if (!wasPending.current) return;
    wasPending.current = false;
    if (keepOpen) return;
    const details = ref.current?.closest("details");
    if (details?.open) details.open = false;
  }, [pending, keepOpen]);

  return (
    <button
      ref={ref}
      disabled={pending}
      aria-busy={pending}
      className={`${className} inline-flex items-center gap-2 disabled:opacity-70`}
    >
      {pending && (
        <span
          aria-hidden
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {pending ? "Speichert …" : children}
    </button>
  );
}
