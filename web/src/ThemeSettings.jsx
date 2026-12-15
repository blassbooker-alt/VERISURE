import { Check, Moon, Sun } from "lucide-react";

const themes = [
  { value: "light", label: "Emerald Glass", description: "Superfícies esmeralda luminosas", icon: Sun },
  { value: "dark", label: "Emerald Profundo", description: "Fundo profundo e contraste elevado", icon: Moon },
];

export default function ThemeSettings({ value = "dark", onChange }) {
  return <section className="theme-settings-card" aria-labelledby="appearance-heading">
    <div className="theme-settings-heading"><span className="theme-settings-icon">{value === "dark" ? <Moon size={19} /> : <Sun size={19} />}</span><div><span className="eyebrow">PERSONALIZE SEU FORTALFY</span><h2 id="appearance-heading">Aparência</h2><p>Escolha o tema que prefere usar no app.</p></div></div>
    <div className="theme-choice-list" aria-label="Tema do aplicativo">
      {themes.map(theme => {
        const Icon = theme.icon;
        const selected = value === theme.value;
        return <button className={`theme-choice${selected ? " selected" : ""}`} type="button" key={theme.value} aria-pressed={selected} onClick={() => onChange?.(theme.value)}>
          <span className="theme-choice-icon"><Icon size={19} /></span><span className="theme-choice-copy"><strong>{theme.label}</strong><small>{theme.description}</small></span>{selected && <Check size={18} aria-label="Selecionado" />}
        </button>;
      })}
    </div>
    <p className="theme-settings-caption">A escolha fica salva para esta conta ou neste aparelho.</p>
  </section>;
}
