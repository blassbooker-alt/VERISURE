export const MOBILE_PRIMARY_DESTINATIONS = [
  { to: "/home", label: "Início", icon: "home" },
  { to: "/workout", label: "Treinos", icon: "workout" },
  { to: "/nutrition", label: "Nutrição", icon: "nutrition" },
  { to: "/community", label: "Comunidade", icon: "community" },
  { to: "/more", label: "Mais", icon: "more" },
];

export const COMMUNITY_DESTINATIONS = [
  { to: "/feed", label: "Feed", description: "Publicações da comunidade", icon: "message" },
  { to: "/reels", label: "FortalReels", description: "Vídeos curtos de treino e bem-estar", icon: "play" },
  { to: "/people", label: "Pessoas", description: "Encontre membros e profissionais", icon: "people" },
  { to: "/messages", label: "Mensagens", description: "Suas conversas", icon: "send" },
  { to: "/live", label: "Ao vivo", description: "Treinos e encontros ao vivo", icon: "radio" },
];

export const MORE_GROUPS = [
  {
    title: "Parceiros",
    items: [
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
  return groups
    .map(group => group.title === "Área profissional"
      ? {
          ...group,
          items: group.items.filter(item => item.to === "/professional" || allowedRoutes.has(item.to)),
        }
      : group)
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
