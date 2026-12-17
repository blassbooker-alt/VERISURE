import { useEffect, useState } from "react";
import { CalendarDays, LoaderCircle, MapPin, Monitor, RefreshCw } from "lucide-react";
import { loadCustomerBookings } from "./professionalService.js";

const statusLabel = status => ({
  solicitada: "Solicitada",
  confirmada: "Confirmada",
  recusada: "Recusada",
  concluida: "Concluída",
  cancelada: "Cancelada",
}[status] || status);

export default function FortalAgenda({ client, configured, session, notify }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const userId = session?.user?.id;

  useEffect(() => {
    let active = true;
    if (!configured || !client || !userId) {
      setLoading(false);
      setError("Entre na sua conta para consultar seus agendamentos.");
      return () => { active = false; };
    }
    setLoading(true);
    setError("");
    loadCustomerBookings(client, userId)
      .then(result => { if (active) setBookings(result); })
      .catch(failure => { if (active) setError(failure.message || "Não foi possível carregar a agenda."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [client, configured, retry, userId]);

  return <div className="fortal-agenda">
    <section className="agenda-toolbar">
      <div><span className="eyebrow">FORTAL AGENDA</span><h2>Seus próximos atendimentos</h2><p>Solicitações e confirmações vinculadas à sua conta.</p></div>
      <button className="button subtle" type="button" onClick={() => setRetry(value => value + 1)} disabled={loading}><RefreshCw size={16} /> Atualizar</button>
    </section>
    {loading ? <p className="agenda-status" role="status"><LoaderCircle className="spin" size={18} /> Carregando agenda…</p> : error ? <div className="agenda-error" role="alert">{error}</div> : bookings.length ? <div className="agenda-list">
      {bookings.map(booking => <article className="agenda-card" key={booking.id}>
        <div className="agenda-date"><CalendarDays size={18} /><strong>{new Date(booking.startsAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}</strong><span>{new Date(booking.startsAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span></div>
        <div className="agenda-copy"><span className={`agenda-status-badge status-${booking.status}`}>{statusLabel(booking.status)}</span><h3>{booking.professional.name}</h3><p>{booking.modality === "online" ? <><Monitor size={15} /> Atendimento online</> : <><MapPin size={15} /> Atendimento presencial</>}</p></div>
      </article>)}
    </div> : <div className="agenda-empty"><CalendarDays size={28} /><h3>Sua agenda está vazia</h3><p>Solicite um atendimento com um profissional aprovado.</p></div>}
  </div>;
}
