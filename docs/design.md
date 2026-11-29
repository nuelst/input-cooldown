# input-cooldown: análise e design

O `input-cooldown` é um primitive headless para o botão de "reenviar código".
Ele foi pensado como complemento do
[`input-otp`](https://github.com/guilhermerodz/input-otp), de Guilherme Rodz.

## 1. O que faz o input-otp funcionar

O pacote inteiro tem cerca de 840 linhas, e quase tudo está em `src/input.tsx`.

| Característica | Como o input-otp faz | Como o input-cooldown faz |
|---|---|---|
| Dependências | Nenhuma; o React é só peer dependency | Nenhuma; o React é peer dependency opcional (o core funciona sem React) |
| Build | `tsup`, CJS + ESM, `'use client'` | Igual; o `'use client'` vai só no entry do React |
| API headless | `render` prop **ou** `children` + Context | `children` como render function **ou** partes compostas (`Root/Trigger/Value/Announcer`) |
| Controlado ou não | `value`/`onChange` ou `defaultValue` | O `Root` cria o estado sozinho **ou** recebe `cooldown={useCooldown(...)}` |
| Estilização | Atributos `data-input-otp-*` | `data-state`, `data-remaining`, `aria-disabled` |
| Casos difíceis | Colar no iOS, badge de gerenciador de senha, `:autofill`, `<noscript>`, `translate="no"`, `nonce` para CSP | Drift, reload, várias abas, aba oculta, SSR, relógio do sistema alterado, localStorage bloqueado |

A lição principal é que ninguém escolhe o input-otp pela API. Escolhem porque
ele já resolveu os bugs que você só descobriria em produção. O
input-cooldown segue a mesma receita: uma API pequena e muito cuidado com os
casos difíceis.

## 2. Já existe algo parecido?

Existe, mas nada que tenha virado padrão:

- [Auth0 `useResend`](https://auth0.com/docs/libraries/acul/react-sdk/API-Reference/Hooks/useResend): preso ao SDK da Auth0.
- [`@mzaleski/use-send-code`](https://www.npmjs.org/package/@mzaleski/use-send-code): restaura o estado por cookie no servidor e tem os estados READY/COOLDOWN/SENDING/RESTORING.
- [`@crup/react-timer-hook`](https://crup.github.io/react-timer-hook/use-cases/core): um timer genérico com uma receita de reenvio de OTP.
- [react-countdown](https://docsearch.algolia.com/mcp/docs/repo/ndresx/react-countdown), [react-time-sync](https://github.com/peterjuras/react-time-sync) e [react-countdown-hook](https://www.npmjs.com/package/react-countdown-hook): countdowns genéricos, sem a semântica de reenvio.

Nenhum deles junta: headless, componível, SSR, sincronização entre abas,
servidor como fonte da verdade e acessibilidade. O diferencial do projeto é
essa qualidade, não a novidade.

## 3. Decisões de design

### 3.1 Guardar o `endsAt` absoluto, nunca os segundos restantes
O que fica persistido é `{ startedAt, endsAt, attempt }`, em epoch ms. O tempo
restante é sempre calculado como `endsAt - Date.now()`. Com isso:
- não há drift de `setInterval`;
- o reload funciona sem nenhum código extra;
- o throttling de abas em segundo plano deixa de importar.

### 3.2 Aba oculta **não** pausa o tempo
O `plan.md` original pedia para "pausar quando a aba está oculta". Isso está
errado para um cooldown de reenvio: o rate limit do servidor conta tempo de
relógio. Se o timer pausar, o botão diz "aguarde 20s" quando o servidor já
aceitaria o reenvio.

O que o pacote faz:
- quando a aba fica oculta, ele para de re-renderizar e agenda **um único**
  timeout para o fim do cooldown;
- no `visibilitychange`, ele recalcula o estado.

### 3.3 Tick alinhado ao segundo
Em vez de `setInterval(1000)`, o pacote agenda um `setTimeout(remainingMs % 1000)`,
que dispara exatamente quando o número exibido muda. Isso evita saltos como
3 → 1 (ver `nextTickDelay` em `core/time.ts`).

### 3.4 O servidor é a fonte da verdade
O `onResend` pode retornar `{ retryAfter }` (por exemplo, o header
`Retry-After` de um 429) ou `{ endsAt }`. Esse valor tem prioridade sobre o
`duration`. Há também o método `start({ retryAfter })` para casos imperativos.
O estado no cliente serve só para a experiência do usuário.

### 3.5 Estados
```
hydrating → idle ──trigger──▶ loading ──ok──▶ counting ──▶ ready ──trigger──▶ loading …
                                   └──erro──▶ error (pode tentar de novo na hora; não conta tentativa)
                                   counting ──(attempt = maxAttempts)──▶ exhausted
```
- `hydrating`: o snapshot do servidor e o da hidratação. Garante que o HTML
  gerado no servidor bata com o primeiro render do cliente.
- `exhausted`: foi adicionado além dos estados do plano original, para o caso
  de `maxAttempts` atingido.

### 3.6 Persistência e sincronização
- O adapter de `localStorage` envolve todo acesso em try/catch. Em modo
  privado, com quota cheia ou com o storage bloqueado, ele cai para memória e
  o botão nunca quebra.
- Entre abas, a sincronização usa o evento `storage`, que só dispara nas
  *outras* abas, que é exatamente o caso que interessa.
- Na mesma página, um barramento interno sincroniza componentes com o mesmo
  `storageKey`.
- `expiresAfter` (padrão de 15 min) descarta o estado antigo. Sem isso, um
  login semanas depois começaria no passo 3 do backoff.

### 3.7 Relógio do sistema alterado
Se `now < startedAt`, ou seja, se o usuário atrasou o relógio, o tempo
restante fica limitado a `endsAt - startedAt` em vez de crescer.

### 3.8 Acessibilidade
- O botão usa `aria-disabled` em vez de `disabled`, para continuar focável.
  Também usa `aria-busy` durante o envio.
- `Cooldown.Announcer` é uma região `role="status"` com aria-live polite. Ela
  fala **só quando o status muda** (início, liberado, erro, esgotado), nunca a
  cada segundo.
- `Cooldown.Value` não é uma região live, então o tempo aparece no nome
  acessível do botão sem ser lido em voz alta a cada segundo.

### 3.9 `storageKey`, não `key`
`key` é reservado pelo React: `<Cooldown.Root key="...">` nunca chegaria como
prop. Esse problema apareceu no primeiro teste e motivou a troca de nome.

### 3.10 React 18 ou mais recente
O adapter usa `useSyncExternalStore`, que é nativo a partir do React 18. O
input-otp suporta desde o 16.8, mas suportar versões antigas exigiria o
pacote `use-sync-external-store/shim` como dependência. Isso está no roadmap,
se houver demanda.

## 4. API

```ts
useCooldown({
  storageKey: string,                // persistência e sincronização
  duration?: number | number[],      // segundos; array = backoff (padrão 30)
  maxAttempts?: number,
  expiresAfter?: number,             // segundos após o fim (padrão 900)
  storage?: StorageAdapter,          // padrão localStorage → memória
  onResend?: () => void | { retryAfter?, endsAt? } | Promise<…>,
  autoStart?: boolean,               // começa a contar se nada estiver persistido
  onReady?, onError?, now?,
}) => {
  status, remaining, endsAt, startedAt, attempt, attemptsLeft, canResend, error,
  trigger(): Promise<boolean>, start({ retryAfter?, endsAt?, countAttempt? }), reset(),
}
```

Componentes: `Cooldown.Root`, `Cooldown.Trigger`, `Cooldown.Value` e
`Cooldown.Announcer`. Também são exportados `CooldownContext` e
`useCooldownContext`.

O core, sem React, fica em `input-cooldown/core`:
`createCooldownStore`, `createLocalStorage`, `createMemoryStorage`,
`formatRemaining` e os helpers de tempo.

## 5. Estrutura do repositório

```
packages/input-cooldown/
  src/core/{types,time,storage,store}.ts   core sem React
  src/use-cooldown.ts                      useSyncExternalStore
  src/cooldown.tsx                         componentes compostos
  test/                                    vitest + jsdom (24 testes)
apps/playground/                           Vite + input-otp + servidor fake com 429
apps/website/                              site de docs (Next.js + next-intl, 5 idiomas)
```

O site segue a arquitetura de informação do Sonner e do input-otp, com um
visual minimalista (Tailwind v4, motion, fontes Geist e Geist Mono):
- **Landing** (`/`), sem moldura: as secções separam-se por espaço.
  - **Hero:** título, `npm install` com botão de copiar e uma demo ao vivo
    (input-otp + reenvio persistido). Por baixo aparecem os atributos que o
    `Cooldown.Trigger` renderiza naquele momento (`data-state`,
    `data-remaining`, `aria-disabled`, `aria-busy`).
  - **Wordmark em pixels**, só na hero: um canvas ligado ao mesmo cooldown.
    Apaga-se à medida que o tempo passa e, quando acaba, funciona como botão
    de reenvio.
  - **Uso** e **features em abas**, cada uma com a sua demo: Duration,
    Server-driven, Headless, In sync e Accessible (mostra o que o leitor de
    ecrã ouve).
  - **"Why not a setInterval?"** com uma comparação simulada lado a lado.
  - **Fecho** num painel próprio ("Stop resetting timers on F5.").
- **Docs:**
  - sidebar agrupada (Basics / API / Guides) com indicador animado;
  - sumário "On this page" em régua (vindo do portfólio), com scroll spy;
  - navegação anterior/próxima;
  - seletor de tema light/system/dark;
  - links para o npm e o GitHub no header e no footer.
- O código é destacado no build com shiki (temas claro e escuro por variável
  CSS), sem JavaScript de highlight no cliente.
- Os tokens de cor são variáveis CSS (claro/escuro) mapeadas para o Tailwind
  com `@theme inline`. As classes `.btn`, `.link-trigger` e `.slot` continuam a
  ser CSS simples de propósito: as demos mostram como estilizar o componente
  headless com `data-state` e `aria-disabled`.

### Internacionalização

- Idiomas: inglês (padrão, na raiz), `pt` (pt-PT), `es`, `fr` e `zh`
  (chinês simplificado). URLs: `/getting-started`, `/pt/getting-started`…
- **next-intl** para os textos curtos da interface (`apps/website/messages/*.json`)
  e um middleware que deteta o idioma do browser e redireciona `/` → `/pt`.
- **MDX por idioma** para o conteúdo das docs
  (`apps/website/src/content/<idioma>/<página>.mdx`). Uma página que falte
  num idioma cai para o inglês em vez de dar 404.
- Cada página tem `<html lang>` correto e links `hreflang`.
- Por causa do middleware, o site deixou de ser export estático: as páginas
  continuam pré-geradas no build, mas o deploy é um projeto Next.js normal
  (na Vercel, sem Output Directory personalizado).
- **Adicionar um idioma:** acrescentar o código em `src/i18n/routing.ts`,
  criar `messages/<código>.json` com as mesmas chaves do `en.json` e
  traduzir os MDX em `src/content/<código>/`.

## 6. Roadmap

- SSR com cookie: o servidor lê o estado e renderiza `counting` já no
  primeiro HTML. Hoje o primeiro HTML mostra `hydrating`.
- Adapters para Vue, Svelte e Solid, reaproveitando o core.
- `asChild` no Trigger, para compor com qualquer botão de design system.
- Exemplo pronto para o shadcn/ui, que foi o canal de adoção do input-otp.
- Shim para React 16.8/17.
- Site publicado em https://input-cooldown.vercel.app e pacote no npm
  (`input-cooldown`, 0.1.0).
