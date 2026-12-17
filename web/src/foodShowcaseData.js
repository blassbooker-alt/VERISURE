import { publicAsset } from "./assetPath.js";

const kitchens = {
  casaVerde: { id: "showcase-casa-verde", name: "Casa Verde · Cozinha saudável", city: "Fortaleza, CE" },
  brasa: { id: "showcase-brasa", name: "Brasa & Raiz · Comida brasileira", city: "Fortaleza, CE" },
  leve: { id: "showcase-leve", name: "Leve no Dia · Bowls e lanches", city: "Fortaleza, CE" },
};

const dishes = [
  ["frango-integral", "Frango grelhado com arroz integral", 19.9, "frango-grelhado.jpg", "Prato feito", "Peito de frango grelhado, arroz integral, legumes salteados e ervas frescas.", ["Peito de frango", "Arroz integral", "Brócolis", "Cenoura", "Azeite", "Alho e ervas"], "350 g", ["Consulte a equipe sobre contaminação cruzada."], kitchens.brasa],
  ["marmita-colorida", "Marmita leve da casa", 21.9, "marmita-low-carb.jpg", "Leve", "Proteína grelhada acompanhada de legumes da estação e purê rústico.", ["Frango grelhado", "Abobrinha", "Cenoura", "Couve-flor", "Purê de abóbora", "Azeite e ervas"], "350 g", ["Consulte a equipe sobre contaminação cruzada."], kitchens.casaVerde],
  ["bowl-frango", "Bowl de frango e grãos", 24.9, "bowl-proteico-frango.jpg", "Bowl", "Bowl completo com frango, grãos, folhas e molho cítrico servido à parte.", ["Frango grelhado", "Quinoa", "Arroz integral", "Mix de folhas", "Tomate-cereja", "Molho de limão"], "400 g", ["Molho pode conter mostarda; confirme com a cozinha."], kitchens.leve],
  ["bowl-salmao", "Bowl de salmão e vegetais", 34.9, "bowl-salmao.jpg", "Bowl", "Salmão grelhado com base de grãos, vegetais frescos e toque cítrico.", ["Salmão", "Arroz integral", "Pepino", "Abacate", "Gergelim", "Limão"], "380 g", ["Contém peixe e gergelim."], kitchens.leve],
  ["salada-power", "Salada power com frango", 22.9, "salada-power.jpg", "Saladas", "Folhas crocantes, frango grelhado e complementos frescos com molho à parte.", ["Alface", "Rúcula", "Frango grelhado", "Tomate", "Cenoura", "Sementes", "Molho cítrico"], "320 g", ["Consulte sobre sementes e alergênicos do molho."], kitchens.casaVerde],
  ["wrap-frango", "Wrap de frango grelhado", 18.9, "wrap-frango.jpg", "Lanches", "Wrap tostado recheado com frango, folhas e molho leve.", ["Tortilha de trigo", "Frango", "Alface", "Tomate", "Iogurte natural", "Ervas"], "1 unidade · aprox. 280 g", ["Contém trigo e leite."], kitchens.leve],
  ["acai-proteico", "Açaí com frutas e granola", 19.9, "acai-proteico.jpg", "Sobremesas", "Açaí cremoso com banana, morango e granola crocante.", ["Polpa de açaí", "Banana", "Morango", "Granola", "Mel opcional"], "300 ml", ["Granola pode conter glúten, castanhas e traços de outros alergênicos."], kitchens.casaVerde],
  ["smoothie-verde", "Smoothie verde tropical", 14.9, "smoothie-verde.jpg", "Bebidas", "Bebida gelada de frutas e folhas, batida na hora.", ["Abacaxi", "Banana", "Couve", "Água de coco", "Gelo"], "400 ml", ["Sem leite na receita-base; confirme possíveis traços na cozinha."], kitchens.casaVerde],
  ["panqueca-proteica", "Panqueca de banana e aveia", 17.9, "pan-ca-proteica.jpg", "Café da manhã", "Panqueca macia preparada na hora, servida com banana e canela.", ["Banana", "Aveia", "Ovo", "Canela", "Mel opcional"], "2 unidades · aprox. 250 g", ["Contém ovo e aveia; confirme presença de glúten."], kitchens.brasa],
  ["snack-frutas", "Mix de frutas e castanhas", 12.9, "snack-frutas-castanhas.jpg", "Lanches", "Porção prática de frutas da estação com castanhas selecionadas.", ["Frutas da estação", "Castanha-de-caju", "Amêndoas", "Uvas-passas"], "180 g", ["Contém castanhas. Frutas variam conforme disponibilidade."], kitchens.leve],
];

export const foodShowcaseItems = dishes.map(([id, name, price, image, category, description, ingredients, portionLabel, allergens, restaurant]) => ({
  id: `showcase-food-${id}`,
  name,
  price,
  currency: "BRL",
  image: publicAsset(`fortalfy/food/${image}`),
  description,
  ingredients,
  portionLabel,
  portionWeightG: null,
  allergens,
  nutrition: null,
  category,
  isShowcase: true,
  restaurant,
  preparation: "Preparado sob pedido · prazo e disponibilidade a confirmar com o restaurante.",
  storage: "Prato pronto para consumo; siga as orientações de conservação informadas pela cozinha.",
}));
