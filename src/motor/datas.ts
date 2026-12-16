const FORMATO = /^\d{4}-\d{2}-\d{2}$/;

/** Confere se a data está no formato AAAA-MM-DD e existe no calendário. */
export function dataValida(data: string): boolean {
  if (!FORMATO.test(data)) return false;
  const d = new Date(`${data}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === data;
}

/** Soma dias a uma data AAAA-MM-DD (em UTC, sem efeito de fuso). R25. */
export function somarDias(data: string, dias: number): string {
  const d = new Date(`${data}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
