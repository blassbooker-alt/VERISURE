export function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function isValidWorkoutDate(value, currentDate = new Date()) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00`);
  if (!Number.isFinite(date.getTime()) || localDateKey(date) !== value) return false;
  const today = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
  const oldestDate = new Date(today);
  oldestDate.setDate(oldestDate.getDate() - 365);
  return date >= oldestDate && date <= today;
}

export function countWorkoutsThisWeek(entries, currentDate = new Date()) {
  const today = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  return entries.filter(entry => {
    const date = new Date(`${entry.date}T00:00:00`);
    return Number.isFinite(date.getTime()) && date >= monday && date <= today;
  }).length;
}

export function normalizeMealEntries(value) {
  if (!Array.isArray(value)) return [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const oldestDate = new Date(today);
  oldestDate.setDate(oldestDate.getDate() - 30);
  return value.filter(entry => entry
    && typeof entry.id === "string"
    && typeof entry.name === "string"
    && entry.name.trim()
    && Number.isInteger(entry.calories)
    && entry.calories >= 0
    && entry.calories <= 10000
    && typeof entry.date === "string"
    && /^\d{4}-\d{2}-\d{2}$/.test(entry.date)
    && localDateKey(new Date(`${entry.date}T00:00:00`)) === entry.date
    && new Date(`${entry.date}T00:00:00`) >= oldestDate
    && new Date(`${entry.date}T00:00:00`) <= today)
    .map(entry => ({
      ...entry,
      mealType: ["breakfast", "lunch", "snack", "dinner"].includes(entry.mealType) ? entry.mealType : "other",
      time: typeof entry.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(entry.time) ? entry.time : "",
      portion: typeof entry.portion === "string" ? entry.portion.slice(0, 40) : "",
      protein: Number.isFinite(entry.protein) && entry.protein >= 0 && entry.protein <= 1000 ? entry.protein : null,
      carbs: Number.isFinite(entry.carbs) && entry.carbs >= 0 && entry.carbs <= 1000 ? entry.carbs : null,
      fat: Number.isFinite(entry.fat) && entry.fat >= 0 && entry.fat <= 1000 ? entry.fat : null,
      foodGroup: ["fruit", "vegetable"].includes(entry.foodGroup) ? entry.foodGroup : "other",
    }));
}

export function sumMealCalories(entries) {
  return normalizeMealEntries(entries).reduce((total, entry) => total + entry.calories, 0);
}

export function mealsForDate(entries, date = localDateKey()) {
  return normalizeMealEntries(entries).filter(entry => entry.date === date);
}

export function isValidVideoDuration(duration, limitSeconds = 30) {
  return Number.isFinite(duration) && duration > 0 && duration <= limitSeconds;
}

export function groupNotificationsByPeriod(items, currentDate = new Date()) {
  const today = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const groups = [
    { label: "Hoje", items: [] },
    { label: "Ontem", items: [] },
    { label: "Períodos anteriores", items: [] },
  ];
  [...(Array.isArray(items) ? items : [])].sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()).forEach(item => {
    const date = new Date(item?.createdAt);
    if (!Number.isFinite(date.getTime())) {
      groups[2].items.push(item);
    } else if (date >= today) {
      groups[0].items.push(item);
    } else if (date >= yesterday) {
      groups[1].items.push(item);
    } else {
      groups[2].items.push(item);
    }
  });
  return groups.filter(group => group.items.length);
}

export function buildRoutinePulse(activity, currentDate = new Date()) {
  const normalizedActivity = {
    workoutEntries: Array.isArray(activity?.workoutEntries) ? activity.workoutEntries : [],
    mealEntries: Array.isArray(activity?.mealEntries) ? activity.mealEntries : [],
  };
  const today = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));
    const key = localDateKey(date);
    const workoutCount = normalizedActivity.workoutEntries.filter(entry => entry?.date === key).length;
    const mealCount = normalizedActivity.mealEntries.filter(entry => entry?.date === key).length;
    return {
      key,
      label: new Intl.DateTimeFormat("pt-BR", { weekday: "narrow" }).format(date).replace(".", ""),
      workoutCount,
      mealCount,
      recorded: workoutCount > 0 || mealCount > 0,
      today: key === localDateKey(today),
    };
  });
  const activeDays = days.filter(day => day.recorded).length;
  const workoutCount = normalizedActivity.workoutEntries.filter(entry => {
    const date = new Date(`${entry?.date}T00:00:00`);
    return Number.isFinite(date.getTime()) && date >= new Date(`${days[0].key}T00:00:00`) && date <= today;
  }).length;
  const mealCount = normalizedActivity.mealEntries.filter(entry => days.some(day => day.key === entry?.date)).length;
  let title = "Construa seu próximo passo";
  let description = "Hoje ainda não há registros. Comece por uma atividade ou refeição que faça parte da sua rotina.";
  let action = "Registrar agora";
  let to = "/workout";

  if (workoutCount === 0 && mealCount > 0) {
    title = "Movimento entra como próximo passo";
    description = "Você registrou alimentação recente. Quando fizer sentido, adicione um treino realizado.";
    action = "Registrar treino";
  } else if (workoutCount > 0 && mealCount === 0) {
    title = "Complete o panorama da rotina";
    description = "Há treinos registrados. Adicione uma refeição para acompanhar movimento e alimentação juntos.";
    action = "Registrar refeição";
    to = "/nutrition";
  } else if (activeDays >= 5) {
    title = "Sua rotina está recorrente";
    description = "Você registrou atividades em muitos dias desta semana. Revise o histórico sem transformar o resumo em meta clínica.";
    action = "Ver evolução";
    to = "/progress";
  } else if (workoutCount > 0 || mealCount > 0) {
    title = "Consistência nasce em pequenos registros";
    description = "Sua rotina já possui dados reais dos últimos sete dias. Continue registrando no seu ritmo.";
    action = "Ver progresso";
    to = "/progress";
  }

  return { days, activeDays, workoutCount, mealCount, title, description, action, to };
}
