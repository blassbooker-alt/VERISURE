import { importedCatalogCollections, importedCatalogGenerated } from "./importedCatalogGenerated.js";

export const shopProducts = importedCatalogGenerated;
export const showcaseShopProducts = importedCatalogGenerated;
export const shopOffers = importedCatalogCollections.map(collection => {
  const product = collection.products[0];
  return { id: collection.id, title: collection.title, image: product.image, productId: product.id };
});

const shopCollectionLabels = {
  "catalogo-exclusivo": "Exclusivo",
  "drop-02": "Drop 02",
  "drop-03": "Drop 03",
  "drop-04": "Drop 04",
  "drop-05": "Drop 05",
  "drop-06": "Bonés & tênis 06",
  "drop-07": "Relógios & acessórios",
  "drop-08": "Bonés & tênis 08",
  "drop-09": "Suplementos",
  "drop-10": "Linha Pro",
};

export function getShopDepartment(product) {
  return product.collection || product.category.split(/[·>]/, 1)[0].trim();
}

export function getShopCollectionLabel(collectionName) {
  const collection = importedCatalogCollections.find(item => item.title === collectionName);
  if (!collection) return collectionName;
  return shopCollectionLabels[collection.id] || collection.title;
}

function normalizeShopSearchText(value) {
  return value.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function isOneEditAway(first, second) {
  if (Math.abs(first.length - second.length) > 1) return false;
  let firstIndex = 0;
  let secondIndex = 0;
  let edits = 0;

  while (firstIndex < first.length && secondIndex < second.length) {
    if (first[firstIndex] === second[secondIndex]) {
      firstIndex += 1;
      secondIndex += 1;
      continue;
    }
    edits += 1;
    if (edits > 1) return false;
    if (first.length > second.length) firstIndex += 1;
    else if (second.length > first.length) secondIndex += 1;
    else {
      firstIndex += 1;
      secondIndex += 1;
    }
  }
  if (firstIndex < first.length || secondIndex < second.length) edits += 1;
  return edits <= 1;
}

function getSearchableProductText(product) {
  return normalizeShopSearchText([
    product.name,
    product.category,
    product.collection,
    product.detail,
    ...(product.specs || []),
    product.sku,
  ].filter(Boolean).join(" "));
}

function matchesSearchTerm(term, text) {
  if (text.includes(term)) return true;
  if (term.length < 5) return false;
  return text.split(/[^a-z0-9]+/).some(token => token && isOneEditAway(term, token));
}

function getSearchRelevance(product, terms) {
  if (!terms.length) return 0;
  const name = normalizeShopSearchText(product.name);
  const text = getSearchableProductText(product);
  return terms.reduce((score, term) => {
    if (name.startsWith(term)) return score + 4;
    if (name.includes(term)) return score + 3;
    if (text.includes(term)) return score + 2;
    return score + 1;
  }, 0);
}

export function filterShopProducts(products, { search = "", category = "Todas", sort = "recommended" } = {}) {
  const searchTerms = normalizeShopSearchText(search).trim().split(/\s+/).filter(Boolean);
  const filtered = products.filter(product => {
    const matchesCategory = category === "Todas" || getShopDepartment(product) === category;
    const searchableText = getSearchableProductText(product);
    return matchesCategory && searchTerms.every(term => matchesSearchTerm(term, searchableText));
  });

  if (sort === "relevance") {
    return filtered
      .map((product, index) => ({ product, index, score: getSearchRelevance(product, searchTerms) }))
      .sort((first, second) => second.score - first.score || first.index - second.index)
      .map(result => result.product);
  }
  if (sort === "price-asc") return filtered.sort((first, second) => (first.price ?? Infinity) - (second.price ?? Infinity));
  if (sort === "price-desc") return filtered.sort((first, second) => (second.price ?? -Infinity) - (first.price ?? -Infinity));
  if (sort === "name") return filtered.sort((first, second) => first.name.localeCompare(second.name, "pt-BR"));
  return filtered;
}

export { importedCatalogCollections };
