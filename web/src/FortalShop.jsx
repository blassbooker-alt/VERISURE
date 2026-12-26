import { useEffect, useMemo, useState } from "react";
import { ArrowDownUp, ArrowRight, ChevronRight, Heart, Info, Search, SlidersHorizontal, UserRound, X, ZoomIn } from "lucide-react";
import { Link } from "react-router-dom";
import Brand from "./Brand.jsx";
import BottomNav, { NavigationDrawer } from "./MobileNavigation.jsx";
import { filterShopProducts, getShopCollectionLabel, getShopDepartment, importedCatalogCollections, showcaseShopProducts } from "./shopData.js";
import useDialogAccessibility from "./useDialogAccessibility.js";

const SHOP_FAVORITES_STORAGE_KEY = "fortalfy.shop.favorites.local.v1";
const catalogProductIds = new Set(showcaseShopProducts.map(product => product.id));

function readShopFavorites(notify) {
  try {
    const saved = JSON.parse(window.localStorage.getItem(SHOP_FAVORITES_STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? [...new Set(saved.filter(id => typeof id === "string" && catalogProductIds.has(id)))] : [];
  } catch {
    notify("Não foi possível carregar os favoritos salvos neste aparelho.");
    return [];
  }
}

function ShopCatalogImage({ src, alt, className = "", loading = "lazy" }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) {
    return <span className={`shop-image-fallback ${className}`} role={alt ? "img" : undefined} aria-label={alt ? `${alt} — foto indisponível` : undefined} aria-hidden={alt ? undefined : "true"}>Foto indisponível</span>;
  }
  return <img className={className} src={src} alt={alt} loading={loading} decoding="async" onError={() => setFailed(true)} />;
}

function formatCatalogProductName(name) {
  const text = String(name || "").trim();
  const variantMatch = text.match(/\(([^)]*)\)\s*$/);
  const variant = variantMatch ? variantMatch[1].replace(/\s*\/\s*/g, " · ") : "";
  const withoutVariant = variantMatch ? text.slice(0, variantMatch.index).trim() : text;
  const quotedMatch = withoutVariant.match(/^(.+?)\s+"([^"]+)"/);
  if (quotedMatch) {
    const kind = quotedMatch[1].trim();
    const model = quotedMatch[2]
      .toLocaleLowerCase("pt-BR")
      .replace(/\b\w/g, letter => letter.toLocaleUpperCase("pt-BR"));
    return { title: `${kind} ${model}`, variant };
  }
  return { title: withoutVariant, variant };
}

function ShopSearchBox({ id, search, onSearchChange, suggestions, searchFocused, setSearchFocused, activeSuggestion, setActiveSuggestion, onSelectSuggestion }) {
  const handleKeyDown = event => {
    if (event.key === "Escape") {
      setSearchFocused(false);
      return;
    }
    if (!suggestions.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveSuggestion(index => Math.min(index + 1, suggestions.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestion(index => Math.max(index - 1, 0));
    } else if (event.key === "Enter" && searchFocused) {
      event.preventDefault();
      onSelectSuggestion(suggestions[activeSuggestion]);
    }
  };
  return <div className="shop-search-area" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setSearchFocused(false); }}>
    <label className="shop-search" htmlFor={id}>
      <Search size={19} aria-hidden="true" />
      <input id={id} type="search" value={search} onFocus={() => setSearchFocused(true)} onChange={event => { onSearchChange(event.target.value); setActiveSuggestion(0); }} onKeyDown={handleKeyDown} placeholder="Buscar produto ou coleção" autoComplete="off" aria-label="Buscar produtos" aria-controls={suggestions.length ? `${id}-suggestions` : undefined} aria-activedescendant={searchFocused && suggestions.length ? `${id}-suggestion-${suggestions[activeSuggestion]?.id}` : undefined} aria-expanded={searchFocused && suggestions.length > 0} role="combobox" aria-autocomplete="list" />
      {search && <button className="shop-search-clear" type="button" onClick={() => { onSearchChange(""); setActiveSuggestion(0); }} aria-label="Limpar busca"><X size={17} /></button>}
    </label>
    {searchFocused && suggestions.length > 0 && <div className="shop-search-suggestions" id={`${id}-suggestions`} role="listbox" aria-label="Sugestões de produtos">{suggestions.map((product, index) => {
      const identity = formatCatalogProductName(product.name);
      return <button key={product.id} id={`${id}-suggestion-${product.id}`} type="button" role="option" aria-selected={activeSuggestion === index} onMouseDown={event => event.preventDefault()} onClick={() => onSelectSuggestion(product)}>
      <ShopCatalogImage src={product.image} alt="" />
      <span><strong>{identity.title}</strong><small>{identity.variant || getShopCollectionLabel(getShopDepartment(product))}</small></span>
      <ChevronRight size={16} />
    </button>;
    })}</div>}
  </div>;
}

function ShopFilterOptions({ categories, categoryCounts, selectedCategory, onCategoryChange, favoritesOnly, onFavoritesChange, favoritesCount, onClear }) {
  return <>
    <div className="shop-categories" role="group" aria-label="Filtrar por coleção">{categories.map(item => {
      const label = item === "Todas" ? "Todas" : getShopCollectionLabel(item);
      return <button type="button" key={item} className={"shop-category-chip" + (selectedCategory === item ? " is-active" : "")} aria-pressed={selectedCategory === item} title={item === "Todas" ? "Todas as coleções" : item} onClick={() => onCategoryChange(item)}><span>{label}</span><small>{categoryCounts.get(item)}</small></button>;
    })}</div>
    <button type="button" className={`shop-favorites-filter${favoritesOnly ? " is-active" : ""}`} aria-pressed={favoritesOnly} onClick={() => onFavoritesChange(!favoritesOnly)}><Heart size={16} fill={favoritesOnly ? "currentColor" : "none"} /><span>{favoritesOnly ? "Exibir catálogo completo" : "Meus favoritos"}</span><small>{favoritesCount}</small></button>
    <button type="button" className="shop-clear-filters" onClick={onClear}>Limpar filtros</button>
  </>;
}

function ShopDialog({ product, onClose }) {
  const [zoomOpen, setZoomOpen] = useState(false);
  const [activeImage, setActiveImage] = useState(product?.image || "");
  const dialogRef = useDialogAccessibility(onClose);
  const zoomDialogRef = useDialogAccessibility(() => setZoomOpen(false), { active: zoomOpen });
  if (!product) return null;
  const identity = formatCatalogProductName(product.name);
  return <div className="modal-scrim shop-scrim" role="presentation" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section ref={dialogRef} tabIndex={-1} className="modal-card shop-dialog shop-product-dialog" role="dialog" aria-modal="true" aria-label={"Produto " + product.name}>
      <div className="shop-detail-topbar"><span className="eyebrow">DETALHES DO PRODUTO</span><button className="icon-button" aria-label="Fechar produto" onClick={onClose}><X size={18} /></button></div>
      <div className="shop-product-detail-layout">
        <div className="shop-detail-gallery">
          <button type="button" className="shop-dialog-image-trigger" onClick={() => setZoomOpen(true)} aria-label={"Ampliar imagem de " + product.name}><ShopCatalogImage className="shop-dialog-image" src={activeImage || product.image} alt={product.imageAlt || product.name} loading="eager" /><span><ZoomIn size={17} /> Ampliar foto</span></button>
          {product.gallery?.length > 1 && <div className="shop-gallery-thumbnails" aria-label="Fotos do produto">{product.gallery.map((image, index) => <button type="button" key={image} className={activeImage === image ? "is-active" : ""} aria-label={"Ver foto " + (index + 1)} aria-pressed={activeImage === image} onClick={() => setActiveImage(image)}><ShopCatalogImage src={image} alt="" /></button>)}</div>}
        </div>
        <div className="shop-detail-information">
          <span className="shop-detail-category">{getShopCollectionLabel(getShopDepartment(product))}</span>
          <h2>{identity.title}</h2>
          {identity.variant && <p className="shop-detail-variant">{identity.variant}</p>}
          <div className="shop-catalog-status" role="note"><Info size={19} /><span><strong>Catálogo de produtos</strong><small>Preços e disponibilidade ainda não cadastrados. A compra não está habilitada.</small></span></div>
          <div className="shop-detail-actions"><button className="button subtle" onClick={onClose}>Continuar explorando</button></div>
          {product.specs?.length > 0 && <div className="shop-detail-description"><h3>Detalhes cadastrados</h3><ul>{product.specs.map(spec => <li key={spec}>{spec}</li>)}</ul></div>}
        </div>
      </div>
      {zoomOpen && <div className="shop-image-zoom" role="presentation" onMouseDown={event => event.target === event.currentTarget && setZoomOpen(false)}><section ref={zoomDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={"Imagem ampliada: " + identity.title}><button type="button" aria-label="Fechar imagem ampliada" onClick={() => setZoomOpen(false)}><X size={21} /></button><ShopCatalogImage src={activeImage || product.image} alt={identity.variant ? `${identity.title}, ${identity.variant}` : identity.title} loading="eager" /><p>{identity.title}{identity.variant ? ` · ${identity.variant}` : ""}</p></section></div>}
    </section>
  </div>;
}

export default function FortalShop({ notify }) {
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todas");
  const [sort, setSort] = useState("relevance");
  const [favorites, setFavorites] = useState(() => readShopFavorites(notify));
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(0);
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftCategory, setDraftCategory] = useState("Todas");
  const [draftFavoritesOnly, setDraftFavoritesOnly] = useState(false);
  const [visibleProductLimit, setVisibleProductLimit] = useState(24);
  const filterDialogRef = useDialogAccessibility(() => setFilterOpen(false), { active: filterOpen });
  const searchableProducts = showcaseShopProducts;
  const categories = useMemo(() => ["Todas", ...new Set(searchableProducts.map(getShopDepartment))], [searchableProducts]);
  const categoryCounts = useMemo(() => new Map(categories.map(item => [
    item,
    item === "Todas" ? searchableProducts.length : searchableProducts.filter(product => getShopDepartment(product) === item).length,
  ])), [categories, searchableProducts]);
  const filteredProducts = useMemo(
    () => favoritesOnly ? searchableProducts.filter(product => favorites.includes(product.id)) : searchableProducts,
    [searchableProducts, favoritesOnly, favorites],
  );
  const visibleProducts = useMemo(() => filterShopProducts(filteredProducts, { search, category, sort }), [filteredProducts, search, category, sort]);
  const pagedVisibleProducts = useMemo(() => visibleProducts.slice(0, visibleProductLimit), [visibleProducts, visibleProductLimit]);
  useEffect(() => { setVisibleProductLimit(24); }, [search, category, sort, favoritesOnly, favorites]);
  const searchSuggestions = useMemo(() => search.trim() ? filterShopProducts(searchableProducts, { search, sort: "relevance" }).slice(0, 5) : [], [search, searchableProducts]);
  const activeFilterCount = Number(category !== "Todas") + Number(favoritesOnly) + Number(Boolean(search.trim()));

  const scrollToSection = sectionId => document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const selectCategory = nextCategory => {
    setCategory(nextCategory);
    setFavoritesOnly(false);
    scrollToSection("shop-products");
  };
  const clearFilters = () => {
    setSearch("");
    setCategory("Todas");
    setFavoritesOnly(false);
    setSort("relevance");
  };
  const openFilters = () => {
    setDraftCategory(category);
    setDraftFavoritesOnly(favoritesOnly);
    setFilterOpen(true);
  };
  const toggleFavorite = product => {
    const isFavorite = favorites.includes(product.id);
    const nextFavorites = isFavorite
      ? favorites.filter(id => id !== product.id)
      : [...favorites, product.id];
    try {
      window.localStorage.setItem(SHOP_FAVORITES_STORAGE_KEY, JSON.stringify(nextFavorites));
      setFavorites(nextFavorites);
      notify(isFavorite ? "Produto removido dos favoritos." : "Produto salvo nos favoritos neste aparelho.");
    } catch {
      notify("Não foi possível salvar este favorito neste aparelho.");
    }
  };
  const selectSuggestion = product => {
    setSearch(product.name);
    setSearchFocused(false);
    setSelectedProduct(product);
  };
  const applyFilters = () => {
    setCategory(draftCategory);
    setFavoritesOnly(draftFavoritesOnly);
    setFilterOpen(false);
  };
  const renderFilterOptions = (selectedCategory, onCategoryChange, selectedFavorites, onFavoritesChange, onClear) => <ShopFilterOptions
    categories={categories}
    categoryCounts={categoryCounts}
    selectedCategory={selectedCategory}
    onCategoryChange={onCategoryChange}
    favoritesOnly={selectedFavorites}
    onFavoritesChange={onFavoritesChange}
    favoritesCount={favorites.length}
    onClear={onClear}
  />;

  return <div className="app-screen shop-screen">
    <header className="mobile-header shop-header">
      <NavigationDrawer />
      <Link to="/home" aria-label="Fortalfy, página inicial"><Brand /></Link>
      <div className="shop-header-actions">
        <Link className="shop-account-link" to="/profile" aria-label="Entrar ou acessar minha conta"><UserRound size={19} /></Link>
        <button type="button" className="shop-header-favorite" aria-label="Mostrar meus favoritos" aria-pressed={favoritesOnly} onClick={() => { setFavoritesOnly(value => !value); scrollToSection("shop-products"); }}><Heart size={19} fill={favoritesOnly ? "currentColor" : "none"} /></button>
      </div>
    </header>
    <main className="screen-content shop-content">
      <nav className="shop-store-nav" aria-label="FortalShop">
        <Link className="shop-store-nav-brand" to="/home" aria-label="Voltar para a Fortalfy">
          <Brand />
          <span><strong>FORTALSHOP</strong><small>CATÁLOGO ESPORTIVO</small></span>
        </Link>
        <div className="shop-store-nav-actions">
          <Link to="/profile"><UserRound size={18} /><span>Conta</span></Link>
          <button type="button" aria-pressed={favoritesOnly} onClick={() => { setFavoritesOnly(value => !value); scrollToSection("shop-products"); }}><Heart size={18} fill={favoritesOnly ? "currentColor" : "none"} /><span>Favoritos</span><small>{favorites.length}</small></button>
        </div>
      </nav>
      <section className="shop-search-panel" aria-label="Apresentação da FortalShop">
        <div className="shop-intro-copy"><span className="eyebrow">FORTALSHOP FORTALFY</span><h1 className="shop-search-title">Movimento com mais atitude.</h1><p>Peças escolhidas para acompanhar cada ritmo. Explore o catálogo completo de roupas, acessórios e equipamentos.</p><button type="button" className="shop-hero-cta" onClick={() => scrollToSection("shop-products")}>Ver produtos <ArrowRight size={17} /></button></div>
        <figure className="shop-hero-visual"><ShopCatalogImage src="/assets/fortalfy/campaign-refresh/shop_hero_campanha_varejo_16_9.jpeg" alt="Duas pessoas usando a coleção esportiva Fortalfy" loading="eager" /><figcaption><span>FORTALSHOP · COLEÇÃO FORTALFY</span><strong>Seu ritmo. Seu movimento.</strong></figcaption></figure>
        <div className="shop-hero-search"><ShopSearchBox id="shop-search-input" search={search} onSearchChange={setSearch} suggestions={searchSuggestions} searchFocused={searchFocused} setSearchFocused={setSearchFocused} activeSuggestion={activeSuggestion} setActiveSuggestion={setActiveSuggestion} onSelectSuggestion={selectSuggestion} /></div>
      </section>
      <section className="shop-collection-nav" aria-label="Navegação por coleção">
        <div className="shop-collection-nav-heading"><span>Navegue por coleção</span><small>{importedCatalogCollections.length} coleções · {searchableProducts.length} produtos</small></div>
        <div className="shop-collection-chips">
          <button type="button" className={`shop-collection-chip${category === "Todas" ? " is-active" : ""}`} aria-pressed={category === "Todas"} onClick={() => selectCategory("Todas")}>Todas <small>{searchableProducts.length}</small></button>
          {importedCatalogCollections.map(collection => {
            const count = categoryCounts.get(collection.title) || 0;
            const label = getShopCollectionLabel(collection.title);
            return <button type="button" key={collection.id} className={`shop-collection-chip${category === collection.title ? " is-active" : ""}`} aria-label={`Filtrar ${label}, ${count} produtos`} aria-pressed={category === collection.title} title={collection.title} onClick={() => selectCategory(category === collection.title ? "Todas" : collection.title)}>{label}<small>{count}</small></button>;
          })}
        </div>
      </section>
      <section className="shop-catalog" id="shop-products" aria-label="Catálogo de produtos FortalShop">
        <div className="shop-catalog-heading">
          <div><span className="eyebrow">CATÁLOGO FORTALSHOP</span><h2>{favoritesOnly ? "Meus favoritos" : visibleProducts.length > 0 ? category === "Todas" ? "Todos os produtos" : getShopCollectionLabel(category) : "Nenhum produto encontrado"}</h2><p>{favoritesOnly ? "Favoritos salvos neste navegador." : "Explore os itens cadastrados no catálogo."}</p></div>
          <span className="shop-catalog-count" role="status" aria-live="polite">{pagedVisibleProducts.length} de {visibleProducts.length} produtos</span>
        </div>
        <aside className="shop-catalog-notice" role="note"><Info size={17} /><span>Esta página é um catálogo. Preço, estoque, entrega e compra ainda não estão disponíveis.</span></aside>
        <div className="shop-catalog-toolbar">
          <aside className="shop-filter-panel">
            <div className="shop-filter-heading"><strong>Refinar catálogo</strong><span>{categories.length - 1} coleções</span></div>
            {renderFilterOptions(category, setCategory, favoritesOnly, setFavoritesOnly, clearFilters)}
            <p className="shop-filter-note"><Info size={16} /><span>Preços, estoque, entrega e pagamento não estão cadastrados. A FortalShop está em modo catálogo.</span></p>
          </aside>
          <div className="shop-listing-controls">
            <button type="button" className="shop-mobile-filter-trigger" onClick={openFilters} aria-haspopup="dialog"><SlidersHorizontal size={16} /> Filtrar{activeFilterCount > 0 ? ` · ${activeFilterCount}` : ""}</button>
            {visibleProducts.length > 0 && <label className="shop-sort"><ArrowDownUp size={16} aria-hidden="true" /><span>Ordenar</span><select aria-label="Ordenar produtos" value={sort} onChange={event => setSort(event.target.value)}><option value="relevance">Relevância</option>{searchableProducts.some(product => Number.isFinite(Number(product.price)) && Number(product.price) > 0) && <><option value="price-asc">Menor preço</option><option value="price-desc">Maior preço</option></>}<option value="name">Nome (A–Z)</option></select></label>}
          </div>
        </div>
        <div className="shop-active-filters" aria-label="Filtros ativos">
          {search.trim() && <button type="button" onClick={() => setSearch("")}>Busca: {search} <X size={14} /></button>}
          {category !== "Todas" && <button type="button" onClick={() => setCategory("Todas")}>Coleção: {getShopCollectionLabel(category)} <X size={14} /></button>}
          {favoritesOnly && <button type="button" onClick={() => setFavoritesOnly(false)}>Meus favoritos <X size={14} /></button>}
          {activeFilterCount > 0 && <button type="button" className="shop-clear-active-filters" onClick={clearFilters}>Limpar tudo</button>}
        </div>
        {pagedVisibleProducts.length ? <>
          <div className="shop-product-grid">{pagedVisibleProducts.map(product => {
            const identity = formatCatalogProductName(product.name);
            return <article className="shop-product-card" key={product.id}>
            <button type="button" className="shop-product-visual" onClick={() => setSelectedProduct(product)} aria-label={"Ver detalhes de " + product.name}><ShopCatalogImage src={product.image} alt={product.imageAlt || product.name} /></button>
            <div className="shop-product-info">
              <div className="shop-product-meta"><span className="shop-product-category">{getShopCollectionLabel(getShopDepartment(product))}</span><button type="button" className={`shop-product-favorite${favorites.includes(product.id) ? " is-favorite" : ""}`} aria-label={`${favorites.includes(product.id) ? "Remover dos" : "Adicionar aos"} favoritos: ${product.name}`} aria-pressed={favorites.includes(product.id)} onClick={() => toggleFavorite(product)}><Heart size={17} fill={favorites.includes(product.id) ? "currentColor" : "none"} /></button></div>
              <button type="button" className="shop-product-name" onClick={() => setSelectedProduct(product)}>{identity.title}</button>
              {identity.variant && <p className="shop-product-variant">{identity.variant}</p>}
              <button
                type="button"
                className="shop-product-action"
                ref={element => {
                  if (!element) return;
                  element.style.setProperty("color", "#fff", "important");
                  element.style.setProperty("background", "#2855c5", "important");
                  element.style.setProperty("border-color", "#2855c5", "important");
                }}
                onPointerEnter={event => event.currentTarget.style.setProperty("background", "#1f46a8", "important")}
                onPointerLeave={event => event.currentTarget.style.setProperty("background", "#2855c5", "important")}
                onClick={() => setSelectedProduct(product)}
              >
                Ver detalhes <ArrowRight size={16} />
              </button>
            </div>
          </article>;
          })}</div>
          {visibleProductLimit < visibleProducts.length && <div className="shop-load-more"><button type="button" className="button subtle" onClick={() => setVisibleProductLimit(limit => limit + 24)}>Mostrar mais produtos <span>{pagedVisibleProducts.length} de {visibleProducts.length}</span></button></div>}
        </> : <div className="shop-empty-premium"><span className="eyebrow">CATÁLOGO FORTALSHOP</span><h3>{favoritesOnly && favorites.length === 0 ? "Nenhum favorito salvo" : "Nenhum produto encontrado"}</h3><p>{favoritesOnly && favorites.length === 0 ? "Use o coração nos cards para salvar itens neste navegador." : "Revise a busca ou os filtros selecionados."}</p><button className="button subtle" type="button" onClick={clearFilters}>Limpar filtros</button></div>}
      </section>
    </main>
    <BottomNav />
    {selectedProduct && <ShopDialog key={selectedProduct.id} product={selectedProduct} onClose={() => setSelectedProduct(null)} />}
    {filterOpen && <div className="shop-filter-scrim" role="presentation" onMouseDown={event => event.target === event.currentTarget && setFilterOpen(false)}>
      <section ref={filterDialogRef} tabIndex={-1} className="shop-filter-drawer" role="dialog" aria-modal="true" aria-labelledby="shop-filter-title">
        <header><div><span className="eyebrow">FORTALSHOP</span><h2 id="shop-filter-title">Filtrar produtos</h2></div><button type="button" className="icon-button" aria-label="Fechar filtros" onClick={() => setFilterOpen(false)}><X size={19} /></button></header>
        {renderFilterOptions(draftCategory, setDraftCategory, draftFavoritesOnly, setDraftFavoritesOnly, () => { setDraftCategory("Todas"); setDraftFavoritesOnly(false); })}
        <footer><button type="button" className="button subtle" onClick={() => setFilterOpen(false)}>Cancelar</button><button type="button" className="button primary" onClick={applyFilters}>Aplicar filtros</button></footer>
      </section>
    </div>}
  </div>;
}
