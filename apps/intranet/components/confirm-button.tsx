"use client";

import type { ReactNode } from "react";

// Bouton d'envoi qui demande confirmation avant une action définitive.
export function ConfirmButton({
  message,
  children,
  className,
  formAction,
}: {
  message: string;
  children: ReactNode;
  className?: string;
  formAction?: (formData: FormData) => void | Promise<void>;
}) {
  return (
    <button
      type="submit"
      formAction={formAction}
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
