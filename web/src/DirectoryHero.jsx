import { Apple, ArrowUpRight, Dumbbell, Search, SlidersHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import "./directory-hero.css";

const modes = [["todos", "Todos"], ["online", "Online"], ["presencial", "Presencial"]];

export default function DirectoryHero({ category, search, onSearch, mode, onMode, showFilters, onToggleFilters }) {
  const training = category === "personal";
  const Icon = training ? Dumbbell : Apple;
  const role = training ? "personal trainer" : "nutricionista";

  return (
    <section className="directory-intro" aria-labelledby="directory-title">
      <div className="directory-banner">
        <div className={`directory-photo directory-photo--${category}`}>
          <div className="directory-frame">
            <img src={`${import.meta.env.BASE_URL}assets/professional-directory/${category}-fortalfy.jpg`} alt="" />
          </div>
        </div>
        <div className="directory-copy">
          <span className="directory-category">
            <Icon size={18} aria-hidden="true" /> {training ? "Treino" : "Nutrição"}
          </span>
          <h1 id="directory-title">Encontre seu <strong>{role}</strong></h1>
          <p>{training
            ? "Compare perfis e escolha quem vai orientar seus treinos, online ou presencialmente."
            : "Encontre orientação para uma alimentação que combine com a sua rotina."}</p>
          <div className="nutritionist-search" role="search">
            <Search size={19} aria-hidden="true" />
            <input type="search" aria-label={`Buscar ${role}`} value={search}
              onChange={event => onSearch(event.target.value)}
              placeholder={training ? "Nome, modalidade ou cidade" : "Nome, especialidade ou cidade"} />
            <button type="button" onClick={onToggleFilters} aria-expanded={showFilters} aria-label="Filtros">
              <SlidersHorizontal size={17} aria-hidden="true" /><span>Filtros</span>
            </button>
          </div>
        </div>
      </div>
      <div className="directory-tools">
        <div className="nutritionist-quick-filters" role="group" aria-label="Modalidade de atendimento">
          {modes.map(([value, label]) => (
            <button key={value} type="button" className={mode === value ? "active" : ""}
              aria-pressed={mode === value} onClick={() => onMode(value)}>{label}</button>
          ))}
        </div>
        <Link to={`/professional?category=${category}`}>Sou {role} <ArrowUpRight size={17} aria-hidden="true" /></Link>
      </div>
    </section>
  );
}
