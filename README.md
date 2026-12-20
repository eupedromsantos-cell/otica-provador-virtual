# Site da Ótica Kairós

Vitrine digital da Ótica Kairós (Esteio/RS). Cada página leva a uma conversa no WhatsApp com o produto identificado, e o provador virtual mostra as armações no rosto pela câmera.

## Páginas

| Endereço | O que tem |
| --- | --- |
| `/` | Home: condições, formatos, vitrine, provador, como fazer óculos de grau, serviços, loja |
| `/catalogo/` | Catálogo com filtros por tipo, formato, marca e "dá para experimentar" |
| `/produto/<slug>/` | Fotos, ficha, fluxos B e B2, favoritar, compartilhar, provador, modelos parecidos |
| `/favoritos/` | Até 3 armações e o botão de reserva (fluxo A) |
| `/servicos/` | Serviços e fluxo C |
| `/promocoes/` | Promoções ativas (some sozinha depois da validade) |
| `/provador/` | Provador com todas as armações em 3D |
| `/a-loja/` | Endereço, horários, telefone, mapa |
| `/privacidade/` | O que o site guarda |
| `/admin/` | Painel para editar produtos, loja, serviços e promoções |

## Fluxos de WhatsApp

Todos ficam em `src/lib/kairos.js` (função `mensagem`). Cada mensagem termina com um código da visita, como `(ref. KR-4821)`.

- **A** reservar até 3 favoritos · **B** comprar pelo WhatsApp · **B2** orçamento com lentes
- **C** conserto e manutenção · **D** dúvidas por assunto (botão flutuante) · **E** me ajude a escolher

## Publicar na Cloudflare Pages (uma vez)

No projeto da Cloudflare Pages ligado a este repositório, em **Settings → Builds & deployments**:

- Framework preset: **Astro**
- Build command: `npm run build`
- Build output directory: `dist`
- Variável de ambiente `NODE_VERSION` = `22`

A branch `kairos-teste` gera uma prévia; o domínio só muda quando o conteúdo for para a `main`.

## Painel /admin

O painel (Sveltia CMS) edita os arquivos de `src/data` direto no GitHub. Cada vez que algo é salvo, a Cloudflare publica de novo em 1 a 2 minutos.

1. Abra `/admin/` no site.
2. Escolha entrar com token do GitHub. Crie o token em GitHub → Settings → Developer settings → Fine-grained tokens, só para este repositório, com permissão **Contents: Read and write**.
3. Quando o site for para o ar, troque `branch: kairos-teste` por `branch: main` em `public/admin/config.yml`.

As fotos enviadas pelo painel vão para `public/img/produtos`.

## Banco de eventos (opcional, para os indicadores)

Sem o banco, o site funciona normalmente e simplesmente não guarda estatísticas.

1. Cloudflare → Workers & Pages → D1 → criar banco `kairos`.
2. Rodar `schema.sql` no banco (aba Console do D1, ou `npx wrangler d1 execute kairos --remote --file=schema.sql`).
3. No projeto Pages → Settings → Functions → D1 bindings: nome `DB`, banco `kairos`.

A função `functions/api/evento.js` passa a gravar visitas, produtos vistos, favoritos, usos do provador e cliques no WhatsApp, sem dados pessoais.

## Provador virtual

- `src/lib/tryon.js` monta o óculos em 3D a partir dos contornos em `public/modelos/*.json`.
- O detector de rosto (MediaPipe) roda no navegador; os arquivos dele ficam em `public/mediapipe`. O modelo do rosto ainda vem do servidor do Google.
- Para uma armação entrar no provador, o produto precisa do campo `modelo3d` apontando para o `.json` dela.

## Armações de exemplo

Os produtos com `"exemplo": true` e a pasta `public/modelos/exemplos` existem só para testar o provador. Para tirar: apague esses produtos no painel (ou em `src/data/produtos.json`) e a pasta.

## Pendências antes do lançamento

- Confirmar as condições da faixa da home e os serviços (`src/data/loja.json` e `servicos.json`).
- Trocar as fotos tiradas dos stories por fotos de produto padronizadas.
- Cadastrar os produtos reais com medidas e preço (ou deixar "Consulte o valor").
- Incluir CNPJ e razão social na página de privacidade.
- Tornar o repositório privado.

## Rodar no computador

```
npm install
npm run dev
```
