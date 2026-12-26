import { credibilityPackAsset, publicAsset } from "./assetPath.js";

export const FORTALFY_VISUAL_ASSETS = Object.freeze({
  homeWellness: Object.freeze({
    src: publicAsset("fortalfy/campaign-refresh/home_hero_editorial_desktop_16_9.jpeg"),
    alt: "Homem e mulher usando a coleção esportiva da Fortalfy.",
    decorative: false,
    width: 1600,
    height: 900,
  }),
  communityJourney: Object.freeze({
    src: credibilityPackAsset("21-empty-feed-illustration.png"),
    alt: "Ilustração da jornada de bem-estar Fortalfy, com trilha e equipamentos esportivos.",
    width: 2176,
    height: 1632,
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
    src: publicAsset("user-submitted/shop/shop-bands.jpg"),
    alt: "Faixas elásticas para exercícios de força.",
    width: 540,
    height: 360,
    source: "User-provided",
  }),
  cardio: Object.freeze({
    src: publicAsset("user-submitted/shop/shop-smartwatch.jpg"),
    alt: "Relógio inteligente para acompanhar atividades físicas.",
    width: 540,
    height: 360,
    source: "User-provided",
  }),
  mobility: Object.freeze({
    src: publicAsset("user-submitted/shop/shop-massage.jpg"),
    alt: "Aparelho portátil para recuperação muscular.",
    width: 540,
    height: 360,
    source: "User-provided",
  }),
  gym: Object.freeze({
    src: credibilityPackAsset("21-empty-feed-illustration.png"),
    alt: "Ilustração Fortalfy de uma jornada de movimento, sem representar uma academia específica.",
    width: 2176,
    height: 1632,
    source: "Fortalfy brand illustration",
  }),
  professional: Object.freeze({
    src: credibilityPackAsset("21-empty-feed-illustration.png"),
    alt: "Ilustração Fortalfy; não representa profissionais reais.",
    width: 2176,
    height: 1632,
    source: "Fortalfy brand illustration",
  }),
  community: Object.freeze({
    src: credibilityPackAsset("21-empty-feed-illustration.png"),
    alt: "Ilustração Fortalfy de uma jornada pessoal, sem representar membros reais.",
    width: 2176,
    height: 1632,
    source: "Fortalfy brand illustration",
  }),
  nutrition: Object.freeze({
    src: publicAsset("fortalfy/food/bowl-proteico-frango.jpg"),
    alt: "Prato proteico ilustrativo da biblioteca visual Fortalfy.",
    width: 1408,
    height: 1536,
    source: "Fortalfy visual pack",
  }),
});
