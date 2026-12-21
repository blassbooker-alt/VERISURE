import { useEffect, useState } from "react";
import { ArrowRight, Award, Building2, CalendarDays, Check, CircleAlert, ExternalLink, Flag, Gift, LoaderCircle, MapPin, ShieldCheck, Sparkles, Trophy, Users, X } from "lucide-react";
import { Link } from "react-router-dom";
import { credibilityPackAsset } from "./assetPath.js";
import {
  cancelGymPartnershipEventRegistration,
  isGymEventRegistrationSchemaMissing,
  loadGymEventRegistrationStats,
  loadMyGymEventRegistrations,
  loadPublicGymPartnerships,
  registerGymPartnershipEvent,
} from "./gymPartnershipService.js";
import { getActiveCommunityChallenges, getUpcomingCommunityEvents } from "./communityArenaLogic.js";
import "./CommunityArena.css";

const isChallengeSchemaUnavailable = error => ["PGRST205", "42P01"].includes(error?.code);

function CommunityEventCard({ event, registration, registered, registrationAvailable, session, busy, onRegister, onCancel }) {
  const [imageFailed, setImageFailed] = useState(false);
  const eventDate = new Date(event.starts_at);
  const formattedDate = new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(eventDate);
  const eventPath = `/partner/gym/${event.partnership_id}`;
  const registeredCount = Number(registration?.registered_count) || 0;
  const maxParticipants = Number(registration?.max_participants) || 0;
  const full = maxParticipants > 0 && registeredCount >= maxParticipants;

  return <article className="community-arena-event">
    <div className="community-arena-event-media">
      {event.image_url && !imageFailed
        ? <img src={event.image_url} alt={`Imagem autorizada do evento ${event.title}`} loading="lazy" onError={() => setImageFailed(true)} />
        : <div className="community-arena-event-placeholder" aria-hidden="true"><CalendarDays size={28} /></div>}
      <span className="community-arena-event-status">{event.registration_url ? "Inscrições externas" : registered ? "Inscrição confirmada" : full ? "Vagas preenchidas" : "Evento publicado"}</span>
    </div>
    <div className="community-arena-event-copy">
      <span className="community-arena-event-host"><Building2 size={15} /> {event.academy_name}</span>
      <h4>{event.title}</h4>
      <p className="community-arena-event-meta"><CalendarDays size={15} /> {formattedDate}</p>
      {(event.venue || event.city) && <p className="community-arena-event-meta"><MapPin size={15} /> {[event.venue, event.city].filter(Boolean).join(" · ")}</p>}
      {event.description && <p className="community-arena-event-description">{event.description}</p>}
      {event.participation_info && <p className="community-arena-event-info">{event.participation_info}</p>}
      {!event.registration_url && registrationAvailable && registration && <p className="community-arena-event-meta community-arena-event-participants"><Users size={15} /> {registeredCount} inscritos{maxParticipants ? ` · ${maxParticipants} vagas` : ""}</p>}
      {event.registration_url
        ? <a className="button primary community-arena-event-action" href={event.registration_url} target="_blank" rel="noopener noreferrer">
          Inscrever-se externamente <ExternalLink size={15} aria-hidden="true" />
        </a>
        : !registrationAvailable
          ? <div className="community-arena-event-registration-pending"><span>Inscrição interna não habilitada neste ambiente.</span><Link className="button subtle community-arena-event-action" to={eventPath}>Ver detalhes <ArrowRight size={15} aria-hidden="true" /></Link></div>
          : !session?.user?.id
            ? <Link className="button primary community-arena-event-action" to={`/profile?returnTo=${encodeURIComponent("/community")}`}>Entrar para participar <ArrowRight size={15} aria-hidden="true" /></Link>
            : registered
              ? <div className="community-arena-event-registration-actions"><span className="community-arena-registration-confirmed"><Check size={15} /> Inscrição confirmada</span><button className="button subtle community-arena-event-action" type="button" disabled={busy} onClick={() => onCancel(event.id)}>{busy ? "Cancelando…" : "Cancelar inscrição"} <X size={15} aria-hidden="true" /></button></div>
              : registration?.registration_open
                ? <button className="button primary community-arena-event-action" type="button" disabled={busy} onClick={() => onRegister(event.id)}>{busy ? "Inscrevendo…" : "Inscrever-se"} <ArrowRight size={15} aria-hidden="true" /></button>
                : <button className="button subtle community-arena-event-action" type="button" disabled>{full ? "Vagas preenchidas" : "Inscrições encerradas"}</button>}
    </div>
  </article>;
}

function AcademySpotlight({ partnership }) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = partnership.image_url || partnership.gallery_urls?.[0];
  return <Link className="community-arena-academy" to={`/partner/gym/${partnership.id}`}>
    <div className="community-arena-academy-media">
      {image && !imageFailed
        ? <img src={image} alt={`Imagem autorizada de ${partnership.commercial_name}`} loading="lazy" onError={() => setImageFailed(true)} />
        : <div className="community-arena-academy-placeholder"><Building2 size={26} aria-hidden="true" /></div>}
      <span><Check size={12} /> Parceria ativa</span>
    </div>
    <div className="community-arena-academy-copy">
      <strong>{partnership.commercial_name}</strong>
      {(partnership.neighborhood || partnership.city) && <small>{[partnership.neighborhood, partnership.city].filter(Boolean).join(" · ")}</small>}
      {partnership.partnership_type && <span>{partnership.partnership_type}</span>}
      <span className="community-arena-card-link">Conhecer academia <ArrowRight size={14} /></span>
    </div>
  </Link>;
}

function CampaignSpotlight({ campaign }) {
  const [imageFailed, setImageFailed] = useState(false);
  return <article className="community-arena-campaign">
    <div className="community-arena-campaign-media">
      {campaign.image_url && !imageFailed
        ? <img src={campaign.image_url} alt={`Imagem autorizada da campanha ${campaign.title}`} loading="lazy" onError={() => setImageFailed(true)} />
        : <div className="community-arena-campaign-placeholder"><Sparkles size={25} aria-hidden="true" /></div>}
      <span>Ação publicada</span>
    </div>
    <div className="community-arena-campaign-copy">
      {campaign.brand_name && <small>{campaign.brand_name}</small>}
      <h4>{campaign.title}</h4>
      {campaign.description && <p>{campaign.description}</p>}
      {campaign.conditions && <span className="community-arena-campaign-conditions">{campaign.conditions}</span>}
      <Link to={`/partner/gym/${campaign.partnership_id}`} className="community-arena-card-link">Ver condições <ArrowRight size={14} /></Link>
    </div>
  </article>;
}

export default function CommunityArena({ client, configured, session, notify }) {
  const [events, setEvents] = useState([]);
  const [partnerships, setPartnerships] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [challengeStatus, setChallengeStatus] = useState("loading");
  const [loading, setLoading] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const [error, setError] = useState("");
  const [registrationError, setRegistrationError] = useState("");
  const [registrationStats, setRegistrationStats] = useState({});
  const [myRegistrationIds, setMyRegistrationIds] = useState(new Set());
  const [registrationAvailable, setRegistrationAvailable] = useState(false);
  const [busyEventId, setBusyEventId] = useState("");
  const [refreshIndex, setRefreshIndex] = useState(0);
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const [rankingPeriod, setRankingPeriod] = useState("week");
  const [rankingScope, setRankingScope] = useState("national");
  const userId = session?.user?.id || "";

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      if (!configured || !client) {
        setEvents([]);
        setPartnerships([]);
        setCampaigns([]);
        setChallenges([]);
        setChallengeStatus(userId ? "setup" : "sign-in");
        setSetupRequired(false);
        setRegistrationAvailable(false);
        setError("A agenda de eventos precisa estar conectada ao Supabase.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      setRegistrationError("");
      setRegistrationStats({});
      setMyRegistrationIds(new Set());
      setRegistrationAvailable(false);
      try {
        const challengesQuery = userId
          ? client.from("fortal_challenges").select("id,title,description,category,duration_days,starts_at,ends_at")
            .eq("active", true).order("duration_days").limit(6)
            .then(result => result)
            .catch(challengeFailure => ({ data: null, error: challengeFailure }))
          : Promise.resolve({ data: [], error: null });
        const [result, challengesResult] = await Promise.all([
          loadPublicGymPartnerships(client),
          challengesQuery,
        ]);
        if (!active) return;
        setSetupRequired(result.setupRequired);
        setPartnerships(result.partnerships);
        setCampaigns(result.campaigns);
        const upcoming = getUpcomingCommunityEvents(result.events);
        setEvents(upcoming);
        if (!userId) {
          setChallenges([]);
          setChallengeStatus("sign-in");
        } else if (challengesResult.error) {
          setChallenges([]);
          setChallengeStatus(isChallengeSchemaUnavailable(challengesResult.error) ? "setup" : "error");
        } else {
          const activeChallenges = getActiveCommunityChallenges(challengesResult.data || []);
          setChallenges(activeChallenges);
          setChallengeStatus(activeChallenges.length ? "ready" : "empty");
        }
        if (result.setupRequired || !upcoming.length) return;
        try {
          const [stats, registrations] = await Promise.all([
            loadGymEventRegistrationStats(client, upcoming.map(event => event.id)),
            userId ? loadMyGymEventRegistrations(client, userId) : Promise.resolve([]),
          ]);
          if (!active) return;
          setRegistrationStats(Object.fromEntries(stats.map(item => [item.event_id, item])));
          setMyRegistrationIds(new Set(registrations.map(item => item.event_id)));
          setRegistrationAvailable(true);
        } catch (registrationFailure) {
          if (!active) return;
          if (!isGymEventRegistrationSchemaMissing(registrationFailure)) {
            setRegistrationError("Não foi possível carregar a disponibilidade de inscrição. Os eventos continuam visíveis.");
          }
        }
      } catch (failure) {
        if (!active) return;
        setChallengeStatus("error");
        const detail = typeof failure?.message === "string" ? failure.message : "Serviço temporariamente indisponível.";
        setError(`Não foi possível carregar os eventos. ${detail}`);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadEvents();
    return () => { active = false; };
  }, [client, configured, refreshIndex, userId]);

  const updateRegistration = async (eventId, cancel = false) => {
    setBusyEventId(eventId);
    setRegistrationError("");
    try {
      if (cancel) {
        await cancelGymPartnershipEventRegistration(client, eventId);
        notify?.("Inscrição cancelada.");
      } else {
        await registerGymPartnershipEvent(client, eventId);
        notify?.("Inscrição confirmada.");
      }
      setRefreshIndex(value => value + 1);
    } catch (failure) {
      if (isGymEventRegistrationSchemaMissing(failure)) {
        setRegistrationAvailable(false);
        setRegistrationError("A inscrição interna não está habilitada neste ambiente. Consulte as informações do evento.");
      } else {
        setRegistrationError(failure?.message || "Não foi possível concluir a inscrição. Tente novamente.");
      }
    } finally {
      setBusyEventId("");
    }
  };
  const registeredTotal = Object.values(registrationStats).reduce((total, item) => total + (Number(item.registered_count) || 0), 0);

  return <section className="community-arena" aria-labelledby="community-arena-title">
    <header className="community-arena-hero">
      <div className="community-arena-hero-copy">
        <span className="community-arena-eyebrow"><Trophy size={15} aria-hidden="true" /> FORTALFY ARENA</span>
        <h2 id="community-arena-title">Movimento que aproxima academias e comunidade.</h2>
        <p>Encontre eventos publicados por academias parceiras. Datas, local e instruções de participação vêm do cadastro autorizado de cada evento.</p>
        <nav className="community-arena-actions" aria-label="Atalhos da Fortalfy Arena">
          <Link className="button primary" to="/partner/gym#eventos">Ver academias e eventos <ArrowRight size={16} aria-hidden="true" /></Link>
          <Link className="button subtle" to="/challenges">Explorar desafios</Link>
        </nav>
      </div>
      <div className="community-arena-hero-image">
        {heroImageFailed
          ? <div className="community-arena-hero-placeholder"><Building2 size={36} aria-hidden="true" /><span>PARCERIAS E EXPERIÊNCIAS FITNESS</span></div>
          : <img src={credibilityPackAsset("21-empty-feed-illustration.png")} alt="Ilustração Fortalfy; não representa uma academia específica." loading="lazy" onError={() => setHeroImageFailed(true)} />}
        {!heroImageFailed && <span>PARCERIAS E EXPERIÊNCIAS FITNESS</span>}
      </div>
    </header>

    {!loading && !error && !setupRequired && <section className="community-arena-metrics" aria-label="Indicadores da rede de academias">
      <article><span>Academias parceiras</span><strong>{partnerships.length}</strong><small>Parcerias públicas autorizadas</small></article>
      <article><span>Próximos eventos</span><strong>{events.length}</strong><small>Na agenda da comunidade</small></article>
      <article><span>Campanhas publicadas</span><strong>{campaigns.length}</strong><small>Ações com condições cadastradas</small></article>
      {registrationAvailable && <article><span>Inscrições confirmadas</span><strong>{registeredTotal}</strong><small>Em eventos com inscrição interna</small></article>}
      <Link to="/partner/gym" className="community-arena-metrics-link">Explorar a rede <ArrowRight size={15} /></Link>
    </section>}

    <section className="community-arena-events" aria-labelledby="community-arena-events-title">
      <div className="community-arena-section-heading">
        <div>
          <span className="community-arena-eyebrow">AGENDA DA COMUNIDADE</span>
          <h3 id="community-arena-events-title">Próximos eventos</h3>
          <p>Experiências de academias parceiras aprovadas e autorizadas.</p>
        </div>
        <Link to="/partner/gym#eventos" className="community-arena-calendar-link">Calendário completo <ArrowRight size={15} aria-hidden="true" /></Link>
      </div>

      {loading
        ? <p className="community-arena-state" role="status"><LoaderCircle className="spin" size={18} /> Buscando eventos publicados…</p>
        : setupRequired
          ? <div className="community-arena-state community-arena-state-warning" role="alert">
            <ShieldCheck size={20} aria-hidden="true" />
            <p>A agenda ainda não está configurada neste ambiente. Os eventos só serão exibidos após a instalação da estrutura de parcerias.</p>
          </div>
          : error
            ? <div className="community-arena-state community-arena-state-error" role="alert">
              <p>{error}</p>
              <button className="button subtle" type="button" onClick={() => setRefreshIndex(value => value + 1)}>Tentar novamente</button>
            </div>
            : events.length
              ? <>
                {registrationError && <p className="community-arena-registration-error" role="alert"><CircleAlert size={16} /> {registrationError}</p>}
                <div className="community-arena-event-grid">{events.slice(0, 3).map(event => <CommunityEventCard
                  key={event.id}
                  event={event}
                  registration={registrationStats[event.id]}
                  registered={myRegistrationIds.has(event.id)}
                  registrationAvailable={registrationAvailable}
                  session={session}
                  busy={busyEventId === event.id}
                  onRegister={eventId => updateRegistration(eventId)}
                  onCancel={eventId => updateRegistration(eventId, true)}
                />)}</div>
              </>
              : <div className="community-arena-state community-arena-state-empty">
                <CalendarDays size={22} aria-hidden="true" />
                <div><strong>Nenhum evento futuro publicado.</strong><p>Quando uma academia parceira publicar uma experiência autorizada, ela aparecerá aqui.</p></div>
                <Link className="button subtle" to="/partner/gym">Conhecer academias</Link>
              </div>}
    </section>

    <div className="community-arena-discovery-grid">
      <section className="community-arena-challenges" aria-labelledby="community-arena-challenges-title">
        <div className="community-arena-section-heading">
          <div><span className="community-arena-eyebrow"><Flag size={14} /> DESAFIOS FORTALFY</span><h3 id="community-arena-challenges-title">Evolua no seu ritmo.</h3><p>Desafios ativos e check-ins reais, conectados à sua conta.</p></div>
          <Link to="/challenges" className="community-arena-calendar-link">Ver desafios <ArrowRight size={15} /></Link>
        </div>
        {challengeStatus === "loading"
          ? <p className="community-arena-state" role="status"><LoaderCircle className="spin" size={17} /> Carregando desafios ativos…</p>
          : challengeStatus === "ready"
            ? <div className="community-arena-challenge-list">{challenges.slice(0, 3).map(challenge => <article className="community-arena-challenge" key={challenge.id}>
              <span className="community-arena-challenge-icon"><Award size={19} aria-hidden="true" /></span>
              <div><span>{challenge.category} · {challenge.duration_days} dias</span><h4>{challenge.title}</h4><p>{challenge.description}</p></div>
              <Link to="/challenges" aria-label={`Participar do desafio ${challenge.title}`}><ArrowRight size={17} /></Link>
            </article>)}</div>
            : <div className="community-arena-feature-state">
              <Flag size={20} aria-hidden="true" />
              <div>
                <strong>{challengeStatus === "sign-in" ? "Entre para descobrir seus desafios." : challengeStatus === "setup" ? "Desafios ainda não ativados neste ambiente." : challengeStatus === "empty" ? "Nenhum desafio ativo agora." : "Não foi possível consultar os desafios."}</strong>
                <p>{challengeStatus === "sign-in" ? "Seus desafios e check-ins ficam vinculados à sua conta." : challengeStatus === "setup" ? "Os desafios aparecerão aqui quando a estrutura estiver disponível." : challengeStatus === "empty" ? "Novos ciclos aparecerão quando forem publicados." : "Tente novamente mais tarde ou acesse a área de desafios."}</p>
              </div>
              <Link className="button subtle" to={challengeStatus === "sign-in" ? `/profile?returnTo=${encodeURIComponent("/challenges")}` : "/challenges"}>{challengeStatus === "sign-in" ? "Entrar" : "Abrir desafios"} <ArrowRight size={14} /></Link>
            </div>}
      </section>

      <section className="community-arena-ranking" aria-labelledby="community-arena-ranking-title">
        <div className="community-arena-section-heading">
          <div><span className="community-arena-eyebrow"><Trophy size={14} /> FORTALFY RANKING</span><h3 id="community-arena-ranking-title">Reconhecimento com critério.</h3></div>
          <Link to="/challenges" className="community-arena-calendar-link">Como participar <ArrowRight size={15} /></Link>
        </div>
        <div className="community-arena-ranking-controls">
          <div className="community-arena-ranking-periods" role="group" aria-label="Abrangência do ranking">
            {[["regional", "Regional"], ["national", "Nacional"]].map(([scope, label]) => <button type="button" key={scope} aria-pressed={rankingScope === scope} onClick={() => setRankingScope(scope)}>{label}</button>)}
          </div>
          <div className="community-arena-ranking-periods" role="group" aria-label="Período do ranking">
            {[["week", "Semanal"], ["month", "Mensal"], ["year", "Anual"]].map(([period, label]) => <button type="button" key={period} aria-pressed={rankingPeriod === period} onClick={() => setRankingPeriod(period)}>{label}</button>)}
          </div>
        </div>
        <div className="community-arena-ranking-state">
          <span className="community-arena-ranking-icon"><Trophy size={23} aria-hidden="true" /></span>
          <div><strong>Ranking {rankingScope === "regional" ? "regional" : "nacional"} {rankingPeriod === "week" ? "semanal" : rankingPeriod === "month" ? "mensal" : "anual"} em preparação</strong><p>O pódio só será exibido quando a pontuação e a verificação de resultados estiverem publicadas. Nenhuma posição é estimada.</p></div>
        </div>
      </section>
    </div>

    <section className="community-arena-partners" aria-labelledby="community-arena-partners-title">
      <div className="community-arena-section-heading">
        <div><span className="community-arena-eyebrow"><Building2 size={14} /> REDE FORTALFY</span><h3 id="community-arena-partners-title">Academias parceiras</h3><p>Estabelecimentos ativos e autorizados para divulgação.</p></div>
        <Link to="/partner/gym" className="community-arena-calendar-link">Ver todas <ArrowRight size={15} /></Link>
      </div>
      {partnerships.length
        ? <div className="community-arena-academy-grid">{partnerships.slice(0, 3).map(partnership => <AcademySpotlight key={partnership.id} partnership={partnership} />)}</div>
        : <div className="community-arena-feature-state"><Building2 size={21} /><div><strong>A rede de academias está em construção.</strong><p>Somente parcerias ativas e autorizadas serão exibidas nesta área.</p></div><Link className="button subtle" to="/partner/gym">Conhecer a rede <ArrowRight size={14} /></Link></div>}
    </section>

    <div className="community-arena-footer-grid">
      <section className="community-arena-campaigns" aria-labelledby="community-arena-campaigns-title">
        <div className="community-arena-section-heading">
          <div><span className="community-arena-eyebrow"><Sparkles size={14} /> AÇÕES DE PARCEIROS</span><h3 id="community-arena-campaigns-title">Campanhas publicadas</h3></div>
          <Link to="/partner/gym#campanhas" className="community-arena-calendar-link">Ver campanhas <ArrowRight size={15} /></Link>
        </div>
        {campaigns.length
          ? <div className="community-arena-campaign-grid">{campaigns.slice(0, 2).map(campaign => <CampaignSpotlight key={campaign.id} campaign={campaign} />)}</div>
          : <p className="community-arena-compact-state">Novas ações aparecem após confirmação de parceiro, período e condições.</p>}
      </section>

      <section className="community-arena-rewards" aria-labelledby="community-arena-rewards-title">
        <span className="community-arena-eyebrow"><Gift size={14} /> FORTAL BENEFÍCIOS</span>
        <h3 id="community-arena-rewards-title">Recompensas com regras transparentes.</h3>
        <p>Ofertas e premiações só aparecem com parceiro, disponibilidade e resgate confirmados. Sem itens ou garantias inventados.</p>
        <Link className="button subtle" to="/benefits">Consultar benefícios <ArrowRight size={15} /></Link>
        <span className="community-arena-rewards-note"><ShieldCheck size={15} /> Regras e elegibilidade verificáveis</span>
      </section>
    </div>
  </section>;
}
