import { Link } from "react-router-dom";
import "./professional-directory-enhancements.css";
import "./professional-directory-enhancements.css";
import { LockKeyhole, MessageCircle, UserMinus, UserPlus } from "lucide-react";
import useProfessionalRelationship from "./useProfessionalRelationship.js";

export default function ProfessionalRelationshipActions({ client, session, partner, notify, compact = false }) {
  const relationship = useProfessionalRelationship({ client, session, profileId: partner.profileId, isPrivate: partner.isPrivate, notify });
  if (relationship.isOwn) return null;
  const messageLink = `/messages?to=${encodeURIComponent(partner.profileId)}`;
  return <div className={`professional-relationship-actions${compact ? " is-compact" : ""}`}>
    {relationship.signedIn
      ? <button type="button" className={`professional-follow-action${relationship.isFollowing ? " is-following" : ""}`} onClick={relationship.toggleFollow} disabled={!relationship.loaded || relationship.busy} aria-pressed={relationship.isFollowing}>
          {relationship.busy || !relationship.loaded ? "Carregando…" : relationship.requestStatus === "pending" ? "Cancelar pedido" : relationship.isFollowing ? <><UserMinus size={15}/> Seguindo</> : <><UserPlus size={15}/> Seguir profissional</>}
        </button>
      : <Link className="professional-follow-action" to={`/profile?returnTo=${encodeURIComponent(window.location.hash.slice(1) || "/partner/personal")}`}><UserPlus size={15}/> Entrar para seguir</Link>}
    {relationship.canMessage
      ? <Link className="professional-message-action" to={messageLink}><MessageCircle size={15}/> Conversar</Link>
      : <button type="button" className="professional-message-action is-locked" disabled title="A conversa fica disponível quando vocês se seguirem mutuamente"><LockKeyhole size={14}/> {relationship.otherFollows ? "Siga para liberar a conversa" : "Conversa após seguimento mútuo"}</button>}
  </div>;
}

