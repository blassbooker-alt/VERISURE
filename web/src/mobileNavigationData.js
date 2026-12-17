export const MOBILE_PRIMARY_DESTINATIONS = [
  { to: "/home", label: "Início", icon: "home" },
  { to: "/workout", label: "Treinos", icon: "workout" },
  { to: "/nutrition", label: "Nutrição", icon: "nutrition" },
  { to: "/community", label: "Comunidade", icon: "community" },
  { to: "/more", label: "Mais", icon: "more" },
];

export const ACTIVITY_DESTINATIONS = [
  { to: "/workout", label: "Treinos", description: "Registre suas atividades", icon: "dumbbell" },
  { to: "/nutrition", label: "Diário alimentar", description: "Acompanhe suas refeições", icon: "apple" },
  { to: "/progress", label: "Meu progresso", description: "Veja seu histórico e suas metas", icon: "activity" },
];

const PRIMARY_ROUTE_GROUPS = [
  {
    destination: "/workout",
    routes: ["/workout", "/progress", "/trainer", "/checkin"],
  },
  {
    destination: "/nutrition",
    routes: ["/nutrition", "/curated"],
  },
  {
    destination: "/community",
    routes: ["/community", "/feed", "/reels", "/people", "/messages", "/live", "/stories"],
  },
  {
    destination: "/more",
    routes: [
      "/more", "/food", "/pass", "/shop", "/cart", "/partner/gym", "/partner/personal",
      "/partner/nutritionist", "/creator", "/campaigns", "/academy", "/studio", "/hire",
      "/profile", "/settings", "/notifications", "/earnings", "/professional", "/partner/manage",
      "/partner/checkins", "/admin", "/nutritionist",
    ],
  },
];

export function getMobilePrimaryDestination(pathname) {
  const group = PRIMARY_ROUTE_GROUPS.find(({ routes }) => routes.some(
    route => pathname === route || pathname.startsWith(`${route}/`),
  ));
  return group?.destination || "/home";
}

export const COMMUNITY_DESTINATIONS = [
  { to: "/feed", label: "Feed", description: "Publicações da comunidade", icon: "message" },
  { to: "/reels", label: "FortalReels", description: "Vídeos curtos de treino e bem-estar", icon: "play" },
  { to: "/communities", label: "Fortal Comunidades", description: "Grupos públicos e privados", icon: "people" },
  { to: "/challenges", label: "Fortal Desafios", description: "Participe e acompanhe desafios", icon: "ticket" },
  { to: "/people", label: "Pessoas", description: "Encontre membros e profissionais", icon: "people" },
  { to: "/messages", label: "Mensagens", description: "Suas conversas", icon: "send" },
  { to: "/live", label: "Ao vivo", description: "Treinos e encontros ao vivo", icon: "radio" },
];

export const MORE_GROUPS = [
  {
    title: "Parceiros",
    items: [
      { to: "/agenda", label: "Fortal Agenda", description: "Suas solicitações e atendimentos", icon: "ticket", terms: ["agenda", "agendamento", "consulta", "atendimento"] },
      { to: "/ia", label: "Fortal IA", description: "Orientação guiada pelas áreas do app", icon: "sparkles", terms: ["ia", "inteligencia", "assistente", "ajuda"] },
      { to: "/connect", label: "Fortal Connect", description: "Consentimento e registros de atividade", icon: "activity", terms: ["connect", "saude", "health", "relógio", "passos"] },
      { to: "/benefits", label: "Fortal Benefícios", description: "Saldo e regras de recompensas", icon: "sparkles", terms: ["beneficios", "benefícios", "pontos", "recompensa", "cupons"] },
      { to: "/partner/gym", label: "Academias parceiras", description: "Encontre academias cadastradas", icon: "building", terms: ["academia", "academias", "gym"] },
      { to: "/partner/personal", label: "Personal trainers", description: "Profissionais de treino", icon: "dumbbell", terms: ["personal", "treinador", "treinadores", "coach"] },
      { to: "/partner/nutritionist", label: "Nutricionistas", description: "Profissionais de nutrição", icon: "apple", terms: ["nutricionista", "nutricionistas", "nutri", "alimentação"] },
    ],
  },
  {
    title: "Criadores e conteúdo",
    items: [
      { to: "/creator", label: "FortalCreator", description: "Programa de criadores", icon: "play", terms: ["creator", "criador", "criadores", "conteúdo"] },
      { to: "/studio", label: "Fortalfy Studio", description: "Crie artes para compartilhar", icon: "brush", terms: ["studio", "estúdio", "arte", "artes"] },
      { to: "/academy", label: "Academia Fortalfy", description: "Cursos e conteúdos", icon: "book", terms: ["academia", "academy", "curso", "cursos"] },
      { to: "/campaigns", label: "Campanhas", description: "Campanhas oficiais Fortalfy", icon: "sparkles", terms: ["campanha", "campanhas", "oficial"] },
    ],
  },
  {
    title: "Explorar e benefícios",
    items: [
      { to: "/pass", label: "FortalPass", description: "Explore academias e parceiros", icon: "ticket", terms: ["pass", "passe", "benefícios", "beneficios"] },
      { to: "/food", label: "FortalFood", description: "Cardápios publicados por parceiros", icon: "utensils", terms: ["food", "comida", "restaurante", "restaurantes"] },
      { to: "/shop", label: "Loja", description: "Produtos disponíveis na FortalShop", icon: "bag", terms: ["loja", "shop", "compras", "produtos"] },
    ],
  },
  {
    title: "Conta e trabalho profissional",
    items: [
      { to: "/professional", label: "Área profissional", description: "Gerencie sua presença no Fortalfy", icon: "briefcase", terms: ["profissional", "profissionais", "trabalho", "painel"] },
      { to: "/profile", label: "Meu perfil", description: "Seu perfil e suas publicações", icon: "user", terms: ["conta", "perfil", "meus dados"] },
    ],
  },
];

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
