import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <div className="cartao mx-auto max-w-md text-center">
      <h1 className="text-2xl font-bold">Não encontramos esta página</h1>
      <p className="mt-2 text-suave">A negociação ou cotação pode não existir, ou não estar no seu nome.</p>
      <Link href="/inicio" className="botao mt-4">Voltar ao início</Link>
    </div>
  );
}
