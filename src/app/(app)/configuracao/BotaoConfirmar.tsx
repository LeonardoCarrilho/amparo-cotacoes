"use client";
import type { ComponentProps } from "react";

/** Botão de envio que pergunta antes (confirm do navegador). Se a pessoa cancelar, nada é enviado. */
export function BotaoConfirmar({ pergunta, ...props }: { pergunta: string } & ComponentProps<"button">) {
  return (
    <button
      type="submit"
      className="inline-flex min-h-11 items-center rounded-lg border border-coral-escuro bg-white px-4 font-semibold text-coral-escuro hover:bg-red-50"
      onClick={(e) => {
        if (!window.confirm(pergunta)) e.preventDefault();
      }}
      {...props}
    />
  );
}
