# Revisão visual e cobertura Fortalfy

Data da validação: 22/11/2026  
Aplicação: `web` (React + Vite, navegação por hash)

## Inventário antes das alterações

- O app já tinha uma base escura verde-floresta, o verde-lima como cor principal, navegação compartilhada e estilos responsivos.
- A linguagem visual era parcialmente centralizada: havia tokens globais, mas `styles.css` também acumulava regras por módulo e refinamentos sobrepostos. As telas de criação, parceiros, alimentação e loja têm estruturas próprias.
- A FortalShop misturava uma vitrine ilustrativa com produtos de parceiros publicados. O preço e as ações do catálogo de exemplo não ficavam claros o bastante como demonstração; os estados de carregamento, erro e catálogo parceiro vazio não tinham apresentação consistente.
- No FortalFood sem sessão, o CTA de entrada levava ao Feed, sem voltar ao cardápio pretendido depois da autenticação.
- O treino já informa que os dados registrados são locais no navegador. Essa informação foi preservada.
- O símbolo e o logotipo oficiais não foram editados.

## Alterações realizadas

- FortalShop agora separa visual e semanticamente o marketplace publicado da vitrine demonstrativa. Os itens de exemplo identificam demonstração e preço ilustrativo nos cartões, sugestões, detalhes e sacola; nenhuma ação de demonstração é apresentada como pedido real.
- O marketplace só mostra itens carregados da tabela de produtos parceiros. Carregamento, erro com tentativa de repetir e estado vazio ficam explícitos. Não foram adicionados vendedores ou produtos fictícios.
- Busca e categorias consideram produtos publicados e demonstrativos. Cada lista continua separada, e a vitrine inferior deixa explícito que não representa oferta ativa.
- O acesso ao FortalFood aponta para a autenticação com `returnTo=/food`. Login por senha, cadastro com sessão, confirmação por código e retorno do Google preservam o destino com validação de caminho interno.
- Foi adicionada uma camada CSS compartilhada com tokens de espaçamento, raios, largura de conteúdo, foco e superfícies para estados da loja, mantendo suporte ao modo de alto contraste.

Arquivos tocados nesta tarefa: [App.jsx](../web/src/App.jsx), [FortalShop.jsx](../web/src/FortalShop.jsx), [SocialScreens.jsx](../web/src/SocialScreens.jsx), [main.jsx](../web/src/main.jsx) e [design-system.css](../web/src/design-system.css). O CSS global anterior permanece em [styles.css](../web/src/styles.css).

## Cobertura de rotas

Foi feita navegação automatizada pelas 53 entradas de rota do `App.jsx`, em 1440 px e 360 px (106 verificações de largura do documento). Nenhuma apresentou rolagem horizontal acidental; todas renderizaram conteúdo. As rotas parametrizadas receberam valores de teste, não registros reais. Isso valida a montagem e a composição dos estados acessíveis sem sessão, mas não valida permissões, dados privados nem fluxos de conta autenticada.

| Área | Rotas incluídas |
| --- | --- |
| Entrada e conteúdo | `/`, `/home`, `/campaigns`, `/benefits-terms` |
| Comunidade | `/feed`, `/pass`, `/reels`, `/people`, `/messages`, `/stories` |
| Criadores e alimentação | `/creator`, `/cre`, `/food`, `/curated` |
| Academias e FortalPass | `/partner/gym`, `/partner/gym/:partnershipId`, `/admin/gym-partnerships`, `/checkin/:publicId`, `/partner/checkins`, `/admin/gym-plates`, `/gyms` |
| Conta e rotina | `/profile`, `/profile/:profileId`, `/profile/local`, `/workout`, `/nutrition`, `/progress`, `/results`, `/earnings` |
| Conteúdo e notificações | `/academy`, `/academy/:courseId`, `/courses`, `/live`, `/live/:liveId`, `/settings`, `/settings/notifications`, `/notifications` |
| Profissionais e parceiros | `/partner/manage`, `/professional`, `/professional/manage`, `/partner/personal`, `/partner/personal/:profileId`, `/partner/nutritionist`, `/partner/nutritionist/:profileId`, `/partner/:type`, `/hire/:role`, `/trainer`, `/nutritionist` |
| Loja e criação | `/shop`, `/cart`, `/studio`, `/restaurants` |
| Fallback | `*` (endereço não encontrado) |

Observações de interpretação:

- `/stories` redirecionou para `/feed` sem sessão, conforme o comportamento condicional da rota.
- Os aliases (`/cre`, `/curated`, `/profile/local`, `/gyms`, `/courses`, `/academy/:courseId`, `/restaurants`, `/results`) foram observados seguindo seus destinos configurados.
- Painéis de profissional, administração, mensagens, perfil, notificações, conteúdo protegido e funções FortalPass não foram autenticados com contas de cada papel. Seus dados, permissões e ações de backend permanecem sem validação nesta rodada.
- O primeiro teste de `/checkin/:publicId` usou `demo`, que não é UUID válido para o backend atual e recebeu HTTP 400 (`22P02`). Depois, um UUID sintaticamente válido sem cadastro mostrou a mensagem “Esta placa não está cadastrada no FortalPass.” Sem um identificador público real autorizado, o fluxo de acesso não pôde ser validado ponta a ponta.

## Responsividade e interações observadas

- FortalShop foi verificada em 1440, 1024, 768, 390 e 360 px. O documento não excedeu a largura disponível em nenhum desses tamanhos.
- As 53 rotas foram verificadas a 1440 e 360 px. A checagem foi de composição e largura, não uma revisão pixel a pixel de cada componente em todos os cinco tamanhos.
- Na FortalShop, o filtro de Nutrição selecionou 9 itens demonstrativos; a busca por “whey” reduziu a vitrine demonstrativa a 1 item e exibiu o marcador “Demonstração”. O marketplace estava vazio durante a inspeção e apresentou o estado vazio correspondente.
- No FortalFood, o CTA apontou para `#/profile?returnTo=%2Ffood`; a tela de autenticação carregou com os campos de email e senha. O envio real de credenciais, a confirmação de email/código e o retorno após autenticação não foram executados, pois exigem acesso a uma conta válida.
- Não foram executadas compras, pagamentos, gravações de conta, alterações de dados privados ou ações administrativas.

## Testes e limites

- `npm.cmd test`: 146 testes passaram, 0 falharam.
- `npm.cmd run build`: compilação de produção concluída.
- Navegação de 53 rotas em desktop e celular: 106 verificações, 0 larguras horizontais excedidas, 0 rotas em branco.
- Interação de filtro e busca na loja e verificação do destino de autenticação do FortalFood concluídas.
- O contraste foi calculado para tokens representativos, não para cada combinação real de texto e superfície em todas as rotas: texto principal `17,74:1`, texto secundário `10,17:1`, texto escuro no lima `14,53:1`, foco lima-claro no fundo `15,86:1`, borda funcional no fundo `3,37:1`. Não foi executada auditoria automatizada WCAG completa.
- A captura de screenshots antes/depois não pôde ser produzida neste ambiente: a ferramenta de captura disponível não retornou imagem ou arquivo, e a automação nativa do navegador estava indisponível. A inspeção usou árvore de acessibilidade, conteúdo renderizado e métricas DOM; não há evidência visual exportada anexada.
- A conta autenticada e os registros de parceiros estavam indisponíveis. Isso limita a validação de dados reais, permissões, serviços externos e rotas que dependem de registros existentes.

Esta revisão não declara cobertura total nem conformidade WCAG global. Os estados que dependem de login, dados de parceiros, permissões administrativas ou identificadores reais precisam de validação em uma sessão com contas e registros apropriados.

## Atualização: reduzindo o excesso de branco

Em 13/12/2026, a avaliação de 13 telas representativas identificou duas causas principais: uma regra mobile forçava o fundo do app para branco, e definições de tema posteriores mantinham cartões e navegação quase brancos.

Após novo feedback de que o verde-menta ainda parecia azul, desloquei a paleta para um verde claro mais evidente, preservando a luminosidade: fundo (`#e5f0d8`), cartões (`#f0f7e9`) e superfícies secundárias (`#d6e7c7`). A navegação inferior do tema claro agora usa verde-floresta escuro, rótulos claros e destaque ativo lima, separando-a visualmente do restante do app. O tema escuro e o alto contraste não foram alterados.

As 13 rotas representativas foram verificadas em 390 px e os cinco destinos principais em 1440 px, sem overflow horizontal; esta última correção de cor foi conferida visualmente na tela Comunidade a 390 px. Nas superfícies analisadas, os cartões não usam branco puro. Contraste calculado no tema claro: texto principal 13,02:1 e texto secundário 6,28:1 sobre os cartões; borda 2,94:1. Claro e escuro foram conferidos em telas representativas; o modo de alto contraste foi checado pontualmente, sem auditoria WCAG completa.

Validação desta rodada: `npm.cmd test` (153 testes, 0 falhas) e `npm.cmd run build` concluídos. As medições de contraste são referências e não substituem uma auditoria de acessibilidade.

## Atualização: navegação mobile Fortalfy V2

Em 13/12/2026, foi implementada a nova organização mobile, preservando as rotas e os serviços existentes:

- A barra inferior passou a ter cinco destinos: Início, Treinos, Nutrição, Comunidade e Mais. Em celular, usa safe area e um indicador ativo que não depende apenas da cor.
- `/community` reúne Feed, FortalReels, Pessoas, Mensagens e Ao vivo. `/more` agrupa parceiros, criadores, benefícios e conta, com busca por nome e sinônimos.
- Início usa contagens e registros de atividade existentes; não mostra métricas zeradas como se fossem progresso. Atividade recente leva ao diário correspondente, e o estado informa se os dados estão sincronizados ou apenas no navegador.
- A aparência clara agora é o padrão para novas preferências, com opção escura ainda disponível em Configurações. A preferência foi versionada para não interpretar o antigo tema escuro forçado como escolha explícita.
- Treinos e Nutrição mantêm seus formulários, histórico e vínculo com a conta; a indicação de sincronização foi aproximada dos registros.

Validação desta atualização: `npm test` (153 testes, 0 falhas) e `npm run build` concluídos no projeto `web`. Início, Treinos, Nutrição, Comunidade e Mais foram verificados nas larguras 320, 360, 390, 430, 768, 1280 e 1440 px (35 combinações), sem overflow horizontal. A checagem de DOM confirmou o cabeçalho sem sobreposição, a marca centralizada, alvos de cabeçalho de 44 px e os cinco rótulos da navegação sem corte; no celular, o último conteúdo permaneceu acima da navegação inferior.

Também foram exercitados o registro de treino e o resumo semanal, o diário de nutrição, a busca por “coach” (que encontra Personal trainers) e os cinco destinos do hub Comunidade. Os registros de teste foram removidos do armazenamento local ao final. A tela de login continua preservada, mas desativada pela configuração `AUTH_SCREEN_ENABLED`; sem sessão, `/profile` retorna a Início e não apresenta campos de senha. A alternância entre temas claro e escuro havia sido testada na rodada anterior. Não foi feita uma auditoria WCAG completa nem uma validação autenticada dos serviços de backend.

## Atualização: legibilidade e Nutrição

Em 13/12/2026, foi corrigida a escala tipográfica excessivamente reduzida na tela Nutrição, refinados seus cartões e superfícies conforme os tokens do tema e ajustado o layout em tablets. Os títulos das cinco áreas principais foram uniformizados. As imagens locais existentes das refeições foram mantidas, sem dependência de imagens externas.

Nutrição foi verificada em 320, 360, 390, 430, 620, 768, 1024 e 1440 px, sem overflow horizontal; também foram exercitados o registro e remoção de alimento, a troca de data e o carregamento das imagens. A aparência clara e escura foi conferida: os cartões, textos e seletor de data acompanharam o tema. A preferência de tema de convidado usada no teste foi removida ao final para manter o padrão claro.

Validação final: `npm.cmd test` (153 testes, 0 falhas) e `npm.cmd run build` concluídos. A revisão visual cobre as cinco áreas principais; as demais rotas não receberam uma nova auditoria visual completa nesta etapa. Alto contraste, autenticação e serviços que dependem de dados reais continuam fora desta validação.

## Atualização: sistema visual mobile Verde Premium

A camada compartilhada foi alinhada à identidade solicitada, com verde profundo `#003D2B`, verde institucional `#075B3B`, verde `#168447` e lima `#A8EF32`. Após o feedback de que as telas estavam brancas demais, o fundo passou para um verde-neutro claro (`#EDF4E9`) e as superfícies para tons suaves (`#F7FAF5` e `#EAF2E7`), mantendo cartões brancos apenas onde a leitura ou os formulários se beneficiam desse contraste. Áreas de destaque mantêm fotografias locais e verdes escuros de forma estratégica. Nenhuma imagem externa foi adicionada.

A navegação inferior voltou ao verde profundo, com ícones e rótulos claros e estado selecionado em lima, preservando o padrão anterior solicitado pelo usuário também nas telas profissionais e de comunidade. Foram ajustados pontos em que a cascata antiga ainda contrariava o padrão, como os painéis de Treinos, o cabeçalho do Feed, os gráficos de desempenho e a FortalShop. A aplicação das mudanças ficou restrita à apresentação; rotas, autenticação, backend, banco de dados e regras de negócio foram preservados. A tela de login continua mantida e desativada pela configuração já existente.

Validação desta etapa:

- `npm.cmd test`: 153 testes aprovados, 0 falhas.
- `npm.cmd run build`: compilação de produção concluída.
- 55 caminhos, incluindo rotas parametrizadas, aliases e fallback, renderizaram conteúdo sem overflow horizontal a 360 px.
- Início, Treinos, Nutrição, Comunidade, Mais e FortalShop foram verificadas a 320 px; não houve overflow nem rótulos cortados na navegação.
- Revisão visual manual em Início, Treinos, Nutrição, Meu desempenho, Feed/Comunidade, Mais, FortalShop, FortalFood, Studio e cadastro profissional.

O smoke test cobre a montagem e a largura das páginas em estados sem autenticação; não valida dados reais, permissões, integrações nem todos os estados de contas profissionais. Não foi feita auditoria WCAG completa.
