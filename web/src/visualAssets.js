import { publicAsset } from "./assetPath.js";

export const FORTALFY_VISUAL_ASSETS = Object.freeze({
  homeWellness: Object.freeze({
    src: publicAsset("fortalfy/campaign-refresh/home_hero_editorial_desktop_16_9.jpeg"),
    alt: "Homem e mulher usando a coleção esportiva da Fortalfy.",
    decorative: false,
    width: 1600,
    height: 900,
  }),
  communityJourney: Object.freeze({
    src: publicAsset("fortalfy/generated/community-group-phone.jpg"),
    alt: "Ilustração fotográfica de praticantes usando roupas Fortalfy em uma academia de Fortaleza.",
    width: 1536,
    height: 1024,
  }),
});

export const FORTALFY_WORKOUT_ASSETS = Object.freeze({
  hero: Object.freeze({
    src: publicAsset("fortalfy/campaign-refresh/workout_hero_treinos_mobile_3_4.jpeg"),
    alt: "Homem com camiseta esportiva Fortalfy em ambiente de treino.",
    width: 1200,
    height: 1600,
    source: "Fortalfy editorial campaign",
  }),
  strength: Object.freeze({
    src: publicAsset("fortalfy/generated/strength-phone.jpg"),
    alt: "Foto ilustrativa de treino de força com roupa esportiva Fortalfy.",
    width: 1536,
    height: 1024,
    source: "Fortalfy photo pack",
  }),
  cardio: Object.freeze({
    src: publicAsset("fortalfy/generated/cardio-phone.jpg"),
    alt: "Foto ilustrativa de corrida na orla com roupa esportiva Fortalfy.",
    width: 1536,
    height: 1024,
    source: "Fortalfy photo pack",
  }),
  mobility: Object.freeze({
    src: publicAsset("fortalfy/generated/mobility-phone.jpg"),
    alt: "Foto ilustrativa de mobilidade usando roupa esportiva Fortalfy.",
    width: 1536,
    height: 1024,
    source: "Fortalfy photo pack",
  }),
  gym: Object.freeze({
    src: publicAsset("fortalfy/generated/gym-interior-phone.jpg"),
    alt: "Ambiente ilustrativo de academia; não representa uma unidade parceira específica.",
    width: 1536,
    height: 1024,
    source: "Fortalfy photo pack",
  }),
  professional: Object.freeze({
    src: publicAsset("fortalfy/generated/coaching-phone.jpg"),
    alt: "Foto ilustrativa de uma treinadora orientando um aluno com roupa Fortalfy.",
    width: 1536,
    height: 1024,
    source: "Fortalfy photo pack",
  }),
  community: Object.freeze({
    src: publicAsset("fortalfy/generated/community-portrait-phone.jpg"),
    alt: "Foto ilustrativa de uma praticante usando roupa Fortalfy.",
    width: 1024,
    height: 1536,
    source: "Fortalfy photo pack",
  }),
  nutrition: Object.freeze({
    src: publicAsset("fortalfy/food/bowl-proteico-frango.jpg"),
    alt: "Prato proteico ilustrativo da biblioteca visual Fortalfy.",
    width: 1408,
    height: 1536,
    source: "Fortalfy visual pack",
  }),
});
