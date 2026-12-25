import { Check, Waves } from "lucide-react";

export default function ThemeSettings() {
  return <section className="theme-settings-card" aria-labelledby="appearance-heading">
    <div className="theme-settings-heading"><span className="theme-settings-icon"><Waves size={19} /></span><div><span className="eyebrow">IDENTIDADE VISUAL</span><h2 id="appearance-heading">Aparência</h2><p>O Fortalfy mantém a mesma identidade clara em todas as páginas.</p></div></div>
    <div className="theme-choice-list" aria-label="Tema do aplicativo">
      <div className="theme-choice selected" role="status">
        <span className="theme-choice-icon"><Waves size={19} /></span>
        <span className="theme-choice-copy"><strong>Azul Fortalfy</strong><small>Branco, cinza-azulado, navy e azul royal</small></span>
        <Check size={18} aria-label="Ativo" />
      </div>
    </div>
    <p className="theme-settings-caption">A identidade visual é aplicada de forma consistente no aplicativo.</p>
  </section>;
}
