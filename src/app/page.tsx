import type { Metadata } from "next";
import { Arco } from "@/ui/Arco";
import { Logo } from "@/ui/Logo";
import { FormEntrar } from "./entrar/FormEntrar";

export const metadata: Metadata = {
  title: { absolute: "Amparo — Cotações de proteção veicular" },
  description:
    "Entre no sistema de cotações da Amparo Proteção Veicular: cadastre o cliente, compare os planos e envie a proposta pelo WhatsApp.",
  alternates: { canonical: "/" },
};

const PASSOS = [
  ["Cadastre", "cliente e veículo, com o valor FIPE buscado na hora."],
  ["Compare", "os planos lado a lado, com adicionais, cupom e adesão combinada."],
  ["Envie", "a proposta com a marca Amparo, direto pelo WhatsApp."],
];

export default function Entrada() {
  return (
    <main id="conteudo" className="flex min-h-full flex-1 flex-col lg:flex-row">
      <section className="bg-petroleo px-5 py-8 text-white lg:flex lg:w-1/2 lg:flex-col lg:justify-center lg:px-16">
        <Logo claro />
        <h1 className="mt-8 max-w-xl text-4xl font-bold leading-[1.05] sm:text-5xl">
          Proteção veicular cotada em minutos.
        </h1>
        <Arco className="mt-3 h-4 max-w-xs" />
        <p className="mt-3 max-w-prose text-lg text-white/90">
          O sistema de vendas da Amparo leva você do primeiro contato à proposta pronta para o cliente.
        </p>
        <ol className="mt-6 space-y-3">
          {PASSOS.map(([titulo, texto], i) => (
            <li key={titulo} className="flex gap-3">
              <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-coral font-bold text-petroleo-escuro">
                {i + 1}
              </span>
              <p><strong>{titulo}</strong> {texto}</p>
            </li>
          ))}
        </ol>
      </section>
      <div className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <h2 className="text-2xl font-bold">Entrar</h2>
          <p className="mb-6 mt-1 text-suave">Acesso para vendedores e administradores.</p>
          <FormEntrar />
        </div>
      </div>
    </main>
  );
}
