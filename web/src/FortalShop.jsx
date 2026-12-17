import { useEffect, useMemo, useState } from "react";
import { ArrowDownUp, ArrowRight, ChevronRight, Minus, Plus, Search, ShoppingBag, Trash2, X, ZoomIn } from "lucide-react";
import { Link } from "react-router-dom";
import Brand from "./Brand.jsx";
import { publicAsset } from "./assetPath.js";
import BottomNav, { NavigationDrawer } from "./MobileNavigation.jsx";
import { filterShopProducts, getShopDepartment } from "./shopData.js";
import { addShopCartItem, getShopCartLineKey, getShopCartOptionsLabel, getShopCartProduct, getShopCartSummary, removeShopCartItem, updateShopCartQuantity } from "./shopCartService.js";
import { loadMarketplaceProducts } from "./partnerStoreService.js";
import useDialogAccessibility from "./useDialogAccessibility.js";

const formatPrice = value => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
const departments = [
  { name: "Nutrição", image: publicAsset("shop/category-cutouts/nutrition.png"), note: "Nutrição esportiva" },
  { name: "Acessórios", image: publicAsset("shop/category-cutouts/accessories.png"), note: "Para o seu treino" },
  { name: "Roupas", image: publicAsset("shop/category-cutouts/apparel.png"), note: "Conforto em movimento" },
];

function ShopDialog({ product, onClose, onAddToCart }) {
  const [selectedOption, setSelectedOption] = useState(product?.variation?.values[0] || "");
  const [quantity, setQuantity] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [activeImage, setActiveImage] = useState(product?.image || "");
  const dialogRef = useDialogAccessibility(onClose);
  const zoomDialogRef = useDialogAccessibility(() => setZoomOpen(false), { active: zoomOpen });
  if (!product) return null;
  const add = () => onAddToCart(product, product.variation ? { [product.variation.name]: selectedOption } : {}, quantity);
  return <div className="modal-scrim shop-scrim" role="presentation" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section ref={dialogRef} tabIndex={-1} className="modal-card shop-dialog shop-product-dialog" role="dialog" aria-modal="true" aria-label={"Produto " + product.name}>
      <div className="shop-detail-topbar"><span className="eyebrow">FORTALSHOP <i aria-hidden="true">/</i> PRODUTO</span><button className="icon-button" aria-label="Fechar produto" onClick={onClose}><X size={18} /></button></div>
      <div className="shop-product-detail-layout">
        <div className="shop-detail-gallery">
          <button type="button" className="shop-dialog-image-trigger" onClick={() => setZoomOpen(true)} aria-label={"Ampliar imagem de " + product.name}><img className="shop-dialog-image" src={activeImage || product.image} alt={product.imageAlt} /><span><ZoomIn size={17} /> Ampliar foto</span></button>
          {product.gallery?.length > 1 && <div className="shop-gallery-thumbnails" aria-label="Fotos do produto">{product.gallery.map((image, index) => <button type="button" key={image} className={activeImage === image ? "is-active" : ""} aria-label={"Ver foto " + (index + 1)} aria-pressed={activeImage === image} onClick={() => setActiveImage(image)}><img src={image} alt="" /></button>)}</div>}
        </div>
        <div className="shop-detail-information">
          <span className="shop-detail-category">{getShopDepartment(product)} <i aria-hidden="true">·</i> Loja parceira</span>
          <h2>{product.name}</h2>
          <div className="shop-detail-price-block"><span>Preço informado pela loja</span><strong>{formatPrice(product.price)}</strong><small>Consulte a loja para confirmar disponibilidade, entrega e condições.</small></div>
          {product.variation && <fieldset className="shop-variation-picker"><legend>{product.variation.name}<span>{selectedOption}</span></legend><div>{product.variation.values.map(value => <button type="button" key={value} className={selectedOption === value ? "is-selected" : ""} aria-pressed={selectedOption === value} onClick={() => setSelectedOption(value)}>{value}</button>)}</div></fieldset>}
          <div className="shop-detail-quantity"><strong>Quantidade</strong><div className="shop-quantity-control"><button type="button" onClick={() => setQuantity(value => Math.max(1, value - 1))} disabled={quantity <= 1} aria-label="Diminuir quantidade"><Minus size={15} /></button><span aria-live="polite">{quantity}</span><button type="button" onClick={() => setQuantity(value => value + 1)} aria-label="Aumentar quantidade"><Plus size={15} /></button></div></div>
          <div className="shop-detail-actions"><button className="button primary" onClick={add}><ShoppingBag size={17} /> Adicionar à sacola</button><button className="button subtle" onClick={onClose}>Continuar explorando</button></div>
          <div className="shop-detail-notice"><ShoppingBag size={16} /><span><strong>Compra com a loja parceira</strong><small>O FortalShop conecta você aos produtos publicados por parceiros.</small></span></div>
          {product.detail && <div className="shop-detail-description"><h3>Sobre este produto</h3><p>{product.detail}</p>{product.specs?.length > 0 && <ul>{product.specs.map(spec => <li key={spec}>{spec}</li>)}</ul>}</div>}
        </div>
      </div>
      {zoomOpen && <div className="shop-image-zoom" role="presentation" onMouseDown={event => event.target === event.currentTarget && setZoomOpen(false)}><section ref={zoomDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={"Imagem ampliada: " + product.name}><button type="button" aria-label="Fechar imagem ampliada" onClick={() => setZoomOpen(false)}><X size={21} /></button><img src={activeImage || product.image} alt={product.imageAlt} /><p>{product.name} · {getShopDepartment(product)}</p></section></div>}
    </section>
  </div>;
}

function ShopCartDialog({ cart, onClose, onQuantityChange, onRemove, onContinue }) {
  const dialogRef = useDialogAccessibility(onClose);
  const lines = cart.map(line => ({ line, product: getShopCartProduct(line) })).filter(({ product }) => !product?.isDemo);
  const summary = getShopCartSummary(lines.map(({ line }) => line));
  return <div className="modal-scrim shop-scrim" role="presentation" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section ref={dialogRef} tabIndex={-1} className="modal-card shop-dialog shop-cart-dialog" role="dialog" aria-modal="true" aria-label="Sacola FortalShop">
      <div className="shop-cart-heading"><div><span className="eyebrow">FORTALSHOP</span><h2>Sua sacola <span>{summary.itemCount}</span></h2></div><button className="icon-button" aria-label="Fechar sacola" onClick={onClose}><X size={18} /></button></div>
      {!lines.length && <div className="shop-cart-empty"><span><ShoppingBag size={25} /></span><h3>Sua sacola está vazia</h3><p>Explore as lojas parceiras e encontre algo para a sua rotina.</p><button className="button primary" onClick={onContinue}>Explorar produtos <ArrowRight size={16} /></button></div>}
      {!!lines.length && <>
        <div className="shop-cart-items">{lines.map(({ line, product }) => {
          const lineKey = getShopCartLineKey(line);
          if (!product) return <article className="shop-cart-item shop-cart-unavailable" key={lineKey}><div><strong>Item indisponível</strong><small>Este produto não está mais ativo.</small></div><button type="button" className="shop-remove-item" onClick={() => onRemove(lineKey)}><Trash2 size={15} /> Remover</button></article>;
          const optionsLabel = getShopCartOptionsLabel(line);
          return <article className="shop-cart-item" key={lineKey}><img src={product.image} alt={product.imageAlt} /><div className="shop-cart-item-copy"><span>{getShopDepartment(product)}</span><strong>{product.name}</strong>{optionsLabel && <small>{product.variation?.name}: {optionsLabel}</small>}<b>{formatPrice(product.price)}</b><div className="shop-quantity-control"><button type="button" disabled={line.quantity <= 1} onClick={() => onQuantityChange(lineKey, line.quantity - 1)} aria-label={"Diminuir quantidade de " + product.name}><Minus size={14} /></button><span aria-live="polite">{line.quantity}</span><button type="button" onClick={() => onQuantityChange(lineKey, line.quantity + 1)} aria-label={"Aumentar quantidade de " + product.name}><Plus size={14} /></button></div><button type="button" className="shop-remove-item" onClick={() => onRemove(lineKey)}><Trash2 size={14} /> Remover</button></div></article>;
        })}</div>
        {summary.itemCount > 0 && <aside className="shop-cart-summary"><div><span>Subtotal</span><strong>{formatPrice(summary.subtotal)}</strong></div><p>A finalização do pedido é combinada diretamente com a loja parceira.</p><button type="button" className="shop-continue-link" onClick={onContinue}><ArrowRight size={15} /> Continuar explorando</button></aside>}
      </>}
    </section>
  </div>;
}

export default function FortalShop({ client, cart, setCart, initialDialog = "", notify }) {
  const [dialog, setDialog] = useState(initialDialog);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todas");
  const [sort, setSort] = useState("recommended");
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(0);
  const [marketplaceProducts, setMarketplaceProducts] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [catalogRevision, setCatalogRevision] = useState(0);

  useEffect(() => setDialog(initialDialog), [initialDialog]);
  useEffect(() => { setCart(current => current.filter(line => !getShopCartProduct(line)?.isDemo)); }, [setCart]);
  useEffect(() => {
    let active = true;
    setCatalogLoading(true);
    loadMarketplaceProducts(client).then(products => {
      if (active) { setMarketplaceProducts(products.filter(product => !product.isDemo)); setCatalogError(""); }
    }).catch(error => {
      console.error("Não foi possível carregar as lojas parceiras.", error);
      if (active) { setMarketplaceProducts([]); setCatalogError("Não foi possível carregar as lojas parceiras agora. Tente novamente em instantes."); }
    }).finally(() => { if (active) setCatalogLoading(false); });
    return () => { active = false; };
  }, [client, catalogRevision]);

  const categories = useMemo(() => ["Todas", ...new Set(marketplaceProducts.map(getShopDepartment))], [marketplaceProducts]);
  const visibleProducts = useMemo(() => filterShopProducts(marketplaceProducts, { search, category, sort }), [marketplaceProducts, search, category, sort]);
  const searchSuggestions = useMemo(() => search.trim() ? filterShopProducts(marketplaceProducts, { search }).slice(0, 5) : [], [search, marketplaceProducts]);
  const { itemCount } = getShopCartSummary(cart.filter(line => !getShopCartProduct(line)?.isDemo));

  const selectCategory = nextCategory => {
    setCategory(nextCategory);
    document.getElementById("shop-products")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const selectSuggestion = product => { setSearch(product.name); setSearchFocused(false); setSelectedProduct(product); };
  const handleSearchKeyDown = event => {
    if (event.key === "Escape") { setSearchFocused(false); return; }
    if (!searchSuggestions.length) return;
    if (event.key === "ArrowDown") { event.preventDefault(); setActiveSuggestion(index => Math.min(index + 1, searchSuggestions.length - 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActiveSuggestion(index => Math.max(index - 1, 0)); }
    else if (event.key === "Enter" && searchFocused) { event.preventDefault(); selectSuggestion(searchSuggestions[activeSuggestion]); }
  };
  const addToCart = (product, options, quantity) => {
    setCart(current => addShopCartItem(current, product, options, quantity));
    setSelectedProduct(null);
    setDialog("cart");
    notify(quantity + " " + (quantity === 1 ? "unidade adicionada" : "unidades adicionadas") + " à sacola.");
  };
  const updateCartQuantity = (lineKey, quantity) => setCart(current => updateShopCartQuantity(current, lineKey, quantity));
  const removeCartItem = lineKey => { setCart(current => removeShopCartItem(current, lineKey)); notify("Produto removido da sacola."); };

  return <div className="app-screen shop-screen">
    <header className="mobile-header shop-header"><NavigationDrawer /><Link to="/home" aria-label="Fortalfy, página inicial"><Brand /></Link><div className="shop-header-actions"><button className="shop-bag-button" aria-label="Abrir sacola" onClick={() => setDialog("cart")}><ShoppingBag size={20} />{itemCount > 0 && <span className="shop-cart-count" aria-label={itemCount + " itens na sacola"}>{itemCount}</span>}</button></div></header>
    <main className="screen-content shop-content">
      <section className="shop-search-panel" aria-label="Busca da FortalShop">
        <div className="shop-intro-copy"><span className="eyebrow">FORTALSHOP <i aria-hidden="true">/</i> BEM-ESTAR E PERFORMANCE</span><h1 className="shop-search-title">FortalShop</h1></div>
        <div className="shop-search-area" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setSearchFocused(false); }}>
          <label className="shop-search" htmlFor="shop-search-input"><Search size={19} aria-hidden="true" /><input id="shop-search-input" type="search" value={search} onFocus={() => setSearchFocused(true)} onChange={event => { setSearch(event.target.value); setActiveSuggestion(0); }} onKeyDown={handleSearchKeyDown} placeholder="Buscar produto ou categoria" autoComplete="off" aria-label="Buscar produtos" aria-controls={searchSuggestions.length ? "shop-search-suggestions" : undefined} aria-activedescendant={searchFocused && searchSuggestions.length ? "shop-suggestion-" + searchSuggestions[activeSuggestion]?.id : undefined} aria-expanded={searchFocused && searchSuggestions.length > 0} role="combobox" aria-autocomplete="list" />{search && <button className="shop-search-clear" type="button" onClick={() => { setSearch(""); setActiveSuggestion(0); }} aria-label="Limpar busca"><X size={17} /></button>}</label>
          {searchFocused && searchSuggestions.length > 0 && <div className="shop-search-suggestions" id="shop-search-suggestions" role="listbox" aria-label="Sugestões de produtos">{searchSuggestions.map((product, index) => <button key={product.id} id={"shop-suggestion-" + product.id} type="button" role="option" aria-selected={activeSuggestion === index} onMouseDown={event => event.preventDefault()} onClick={() => selectSuggestion(product)}><img src={product.image} alt="" /><span><strong>{product.name}</strong><small>{getShopDepartment(product)} · Loja parceira</small></span><ChevronRight size={16} /></button>)}</div>}
        </div>
      </section>
      <section className="shop-storefront-hero shop-campaign-hero" aria-label="Coleção FortalShop">
        <img className="shop-campaign-photo" src={publicAsset("visual-pack/fortalfy-pack-hero-training.jpg")} alt="" fetchPriority="high" />
        <div className="shop-storefront-copy"><span className="eyebrow">FORTALFY · MOVE WITH PURPOSE</span><h2>Uma rotina mais forte começa aqui.</h2><p>Essenciais para treinar, recuperar e se sentir bem em cada movimento.</p><button className="button lime-button" type="button" onClick={() => document.getElementById("shop-departments")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Descobrir categorias <ArrowRight size={16} /></button></div>
        <div className="shop-campaign-index" aria-hidden="true"><span>01</span><i></i><span>FORTALFY PERFORMANCE</span></div>
      </section>
      <section className="shop-departments" id="shop-departments" aria-label="Categorias de produtos">
        <div className="shop-section-heading"><div><span className="eyebrow">ESCOLHA SUA CATEGORIA</span><h2>Treino, recuperação e bem-estar</h2></div></div>
        <div className="shop-department-grid">{departments.map((departmentItem, index) => {
          const count = marketplaceProducts.filter(product => getShopDepartment(product) === departmentItem.name).length;
          return <button key={departmentItem.name} type="button" className={"shop-department-card" + (category === departmentItem.name ? " is-active" : "")} onClick={() => selectCategory(category === departmentItem.name ? "Todas" : departmentItem.name)} aria-pressed={category === departmentItem.name}><span className="shop-department-art"><img src={departmentItem.image} alt="" loading="lazy" /></span><span className="shop-department-copy"><small>{departmentItem.note}</small><strong>{departmentItem.name}</strong><small>{count > 0 ? count + (count === 1 ? " item" : " itens") : "Explorar categoria"}</small></span><ChevronRight className="shop-department-arrow" size={17} /></button>;
        })}</div>
      </section>
      <section className="shop-catalog" id="shop-products" aria-label="Produtos das lojas parceiras">
        <div className="shop-catalog-heading"><div><span className="eyebrow">CURADORIA FORTALSHOP</span><h2>{marketplaceProducts.length > 0 ? "Produtos em destaque" : "Lojas parceiras"}</h2><p>Uma seleção das lojas parceiras FortalShop.</p></div>{catalogLoading && <span className="shop-catalog-count">Atualizando</span>}{!catalogLoading && visibleProducts.length > 0 && <span className="shop-catalog-count">{visibleProducts.length + (visibleProducts.length === 1 ? " produto" : " produtos")}</span>}</div>
        {visibleProducts.length > 0 && <div className="shop-catalog-toolbar"><div className="shop-categories" role="group" aria-label="Filtrar produtos">{categories.map(item => <button type="button" key={item} className={"shop-category-chip" + (category === item ? " is-active" : "")} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}</div><label className="shop-sort"><ArrowDownUp size={16} aria-hidden="true" /><span>Ordenar</span><select aria-label="Ordenar produtos" value={sort} onChange={event => setSort(event.target.value)}><option value="recommended">Recomendados</option><option value="price-asc">Menor preço</option><option value="price-desc">Maior preço</option><option value="name">Nome (A–Z)</option></select></label></div>}
        {catalogError ? <div className="shop-marketplace-status is-error" role="alert"><span>{catalogError}</span><button type="button" className="button subtle" onClick={() => setCatalogRevision(value => value + 1)}>Tentar novamente</button></div>
          : catalogLoading ? <div className="shop-product-grid" aria-label="Carregando produtos">{Array.from({ length: 4 }, (_, index) => <div key={index} className="shop-product-skeleton" aria-hidden="true"><span /><i /><i /><b /></div>)}</div>
            : visibleProducts.length ? <div className="shop-product-grid">{visibleProducts.map(product => <article className="shop-product-card" key={product.id}><button className="shop-product-visual" onClick={() => setSelectedProduct(product)} aria-label={"Ver " + product.name}><img src={product.image} alt={product.imageAlt} loading="lazy" /><span className="shop-product-tag">{getShopDepartment(product)}</span></button><div className="shop-product-info"><span className="shop-product-category">LOJA PARCEIRA</span><button className="shop-product-name" onClick={() => setSelectedProduct(product)}>{product.name}</button><div className="shop-price-line"><strong>{formatPrice(product.price)}</strong></div><button className="button subtle shop-add-button" onClick={() => setSelectedProduct(product)}>Ver produto <ChevronRight size={15} /></button></div></article>)}</div>
              : <div className="shop-empty-premium"><span><ShoppingBag size={22} /></span><span className="eyebrow">FORTALSHOP · CURADORIA</span><h3>{search || category !== "Todas" ? "Nenhum resultado para esta busca" : "Novas escolhas estão a caminho"}</h3><p>{search || category !== "Todas" ? "Revise a busca ou explore outra categoria." : "Estamos preparando a seleção das lojas parceiras para sua próxima visita."}</p>{(search || category !== "Todas") && <button className="button subtle" type="button" onClick={() => { setSearch(""); setCategory("Todas"); }}>Explorar seleção</button>}</div>}
      </section>
    </main>
    <BottomNav />
    {selectedProduct && <ShopDialog key={selectedProduct.id} product={selectedProduct} onClose={() => setSelectedProduct(null)} onAddToCart={addToCart} />}
    {dialog === "cart" && <ShopCartDialog cart={cart} onClose={() => setDialog("")} onQuantityChange={updateCartQuantity} onRemove={removeCartItem} onContinue={() => setDialog("")} />}
  </div>;
}
