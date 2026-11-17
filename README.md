# Avalia Mais

Sistema para avaliação de celulares usados em loja.

O atendente seleciona o modelo do aparelho trazido pelo cliente, avalia cada aspecto
(tela, carcaça, câmeras, biometria, bateria etc.) em uma escala de **1 (péssimo) a 5 (ótimo)**
e o sistema calcula a depreciação e o **valor de compra** que a loja pode oferecer,
preservando a margem de lucro na revenda. Todas as regras de depreciação são configuráveis.

## Stack

- [Next.js](https://nextjs.org) (App Router) + React
- TypeScript
- Tailwind CSS
- Deploy contínuo na [Vercel](https://vercel.com) a cada push na `main`

## Rodando localmente

Pré-requisito: Node.js 20 ou superior.

```bash
npm install
npm run dev
```

Acesse http://localhost:3000.

## Scripts

| Comando         | Descrição                          |
| --------------- | ---------------------------------- |
| `npm run dev`   | Servidor de desenvolvimento        |
| `npm run build` | Build de produção                  |
| `npm run start` | Executa o build de produção        |
| `npm run lint`  | Verificação de código com ESLint   |
| `npm test`      | Testes automatizados (Vitest)      |

## Roadmap

- [x] Estrutura do projeto e deploy contínuo
- [x] Catálogo de modelos de celular
- [x] Fluxo de avaliação por aspecto (notas de 1 a 5)
- [x] Motor de cálculo de depreciação e margem
- [ ] Painel de configuração das depreciações
- [ ] Proposta para o cliente (impressão/PDF)
- [ ] Banco de dados, login de atendentes e histórico

## Como o valor é calculado

1. Cada aspecto recebe uma nota de 1 a 5; cada nota tem um percentual de depreciação configurável.
2. Verificações de sim/não (peça paralela, acessórios) também depreciam; aparelho bloqueado em conta impede a compra.
3. As depreciações são somadas, limitadas a um teto (padrão 80%), resultando no **valor estimado de revenda**.
4. **Oferta = revenda × (1 − margem da loja) − custo de preparação**, arredondada para baixo (padrão R$ 10).

As regras ficam em `src/lib/avaliacao/configuracao-padrao.ts` e são cobertas por testes em `src/lib/avaliacao/calculo.test.ts`.
