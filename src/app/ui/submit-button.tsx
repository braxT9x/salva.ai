"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Spinner } from "./spinner";

/** Botão de envio que mostra a rodinha e fica desativado enquanto o formulário é enviado. */
export function SubmitButton({
  children,
  pendingText,
  className,
  disabled,
  ...rest
}: {
  children: ReactNode;
  pendingText?: string;
  className?: string;
  disabled?: boolean;
  "aria-label"?: string;
  title?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${className ?? ""} ${pending ? "is-pending" : ""}`} disabled={pending || disabled} aria-busy={pending} {...rest}>
      {pending ? (
        <>
          <Spinner size={16} />
          {pendingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}
