import { useMemo, useState } from "react";
import { ArrowRight, Bot, Compass, Dumbbell, HeartPulse, Send, ShieldCheck, Utensils } from "lucide-react";
import { Link } from "react-router-dom";

const guidance = [
  { keywords: ["treino", "exercicio", "exercício", "workout"], title: "Treino", text: "Use o Fortalfy Workout para registrar atividades e exercícios concluídos.", to: "/workout", icon: Dumbbell },
  { keywords: ["aliment", "nutri", "comida", "diario", "diário"], title: "Cardápio e consumo", text: "Consulte o plano da nutricionista, registre refeições e acompanhe a hidratação.", to: "/nutrition", icon: Utensils },
  { keywords: ["profissional", "personal", "nutricionista", "consulta", "agenda"], title: "Profissionais", text: "Na Fortal Agenda você acompanha solicitações; a descoberta de profissionais fica em Parceiros.", to: "/agenda", icon: HeartPulse },
  { keywords: ["curso", "aula", "academia"], title: "Cursos e aulas", text: "Consulte a Academia Fortalfy e o calendário de aulas ao vivo.", to: "/academy", icon: Compass },
];

export default function FortalIA({ notify }) {
  const [message, setMessage] = useState("");
  const [answer, setAnswer] = useState("Posso indicar funcionalidades do Fortalfy e ajudar a organizar sua próxima ação.");

  const suggestions = useMemo(() => guidance, []);

  const ask = event => {
    event?.preventDefault();
    const normalized = message.toLocaleLowerCase("pt-BR");
    const match = guidance.find(item => item.keywords.some(keyword => normalized.includes(keyword)));
    if (match) {
      setAnswer(match.text);
      notify?.(`Encontrei uma orientação sobre ${match.title}.`);
    } else if (normalized.includes("evol") || normalized.includes("progres")) {
      setAnswer("Abra Fortal Evolução para acompanhar registros e frequência. Ela usa os dados já registrados no app.");
    } else if (normalized.includes("desafio") || normalized.includes("comun")) {
      setAnswer("Fortal Desafios e Fortal Comunidades estão disponíveis no hub da Comunidade.");
    } else if (normalized.trim()) {
      setAnswer("Não tenho uma orientação específica para essa frase nesta versão guiada. Tente treino, alimentação, profissionais, cursos ou evolução.");
    }
  };

  return <div className="fortal-ia">
    <section className="ia-hero"><span className="ia-icon"><Bot size={28} /></span><div><span className="eyebrow">FORTAL IA · ORIENTAÇÃO GUIADA</span><h2>Encontre o caminho certo no app.</h2><p>Esta versão usa respostas guiadas por palavras-chave e atalhos internos. Não é um modelo de IA generativa nem fornece orientação médica individualizada.</p></div></section>
    <section className="ia-safety"><ShieldCheck size={18} /><p>Não prescreva dietas ou treinos de alto risco. Procure nutricionistas, médicos e profissionais habilitados para orientação individual.</p></section>
    <form className="ia-chat" onSubmit={ask}>
      <div className="ia-answer"><Bot size={19} /><p>{answer}</p></div>
      <label><span className="sr-only">Sua pergunta</span><input value={message} onChange={event => setMessage(event.target.value)} placeholder="Ex.: como registro meu treino?" /><button type="submit" aria-label="Enviar"><Send size={17} /></button></label>
    </form>
    <section className="ia-suggestions"><h3>O que você quer fazer?</h3><div>{suggestions.map(item => { const Icon = item.icon; return <Link key={item.title} to={item.to}><Icon size={20} /><span><strong>{item.title}</strong><small>{item.text}</small></span><ArrowRight size={16} /></Link>; })}</div></section>
  </div>;
}
