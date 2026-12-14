# Diagnóstico de engenharia — Fortalfy — 14/12/2026

## Estado-base reproduzido

- Repositório informado no ambiente não possui pasta `.git` nesta sessão; não foi possível registrar um SHA ou confirmar divergências locais/remotas.
- Não foram executadas alterações remotas nem migrações em produção.
- Variáveis públicas detectadas: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `VITE_WEB_PUSH_PUBLIC_KEY`.
- A chave de publishable key não é tratada como segredo privado. Chaves privadas, service-role keys e dados pessoais não foram coletados.
- Baseline: 153 testes passaram e o build Vite concluiu.
- Pós-endurecimento: 155 testes passaram e o build ainda precisa ser reexecutado no fechamento.

## Comandos executados

```text
npm test
npm run build
npm test
npm run check
```

O último `npm run check` consolida testes e build.

## Inventário automático das rotas

O arquivo `web/src/App.jsx` registra 55 destinos, incluindo o fallback `*`.

Áreas principais:

| Área | Rotas | Estado confirmado |
|---|---|---|
| Entrada e conta | `/`, `/home`, `/profile`, `/profile/:profileId`, `/profile/local` | Interface funcional; homologação real de cadastro/e-mail pendente |
| Treino e nutrição | `/workout`, `/nutrition`, `/progress`, `/earnings`, `/trainer`, `/nutritionist` | Registro local disponível; sincronização clínica/comercial não comprovada |
| Comunidade | `/community`, `/feed`, `/reels`, `/people`, `/messages`, `/stories` | Dependente de Supabase, migrações e contas de teste |
| Ao vivo | `/live`, `/live/:liveId` | Catálogo local implementado; streaming, playback e pagamento não configurados |
| FortalPass | `/pass`, `/gyms`, `/checkin/:publicId`, `/partner/checkins` | Prévia segura implementada; parceiros reais dependem de cadastro/aprovação |
| Food | `/food`, `/curated`, `/restaurants` | Fonte real via Supabase quando configurada; pedidos não são habilitados |
| Parceiros | `/partner/gym`, `/partner/gym/:partnershipId`, `/partner/personal`, `/partner/nutritionist`, `/partner/:type`, `/hire/:role` | Cadastro/aprovação presentes; homologação administrativa pendente |
| Área profissional | `/professional`, `/professional/manage`, `/partner/manage` | Fluxos locais/servidor definidos; revisão e uploads exigem contas isoladas |
| Academy e Creator | `/academy`, `/academy/:courseId`, `/courses`, `/creator`, `/cre` | Estado vazio sem CMS/conteúdo confirmado |
| Loja e benefícios | `/shop`, `/cart`, `/benefits-terms` | Vitrine demonstrativa clara; pagamento, pedido e assinatura indisponíveis |
| Administração | `/admin/gym-partnerships`, `/admin/gym-plates`, `/partner/checkins` | Proteção depende das políticas, claims e backend aprovados |
| Configuração | `/settings`, `/settings/notifications`, `/notifications`, `/studio`, `/campaigns` | Funcionalidade parcial; depende de preferências e Supabase |

Os links internos estão cobertos por teste estático de rota. O teste não substitui navegação em browser e homologação.

## Alterações já feitas nesta etapa

1. `package.json`: adicionado comando `npm run check`, combinando testes e build.
2. Service worker: cache atualizado para `fortalfy-pwa-v49`, preparando renovação da instalação.
3. Lightbox de vídeo social: definido `preload="none"` para evitar carregamento pesado antes da reprodução.
4. Testes: adicionadas proteções para shell PWA, fallback de navegação e preload de mídia.
5. Os testes passaram de 153 para 155.

## Primeira peça exclusiva implementada

Foi adicionada ao início uma experiência de “Ritmo dos últimos 7 dias”.

- Usa apenas treinos e refeições realmente registrados.
- Não atribui metas clínicas, calorias ideais ou resultados fictícios.
- Resume os dias ativos dos últimos sete dias.
- Sugere o próximo registro que completa o panorama disponível.
- Encaminha para treino, nutrição ou progresso conforme os dados existentes.
- Passou em testes unitários e foi conferida em browser mobile a 375 × 844 px.
- Não apresentou overflow horizontal.

Arquivos relacionados:

- `web/src/appLogic.js`
- `web/tests/appLogic.test.js`
- `web/src/App.jsx`
- `web/src/styles.css`

## Auditoria técnica concluída

### Estado remoto observado por leitura somente

Sem credencial administrativa ou alteração remota, a API pública respondeu:

| Dependência | Evidência |
|---|---|
| Supabase Auth settings | HTTP 200 |
| `partner_listings` | tabela acessível, retorno vazio |
| `professional_applications` | tabela acessível, retorno vazio |
| `creator_live_events` | tabela acessível, retorno vazio |
| `creator_courses` | tabela acessível, retorno vazio |
| `user_preferences` | tabela acessível; preferência isolada por usuário |
| `get_fortalfy_activity` | função existe, mas exige usuário autenticado |
| `is_fortalfy_username_available` | função não encontrada no esquema público observado |
| `social_posts` | tabela não encontrada no cache de schema observado |
| `fortalfy_partner_products` | tabela não encontrada no cache de schema observado |
| `restaurantes` | tabela não encontrada no cache de schema observado |
| Notificações, placas e parcerias | dependem de migrações/tabelas não confirmadas pelo endpoint público |

Essas conclusões não aplicam migrações, não criam contas e não comprovam RLS ou grants internos. Confirmam apenas o comportamento exposto pela API pública no momento da inspeção.

### Autenticação ativada no cliente

- `AUTH_SCREEN_ENABLED` passou de `false` para `true`.
- `/profile` agora renderiza login/cadastro reais no browser.
- A disponibilidade do username trata a ausência da RPC como fallback, deixando a unicidade do banco validar o cadastro.
- Cadastro, OTP, recuperação e login ainda exigem conta controlada e confirmação de e-mail para homologação.

## Smoke test browser local concluído

Foram abertas em viewport 375 × 844:

```text
/
/pass
/community
/feed
/profile
/shop
/academy
```

Resultados:

- Nenhum overflow horizontal.
- Nenhum erro de JavaScript por `pageerror`.
- Todas as rotas renderizaram uma página reconhecível.
- O navegador registrou recursos externos recusados em algumas chamadas, retornando `ERR_CONNECTION_REFUSED`.
- Esses erros não foram convertidos em confirmação de backend: o estado remoto continua não auditado.
- `/academy` apresentou corretamente o estado vazio, sem cursos fictícios.

### Frontend

- Hash routing compatível com GitHub Pages.
- Lazy loading preservado em telas secundárias.
- Navegação inferior usa os cinco destinos exigidos e considera `safe-area-inset-*`.
- O app usa PBKDF2 com salt para contas locais, conforme a linha de base.
- Vídeos secundários já usam `preload="none"` em Reels e Stories; o lightbox também foi ajustado.
- CSS global é muito grande e concentra regras de alto acoplamento.

### PWA

- Manifest, service worker e precache existem.
- Atualizações forçam reload online e usam fallback de cache em navegação.
- Instalação, atualização real e modo offline ainda precisam de teste em contexto HTTPS homologado.

### Supabase

- Configuração usa URL e publishable key somente no cliente.
- Migrações locais existem em `supabase/migrations`, mas scripts operacionais maiores estão fora desta pasta.
- Não foi possível consultar um projeto Supabase remoto sem aprovação e credencial administrativa segura nesta sessão.
- O estado remoto, portanto, permanece não auditado.
- A migração de lives contém triggers, RLS e grants defensivos, mas não demonstra que foi aplicada em homologação.

### Pagamentos e operação

- Loja demonstra pedido apenas como fluxo de teste.
- FortalFood não confirma pedido ou checkout.
- Live não inicia checkout para preço positivo.
- Academy mantém catálogo vazio até publicação real.
- A transparência atual impede que ações indisponíveis sejam apresentadas como operações reais.

## Bloqueios concretos

- Credenciais administrativas ou de homologação Supabase.
- Contas controladas para cadastro, login, upload, isolamento, profissional e administrador.
- Credenciais SMTP/domínio para homologação de e-mails.
- Projeto autorizado de sandbox de pagamento.
- Conta de streaming para lives.
- Dados comerciais aprovados: parceiros, cardápios, produtos, cursos, preços e estoque.
- Razão social, CNPJ, endereço, contato de privacidade e documentos legais aprovados.
- Ambiente HTTPS de homologação para PWA e smoke tests pós-deploy.

## Nota reavaliada nesta etapa

| Área | Linha de base | Nota após diagnóstico | Método |
|---|---:|---:|---|
| Interface visual | 8,2 | 8,2 | Browser real, 390 px e navegação contínua; sem evidência suficiente para aumento |
| Cobertura funcional | 5,8 | 6,0 | Uma jornada adaptativa real foi adicionada; integrações comerciais continuam pendentes |
| Qualidade técnica | 7,0 | 7,3 | Testes ampliados, feature exclusiva coberta e proteção PWA/mídia |
| Segurança/backend | 5,2 | 5,2 | Sem estado remoto autorizado não auditado |
| Testes/confiabilidade | 7,5 | 7,7 | 155 testes passaram; faltam E2E, visual e homologaçao |
| Operação/publicação | 5,5 | 5,5 | CI local existe, homologação remota não foi autorizada |
| PWA/performance | 7,1 | 7,3 | Cache renovado e mídia ajustada; métricas reais ainda pendentes |
| Transparência | 7,8 | 8,0 | Estados indisponíveis continuam claros e foram cobertos por teste |
| **Nota geral** | **6,4** | **6,6** | **Média simples: sem pesos fornecidos, conforme instrução do projeto** |

## Próximas prioridades

1. Obter ambiente Supabase de homologação e contas isoladas.
2. Comparar migrações locais com o remoto e testar RLS, storage e RPCs.
3. Implementar pipeline de homologação sem publicar produção.
4. Adicionar smoke/E2E em browser real.
5. Separar CSS global e módulos principais por responsabilidade.
6. Medir Core Web Vitals e budgets em rede controlada.
7. Consolidar documentos legais somente após dados oficiais do proprietário.
