import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, Clock3, ExternalLink, MapPin, MessageCircle, Star, Utensils } from "lucide-react";
import { getErrorMessage } from "./socialService.js";
import { loadRestaurantFoodMenu } from "./foodService.js";
import {
  createRestaurantReview,
  loadRestaurantListing,
  loadRestaurantReviewData,
} from "./restaurantService.js";
import "./restaurant-profile.css";

const money = value => new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
}).format(Number(value));

function externalUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function hoursRows(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  return Object.entries(value)
    .filter(([, hours]) => hours != null && String(hours).trim())
    .map(([day, hours]) => [day, typeof hours === "string" ? hours : JSON.stringify(hours)]);
}

function MenuImage({ item }) {
  const [failed, setFailed] = useState(false);
  return <div className="restaurant-menu-image">
    {item.image && !failed
      ? <img src={item.image} alt={item.name} loading="lazy" onError={() => setFailed(true)} />
      : <span aria-label="Foto não cadastrada"><Utensils size={23} /><small>Foto não cadastrada</small></span>}
  </div>;
}

export default function RestaurantPublicProfile({
  client,
  profile,
  userId,
  isOwn,
  canViewPrivate,
  onMessage,
  notify,
}) {
  const [listing, setListing] = useState(null);
  const [listingError, setListingError] = useState("");
  const [menu, setMenu] = useState([]);
  const [menuError, setMenuError] = useState("");
  const [menuLoading, setMenuLoading] = useState(true);
  const [reviewData, setReviewData] = useState(null);
  const [reviewError, setReviewError] = useState("");
  const [reviewLoading, setReviewLoading] = useState(true);
  const [reviewSort, setReviewSort] = useState("recent");
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [stars, setStars] = useState("5");
  const [recommends, setRecommends] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [refreshReviews, setRefreshReviews] = useState(0);

  useEffect(() => {
    let active = true;
    setListing(null);
    setListingError("");
    setMenu([]);
    setMenuError("");
    setMenuLoading(true);
    if (!profile.partnerApproved || (profile.isPrivate && !canViewPrivate)) {
      setMenuLoading(false);
      return () => { active = false; };
    }
    Promise.allSettled([
      loadRestaurantListing(client, profile.id),
      loadRestaurantFoodMenu(client, profile.id),
    ]).then(([listingResult, menuResult]) => {
      if (!active) return;
      if (listingResult.status === "fulfilled") setListing(listingResult.value);
      else setListingError(getErrorMessage(listingResult.reason, "Não foi possível carregar as informações comerciais."));
      if (menuResult.status === "fulfilled") setMenu(menuResult.value);
      else setMenuError(getErrorMessage(menuResult.reason, "Não foi possível carregar o cardápio deste restaurante."));
    }).finally(() => { if (active) setMenuLoading(false); });
    return () => { active = false; };
  }, [client, profile.id, profile.partnerApproved, profile.isPrivate, canViewPrivate]);

  useEffect(() => {
    let active = true;
    setReviewData(null);
    setReviewError("");
    setReviewLoading(true);
    if (!profile.partnerApproved || (profile.isPrivate && !canViewPrivate)) {
      setReviewLoading(false);
      return () => { active = false; };
    }
    loadRestaurantReviewData(client, profile.id, userId, reviewSort)
      .then(data => { if (active) setReviewData(data); })
      .catch(error => {
        if (!active) return;
        setReviewError(getErrorMessage(error, "Não foi possível carregar as avaliações."));
      })
      .finally(() => { if (active) setReviewLoading(false); });
    return () => { active = false; };
  }, [client, profile.id, profile.partnerApproved, profile.isPrivate, canViewPrivate, userId, reviewSort, refreshReviews]);

  const submitReview = async event => {
    event.preventDefault();
    if (!selectedOrderId || recommends === "") {
      setFormError("Selecione o pedido e informe se recomenda o restaurante.");
      return;
    }
    setSubmitting(true);
    setFormError("");
    try {
      await createRestaurantReview(client, {
        orderId: selectedOrderId,
        restaurantId: profile.id,
        customerId: userId,
        stars,
        recommends: recommends === "yes",
        comment,
      });
      setSelectedOrderId("");
      setStars("5");
      setRecommends("");
      setComment("");
      setRefreshReviews(value => value + 1);
      notify?.("Avaliação publicada para este pedido entregue.");
    } catch (error) {
      setFormError(getErrorMessage(error, "Não foi possível publicar sua avaliação."));
    } finally {
      setSubmitting(false);
    }
  };

  if (!profile.partnerApproved) {
    return <section className="restaurant-public-profile restaurant-profile-unavailable">
      <BadgeCheck size={18} />
      <p>Cardápio e avaliações aparecem aqui quando o restaurante estiver aprovado como parceiro.</p>
    </section>;
  }
  if (profile.isPrivate && !canViewPrivate) {
    return <section className="restaurant-public-profile restaurant-profile-unavailable">
      <p>As informações deste restaurante ficam visíveis após a aprovação da solicitação para seguir.</p>
    </section>;
  }

  const stats = reviewData?.stats;
  const distributionByStars = new Map((reviewData?.distribution || []).map(row => [row.stars, row.reviewCount]));
  const website = externalUrl(listing?.website_url);
  const phone = String(listing?.contact_phone || "").replace(/[^\d+]/g, "");
  const hours = hoursRows(listing?.opening_hours);
  const restaurantQuery = `/food?restaurant=${encodeURIComponent(profile.id)}`;

  return <section className="restaurant-public-profile" aria-label={`Perfil comercial de ${profile.name}`}>
    <nav className="restaurant-profile-nav" aria-label="Seções do restaurante">
      <a href="#restaurant-menu">Cardápio</a>
      <a href="#restaurant-reviews">Avaliações</a>
      <a href="#restaurant-news">Publicações</a>
      <a href="#restaurant-info">Informações</a>
    </nav>

    <section className="restaurant-profile-summary">
      <div>
        <span className="restaurant-profile-eyebrow">RESTAURANTE PARCEIRO APROVADO</span>
        <h2>{profile.name}</h2>
        <p>{profile.bio || "Este estabelecimento ainda não adicionou uma descrição."}</p>
        <div className="restaurant-profile-summary-facts">
          {profile.city && <span><MapPin size={14} />{profile.city}</span>}
          <span><Star size={14} />{reviewLoading ? "Carregando avaliações" : reviewError ? "Avaliações indisponíveis" : stats?.averageStars == null ? "Sem avaliações" : `${stats.averageStars.toFixed(1)} · ${stats.reviewCount} avaliações`}</span>
          {stats?.recommendationPercent != null && <span>{new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(stats.recommendationPercent)}% recomendam</span>}
          {listing?.address && <span><MapPin size={14} />{listing.address}</span>}
        </div>
      </div>
      <div className="restaurant-profile-summary-actions">
        {!isOwn && <button type="button" className="restaurant-profile-message" onClick={onMessage}><MessageCircle size={15} /> Conversar</button>}
        <Link to={restaurantQuery} className="restaurant-profile-menu-link">Ver cardápio no FortalFood <ArrowRight size={15} /></Link>
      </div>
    </section>

    <section className="restaurant-profile-section" id="restaurant-menu" aria-labelledby="restaurant-menu-title">
      <div className="restaurant-profile-section-heading">
        <div><span className="restaurant-profile-eyebrow">PRATOS PUBLICADOS PELO ESTABELECIMENTO</span><h3 id="restaurant-menu-title">Cardápio</h3></div>
        <Link to={restaurantQuery}>Abrir no FortalFood <ArrowRight size={14} /></Link>
      </div>
      {menuLoading && <p className="restaurant-profile-status" role="status">Carregando pratos disponíveis…</p>}
      {menuError && <p className="restaurant-profile-error" role="alert">{menuError}</p>}
      {!menuLoading && !menuError && menu.length === 0 && <p className="restaurant-profile-empty">Este restaurante ainda não publicou pratos disponíveis.</p>}
      <div className="restaurant-menu-grid">
        {menu.map(item => <article className="restaurant-menu-card" key={item.id}>
          <MenuImage item={item} />
          <div className="restaurant-menu-copy">
            <h4>{item.name}</h4>
            {item.description && <p>{item.description}</p>}
            {item.ingredients.length > 0 && <small><strong>Ingredientes informados:</strong> {item.ingredients.join(", ")}</small>}
            {item.allergens.length > 0 && <small><strong>Alérgenos informados:</strong> {item.allergens.join(", ")}</small>}
            <div className="restaurant-menu-footer"><strong>{money(item.price)}</strong>{item.portionLabel && <span>{item.portionLabel}</span>}</div>
          </div>
        </article>)}
      </div>
    </section>

    <section className="restaurant-profile-section" id="restaurant-reviews" aria-labelledby="restaurant-reviews-title">
      <div className="restaurant-profile-section-heading">
        <div><span className="restaurant-profile-eyebrow">AVALIAÇÕES VINCULADAS A PEDIDOS ENTREGUES</span><h3 id="restaurant-reviews-title">Avaliações</h3></div>
        <label className="restaurant-review-sort">Ordenar
          <select value={reviewSort} onChange={event => setReviewSort(event.target.value)} aria-label="Ordenar avaliações">
            <option value="recent">Mais recentes</option>
            <option value="highest">Melhor avaliadas</option>
            <option value="lowest">Menor nota</option>
          </select>
        </label>
      </div>
      {reviewLoading && <p className="restaurant-profile-status" role="status">Carregando avaliações…</p>}
      {reviewError && <p className="restaurant-profile-error" role="alert">{reviewError}</p>}
      {!reviewLoading && !reviewError && reviewData && <div className="restaurant-review-overview">
        <div className="restaurant-review-average"><strong>{stats?.averageStars == null ? "—" : stats.averageStars.toFixed(1)}</strong><span><Star size={16} /> {stats?.reviewCount || 0} avaliações</span></div>
        <div className="restaurant-review-distribution">{[5, 4, 3, 2, 1].map(rating => {
          const count = distributionByStars.get(rating) || 0;
          const percent = stats?.reviewCount ? Math.round(count / stats.reviewCount * 100) : 0;
          return <div className="restaurant-review-distribution-row" key={rating}><span>{rating} <Star size={12} /></span><span className="restaurant-review-bar"><i style={{ width: `${percent}%` }} /></span><small>{count}</small></div>;
        })}</div>
      </div>}
      {!reviewLoading && !reviewError && reviewData?.reviews.length === 0 && <p className="restaurant-profile-empty">Ainda não há avaliações de pedidos entregues.</p>}
      {!reviewLoading && !reviewError && reviewData?.reviews.length > 0 && <div className="restaurant-review-list">
        {reviewData.reviews.map(review => <article className="restaurant-review-card" key={review.id}>
          <div className="restaurant-review-card-heading"><strong>{review.stars} <Star size={13} /></strong><span><BadgeCheck size={13} /> Compra verificada</span><time dateTime={review.created_at}>{new Date(review.created_at).toLocaleDateString("pt-BR")}</time></div>
          {review.comment && <p>{review.comment}</p>}
          <small>{review.recommends ? "Recomenda este restaurante" : "Não recomenda este restaurante"}</small>
        </article>)}
      </div>}
      {!reviewLoading && !reviewError && reviewData?.reviewableOrders.length > 0 && <form className="restaurant-review-form" onSubmit={submitReview}>
        <h4>Avalie uma compra entregue</h4>
        <p>Somente pedidos entregues e ainda não avaliados podem receber uma avaliação.</p>
        <label>Pedido elegível
          <select value={selectedOrderId} onChange={event => setSelectedOrderId(event.target.value)} required>
            <option value="">Selecione um pedido</option>
            {reviewData.reviewableOrders.map(order => <option value={order.id} key={order.id}>Entregue em {new Date(order.delivered_at).toLocaleDateString("pt-BR")}</option>)}
          </select>
        </label>
        <label>Nota
          <select value={stars} onChange={event => setStars(event.target.value)} required>
            {[5, 4, 3, 2, 1].map(value => <option value={value} key={value}>{value} {value === 1 ? "estrela" : "estrelas"}</option>)}
          </select>
        </label>
        <fieldset><legend>Você recomenda este restaurante?</legend>
          <label><input type="radio" name={`recommend-${profile.id}`} value="yes" checked={recommends === "yes"} onChange={() => setRecommends("yes")} required /> Sim</label>
          <label><input type="radio" name={`recommend-${profile.id}`} value="no" checked={recommends === "no"} onChange={() => setRecommends("no")} /> Não</label>
        </fieldset>
        <label>Comentário (opcional)
          <textarea value={comment} onChange={event => setComment(event.target.value)} maxLength={2000} rows={3} />
        </label>
        {formError && <p className="restaurant-profile-error" role="alert">{formError}</p>}
        <button type="submit" disabled={submitting}>{submitting ? "Publicando…" : "Publicar avaliação"}</button>
      </form>}
      {!reviewLoading && !reviewError && reviewData?.reviewableOrders.length === 0 && userId && <p className="restaurant-profile-empty">A opção de avaliar ficará disponível após a entrega de um pedido sem avaliação.</p>}
      <p className="restaurant-review-limit">O banco atual não oferece envio de fotos ou resposta oficial do restaurante para avaliações.</p>
    </section>

    <section className="restaurant-profile-section" id="restaurant-info" aria-labelledby="restaurant-info-title">
      <div className="restaurant-profile-section-heading"><div><span className="restaurant-profile-eyebrow">DADOS CADASTRADOS</span><h3 id="restaurant-info-title">Informações</h3></div></div>
      <div className="restaurant-profile-info-grid">
        {listing?.address && <p><MapPin size={16} /><span><strong>Endereço informado</strong>{listing.address}</span></p>}
        {profile.city && <p><MapPin size={16} /><span><strong>Região</strong>{profile.city}</span></p>}
        {hours.length > 0 && <div className="restaurant-profile-hours"><Clock3 size={16} /><span><strong>Horários informados</strong>{hours.map(([day, value]) => <small key={day}>{day}: {value}</small>)}</span></div>}
        {website && <p><ExternalLink size={16} /><span><strong>Site informado</strong><a href={website} target="_blank" rel="noopener noreferrer" onClick={event => {
          const host = new URL(website).hostname;
          if (!window.confirm(`Você está saindo da Fortalfy para ${host}. Deseja continuar?`)) event.preventDefault();
        }}>{website}</a></span></p>}
        {phone && <p><MessageCircle size={16} /><span><strong>Contato informado</strong><a href={`tel:${phone}`}>{listing.contact_phone}</a></span></p>}
        {listingError && <p className="restaurant-profile-error" role="alert">{listingError}</p>}
        {!listing && !listingError && <p className="restaurant-profile-empty">O estabelecimento ainda não cadastrou informações comerciais adicionais.</p>}
      </div>
    </section>
  </section>;
}
