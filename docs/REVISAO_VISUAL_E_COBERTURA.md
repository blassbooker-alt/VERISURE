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
