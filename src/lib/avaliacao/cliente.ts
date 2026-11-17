import { z } from "zod";

/** Valida o IMEI (15 dígitos) pelo dígito verificador (algoritmo de Luhn). */
export function imeiValido(imei: string): boolean {
  if (!/^\d{15}$/.test(imei)) return false;
  let soma = 0;
  for (let i = 0; i < 15; i++) {
    let d = Number(imei[i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    soma += d;
  }
  return soma % 10 === 0;
}

export const apenasDigitos = (texto: string) => texto.replace(/\D/g, "");

const opcional = <T extends z.ZodType<string, string>>(esquema: T) =>
  z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined))
    .pipe(esquema.optional());

export const esquemaDadosCliente = z.object({
  clienteNome: opcional(z.string().max(100, "Nome muito longo.")),
  clienteTelefone: opcional(
    z
      .string()
      .transform(apenasDigitos)
      .pipe(z.string().regex(/^\d{10,11}$/, "Telefone deve ter DDD + número.")),
  ),
  imei: opcional(
    z
      .string()
      .transform(apenasDigitos)
      .pipe(z.string().refine(imeiValido, "IMEI inválido (confira os 15 dígitos).")),
  ),
  observacoes: opcional(z.string().max(500, "Observações muito longas.")),
});

export type DadosCliente = z.input<typeof esquemaDadosCliente>;

export function formatarTelefone(digitos: string): string {
  if (digitos.length === 11) return digitos.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  if (digitos.length === 10) return digitos.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
  return digitos;
}
