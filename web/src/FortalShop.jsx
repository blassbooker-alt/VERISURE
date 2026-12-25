import { useEffect, useMemo, useState } from "react";
import { ArrowDownUp, ArrowRight, ChevronRight, Minus, Plus, Search, ShoppingBag, ShoppingCart, Trash2, X, ZoomIn } from "lucide-react";
import { Link } from "react-router-dom";
import Brand from "./Brand.jsx";
import { publicAsset } from "./assetPath.js";
import BottomNav, { NavigationDrawer } from "./MobileNavigation.jsx";
import { filterShopProducts, getShopDepartment, showcaseShopProducts } from "./shopData.js";
import { addShopCartItem, getShopCartLineKey, getShopCartOptionsLabel, getShopCartProduct, getShopCartSummary, removeShopCartItem, updateShopCartQuantity } from "./shopCartService.js";
import { loadMarketplaceProducts } from "./partnerStoreService.js";
import useDialogAccessibility from "./useDialogAccessibility.js";

const formatPrice = value => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
const decodeShopText = value => {
  const text = String(value ?? "");
  if (!text.includes("&")) return text;
  const decoder = document.createElement("textarea");
  decoder.innerHTML = text;
  return decoder.value;
};
const shopCategoryFallback = category => {
  const normalized = String(category || "").toLocaleLowerCase("pt-BR");
  if (normalized.includes("roup")) return publicAsset("shop/category-cutouts/apparel.png");
  if (normalized.includes("nutri")) return publicAsset("shop/category-cutouts/nutrition.png");
  return publicAsset("shop/category-cutouts/accessories.png");
};
function recoverShopImage(event, category) {
  const image = event.currentTarget;
  const fallback = shopCategoryFallback(category);
  if (image.dataset.fallbackApplied || image.src === new URL(fallback, window.location.href).href) return;
  image.dataset.fallbackApplied = "true";
  image.src = fallback;
}
function markShopDropImageUnavailable(event) {
  const image = event.currentTarget;
  image.hidden = true;
  const gallery = image.closest(".shop-stitch-image");
  if (gallery) gallery.classList.add("is-unavailable");
  const thumbnail = image.closest(".shop-stitch-thumbs button");
  if (thumbnail) {
    thumbnail.classList.add("is-unavailable");
    thumbnail.disabled = true;
    thumbnail.setAttribute("aria-label", "Foto original indisponível");
  }
}
const departments = [
  { name: "Nutrição", image: publicAsset("shop/category-cutouts/nutrition.png"), note: "Nutrição esportiva" },
  { name: "Acessórios", image: publicAsset("shop/category-cutouts/accessories.png"), note: "Para o seu treino" },
  { name: "Roupas", image: publicAsset("shop/category-cutouts/apparel.png"), note: "Conforto em movimento" },
];
const shopInspiration = [
  { title: "Whey protein", category: "Suplementos", image: "fortalfy/shop-demo/11_whey_baunilha.jpg" },
  { title: "Coqueteleira", category: "Acessórios", image: "fortalfy/shop-demo/02_coqueteleira.jpg" },
  { title: "Faixas e elásticos", category: "Acessórios", image: "fortalfy/shop-demo/06_faixas_elasticas.jpg" },
  { title: "Mochila fitness", category: "Acessórios", image: "fortalfy/shop-demo/08_mochila_fitness.jpg" },
  { title: "Tapete de treino", category: "Acessórios", image: "fortalfy/shop-demo/09_tapete_exercicios.jpg" },
  { title: "Smartwatch", category: "Eletrônicos", image: "fortalfy/produtos/FS-WATCH-PRO.jpg" },
];
function StitchDropProductCard({ item }) {
  const [activeImage, setActiveImage] = useState(0);
  const imageSource = image => /^https?:|^data:/i.test(image.src) ? image.src : publicAsset(image.src);
  return <article className="shop-stitch-card">
    <div className="shop-stitch-image"><img src={imageSource(item.images[activeImage])} alt={`${item.name} — ${item.images[activeImage].label}`} loading="lazy" decoding="async" onError={markShopDropImageUnavailable} /></div>
    <div className="shop-stitch-info"><span className="shop-stitch-kicker">{item.collection}</span><h3>{item.name}</h3><p>Galeria do produto · 3 imagens</p>
      <div className="shop-stitch-thumbs" aria-label={`Fotos de ${item.name}`}>{item.images.map((image, index) => <button key={`${item.id}-${index}`} type="button" className={activeImage === index ? "is-active" : ""} onClick={() => setActiveImage(index)} aria-label={`Mostrar ${image.label} de ${item.name}`} aria-pressed={activeImage === index}><img src={imageSource(image)} alt="" loading="lazy" decoding="async" onError={markShopDropImageUnavailable} /></button>)}</div>
    </div>
  </article>;
}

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
      <div className="shop-detail-topbar"><span className="eyebrow">{product.isPreview ? "VITRINE DE APRESENTAÇÃO" : "FORTALSHOP · PRODUTO"}</span><button className="icon-button" aria-label="Fechar produto" onClick={onClose}><X size={18} /></button></div>
      <div className="shop-product-detail-layout">
        <div className="shop-detail-gallery">
          <button type="button" className="shop-dialog-image-trigger" onClick={() => setZoomOpen(true)} aria-label={"Ampliar imagem de " + product.name}><img className="shop-dialog-image" src={activeImage || product.image} alt={product.imageAlt} onError={event => recoverShopImage(event, product.category)} /><span><ZoomIn size={17} /> Ampliar foto</span></button>
          {product.gallery?.length > 1 && <div className="shop-gallery-thumbnails" aria-label="Fotos do produto">{product.gallery.map((image, index) => <button type="button" key={image} className={activeImage === image ? "is-active" : ""} aria-label={"Ver foto " + (index + 1)} aria-pressed={activeImage === image} onClick={() => setActiveImage(image)}><img src={image} alt="" /></button>)}</div>}
        </div>
        <div className="shop-detail-information">
          <span className="shop-detail-category">{getShopDepartment(product)} <i aria-hidden="true">·</i> {product.isPreview ? "Preço de referência" : "Loja parceira"}</span>
          <h2>{product.name}</h2>
          <div className="shop-detail-price-block"><span>{product.isPreview ? "Preço de referência no Brasil" : "Preço informado pela loja"}</span><strong>{formatPrice(product.price)}</strong><small>{product.isPreview ? "Valores pesquisados para referência e sujeitos a variação. Confirme estoque, frete e preço final com a loja." : "Consulte a loja para confirmar disponibilidade, entrega e condições."}</small></div>
          {product.variation && <fieldset className="shop-variation-picker"><legend>{product.variation.name}<span>{selectedOption}</span></legend><div>{product.variation.values.map(value => <button type="button" key={value} className={selectedOption === value ? "is-selected" : ""} aria-pressed={selectedOption === value} onClick={() => setSelectedOption(value)}>{value}</button>)}</div></fieldset>}
          <div className="shop-detail-quantity"><strong>Quantidade</strong><div className="shop-quantity-control"><button type="button" onClick={() => setQuantity(value => Math.max(1, value - 1))} disabled={quantity <= 1} aria-label="Diminuir quantidade"><Minus size={15} /></button><span aria-live="polite">{quantity}</span><button type="button" onClick={() => setQuantity(value => value + 1)} aria-label="Aumentar quantidade"><Plus size={15} /></button></div></div>
          <div className="shop-detail-actions"><button className="button primary" onClick={add}><ShoppingBag size={17} /> Adicionar à sacola</button><button className="button subtle" onClick={onClose}>Continuar explorando</button></div>
          <div className="shop-detail-notice"><ShoppingBag size={16} /><span><strong>{product.isPreview ? "Oferta para apresentação" : "Compra com a loja parceira"}</strong><small>{product.isPreview ? "Preço e disponibilidade precisam ser confirmados com uma loja. A sacola permite visualizar o fluxo sem enviar pedidos ou pagamentos." : "O FortalShop conecta você aos produtos publicados por parceiros."}</small></span></div>
          {product.detail && <div className="shop-detail-description"><h3>Sobre este produto</h3><p>{product.detail}</p>{product.specs?.length > 0 && <ul>{product.specs.map(spec => <li key={spec}>{spec}</li>)}</ul>}</div>}
        </div>
      </div>
      {zoomOpen && <div className="shop-image-zoom" role="presentation" onMouseDown={event => event.target === event.currentTarget && setZoomOpen(false)}><section ref={zoomDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={"Imagem ampliada: " + product.name}><button type="button" aria-label="Fechar imagem ampliada" onClick={() => setZoomOpen(false)}><X size={21} /></button><img src={activeImage || product.image} alt={product.imageAlt} onError={event => recoverShopImage(event, product.category)} /><p>{product.name} · {getShopDepartment(product)}</p></section></div>}
    </section>
  </div>;
}

function ShopCartDialog({ cart, onClose, onQuantityChange, onRemove, onContinue, onCheckout }) {
  const dialogRef = useDialogAccessibility(onClose);
  const lines = cart.map(line => ({ line, product: getShopCartProduct(line) }));
  const previewOnlyCart = lines.length > 0 && lines.every(({ product }) => product?.isPreview);
  const containsPreview = lines.some(({ product }) => product?.isPreview);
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
          return <article className="shop-cart-item" key={lineKey}><img src={product.image} alt={product.imageAlt} onError={event => recoverShopImage(event, product.category)} /><div className="shop-cart-item-copy"><span>{product.isPreview || product.isPreview ? "PREÇO DE REFERÊNCIA" : getShopDepartment(product)}</span><strong>{product.name}</strong>{optionsLabel && <small>{product.variation?.name}: {optionsLabel}</small>}<b>{formatPrice(product.price)}</b><div className="shop-quantity-control"><button type="button" disabled={line.quantity <= 1} onClick={() => onQuantityChange(lineKey, line.quantity - 1)} aria-label={"Diminuir quantidade de " + product.name}><Minus size={14} /></button><span aria-live="polite">{line.quantity}</span><button type="button" onClick={() => onQuantityChange(lineKey, line.quantity + 1)} aria-label={"Aumentar quantidade de " + product.name}><Plus size={14} /></button></div><button type="button" className="shop-remove-item" onClick={() => onRemove(lineKey)}><Trash2 size={14} /> Remover</button></div></article>;
        })}</div>
        {summary.itemCount > 0 && <aside className="shop-cart-summary"><div><span>{previewOnlyCart ? "Total de referência" : "Subtotal"}</span><strong>{formatPrice(summary.subtotal)}</strong></div><p>{previewOnlyCart ? "Prévia de compra: não envia pedido, não confirma estoque e não processa pagamento." : "A finalização do pedido é combinada diretamente com a loja parceira."}</p>{previewOnlyCart ? <button type="button" className="button primary wide-button" onClick={onCheckout}>Continuar para compra <ArrowRight size={16} /></button> : <p>Itens da vitrine de referência não podem ser finalizados junto com produtos publicados.</p>}<button type="button" className="shop-continue-link" onClick={onContinue}><ArrowRight size={15} /> Continuar explorando</button></aside>}
      </>}
    </section>
  </div>;
}

function ShopPreviewCheckout({ cart, onClose, onComplete }) {
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [method, setMethod] = useState("Entrega (prévia)");
  const dialogRef = useDialogAccessibility(onClose);
  const summary = getShopCartSummary(cart);
  const submit = event => {
    event.preventDefault();
    onComplete({ code: `REF-${Date.now().toString().slice(-8)}`, name: name.trim(), city: city.trim(), method, total: summary.subtotal, count: summary.itemCount, items: cart.map(line => getShopCartProduct(line)?.name).filter(Boolean) });
  };
  return <div className="modal-scrim shop-scrim" role="presentation" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section ref={dialogRef} tabIndex={-1} className="modal-card shop-dialog shop-preview-checkout" role="dialog" aria-modal="true" aria-labelledby="shop-preview-checkout-title">
      <div className="shop-cart-heading"><div><span className="eyebrow">PRÉVIA COMERCIAL · SEM COBRANÇA</span><h2 id="shop-preview-checkout-title">Revisar compra</h2></div><button className="icon-button" aria-label="Fechar checkout" onClick={onClose}><X size={18} /></button></div>
      <form onSubmit={submit}>
        <label>Nome<input required maxLength={80} value={name} onChange={event => setName(event.target.value)} placeholder="Seu nome" autoComplete="name" /></label>
        <label>Cidade ou região<input required maxLength={80} value={city} onChange={event => setCity(event.target.value)} placeholder="Ex.: Fortaleza" autoComplete="address-level2" /></label>
        <label>Como pretende receber?<select value={method} onChange={event => setMethod(event.target.value)}><option>Entrega (prévia)</option><option>Retirada na loja (prévia)</option></select></label>
        <div className="shop-cart-summary"><div><span>{summary.itemCount} itens · total de referência</span><strong>{formatPrice(summary.subtotal)}</strong></div></div>
        <p>Este fluxo mostra a jornada de compra. Nenhum pedido é enviado, os dados não saem desta sessão e não há cobrança.</p>
        <button className="button primary wide-button" type="submit"><ShoppingBag size={16} /> Concluir prévia de compra</button>
      </form>
    </section>
  </div>;
}
function ShopPreviewOrder({ order, onClose }) {
  const dialogRef = useDialogAccessibility(onClose);
  if (!order) return null;
  return <div className="modal-scrim shop-scrim" role="presentation" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section ref={dialogRef} tabIndex={-1} className="modal-card shop-dialog shop-order-confirmation" role="dialog" aria-modal="true" aria-labelledby="shop-preview-order-title">
      <span className="eyebrow">PRÉVIA CONCLUÍDA</span><h3 id="shop-preview-order-title">Fluxo de compra concluído</h3>
      <p>Nenhum pagamento foi processado e nenhum pedido real foi enviado à loja.</p>
      <div className="shop-demo-receipt"><div><span>Referência</span><strong>{order.code}</strong></div><div><span>Cliente</span><strong>{order.name}</strong></div><div><span>Região</span><strong>{order.city}</strong></div><div><span>Recebimento</span><strong>{order.method}</strong></div><div><span>Itens</span><strong>{order.items.join(", ")}</strong></div><div><span>Total de referência</span><strong>{formatPrice(order.total)}</strong></div></div>
      <button className="button primary wide-button" onClick={onClose}>Voltar à FortalShop</button>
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
  const [previewCheckoutOpen, setPreviewCheckoutOpen] = useState(false);
  const [previewOrder, setPreviewOrder] = useState(null);
  const [visibleProductLimit, setVisibleProductLimit] = useState(24);
  const [dropProducts, setDropProducts] = useState([]);
  const [dropCollection, setDropCollection] = useState("Todas as coleções");
  const [visibleDropLimit, setVisibleDropLimit] = useState(24);
  const [dropCatalogLoading, setDropCatalogLoading] = useState(true);
  const [dropCatalogError, setDropCatalogError] = useState("");
  const [dropCatalogRevision, setDropCatalogRevision] = useState(0);

  useEffect(() => {
    let active = true;
    setDropCatalogLoading(true);
    setDropCatalogError("");
    fetch(publicAsset("shop/stitch-drops-catalog.json"))
      .then(response => { if (!response.ok) throw new Error("Falha ao carregar catálogo visual."); return response.json(); })
      .then(products => { if (active) { setDropProducts(Array.isArray(products) ? products : []); setDropCatalogError(""); } })
      .catch(error => { console.error("Não foi possível carregar as coleções FortalShop.", error); if (active) { setDropProducts([]); setDropCatalogError("Não foi possível carregar as coleções agora."); } })
      .finally(() => { if (active) setDropCatalogLoading(false); });
    return () => { active = false; };
  }, [dropCatalogRevision]);

  const dropCollections = useMemo(() => ["Todas as coleções", ...new Set(dropProducts.map(product => product.collection))], [dropProducts]);
  const filteredDropProducts = useMemo(() => dropCollection === "Todas as coleções" ? dropProducts : dropProducts.filter(product => product.collection === dropCollection), [dropCollection, dropProducts]);
  const visibleDropProducts = useMemo(() => filteredDropProducts.slice(0, visibleDropLimit), [visibleDropLimit, filteredDropProducts]);
  useEffect(() => setVisibleDropLimit(24), [dropCollection]);

  useEffect(() => setDialog(initialDialog), [initialDialog]);
  useEffect(() => {
    let active = true;
    setCatalogLoading(true);
    loadMarketplaceProducts(client).then(products => {
      if (active) { setMarketplaceProducts(products.filter(product => !product.isPreview)); setCatalogError(""); }
    }).catch(error => {
      console.error("Não foi possível carregar as lojas parceiras.", error);
      if (active) { setMarketplaceProducts([]); setCatalogError("Não foi possível carregar as lojas parceiras agora. Tente novamente em instantes."); }
    }).finally(() => { if (active) setCatalogLoading(false); });
    return () => { active = false; };
  }, [client, catalogRevision]);

  const searchableProducts = useMemo(() => [
    ...showcaseShopProducts,
    ...marketplaceProducts.map(product => ({ ...product, name: decodeShopText(product.name), category: decodeShopText(product.category) })),
  ], [marketplaceProducts]);
  const categories = useMemo(() => ["Todas", ...new Set(searchableProducts.map(getShopDepartment))], [searchableProducts]);
  const visibleProducts = useMemo(() => filterShopProducts(searchableProducts, { search, category, sort }), [searchableProducts, search, category, sort]);
  const pagedVisibleProducts = useMemo(() => visibleProducts.slice(0, visibleProductLimit), [visibleProducts, visibleProductLimit]);
  useEffect(() => { setVisibleProductLimit(24); }, [search, category, sort]);
  const searchSuggestions = useMemo(() => search.trim() ? filterShopProducts(searchableProducts, { search }).slice(0, 5) : [], [search, searchableProducts]);
  const { itemCount } = getShopCartSummary(cart);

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
    <div className="shop-reference-banner"><strong>VITRINE DE APRESENTAÇÃO · VALORES DE REFERÊNCIA</strong><span>Confirme estoque, frete e preço final com cada loja. O checkout apresentado não envia pedidos ou pagamentos.</span></div>
    <header className="mobile-header shop-header"><NavigationDrawer /><Link to="/home" aria-label="Fortalfy, página inicial"><Brand /></Link><div className="shop-header-actions"><button className="shop-bag-button" aria-label="Abrir sacola" onClick={() => setDialog("cart")}><ShoppingBag size={20} />{itemCount > 0 && <span className="shop-cart-count" aria-label={itemCount + " itens na sacola"}>{itemCount}</span>}</button></div></header>
    <main className="screen-content shop-content">
      <section className="shop-search-panel" aria-label="Busca da FortalShop">
        <div className="shop-intro-copy"><span className="eyebrow">FORTALSHOP <i aria-hidden="true">/</i> PERFORMANCE</span><h1 className="shop-search-title">FortalShop</h1></div>
        <div className="shop-search-area" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setSearchFocused(false); }}>
          <label className="shop-search" htmlFor="shop-search-input"><Search size={19} aria-hidden="true" /><input id="shop-search-input" type="search" value={search} onFocus={() => setSearchFocused(true)} onChange={event => { setSearch(event.target.value); setActiveSuggestion(0); }} onKeyDown={handleSearchKeyDown} placeholder="Buscar produto ou categoria" autoComplete="off" aria-label="Buscar produtos" aria-controls={searchSuggestions.length ? "shop-search-suggestions" : undefined} aria-activedescendant={searchFocused && searchSuggestions.length ? "shop-suggestion-" + searchSuggestions[activeSuggestion]?.id : undefined} aria-expanded={searchFocused && searchSuggestions.length > 0} role="combobox" aria-autocomplete="list" />{search && <button className="shop-search-clear" type="button" onClick={() => { setSearch(""); setActiveSuggestion(0); }} aria-label="Limpar busca"><X size={17} /></button>}</label>
          {searchFocused && searchSuggestions.length > 0 && <div className="shop-search-suggestions" id="shop-search-suggestions" role="listbox" aria-label="Sugestões de produtos">{searchSuggestions.map((product, index) => <button key={product.id} id={"shop-suggestion-" + product.id} type="button" role="option" aria-selected={activeSuggestion === index} onMouseDown={event => event.preventDefault()} onClick={() => selectSuggestion(product)}><img src={product.image} alt="" onError={event => recoverShopImage(event, product.category)} /><span><strong>{product.name}</strong><small>{product.isPreview ? "Preço de referência" : "Loja parceira"} · {getShopDepartment(product)}</small></span><ChevronRight size={16} /></button>)}</div>}
        </div>
      </section>
      <section className="shop-storefront-hero shop-campaign-hero" aria-label="Coleção FortalShop">
        <img className="shop-campaign-photo" src={publicAsset("fortalfy/shop-demo/08_mochila_fitness.jpg")} alt="Mochila fitness em ambiente real de uso" />
        <div className="shop-storefront-copy"><span className="eyebrow">FORTALFY · MOVE WITH PURPOSE</span><h2>Uma rotina mais forte começa aqui.</h2><p>Essenciais para treinar, recuperar e se sentir bem em cada movimento.</p><button className="button lime-button" type="button" onClick={() => document.getElementById("shop-departments")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Descobrir categorias <ArrowRight size={16} /></button></div>
        <div className="shop-campaign-index" aria-hidden="true"><span>01</span><i></i><span>FORTALFY PERFORMANCE</span></div>
      </section>
      <section className="shop-curation-rail" aria-label="Seleção editorial FortalShop">
        <article className="shop-curation-feature">
          <img src={publicAsset("fortalfy/shop-demo/11_whey_baunilha.jpg")} alt="" loading="lazy" />
          <div><span>DESIGN PARA A ROTINA</span><h2>Nutrição e movimento, escolhidos com intenção.</h2><p>Uma seleção editorial para comparar categorias e encontrar o essencial.</p></div>
        </article>
        <div className="shop-curation-notes">
          <article><img src={publicAsset("fortalfy/shop-demo/06_faixas_elasticas.jpg")} alt="" loading="lazy" /><span><small>01 / MOVIMENTO</small><strong>Mais possibilidades no mesmo treino.</strong></span></article>
          <article><img src={publicAsset("fortalfy/shop-demo/01_garrafa_agua.jpg")} alt="" loading="lazy" /><span><small>02 / HÁBITOS</small><strong>Hidratação integrada ao dia.</strong></span></article>
        </div>
      </section>
      <section className="shop-stitch-editorial" aria-labelledby="shop-stitch-title">
        <div className="shop-stitch-heading"><div><span className="eyebrow">COLEÇÕES FORTALFY · CATÁLOGO VISUAL</span><h2 id="shop-stitch-title">Explore os produtos por coleção</h2><p>Veja cada item em três fotos fornecidas nas coleções da FortalFy.</p></div><span className="shop-stitch-count">{dropProducts.length ? `${dropProducts.length} produtos · ${dropProducts.length * 3} fotos` : dropCatalogLoading ? "Carregando catálogo" : "Catálogo indisponível"}</span></div>
        {dropProducts.length > 0 && <div className="shop-stitch-collections" role="group" aria-label="Filtrar coleções FortalShop">{dropCollections.map(collectionName => <button type="button" key={collectionName} className={dropCollection === collectionName ? "is-active" : ""} aria-pressed={dropCollection === collectionName} onClick={() => setDropCollection(collectionName)}>{collectionName}</button>)}</div>}
        {visibleDropProducts.length > 0 ? <><div className="shop-stitch-grid">{visibleDropProducts.map(item => <StitchDropProductCard key={item.id} item={item} />)}</div>{visibleDropLimit < filteredDropProducts.length && <div className="shop-load-more"><button type="button" className="button subtle" onClick={() => setVisibleDropLimit(limit => limit + 24)}>Mostrar mais desta coleção <span>{visibleDropProducts.length} de {filteredDropProducts.length}</span></button></div>}</> : dropCatalogLoading ? <p className="shop-marketplace-status" role="status">Carregando produtos das coleções…</p> : <div className="shop-marketplace-status is-error" role="alert"><span>{dropCatalogError || "Nenhum produto encontrado nesta coleção."}</span><button type="button" className="button subtle" onClick={() => setDropCatalogRevision(value => value + 1)}>Tentar novamente</button></div>}
      </section>
      <section className="shop-departments" id="shop-departments" aria-label="Categorias de produtos">
        <div className="shop-section-heading"><div><span className="eyebrow">ESCOLHA SUA CATEGORIA</span><h2>Treino, recuperação e bem-estar</h2></div></div>
        <div className="shop-department-grid">{departments.map((departmentItem, index) => {
          const count = searchableProducts.filter(product => getShopDepartment(product) === departmentItem.name).length;
          return <button key={departmentItem.name} type="button" className={"shop-department-card" + (category === departmentItem.name ? " is-active" : "")} onClick={() => selectCategory(category === departmentItem.name ? "Todas" : departmentItem.name)} aria-pressed={category === departmentItem.name}><span className="shop-department-art"><img src={departmentItem.image} alt="" loading="lazy" /></span><span className="shop-department-copy"><small>{departmentItem.note}</small><strong>{departmentItem.name}</strong><small>{count > 0 ? count + (count === 1 ? " item" : " itens") : "Explorar categoria"}</small></span><ChevronRight className="shop-department-arrow" size={17} /></button>;
        })}</div>
      </section>
      <section className="shop-visual-inspiration" aria-labelledby="shop-visual-inspiration-title">
        <div className="shop-section-heading"><div><span className="eyebrow">INSPIRAÇÃO FORTALSHOP</span><h2 id="shop-visual-inspiration-title">Ideias para cada treino</h2></div></div>
        <div className="shop-visual-inspiration-grid">{shopInspiration.map(item => <button key={item.image} type="button" className="shop-visual-inspiration-card" onClick={() => selectCategory(item.category)} aria-label={`Explorar ${item.title} no catálogo`}>
          <img src={publicAsset(item.image)} alt="" loading="lazy"/>
          <span>{item.title}<small>{item.category}</small></span>
        </button>)}</div>
        <p className="shop-visual-inspiration-disclosure">Artes ilustrativas enviadas como referência; não confirmam marca, estoque, preço, vendedor ou propriedades dos produtos do catálogo.</p>
      </section>
      <section className="shop-catalog" id="shop-products" aria-label="Produtos das lojas parceiras">
        <div className="shop-catalog-heading"><div><span className="eyebrow">VITRINE FORTALSHOP</span><h2>{visibleProducts.length > 0 ? "Produtos em destaque" : "Lojas parceiras"}</h2><p>Explore produtos de parceiros e valores de referência para conhecer a experiência.</p></div>{catalogLoading && <span className="shop-catalog-count">Atualizando</span>}{!catalogLoading && visibleProducts.length > 0 && <span className="shop-catalog-count">{visibleProducts.length + (visibleProducts.length === 1 ? " produto" : " produtos")}</span>}</div>
        {visibleProducts.length > 0 && <div className="shop-catalog-toolbar"><div className="shop-categories" role="group" aria-label="Filtrar produtos">{categories.map(item => <button type="button" key={item} className={"shop-category-chip" + (category === item ? " is-active" : "")} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}</div><label className="shop-sort"><ArrowDownUp size={16} aria-hidden="true" /><span>Ordenar</span><select aria-label="Ordenar produtos" value={sort} onChange={event => setSort(event.target.value)}><option value="recommended">Recomendados</option><option value="price-asc">Menor preço</option><option value="price-desc">Maior preço</option><option value="name">Nome (A–Z)</option></select></label></div>}
        {catalogError && <div className="shop-marketplace-status is-error" role="alert"><span>{catalogError}</span><button type="button" className="button subtle" onClick={() => setCatalogRevision(value => value + 1)}>Tentar novamente</button></div>}
        {catalogLoading && <p className="shop-marketplace-status" role="status">Atualizando lojas parceiras…</p>}
        {pagedVisibleProducts.length ? <><div className="shop-product-grid">{pagedVisibleProducts.map(product => <article className={"shop-product-card" + (product.isPreview ? " is-showcase" : "")} key={product.id}><button className="shop-product-visual" onClick={() => setSelectedProduct(product)} aria-label={"Ver " + product.name}><img src={product.image} alt={product.imageAlt} loading="lazy" decoding="async" onError={event => recoverShopImage(event, product.category)} /><span className="shop-product-tag">{product.isPreview ? "REFERÊNCIA" : getShopDepartment(product)}</span></button><div className="shop-product-info"><span className="shop-product-category">{product.isPreview ? "PREÇO DE REFERÊNCIA" : "LOJA PARCEIRA"}</span><button className="shop-product-name" onClick={() => setSelectedProduct(product)}>{product.name}</button><div className="shop-price-line"><strong>{formatPrice(product.price)}</strong></div><button className="button subtle shop-add-button" onClick={() => product.variation ? setSelectedProduct(product) : addToCart(product, {}, 1)}>{product.variation ? "Escolher opção" : "Adicionar à sacola"} <ShoppingCart size={15} /></button></div></article>)}</div>{visibleProductLimit < visibleProducts.length && <div className="shop-load-more"><button type="button" className="button subtle" onClick={() => setVisibleProductLimit(limit => limit + 24)}>Mostrar mais produtos <span>{pagedVisibleProducts.length} de {visibleProducts.length}</span></button></div>}</>
          : <div className="shop-empty-premium"><span><ShoppingBag size={22} /></span><span className="eyebrow">FORTALSHOP · CURADORIA</span><h3>{search || category !== "Todas" ? "Nenhum resultado para esta busca" : "Novas escolhas estão a caminho"}</h3><p>{search || category !== "Todas" ? "Revise a busca ou explore outra categoria." : "Estamos preparando a seleção das lojas parceiras para sua próxima visita."}</p>{(search || category !== "Todas") && <button className="button subtle" type="button" onClick={() => { setSearch(""); setCategory("Todas"); }}>Explorar seleção</button>}</div>}</section>
    </main>
    <BottomNav />
    {selectedProduct && <ShopDialog key={selectedProduct.id} product={selectedProduct} onClose={() => setSelectedProduct(null)} onAddToCart={addToCart} />}
    {previewCheckoutOpen && <ShopPreviewCheckout cart={cart} onClose={() => setPreviewCheckoutOpen(false)} onComplete={order => { setPreviewOrder(order); setPreviewCheckoutOpen(false); setCart([]); }} />}
    {previewOrder && <ShopPreviewOrder order={previewOrder} onClose={() => setPreviewOrder(null)} />}
    {dialog === "cart" && <ShopCartDialog cart={cart} onClose={() => setDialog("")} onQuantityChange={updateCartQuantity} onRemove={removeCartItem} onContinue={() => setDialog("")} onCheckout={() => { setDialog(""); setPreviewCheckoutOpen(true); }} />}
  </div>;
}
