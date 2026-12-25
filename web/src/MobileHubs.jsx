import { useContext, useMemo, useState } from "react";
import {
  Activity, Apple, ArrowRight, Bell, BookOpen, Brush, Building2, CalendarDays, ChevronRight, CircleHelp, Clapperboard,
  Compass, Dumbbell, MessageCircle, Radio, Search, Send, ShoppingBag, Sparkles,
  Ticket, Utensils, UserRound, BriefcaseBusiness, Settings2, Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import { credibilityPackAsset } from "./assetPath.js";
import { ACTIVITY_DESTINATIONS, COMMUNITY_DESTINATIONS, filterMoreGroups, filterNavigationGroups, MORE_GROUPS } from "./mobileNavigationData.js";
import { NavigationProfileContext } from "./MobileNavigation.jsx";
import CommunityArena from "./CommunityArena.jsx";

const icons = {
  activity: Activity,
  agenda: CalendarDays,
  calendar: CalendarDays,
  connect: Activity,
  ai: Sparkles,
  message: MessageCircle,
  play: Clapperboard,
  people: Compass,
  send: Send,
  radio: Radio,
  building: Building2,
  dumbbell: Dumbbell,
  workout: Dumbbell,
  apple: Apple,
  nutrition: Apple,
  brush: Brush,
  book: BookOpen,
  sparkles: Sparkles,
  ticket: Ticket,
  utensils: Utensils,
  bag: ShoppingBag,
  briefcase: BriefcaseBusiness,
  bell: Bell,
  settings: Settings2,
  wallet: Wallet,
  user: UserRound,
};

export function ActivityHub() {
  return <div className="mobile-hub activity-hub">
    <section className="hub-section" aria-labelledby="activity-hub-title">
      <h2 id="activity-hub-title">Sua rotina</h2>
      <p>Registre o que você fez e acompanhe sua evolução no seu ritmo.</p>
      <nav className="hub-link-list" aria-label="Áreas de atividade">
        {ACTIVITY_DESTINATIONS.map(item => {
          const Icon = icons[item.icon] || CircleHelp;
          return <Link className="hub-link-card" key={item.to} to={item.to}>
            <span className="hub-link-icon"><Icon size={25} aria-hidden="true" /></span>
            <span className="hub-link-copy"><strong>{item.label}</strong><small>{item.description}</small></span>
            <ChevronRight size={20} aria-hidden="true" />
          </Link>;
        })}
      </nav>
    </section>
  </div>;
}

export function CommunityHub({ client, configured, session, notify }) {
  const featuredDestinations = [
    { to: "/challenges", label: "Fortal Desafios", description: "Transforme constância em progresso.", icon: "ticket", variant: "challenge" },
    { to: "/communities", label: "Comunidades e equipes", description: "Encontre pessoas com objetivos em comum.", icon: "people", variant: "teams" },
    { to: "/partner/gym", label: "Academias e eventos", description: "Descubra experiências perto de você.", icon: "building", variant: "arena" },
    { to: "/benefits", label: "Fortal Benefícios", description: "Consulte saldo, regras e elegibilidade.", icon: "sparkles", variant: "benefits" },
  ];
  const socialDestinations = COMMUNITY_DESTINATIONS.filter(item => !["/communities", "/challenges"].includes(item.to));
  return <div className="mobile-hub community-hub">
    <CommunityArena client={client} configured={configured} session={session} notify={notify} />
    <Link to="/feed" className="community-hub-feature">
      <img src={credibilityPackAsset("21-empty-feed-illustration.png")} alt="" loading="lazy" />
      <span className="community-hub-feature-shade" />
      <span className="community-hub-feature-copy">
        <span className="community-hub-feature-eyebrow">CENTRAL DA COMUNIDADE</span>
        <strong>Seu espaço com pessoas que inspiram.</strong>
        <span className="community-hub-feature-footer"><span>Histórias, conversas e movimento compartilhado.</span><span className="button lime-button">Explorar o Feed <ArrowRight size={17} /></span></span>
      </span>
      <span className="sr-only">Conheça publicações e histórias da comunidade Fortalfy.</span>
    </Link>
    <section className="hub-section" aria-labelledby="community-hub-title">
      <header className="community-hub-section-heading">
        <div><span className="community-arena-eyebrow">SEU PRÓXIMO PASSO</span><h2 id="community-hub-title">Encontre seu lugar na comunidade.</h2><p>Desafios, equipes, academias e benefícios reunidos em um só espaço.</p></div>
      </header>
      <nav className="community-hub-focus-grid" aria-label="Acessos em destaque">
        {featuredDestinations.map(item => {
          const Icon = icons[item.icon];
          return <Link className={`community-hub-focus-link ${item.variant}`} key={item.to} to={item.to}>
            <span className="community-hub-focus-icon"><Icon size={21} aria-hidden="true" /></span>
            <span><strong>{item.label}</strong><small>{item.description}</small></span>
            <ArrowRight size={17} aria-hidden="true" />
          </Link>;
        })}
      </nav>
      <div className="community-hub-social-nav">
        <h3>Continue conectado</h3>
        <nav className="community-hub-social-links" aria-label="Outras áreas da comunidade">
          {socialDestinations.map(item => {
            const Icon = icons[item.icon];
            return <Link className="community-hub-social-link" key={item.to} to={item.to}>
              <span><Icon size={17} aria-hidden="true" /></span><strong>{item.label}</strong><ChevronRight size={16} aria-hidden="true" />
            </Link>;
          })}
        </nav>
      </div>
    </section>
  </div>;
}

export function MoreHub() {
  const [query, setQuery] = useState("");
  const profile = useContext(NavigationProfileContext);
  const groups = useMemo(() => filterMoreGroups(filterNavigationGroups(MORE_GROUPS, profile), query), [profile, query]);
  return <div className="mobile-hub more-hub">
    <label className="more-search">
      <Search size={20} aria-hidden="true" />
      <span className="sr-only">Buscar uma função</span>
      <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar uma função" />
      {query && <button type="button" className="more-search-clear" onClick={() => setQuery("")}>Limpar busca</button>}
    </label>
    {groups.length ? groups.map(group => <section className="more-group" key={group.title} aria-label={group.title}>
      <h2>{group.title}</h2>
      <div className="more-group-items">
        {group.items.map(item => {
          const Icon = icons[item.icon] || CircleHelp;
          return <Link to={item.to} className="more-function-card" key={item.to}>
            <span className="more-function-icon"><Icon size={22} aria-hidden="true" /></span>
            <span className="more-function-copy"><strong>{item.label}</strong><small>{item.description}</small></span>
            <ChevronRight size={19} aria-hidden="true" />
          </Link>;
        })}
      </div>
    </section>) : <section className="more-empty-state" role="status">
      <Search size={22} aria-hidden="true" />
      <h2>Nenhuma função encontrada</h2>
      <p>Tente buscar por outro nome, como “personal”, “nutri” ou “loja”.</p>
      <button className="button subtle" type="button" onClick={() => setQuery("")}>Limpar busca</button>
    </section>}
  </div>;
}
