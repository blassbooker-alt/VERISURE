import test from "node:test";
import assert from "node:assert/strict";
import { buildRoutinePulse, countWorkoutsThisWeek, groupNotificationsByPeriod, isValidVideoDuration, isValidWorkoutDate, localDateKey, mealsForDate, normalizeMealEntries, sumMealCalories } from "../src/appLogic.js";

test("notification groups separate today, yesterday and earlier periods", () => {
  const now = new Date(2026, 11, 15, 12, 0, 0);
  const groups = groupNotificationsByPeriod([
    { id: "old", createdAt: "2026-12-10T10:00:00" },
    { id: "today", createdAt: "2026-12-15T09:00:00" },
    { id: "yesterday", createdAt: "2026-12-14T18:00:00" },
  ], now);
  assert.deepEqual(groups.map(group => [group.label, group.items.map(item => item.id)]), [
    ["Hoje", ["today"]],
    ["Ontem", ["yesterday"]],
    ["Períodos anteriores", ["old"]],
  ]);
});

test("workout dates match the server's 365-day window", () => {
  const today = new Date(2026, 11, 14);
  assert.equal(isValidWorkoutDate("2026-12-14", today), true);
  assert.equal(isValidWorkoutDate("2025-12-14", today), true);
  assert.equal(isValidWorkoutDate("2025-12-13", today), false);
  assert.equal(isValidWorkoutDate("2026-12-15", today), false);
  assert.equal(isValidWorkoutDate("2026-02-31", today), false);
});

test("weekly workout count includes the current Monday-to-today range only", () => {
  const today = new Date(2026, 11, 13);
  assert.equal(countWorkoutsThisWeek([
    { date: "2026-12-07" },
    { date: "2026-12-13" },
    { date: "2026-12-14" },
    { date: "not-a-date" },
  ], today), 2);
});

test("weekly workout count handles Monday as the start of the week", () => {
  assert.equal(countWorkoutsThisWeek([
    { date: "2026-12-06" },
    { date: "2026-12-07" },
  ], new Date(2026, 11, 7)), 1);
});

test("meal totals include each valid registered meal exactly once", () => {
  const entries = [
    { id: "a", name: "Almoço", calories: 520, date: localDateKey() },
    { id: "b", name: "Lanche", calories: 180, date: localDateKey() },
  ];
  assert.equal(sumMealCalories(entries), 700);
});

test("meal normalization rejects malformed and out-of-range entries", () => {
  const entries = [
    { id: "a", name: "Almoço", calories: 520, date: localDateKey() },
    { id: "b", name: " ", calories: 100, date: localDateKey() },
    { id: "c", name: "Lanche", calories: 10001, date: localDateKey() },
    null,
  ];
  assert.deepEqual(normalizeMealEntries(entries).map(entry => entry.id), ["a"]);
});

test("keeps legacy meal records while normalizing user-entered nutrition fields", () => {
  const today = localDateKey();
  const entries = normalizeMealEntries([
    { id: "legacy", name: "Almoço", calories: 520, date: today },
    { id: "new", name: "Arroz integral", calories: 215, date: today, mealType: "lunch", time: "12:30", portion: "1 xícara", protein: 5.2, carbs: 45, fat: 1.8, foodGroup: "other" },
    { id: "invalid", name: "Comida", calories: 10, date: today, protein: -4 },
  ]);

  assert.equal(entries.length, 3);
  assert.equal(entries[0].mealType, "other");
  assert.equal(entries[0].protein, null);
  assert.equal(entries[1].mealType, "lunch");
  assert.equal(entries[1].time, "12:30");
  assert.equal(entries[1].protein, 5.2);
  assert.equal(entries[1].portion, "1 xícara");
  assert.equal(entries[2].protein, null);
});

test("daily meal totals do not mix dates and include only valid recent records", () => {
  const today = localDateKey();
  const yesterday = new Date(`${today}T12:00:00`);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = localDateKey(yesterday);
  const entries = [
    { id: "today", name: "Café", calories: 250, date: today },
    { id: "yesterday", name: "Jantar", calories: 700, date: yesterdayKey },
  ];

  assert.deepEqual(mealsForDate(entries, today).map(meal => meal.id), ["today"]);
  assert.equal(sumMealCalories(mealsForDate(entries, yesterdayKey)), 700);
});

test("video duration accepts up to 30 seconds and rejects longer or unreadable media", () => {
  assert.equal(isValidVideoDuration(30), true);
  assert.equal(isValidVideoDuration(30.01), false);
  assert.equal(isValidVideoDuration(Number.NaN), false);
});

test("routine pulse summarizes real seven-day activity without inventing a goal", () => {
  const pulse = buildRoutinePulse({
    workoutEntries: [
      { id: "w1", date: "2026-12-13" },
      { id: "w2", date: "2026-12-14" },
    ],
    mealEntries: [
      { id: "m1", date: "2026-12-12" },
      { id: "m2", date: "2026-12-14" },
    ],
  }, new Date(2026, 11, 14));

  assert.equal(pulse.days.length, 7);
  assert.equal(pulse.activeDays, 3);
  assert.equal(pulse.workoutCount, 2);
  assert.equal(pulse.mealCount, 2);
  assert.equal(pulse.action, "Ver progresso");
  assert.equal(pulse.to, "/progress");
});

test("routine pulse recommends a real missing data type instead of making a health claim", () => {
  const pulse = buildRoutinePulse({
    workoutEntries: [],
    mealEntries: [{ id: "m1", date: localDateKey() }],
  }, new Date());

  assert.equal(pulse.title, "Movimento entra como próximo passo");
  assert.equal(pulse.action, "Registrar treino");
  assert.equal(pulse.to, "/workout");
});
