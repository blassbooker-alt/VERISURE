const navigationItems = [
  { to: "/home", label: "Início", detail: "Seu resumo e próximo passo", icon: "home", desktopGroup: "Hoje", primaryOrder: 0 },
  { to: "/workout", label: "Treinos", detail: "Registre suas atividades", icon: "workout", desktopGroup: "Hoje", activityHub: true },
  { to: "/activity", label: "Rotina", detail: "Treinos, alimentação e progresso", icon: "activity", primaryOrder: 1 },
  { to: "/nutrition", label: "Cardápio", detail: "Veja seu plano e acompanhe alimentação e água", icon: "nutrition", desktopGroup: "Hoje", activityHub: true },
  { to: "/progress", label: "Meu progresso", detail: "Veja seu histórico e suas metas", icon: "activity", desktopGroup: "Hoje", activityHub: true },
  { to: "/community", label: "Comunidade", detail: "Acesse as áreas sociais", icon: "community", desktopGroup: "Comunidade", primaryOrder: 2 },
  { to: "/feed", label: "Feed", detail: "Publicações da comunidade", icon: "message", desktopGroup: "Comunidade", communityHub: true },
  { to: "/reels", label: "FortalReels", detail: "Vídeos curtos de treino e bem-estar", icon: "play", desktopGroup: "Comunidade", communityHub: true },
  { to: "/communities", label: "Fortal Comunidades", detail: "Grupos públicos e privados", icon: "people", desktopGroup: "Comunidade", communityHub: true },
  { to: "/challenges", label: "Fortal Desafios", detail: "Participe e acompanhe desafios", icon: "ticket", desktopGroup: "Comunidade", communityHub: true },
  { to: "/people", label: "Pessoas", detail: "Encontre membros e profissionais", icon: "people", desktopGroup: "Comunidade", communityHub: true },
  { to: "/messages", label: "Mensagens", detail: "Suas conversas privadas", icon: "send", desktopGroup: "Comunidade", communityHub: true },
  { to: "/live", label: "Ao vivo", detail: "Treinos e encontros ao vivo", icon: "radio", desktopGroup: "Comunidade", communityHub: true },
  { to: "/agenda", label: "Fortal Agenda", detail: "Suas solicitações e atendimentos", icon: "ticket", desktopGroup: "Parceiros e serviços", moreGroup: "Parceiros", terms: ["agenda", "agendamento", "consulta", "atendimento"] },
  { to: "/ia", label: "Fortal IA", detail: "Orientação guiada pelas áreas do app", icon: "sparkles", desktopGroup: "Parceiros e serviços", moreGroup: "Parceiros", terms: ["ia", "inteligencia", "assistente", "ajuda"] },
  { to: "/connect", label: "Fortal Connect", detail: "Consentimento e registros de atividade", icon: "activity", desktopGroup: "Parceiros e serviços", moreGroup: "Parceiros", terms: ["connect", "saude", "health", "relógio", "passos"] },
  { to: "/benefits", label: "Fortal Benefícios", detail: "Saldo e regras de recompensas", icon: "sparkles", desktopGroup: "Parceiros e serviços", moreGroup: "Parceiros", terms: ["beneficios", "benefícios", "pontos", "recompensa", "cupons"] },
  { to: "/partner/gym", label: "Academias parceiras", detail: "Encontre academias cadastradas", icon: "building", desktopGroup: "Parceiros e serviços", moreGroup: "Parceiros", communityHub: false, terms: ["academia", "academias", "gym"] },
  { to: "/partner/personal", label: "Personal trainers", detail: "Profissionais de treino", icon: "workout", desktopGroup: "Parceiros e serviços", moreGroup: "Parceiros", terms: ["personal", "treinador", "treinadores", "coach"] },
  { to: "/partner/nutritionist", label: "Nutricionistas", detail: "Profissionais de nutrição", icon: "nutrition", desktopGroup: "Parceiros e serviços", moreGroup: "Parceiros", terms: ["nutricionista", "nutricionistas", "nutri", "alimentação"] },
  { to: "/creator", label: "FortalCreator", detail: "Programa de criadores", icon: "play", desktopGroup: "Conteúdo e loja", moreGroup: "Criadores e conteúdo", terms: ["creator", "criador", "criadores", "conteúdo"] },
  { to: "/studio", label: "Fortalfy Studio", detail: "Crie artes para compartilhar", icon: "brush", desktopGroup: "Conteúdo e loja", moreGroup: "Criadores e conteúdo", terms: ["studio", "estúdio", "arte", "artes"] },
  { to: "/academy", label: "Academia Fortalfy", detail: "Cursos e conteúdos", icon: "book", desktopGroup: "Conteúdo e loja", moreGroup: "Criadores e conteúdo", terms: ["academia", "academy", "curso", "cursos"] },
  { to: "/campaigns", label: "Campanhas", detail: "Campanhas oficiais Fortalfy", icon: "sparkles", desktopGroup: "Conteúdo e loja", moreGroup: "Criadores e conteúdo", terms: ["campanha", "campanhas", "oficial"] },
  { to: "/pass", label: "FortalPass", detail: "Explore academias e parceiros", icon: "ticket", desktopGroup: "Parceiros e serviços", moreGroup: "Explorar e benefícios", terms: ["pass", "passe", "benefícios", "beneficios"] },
  { to: "/food", label: "FortalFood", detail: "Cardápios publicados por parceiros", icon: "utensils", desktopGroup: "Parceiros e serviços", moreGroup: "Explorar e benefícios", terms: ["food", "comida", "restaurante", "restaurantes"] },
  { to: "/shop", label: "Loja", detail: "Catálogo de produtos FortalShop", icon: "bag", desktopGroup: "Parceiros e serviços", moreGroup: "Explorar e benefícios", terms: ["loja", "shop", "compras", "produtos"] },
  { to: "/profile", label: "Conta", detail: "Perfil e configurações", icon: "user", desktopGroup: "Conta", moreGroup: "Conta e trabalho profissional", primaryOrder: 4, terms: ["conta", "perfil", "meus dados"] },
  { to: "/notifications", label: "Notificações", detail: "Atualizações da conta", icon: "bell", desktopGroup: "Conta", terms: ["avisos", "alertas"] },
  { to: "/settings/notifications", label: "Preferências de notificação", detail: "Escolha o que receber", icon: "bell", desktopGroup: "Conta", terms: ["notificações", "preferências"] },
  { to: "/settings", label: "Configurações", detail: "Aparência e acessibilidade", icon: "settings", desktopGroup: "Conta", terms: ["ajustes", "tema", "acessibilidade"] },
  { to: "/professional", label: "Área profissional", detail: "Gerencie sua presença no Fortalfy", icon: "briefcase", desktopGroup: "Conta", moreGroup: "Conta e trabalho profissional", terms: ["profissional", "profissionais", "trabalho", "painel"] },
  { to: "/trainer", label: "Painel do personal", detail: "Agendamentos profissionais", icon: "workout", desktopGroup: "Conta" },
  { to: "/nutritionist", label: "Painel do nutricionista", detail: "Agendamentos profissionais", icon: "nutrition", desktopGroup: "Conta" },
  { to: "/partner/manage", label: "Gestão de parceiros", detail: "Cadastros e estabelecimentos", icon: "building", desktopGroup: "Conta" },
  { to: "/partner/checkins", label: "Acessos FortalPass", detail: "Registros da sua academia", icon: "ticket", desktopGroup: "Conta" },
  { to: "/earnings", label: "Ganhos", detail: "Resumo de pagamentos e repasses", icon: "wallet", desktopGroup: "Conta" },
  { to: "/more", label: "Descobrir", detail: "Encontre recursos e parceiros", icon: "more", primaryOrder: 3 },
];

const groupBy = (items, key, labelKey = "label") => {
  const groups = new Map();
  for (const item of items) {
    const name = item[key];
    if (!name) continue;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(item);
  }
  return [...groups].map(([title, groupedItems]) => ({
    title,
    items: groupedItems.map(item => ({
      to: item.to,
      label: item[labelKey],
      detail: item.detail,
      description: item.detail,
      icon: item.icon,
      terms: item.terms || [],
    })),
  }));
};

export const NAVIGATION_GROUPS = groupBy(navigationItems, "desktopGroup");
export const MORE_GROUPS = groupBy(navigationItems, "moreGroup");
export const MOBILE_PRIMARY_DESTINATIONS = navigationItems
  .filter(item => Number.isInteger(item.primaryOrder))
  .sort((first, second) => first.primaryOrder - second.primaryOrder)
  .map(({ to, label, icon }) => ({
    to,
    label: to === "/community" ? "Comunidade" : label,
    icon,
  }));
export const ACTIVITY_DESTINATIONS = navigationItems
  .filter(item => item.activityHub)
  .map(({ to, label, detail, icon }) => ({
    to,
    label,
    description: detail,
    icon: icon === "workout" ? "dumbbell" : icon === "nutrition" ? "apple" : icon,
  }));
export const COMMUNITY_DESTINATIONS = navigationItems
  .filter(item => item.communityHub)
  .map(({ to, label, detail, icon }) => ({
    to,
    label: label === "Mensagens" ? "Mensagens" : label,
    description: detail,
    icon: ({ message: "message", play: "play", people: "people", ticket: "ticket", send: "send", radio: "radio" })[icon] || icon,
  }));

const PRIMARY_ROUTE_GROUPS = [
  { destination: "/activity", routes: ["/activity", "/workout", "/nutrition", "/progress", "/trainer", "/checkin"] },
  { destination: "/nutrition", routes: ["/nutrition", "/curated"] },
  { destination: "/community", routes: ["/community", "/feed", "/reels", "/people", "/messages", "/live", "/stories", "/communities", "/challenges"] },
  { destination: "/profile", routes: ["/profile", "/settings", "/notifications", "/earnings", "/professional", "/admin"] },
  { destination: "/more", routes: ["/more", "/activity", "/food", "/pass", "/shop", "/cart", "/partner", "/creator", "/campaigns", "/academy", "/studio", "/hire", "/profile", "/settings", "/notifications", "/earnings", "/professional", "/admin"] },
];

export function getMobilePrimaryDestination(pathname) {
  const group = PRIMARY_ROUTE_GROUPS.find(({ routes }) => routes.some(
    route => pathname === route || pathname.startsWith(`${route}/`),
  ));
  return group?.destination || "/home";
}

const APPROVED_PROFESSIONAL_ROUTES = {
  personal: ["/trainer"],
  nutricionista: ["/nutritionist"],
  academia: ["/partner/manage", "/partner/checkins"],
  marca: ["/partner/manage"],
  restaurante: ["/partner/manage"],
  vendedor: ["/partner/manage"],
  empresa: ["/partner/manage"],
  influenciador: [],
};

export function isApprovedProfessionalProfile(profile) {
  return profile?.partnerApproved === true
    && Object.prototype.hasOwnProperty.call(APPROVED_PROFESSIONAL_ROUTES, profile.kind);
}

export function getApprovedProfessionalNavigationRoutes(profile) {
  if (!isApprovedProfessionalProfile(profile)) return [];
  return APPROVED_PROFESSIONAL_ROUTES[profile.kind];
}

export function filterNavigationGroups(groups, profile) {
  const allowedRoutes = new Set(getApprovedProfessionalNavigationRoutes(profile));
  const approvalRequiredRoutes = new Set([...Object.values(APPROVED_PROFESSIONAL_ROUTES).flat(), "/earnings"]);
  return groups
    .map(group => ({
      ...group,
      items: group.items.filter(item => !approvalRequiredRoutes.has(item.to) || allowedRoutes.has(item.to)),
    }))
    .filter(group => group.items.length > 0);
}

function normalizeSearchText(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").trim();
}

export function filterMoreGroups(groups, query) {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return groups;
  return groups
    .map(group => ({
      ...group,
      items: group.items.filter(item => normalizeSearchText([
        item.label,
        item.description,
        ...(item.terms || []),
      ].join(" ")).includes(normalizedQuery)),
    }))
    .filter(group => group.items.length > 0);
}
