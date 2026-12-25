import { useEffect, useMemo, useState } from "react";
import { ArrowDownUp, ArrowRight, ChevronRight, Images, Minus, Plus, Search, ShoppingBag, Trash2, X, ZoomIn } from "lucide-react";
import { Link } from "react-router-dom";
import Brand from "./Brand.jsx";
import BottomNav, { NavigationDrawer } from "./MobileNavigation.jsx";
import { filterShopProducts, getShopDepartment, importedCatalogCollections, showcaseShopProducts } from "./shopData.js";
import { addShopCartItem, getShopCartLineKey, getShopCartOptionsLabel, getShopCartProduct, getShopCartSummary, removeShopCartItem, updateShopCartQuantity } from "./shopCartService.js";
import useDialogAccessibility from "./useDialogAccessibility.js";

const formatPrice = value => Number.isFinite(Number(value)) && Number(value) > 0
  ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value)
  : "Preço não informado";
const departments = importedCatalogCollections.map(collection => ({
  id: collection.id,
  name: collection.title,
  image: collection.products[0].image,
  note: `${collection.products.length} produtos`,
}));

function getCollectionLabel(product) {
  return product.collectionId === "catalogo-exclusivo"
    ? "Coleção exclusiva"
    : product.collectionId.replace("drop-", "Drop ");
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
      <div className="shop-detail-topbar"><span className="eyebrow">{product.isCatalog ? "COLEÇÃO ENVIADA" : "FORTALSHOP · PRODUTO"}</span><button className="icon-button" aria-label="Fechar produto" onClick={onClose}><X size={18} /></button></div>
      <div className="shop-product-detail-layout">
        <div className="shop-detail-gallery">
          <button type="button" className="shop-dialog-image-trigger" onClick={() => setZoomOpen(true)} aria-label={"Ampliar imagem de " + product.name}><img className="shop-dialog-image" src={activeImage || product.image} alt={product.imageAlt} /><span><ZoomIn size={17} /> Ampliar foto</span></button>
          {product.gallery?.length > 1 && <div className="shop-gallery-thumbnails" aria-label="Fotos do produto">{product.gallery.map((image, index) => <button type="button" key={image} className={activeImage === image ? "is-active" : ""} aria-label={"Ver foto " + (index + 1)} aria-pressed={activeImage === image} onClick={() => setActiveImage(image)}><img src={image} alt="" /></button>)}</div>}
        </div>
        <div className="shop-detail-information">
          <span className="shop-detail-category">{getShopDepartment(product)} <i aria-hidden="true">·</i> {product.isCatalog ? "Produto do HTML enviado" : "Loja parceira"}</span>
          <h2>{product.name}</h2>
          <div className="shop-detail-price-block"><span>Preço informado na fonte</span><strong>{formatPrice(product.price)}</strong><small>O HTML enviado não informa preço; por isso, a compra fica indisponível até a loja confirmar um valor.</small></div>
          {product.variation && <fieldset className="shop-variation-picker"><legend>{product.variation.name}<span>{selectedOption}</span></legend><div>{product.variation.values.map(value => <button type="button" key={value} className={selectedOption === value ? "is-selected" : ""} aria-pressed={selectedOption === value} onClick={() => setSelectedOption(value)}>{value}</button>)}</div></fieldset>}
          <div className="shop-detail-quantity"><strong>Quantidade</strong><div className="shop-quantity-control"><button type="button" onClick={() => setQuantity(value => Math.max(1, value - 1))} disabled={quantity <= 1} aria-label="Diminuir quantidade"><Minus size={15} /></button><span aria-live="polite">{quantity}</span><button type="button" onClick={() => setQuantity(value => value + 1)} aria-label="Aumentar quantidade"><Plus size={15} /></button></div></div>
          <div className="shop-detail-actions"><button className="button primary" onClick={add} disabled={!Number.isFinite(Number(product.price)) || Number(product.price) <= 0}><ShoppingBag size={17} /> Preço não informado</button><button className="button subtle" onClick={onClose}>Continuar explorando</button></div>
          <div className="shop-detail-notice"><ShoppingBag size={16} /><span><strong>Compra temporariamente indisponível</strong><small>O preço não consta no arquivo original. Nenhum valor foi estimado ou inventado.</small></span></div>
          {product.detail && <div className="shop-detail-description"><h3>Sobre este produto</h3><p>{product.detail}</p>{product.specs?.length > 0 && <ul>{product.specs.map(spec => <li key={spec}>{spec}</li>)}</ul>}</div>}
        </div>
      </div>
      {zoomOpen && <div className="shop-image-zoom" role="presentation" onMouseDown={event => event.target === event.currentTarget && setZoomOpen(false)}><section ref={zoomDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={"Imagem ampliada: " + product.name}><button type="button" aria-label="Fechar imagem ampliada" onClick={() => setZoomOpen(false)}><X size={21} /></button><img src={activeImage || product.image} alt={product.imageAlt} /><p>{product.name} · {getShopDepartment(product)}</p></section></div>}
    </section>
  </div>;
}

function ShopCartDialog({ cart, onClose, onQuantityChange, onRemove, onContinue, onCheckout }) {
  const dialogRef = useDialogAccessibility(onClose);
  const lines = cart.map(line => ({ line, product: getShopCartProduct(line) }));
  const previewOnlyCart = lines.length > 0 && lines.every(({ product }) => product?.isPreview);
  const summary = getShopCartSummary(lines.map(({ line }) => line));
  return <div className="modal-scrim shop-scrim" role="presentation" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section ref={dialogRef} tabIndex={-1} className="modal-card shop-dialog shop-cart-dialog" role="dialog" aria-modal="true" aria-label="Sacola FortalShop">
      <div className="shop-cart-heading"><div><span className="eyebrow">FORTALSHOP</span><h2>Sua sacola <span>{summary.itemCount}</span></h2></div><button className="icon-button" aria-label="Fechar sacola" onClick={onClose}><X size={18} /></button></div>
      {!lines.length && <div className="shop-cart-empty"><span><ShoppingBag size={25} /></span><h3>Sua sacola está vazia</h3><p>Explore as coleções enviadas para encontrar um produto.</p><button className="button primary" onClick={onContinue}>Explorar produtos <ArrowRight size={16} /></button></div>}
      {!!lines.length && <>
        <div className="shop-cart-items">{lines.map(({ line, product }) => {
          const lineKey = getShopCartLineKey(line);
          if (!product) return <article className="shop-cart-item shop-cart-unavailable" key={lineKey}><div><strong>Item indisponível</strong><small>Este produto não está mais ativo.</small></div><button type="button" className="shop-remove-item" onClick={() => onRemove(lineKey)}><Trash2 size={15} /> Remover</button></article>;
          const optionsLabel = getShopCartOptionsLabel(line);
          return <article className="shop-cart-item" key={lineKey}><img src={product.image} alt={product.imageAlt} /><div className="shop-cart-item-copy"><span>{getShopDepartment(product)}</span><strong>{product.name}</strong>{optionsLabel && <small>{product.variation?.name}: {optionsLabel}</small>}<b>{formatPrice(product.price)}</b><div className="shop-quantity-control"><button type="button" disabled={line.quantity <= 1} onClick={() => onQuantityChange(lineKey, line.quantity - 1)} aria-label={"Diminuir quantidade de " + product.name}><Minus size={14} /></button><span aria-live="polite">{line.quantity}</span><button type="button" onClick={() => onQuantityChange(lineKey, line.quantity + 1)} aria-label={"Aumentar quantidade de " + product.name}><Plus size={14} /></button></div><button type="button" className="shop-remove-item" onClick={() => onRemove(lineKey)}><Trash2 size={14} /> Remover</button></div></article>;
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

export default function FortalShop({ cart, setCart, initialDialog = "", notify }) {
  const [dialog, setDialog] = useState(initialDialog);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todas");
  const [sort, setSort] = useState("recommended");
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(0);
  const [previewCheckoutOpen, setPreviewCheckoutOpen] = useState(false);
  const [previewOrder, setPreviewOrder] = useState(null);
  const [visibleProductLimit, setVisibleProductLimit] = useState(24);

  useEffect(() => setDialog(initialDialog), [initialDialog]);
  const searchableProducts = showcaseShopProducts;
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
    <header className="mobile-header shop-header"><NavigationDrawer /><Link to="/home" aria-label="Fortalfy, página inicial"><Brand /></Link><div className="shop-header-actions"><button className="shop-bag-button" aria-label="Abrir sacola" onClick={() => setDialog("cart")}><ShoppingBag size={20} />{itemCount > 0 && <span className="shop-cart-count" aria-label={itemCount + " itens na sacola"}>{itemCount}</span>}</button></div></header>
    <main className="screen-content shop-content">
      <section className="shop-search-panel" aria-label="Busca da FortalShop">
        <div className="shop-intro-copy"><span className="eyebrow">FORTALSHOP <i aria-hidden="true">/</i> COLEÇÕES FORTALFY</span><h1 className="shop-search-title">Movimento com mais atitude.</h1><p>Encontre seu próximo favorito nas coleções Fortalfy, com fotos e detalhes do material original.</p><button type="button" className="shop-hero-cta" onClick={() => document.getElementById("shop-departments")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Explorar coleções <ArrowRight size={17} /></button></div>
        <figure className="shop-hero-visual"><img src="/assets/fortalfy/shop-campaign/studio-hydration-hero.jpeg" alt="Atleta Fortalfy com óculos esportivos e garrafa de hidratação" fetchpriority="high" /><figcaption><span>FORTALFY · STUDIO</span><strong>Seu ritmo. Seu movimento.</strong></figcaption></figure>
        <div className="shop-search-area" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setSearchFocused(false); }}>
          <label className="shop-search" htmlFor="shop-search-input"><Search size={19} aria-hidden="true" /><input id="shop-search-input" type="search" value={search} onFocus={() => setSearchFocused(true)} onChange={event => { setSearch(event.target.value); setActiveSuggestion(0); }} onKeyDown={handleSearchKeyDown} placeholder="Buscar por produto ou coleção" autoComplete="off" aria-label="Buscar produtos" aria-controls={searchSuggestions.length ? "shop-search-suggestions" : undefined} aria-activedescendant={searchFocused && searchSuggestions.length ? "shop-suggestion-" + searchSuggestions[activeSuggestion]?.id : undefined} aria-expanded={searchFocused && searchSuggestions.length > 0} role="combobox" aria-autocomplete="list" />{search && <button className="shop-search-clear" type="button" onClick={() => { setSearch(""); setActiveSuggestion(0); }} aria-label="Limpar busca"><X size={17} /></button>}</label>
          {searchFocused && searchSuggestions.length > 0 && <div className="shop-search-suggestions" id="shop-search-suggestions" role="listbox" aria-label="Sugestões de produtos">{searchSuggestions.map((product, index) => <button key={product.id} id={"shop-suggestion-" + product.id} type="button" role="option" aria-selected={activeSuggestion === index} onMouseDown={event => event.preventDefault()} onClick={() => selectSuggestion(product)}><img src={product.image} alt="" /><span><strong>{product.name}</strong><small>Coleção enviada · {getShopDepartment(product)}</small></span><ChevronRight size={16} /></button>)}</div>}
        </div>
        <div className="shop-source-summary" aria-label="Informações do catálogo"><span><strong>10</strong> coleções</span><i aria-hidden="true" /><span><strong>400</strong> produtos</span><i aria-hidden="true" /><span><strong>3</strong> fotos por produto</span></div>
      </section>
      <section className="shop-departments" id="shop-departments" aria-label="Categorias de produtos">
        <div className="shop-section-heading"><div><span className="eyebrow">NAVEGUE PELO CATÁLOGO</span><h2>Explore por coleção</h2><p>Cada coleção reúne 40 produtos enviados.</p></div><span>10 coleções</span></div>
        <div className="shop-department-grid">{departments.map(departmentItem => {
          const count = searchableProducts.filter(product => getShopDepartment(product) === departmentItem.name).length;
          return <button key={departmentItem.id} type="button" className={"shop-department-card" + (category === departmentItem.name ? " is-active" : "")} onClick={() => selectCategory(category === departmentItem.name ? "Todas" : departmentItem.name)} aria-pressed={category === departmentItem.name} aria-label={`Filtrar ${departmentItem.name}, ${count} produtos`}><span className="shop-department-art"><img src={departmentItem.image} alt="" loading="lazy" /></span><span className="shop-department-copy"><small>{departmentItem.id === "catalogo-exclusivo" ? "COLEÇÃO" : departmentItem.id.replace("drop-", "DROP ")}</small><strong>{departmentItem.name.replace(/^Fortalfy — /, "")}</strong><small>{count} produtos</small></span><ChevronRight className="shop-department-arrow" size={17} /></button>;
        })}</div>
      </section>
      <section className="shop-catalog" id="shop-products" aria-label="Produtos das coleções enviadas">
        <div className="shop-catalog-heading"><div><span className="eyebrow">SELEÇÃO FORTALSHOP</span><h2>{visibleProducts.length > 0 ? category === "Todas" ? "Todos os produtos" : category.replace(/^Fortalfy — /, "") : "Nenhum produto encontrado"}</h2><p>Resultados exclusivamente das coleções enviadas.</p></div><span className="shop-catalog-count">{visibleProducts.length} {visibleProducts.length === 1 ? "produto" : "produtos"}</span></div>
        {visibleProducts.length > 0 && <div className="shop-catalog-toolbar"><div className="shop-categories" role="group" aria-label="Filtrar produtos">{categories.map(item => <button type="button" key={item} className={"shop-category-chip" + (category === item ? " is-active" : "")} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}</div><label className="shop-sort"><ArrowDownUp size={16} aria-hidden="true" /><span>Ordenar</span><select aria-label="Ordenar produtos" value={sort} onChange={event => setSort(event.target.value)}><option value="recommended">Recomendados</option><option value="price-asc">Menor preço</option><option value="price-desc">Maior preço</option><option value="name">Nome (A–Z)</option></select></label></div>}
        {pagedVisibleProducts.length ? <><div className="shop-product-grid">{pagedVisibleProducts.map(product => <article className="shop-product-card" key={product.id}><button className="shop-product-visual" onClick={() => setSelectedProduct(product)} aria-label={"Ver " + product.name}><img src={product.image} alt={product.imageAlt} loading="lazy" decoding="async" /><span className="shop-product-tag">{getCollectionLabel(product)}</span><span className="shop-photo-count"><Images size={14} /> 3 fotos</span></button><div className="shop-product-info"><span className="shop-product-category">{getShopDepartment(product).replace(/^Fortalfy — /, "")}</span><button className="shop-product-name" onClick={() => setSelectedProduct(product)}>{product.name}</button><div className="shop-price-line"><strong>{formatPrice(product.price)}</strong><span>Valor não consta na fonte</span></div><button className="shop-product-action" onClick={() => setSelectedProduct(product)}>Ver detalhes <ChevronRight size={16} /></button></div></article>)}</div>{visibleProductLimit < visibleProducts.length && <div className="shop-load-more"><button type="button" className="button subtle" onClick={() => setVisibleProductLimit(limit => limit + 24)}>Mostrar mais produtos <span>{pagedVisibleProducts.length} de {visibleProducts.length}</span></button></div>}</>
          : <div className="shop-empty-premium"><span><ShoppingBag size={22} /></span><span className="eyebrow">FORTALSHOP · CATÁLOGO ENVIADO</span><h3>Nenhum produto encontrado</h3><p>Revise a busca ou escolha outra coleção.</p><button className="button subtle" type="button" onClick={() => { setSearch(""); setCategory("Todas"); }}>Explorar as coleções</button></div>}</section>
    </main>
    <BottomNav />
    {selectedProduct && <ShopDialog key={selectedProduct.id} product={selectedProduct} onClose={() => setSelectedProduct(null)} onAddToCart={addToCart} />}
    {previewCheckoutOpen && <ShopPreviewCheckout cart={cart} onClose={() => setPreviewCheckoutOpen(false)} onComplete={order => { setPreviewOrder(order); setPreviewCheckoutOpen(false); setCart([]); }} />}
    {previewOrder && <ShopPreviewOrder order={previewOrder} onClose={() => setPreviewOrder(null)} />}
    {dialog === "cart" && <ShopCartDialog cart={cart} onClose={() => setDialog("")} onQuantityChange={updateCartQuantity} onRemove={removeCartItem} onContinue={() => setDialog("")} onCheckout={() => { setDialog(""); setPreviewCheckoutOpen(true); }} />}
  </div>;
}
