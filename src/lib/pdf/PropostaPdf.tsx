import { Document, Font, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Proposta } from "../proposta";

// Sem hifenização automática (as regras padrão são do inglês).
Font.registerHyphenationCallback((palavra) => [palavra]);

const AMBAR = "#f59e0b";
const ESCURO = "#18181b";
const CINZA = "#71717a";
const BORDA = "#e4e4e7";

const s = StyleSheet.create({
  pagina: { padding: 36, fontSize: 10, color: ESCURO, fontFamily: "Helvetica", lineHeight: 1.35 },
  topo: { flexDirection: "row", justifyContent: "space-between", paddingBottom: 12, borderBottomWidth: 3, borderBottomColor: AMBAR },
  lojaNome: { fontSize: 16, fontFamily: "Helvetica-Bold", lineHeight: 1.2, marginBottom: 4 },
  pequeno: { fontSize: 9, color: CINZA },
  titulo: { fontSize: 11, fontFamily: "Helvetica-Bold", textAlign: "right", letterSpacing: 1 },
  direita: { textAlign: "right" },
  secao: { marginTop: 16 },
  rotuloSecao: { fontSize: 8, fontFamily: "Helvetica-Bold", color: CINZA, letterSpacing: 1, marginBottom: 6 },
  grade: { flexDirection: "row", gap: 24 },
  campo: { flexGrow: 1 },
  valorCampo: { fontSize: 11, fontFamily: "Helvetica-Bold" },
  linha: { flexDirection: "row", paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: BORDA },
  colItem: { width: "38%", paddingRight: 8 },
  colAval: { width: "22%", fontFamily: "Helvetica-Bold" },
  colDetalhe: { width: "40%", color: CINZA },
  alerta: { color: "#b91c1c" },
  oferta: { marginTop: 18, padding: 14, backgroundColor: "#fef3c7", borderLeftWidth: 4, borderLeftColor: AMBAR, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  ofertaValor: { fontSize: 22, fontFamily: "Helvetica-Bold" },
  bloqueio: { marginTop: 18, padding: 14, backgroundColor: "#fee2e2", color: "#991b1b" },
  termos: { marginTop: 16, fontSize: 8.5, color: "#3f3f46", textAlign: "justify" },
  assinaturas: { marginTop: 44, flexDirection: "row", gap: 40 },
  assinatura: { flex: 1, borderTopWidth: 1, borderTopColor: ESCURO, paddingTop: 4 },
  assinaturaTexto: { textAlign: "center", fontSize: 9 },
  rodape: { position: "absolute", bottom: 20, left: 36, right: 36, fontSize: 7.5, color: CINZA, textAlign: "center" },
});

export function PropostaPdf({ p }: { p: Proposta }) {
  return (
    <Document title={`Proposta ${p.numero}`} author={p.loja.nome} language="pt-BR">
      <Page size="A4" style={s.pagina}>
        <View style={s.topo}>
          <View>
            <Text style={s.lojaNome}>{p.loja.nome}</Text>
            {p.loja.cnpj && <Text style={s.pequeno}>CNPJ {p.loja.cnpj}</Text>}
            {p.loja.endereco && <Text style={s.pequeno}>{p.loja.endereco}</Text>}
            {p.loja.telefone && <Text style={s.pequeno}>{p.loja.telefone}</Text>}
          </View>
          <View>
            <Text style={s.titulo}>PROPOSTA DE COMPRA</Text>
            <Text style={[s.direita, { fontSize: 12, fontFamily: "Helvetica-Bold", lineHeight: 1.2, marginVertical: 3 }]}>
              {p.numero}
            </Text>
            <Text style={[s.pequeno, s.direita]}>Emitida em {p.emitidaEm}</Text>
            {!p.bloqueada && <Text style={[s.pequeno, s.direita]}>Válida até {p.validaAte}</Text>}
          </View>
        </View>

        <View style={[s.secao, s.grade]}>
          <View style={s.campo}>
            <Text style={s.rotuloSecao}>CLIENTE</Text>
            <Text style={s.valorCampo}>{p.clienteNome ?? "Não informado"}</Text>
            {p.clienteTelefone && <Text style={s.pequeno}>{p.clienteTelefone}</Text>}
          </View>
          <View style={s.campo}>
            <Text style={s.rotuloSecao}>APARELHO</Text>
            <Text style={s.valorCampo}>{p.aparelho}</Text>
            {p.imei && <Text style={s.pequeno}>IMEI {p.imei}</Text>}
          </View>
        </View>

        <View style={s.secao}>
          <Text style={s.rotuloSecao}>CONDIÇÃO AVALIADA</Text>
          {p.condicao.map((c) => (
            <View key={c.item} style={s.linha} wrap={false}>
              <Text style={s.colItem}>{c.item}</Text>
              <Text style={c.alerta ? [s.colAval, s.alerta] : s.colAval}>{c.avaliacao}</Text>
              <Text style={s.colDetalhe}>{c.detalhe ?? ""}</Text>
            </View>
          ))}
        </View>

        {p.bloqueada ? (
          <View style={s.bloqueio} wrap={false}>
            <Text style={{ fontFamily: "Helvetica-Bold" }}>Não é possível realizar a compra deste aparelho.</Text>
            {p.motivos.map((m) => (
              <Text key={m}>{m}</Text>
            ))}
          </View>
        ) : (
          <View style={s.oferta} wrap={false}>
            <View>
              <Text style={s.rotuloSecao}>VALOR OFERTADO</Text>
              <Text style={s.pequeno}>Pagamento após conferência final</Text>
            </View>
            <Text style={s.ofertaValor}>{p.oferta}</Text>
          </View>
        )}

        <Text style={s.termos}>{p.loja.termos}</Text>

        {!p.bloqueada && (
          <View style={s.assinaturas} wrap={false}>
            <View style={s.assinatura}>
              <Text style={s.assinaturaTexto}>{p.clienteNome ?? "Cliente"}</Text>
            </View>
            <View style={s.assinatura}>
              <Text style={s.assinaturaTexto}>
                {p.loja.nome} · {p.atendente}
              </Text>
            </View>
          </View>
        )}

        <Text style={s.rodape} fixed>
          Proposta {p.numero} · {p.loja.nome} · gerada pelo Avalia Mais
        </Text>
      </Page>
    </Document>
  );
}
