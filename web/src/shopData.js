import { importedCatalogCollections, importedCatalogGenerated } from "./importedCatalogGenerated.js";

export const shopProducts = importedCatalogGenerated;
export const showcaseShopProducts = importedCatalogGenerated;
export const shopOffers = importedCatalogCollections.map(collection => {
  const product = collection.products[0];
  return { id: collection.id, title: collection.title, image: product.image, productId: product.id };
});

export function getShopDepartment(product) {
  return product.collection || product.category.split(/[·>]/, 1)[0].trim();
}

function normalizeShopSearchText(value) {
  return value.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function filterShopProducts(products, { search = "", category = "Todas", sort = "recommended" } = {}) {
  const searchTerms = normalizeShopSearchText(search).trim().split(/\s+/).filter(Boolean);
  const filtered = products.filter(product => {
    const matchesCategory = category === "Todas" || getShopDepartment(product) === category;
    const searchableText = normalizeShopSearchText(`${product.name} ${product.category} ${product.sku || ""}`);
    return matchesCategory && searchTerms.every(term => searchableText.includes(term));
  });

  if (sort === "price-asc") return filtered.sort((first, second) => (first.price ?? Infinity) - (second.price ?? Infinity));
  if (sort === "price-desc") return filtered.sort((first, second) => (second.price ?? -Infinity) - (first.price ?? -Infinity));
  if (sort === "name") return filtered.sort((first, second) => first.name.localeCompare(second.name, "pt-BR"));
  return filtered;
}

export { importedCatalogCollections };
