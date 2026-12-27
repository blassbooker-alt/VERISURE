import { BadgeCheck, CalendarDays, Globe2, LockKeyhole, MapPin, MessageCircle, UserRound } from "lucide-react";

const PERSONAL_CATEGORIES = new Set(["personal", "nutricionista"]);

function displayValue(value, fallback) {
  return String(value || "").trim() || fallback;
}

export default function ProfessionalPublicPreview({ category, values = {} }) {
  const isPersonal = PERSONAL_CATEGORIES.has(category?.id);
  const title = category?.id === "personal" ? "Personal trainer" : category?.id === "nutricionista" ? "Nutricionista" : category?.label || "Profissional";
  const name = displayValue(values.displayName, "Seu nome profissional");
  const description = displayValue(values.description, "Sua apresentação aparece aqui. Conte ao público como você trabalha e o que oferece.");
  const city = displayValue(values.city, "Sua cidade");
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toLocaleUpperCase("pt-BR");

  return <section className="professional-public-preview" aria-label="Prévia do perfil que será publicado após aprovação">
    <header className="professional-public-preview-heading">
      <div><span className="eyebrow">ASSIM CLIENTES VERÃO</span><h3>Prévia do seu perfil público</h3><p>O conteúdo acompanha o que você preenche. Edite as etapas anteriores para atualizar esta prévia.</p></div>
      <span className="professional-public-preview-private"><LockKeyhole size={14} /> Só você vê esta prévia</span>
    </header>
    <article className="professional-public-preview-card">
      <div className="professional-public-preview-identity">
        <span className="professional-public-preview-avatar" aria-hidden="true">{initials || <UserRound size={25} />}</span>
        <div className="professional-public-preview-name"><h4>{name}</h4><p>{title}{city ? ` · ${city}` : ""}</p></div>
        <span className="professional-public-preview-pending"><BadgeCheck size={14} /> Após aprovação</span>
      </div>
      <p className="professional-public-preview-description">{description}</p>
      {values.website && <p className="professional-public-preview-website"><Globe2 size={15} /> {values.website}</p>}
      {isPersonal && <div className="professional-public-preview-actions" aria-label="Ações que aparecerão no perfil aprovado">
        <span><UserRound size={15} /> Seguir</span>
        <span><CalendarDays size={15} /> Solicitar {category.id === "personal" ? "treino" : "consulta"}</span>
        <span><MessageCircle size={15} /> Mensagem após seguimento mútuo</span>
      </div>}
    </article>
    <div className="professional-public-preview-notes">
      <p><BadgeCheck size={16} /><span><strong>Selo:</strong> liberado somente depois da conferência manual dos dados e documentos.</span></p>
      <p><MapPin size={16} /><span><strong>Privado:</strong> CPF, endereço completo, telefone e documentos não aparecem nesta prévia pública.</span></p>
      {isPersonal && <p><MessageCircle size={16} /><span>A solicitação de atendimento e a conversa seguem os controles do app; a conversa exige que ambos se sigam.</span></p>}
    </div>
  </section>;
}
