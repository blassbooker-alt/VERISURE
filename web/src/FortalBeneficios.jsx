import { useEffect, useState } from "react";
import { Gift, LoaderCircle, ReceiptText, ShieldCheck, Sparkles, Star } from "lucide-react";
import { Link } from "react-router-dom";

export default function FortalBeneficios({ client, configured, session }) {
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const userId = session?.user?.id;

  useEffect(() => {
    let active = true;
    if (!configured || !client || !userId) {
      setLoading(false);
      setError("Entre na sua conta para consultar benefícios.");
      return () => { active = false; };
    }
    setLoading(true);
    client.from("fortalfy_benefit_balances").select("balance").eq("profile_id", userId).maybeSingle()
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) {
          setError("O ledger de benefícios ainda não está disponível neste ambiente.");
          return;
        }
        setBalance(data?.balance ?? 0);
      })
      .catch(() => { if (active) setError("Não foi possível consultar seus benefícios."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [client, configured, userId]);

  return <div className="fortal-beneficios">
    <section className="benefits-hero"><span className="benefits-icon"><Gift size={28} /></span><div><span className="eyebrow">FORTAL BENEFÍCIOS</span><h2>Recompensas com regras transparentes.</h2><p>Pontos e resgates dependem de ledger auditável e elegibilidade configurada pela Fortalfy e parceiros.</p></div></section>
    {loading ? <p className="benefits-status" role="status"><LoaderCircle className="spin" size={18} /> Consultando saldo…</p> : error ? <div className="benefits-error" role="alert">{error}</div> : <section className="benefits-balance"><div><span>Saldo atual</span><strong>{balance ?? 0}</strong><small>pontos</small></div><p>O saldo não é convertido em dinheiro e só poderá ser usado em ofertas participantes.</p></section>}
    <section className="benefits-grid">
      <article><Sparkles size={22} /><h3>Atividades elegíveis</h3><p>Regras futuras devem exigir validação segura e anti-fraude.</p></article>
      <article><ReceiptText size={22} /><h3>Cupons participantes</h3><p>Cupons só podem ser emitidos e validados pelo servidor.</p></article>
      <article><Star size={22} /><h3>Recompensas</h3><p>Catálogo de resgate depende de disponibilidade e aprovação dos parceiros.</p></article>
    </section>
    <Link className="button subtle" to="/benefits-terms"><ShieldCheck size={16} /> Ler termos e regras</Link>
  </div>;
}
