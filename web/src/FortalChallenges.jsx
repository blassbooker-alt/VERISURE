import { useEffect, useMemo, useState } from "react";
import { Award, CalendarDays, Check, ChevronRight, Flag, LoaderCircle, Trophy, Users } from "lucide-react";
import { calculateChallengeProgress, isChallengeCheckInToday } from "./challengeLogic.js";

const localDateKey = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

export default function FortalChallenges({ client, configured, session, notify }) {
  const [challenges, setChallenges] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [checkIns, setCheckIns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const userId = session?.user?.id;
  const today = localDateKey();

  const load = async () => {
    if (!configured || !client || !userId) {
      setChallenges([]);
      setError("Entre na sua conta e configure o Supabase para participar dos desafios.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    const [challengeResult, participantResult, checkInResult] = await Promise.all([
      client.from("fortal_challenges").select("*").eq("active", true).order("duration_days"),
      client.from("fortal_challenge_participants").select("challenge_id,user_id,joined_at"),
      client.from("fortal_challenge_checkins").select("challenge_id,user_id,checkin_date"),
    ]);
    const failed = [challengeResult, participantResult, checkInResult].find(result => result.error);
    if (failed) {
      setError("Os desafios ainda não estão disponíveis neste ambiente. O banco precisa aplicar a migração de Fortal Desafios.");
      setChallenges([]);
      setParticipants([]);
      setCheckIns([]);
      setLoading(false);
      return;
    }
    setChallenges(challengeResult.data || []);
    setParticipants(participantResult.data || []);
    setCheckIns(checkInResult.data || []);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, [client, configured, userId]);

  const joinedIds = useMemo(() => new Set(participants.filter(item => item.user_id === userId).map(item => item.challenge_id)), [participants, userId]);

  const join = async challenge => {
    setBusy(challenge.id);
    setError("");
    const { error: joinError } = await client.from("fortal_challenge_participants").insert({ challenge_id: challenge.id, user_id: userId });
    setBusy("");
    if (joinError) {
      setError(joinError.code === "23505" ? "Você já participa deste desafio." : "Não foi possível entrar no desafio.");
      return;
    }
    notify("Participação confirmada no desafio!");
    await load();
  };

  const checkIn = async challenge => {
    setBusy(challenge.id);
    setError("");
    const { error: checkInError } = await client.from("fortal_challenge_checkins").upsert({
      challenge_id: challenge.id,
      user_id: userId,
      checkin_date: today,
    }, { onConflict: "challenge_id,user_id,checkin_date" });
    setBusy("");
    if (checkInError) {
      setError("Não foi possível registrar o progresso de hoje.");
      return;
    }
    notify("Check-in de hoje registrado!");
    await load();
  };

  return <div className="fortal-challenges">
    <section className="challenges-hero">
      <div><span className="eyebrow">FORTAL DESAFIOS</span><h2>Consistência que vira conquista.</h2><p>Participe de desafios seguros, registre seu progresso e acompanhe sua evolução.</p></div>
      <Trophy size={52} aria-hidden="true" />
    </section>
    {loading ? <p className="challenges-status" role="status"><LoaderCircle className="spin" size={18} /> Carregando desafios…</p> : error ? <div className="challenges-error" role="alert">{error}</div> : <div className="challenge-grid">
      {challenges.map(challenge => {
        const joined = joinedIds.has(challenge.id);
        const challengeCheckIns = checkIns.filter(item => item.challenge_id === challenge.id && (!joined || item.user_id === userId));
        const progress = calculateChallengeProgress(challengeCheckIns, challenge.duration_days);
        const participantCount = participants.filter(item => item.challenge_id === challenge.id).length;
        const checkedToday = isChallengeCheckInToday(challengeCheckIns, today);
        return <article className="challenge-card" key={challenge.id}>
          <header><span className="challenge-duration"><CalendarDays size={15} /> {challenge.duration_days} dias</span>{progress.percent >= 100 && <span className="challenge-medal"><Award size={15} /> Concluído</span>}</header>
          <h3>{challenge.title}</h3>
          <p>{challenge.description}</p>
          <div className="challenge-meta"><span><Users size={15} /> {participantCount} participantes</span><span><Flag size={15} /> {challenge.category}</span></div>
          {joined ? <>
            <div className="challenge-progress"><span style={{ width: `${progress.percent}%` }} /></div>
            <div className="challenge-progress-copy"><strong>{progress.completedDays}/{challenge.duration_days} dias</strong><span>{progress.percent}%</span></div>
            <button className="button primary wide-button" type="button" disabled={busy === challenge.id || checkedToday} onClick={() => checkIn(challenge)}>{busy === challenge.id ? <LoaderCircle className="spin" size={16} /> : checkedToday ? <Check size={16} /> : <CalendarDays size={16} />}{checkedToday ? "Check-in de hoje registrado" : "Registrar check-in de hoje"}</button>
          </> : <button className="button primary wide-button" type="button" disabled={busy === challenge.id} onClick={() => join(challenge)}>{busy === challenge.id ? <LoaderCircle className="spin" size={16} /> : <ChevronRight size={16} />} Participar do desafio</button>}
        </article>;
      })}
    </div>}
  </div>;
}
