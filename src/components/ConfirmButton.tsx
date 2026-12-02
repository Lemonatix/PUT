"use client";

import { useTransition } from "react";

/** Button, der vor einer destruktiven Server-Action nachfragt. */
export default function ConfirmButton({
  action,
  question,
  children,
  className = "text-red-600 hover:underline",
}: {
  action: () => Promise<void>;
  question: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={`${className} disabled:opacity-50`}
      onClick={() => confirm(question) && start(() => action())}
    >
      {children}
    </button>
  );
}
