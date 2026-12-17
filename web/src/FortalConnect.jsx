import { useEffect, useState } from "react";
import { Activity, Apple, Check, CircleAlert, LoaderCircle, Smartphone, Watch } from "lucide-react";

const STORAGE_KEY = "fortalfy.connect.manual.v1";

export default function FortalConnect({ client, configured, session, notify }) {
  const [source, setSource] = useState("manual");
  const [consent, setConsent] = useState(false);
  const [steps, setSteps] = useState("");
  const [distance, setDistance] = useState("");
  const [minutes, setMinutes] = useState("");
  const [saving, setSaving] = useState(false);
  const [records, setRecords] = useState([]);

  useEffect(() => {
    if (configured && client && session?.user?.id) {
      client.from("fortalfy_activity_manual_records")
        .select("id,source,steps,distance_km,minutes,recorded_at")
        .eq("profile_id", session.user.id)
        .order("recorded_at", { ascending: false })
        .limit(30)
        .then(({ data }) => {
          if (data) setRecords(data.map(item => ({
            id: item.id,
            source: item.source,
            steps: item.steps,
            distanceKm: item.distance_km,
            minutes: item.minutes,
            recordedAt: item.recorded_at,
          })));
        });
      return;
    }
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      setRecords(Array.isArray(saved) ? saved : []);
    } catch {
      setRecords([]);
    }
  }, []);

  const save = async event => {
    event.preventDefault();
    if (!consent) return;
    if (!steps && !distance && !minutes) return;
    setSaving(true);
    const record = {
      id: globalThis.crypto?.randomUUID?.() || `${Date.now()}`,
      source,
      steps: steps ? Number(steps) : null,
      distanceKm: distance ? Number(distance) : null,
      minutes: minutes ? Number(minutes) : null,
      recordedAt: new Date().toISOString(),
    };
    const next = [record, ...records].slice(0, 30);
    if (configured && client && session?.user?.id) {
      const { error } = await client.from("fortalfy_activity_manual_records").insert({
        profile_id: session.user.id,
        source,
        steps: record.steps,
        distance_km: record.distanceKm,
        minutes: record.minutes,
        recorded_at: record.recordedAt,
      });
      if (error) {
        notify?.("Não foi possível salvar a atividade no Fortalfy.");
      } else {
        setRecords(next);
        setSteps(""); setDistance(""); setMinutes("");
        notify?.("Atividade registrada no Fortalfy.");
      }
    } else {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        setRecords(next);
        setSteps(""); setDistance(""); setMinutes("");
        notify?.("Atividade registrada neste aparelho.");
      } catch {
        notify?.("Não foi possível salvar a atividade neste aparelho.");
      }
    }
    setSaving(false);
  };

  return <div className="fortal-connect">
    <section className="connect-hero"><div><span className="eyebrow">FORTAL CONNECT</span><h2>Dados de atividade com consentimento.</h2><p>O app web não possui integração nativa com Apple Health ou Health Connect nesta versão. Use o registro manual ou aguarde um aplicativo nativo autorizado.</p></div><Watch size={48} /></section>
    <section className="connect-integrations"><article><Apple size={22} /><div><strong>Apple Health</strong><span>Indisponível no PWA web</span></div></article><article><Smartphone size={22} /><div><strong>Health Connect</strong><span>Indisponível no PWA web</span></div></article><article><Activity size={22} /><div><strong>Registro manual</strong><span>Disponível neste aparelho</span></div></article></section>
    <section className="connect-consent"><CircleAlert size={19} /><p>Ative o consentimento antes de registrar dados pessoais de atividade neste aparelho.</p></section>
    <form className="connect-form" onSubmit={save}>
      <label>Origem<select value={source} onChange={event => setSource(event.target.value)}><option value="manual">Registro manual</option><option value="apple-health">Apple Health (dados já exportados pelo usuário)</option><option value="health-connect">Health Connect (dados já exportados pelo usuário)</option></select></label>
      <label>Passos<input type="number" min="0" value={steps} onChange={event => setSteps(event.target.value)} placeholder="Opcional" /></label>
      <label>Distância (km)<input type="number" min="0" step="0.1" value={distance} onChange={event => setDistance(event.target.value)} placeholder="Opcional" /></label>
      <label>Tempo (min)<input type="number" min="0" value={minutes} onChange={event => setMinutes(event.target.value)} placeholder="Opcional" /></label>
      <label className="connect-consent-check"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /> Autorizo registrar estes dados neste aparelho.</label>
      <button className="button primary" type="submit" disabled={!consent || saving}>{saving ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />} Registrar atividade</button>
    </form>
    <section className="connect-history"><h3>Atividade registrada</h3>{records.length ? records.map(record => <article key={record.id}><strong>{new Date(record.recordedAt).toLocaleString("pt-BR")}</strong><span>{record.steps != null && `${record.steps} passos`} {record.distanceKm != null && `· ${record.distanceKm} km`} {record.minutes != null && `· ${record.minutes} min`}</span></article>) : <p>Nenhum registro neste aparelho.</p>}</section>
  </div>;
}
