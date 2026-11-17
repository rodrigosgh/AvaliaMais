import { describe, expect, it } from "vitest";
import { esquemaDadosCliente, formatarTelefone, imeiValido } from "./cliente";

describe("imeiValido", () => {
  it("aceita IMEIs com dígito verificador correto", () => {
    expect(imeiValido("490154203237518")).toBe(true);
    expect(imeiValido("356938035643809")).toBe(true);
  });
  it("rejeita dígito verificador errado ou tamanho inválido", () => {
    expect(imeiValido("490154203237519")).toBe(false);
    expect(imeiValido("49015420323751")).toBe(false);
    expect(imeiValido("49015420323751a")).toBe(false);
  });
});

describe("esquemaDadosCliente", () => {
  it("campos vazios viram indefinidos", () => {
    const r = esquemaDadosCliente.parse({
      clienteNome: "  ",
      clienteTelefone: "",
      imei: "",
      observacoes: "",
    });
    expect(r).toEqual({
      clienteNome: undefined,
      clienteTelefone: undefined,
      imei: undefined,
      observacoes: undefined,
    });
  });
  it("normaliza telefone e IMEI para apenas dígitos", () => {
    const r = esquemaDadosCliente.parse({
      clienteNome: "Maria",
      clienteTelefone: "(11) 91234-5678",
      imei: "49-015420-323751-8",
      observacoes: "",
    });
    expect(r.clienteTelefone).toBe("11912345678");
    expect(r.imei).toBe("490154203237518");
  });
  it("aceita campos ausentes", () => {
    expect(esquemaDadosCliente.safeParse({}).success).toBe(true);
  });
  it("rejeita telefone sem DDD e IMEI inválido", () => {
    expect(esquemaDadosCliente.safeParse({ clienteTelefone: "91234-5678" }).success).toBe(false);
    expect(esquemaDadosCliente.safeParse({ imei: "123456789012345" }).success).toBe(false);
  });
});

describe("formatarTelefone", () => {
  it("formata celular e fixo", () => {
    expect(formatarTelefone("11912345678")).toBe("(11) 91234-5678");
    expect(formatarTelefone("1132345678")).toBe("(11) 3234-5678");
  });
});
