(() => {
  "use strict";

  const storageKey = "quiet-activity-tracker-v1";
  const defaults = [
    { id: "water", title: "Стаканы воды", category: "Здоровье", icon: "◔", target: 8, unit: "стаканов", step: 1, accent: "#8da9a6" },
    { id: "walk", title: "Прогулка", category: "Здоровье", icon: "↗", target: 20, unit: "мин", step: 5, accent: "#aab18b" },
    { id: "read", title: "Чтение", category: "Развитие", icon: "▤", target: 10, unit: "страниц", step: 1, accent: "#c3b58d" },
    { id: "stretch", title: "Разминка", category: "Здоровье", icon: "⟷", target: 5, unit: "мин", step: 1, accent: "#ae9bb3" },
    { id: "tidy", title: "Навести порядок", category: "Дом", icon: "⌂", target: 10, unit: "мин", step: 5, accent: "#c19b7f" },
    { id: "create", title: "Время для себя", category: "Отдых", icon: "✦", target: 15, unit: "мин", step: 5, accent: "#b59d89" },
  ];
  const accents = ["#aab18b", "#8da9a6", "#c3b58d", "#ae9bb3", "#c19b7f", "#9cae9c"];

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (saved && Array.isArray(saved.activities) && saved.days && saved.notes) {
        saved.calories ||= { target: 2000, entries: {} };
        saved.calories.entries ||= {};
        return saved;
      }
    } catch (_) { /* Start with a clean local tracker if its data is unreadable. */ }
    return { activities: defaults.map((item) => ({ ...item })), days: {}, notes: {}, calories: { target: 2000, entries: {} } };
  }

  let data = loadState();
  let selectedDate = new Date();
  selectedDate.setHours(0, 0, 0, 0);

  const activityList = document.getElementById("activityList");
  const activityDialog = document.getElementById("activityDialog");
  const dateLabel = document.getElementById("dateLabel");
  const dailyNote = document.getElementById("dailyNote");
  const progressRing = document.getElementById("progressRing");
  const dayKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const todayKey = dayKey(new Date());
  const selectedKey = () => dayKey(selectedDate);

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(data)); } catch (_) { /* The tracker remains usable for this visit. */ }
    const status = document.getElementById("saveStatus");
    status.textContent = "СОХРАНЕНО";
    window.clearTimeout(save.statusTimer);
    save.statusTimer = window.setTimeout(() => { status.textContent = "СОХРАНЯЕТСЯ АВТОМАТИЧЕСКИ"; }, 1200);
  }

  function entryFor(date, id) {
    const day = data.days[date] || (data.days[date] = {});
    return Number(day[id] || 0);
  }

  function setEntry(date, id, amount) {
    const item = data.activities.find((activity) => activity.id === id);
    if (!data.days[date]) data.days[date] = {};
    const previous = Number(data.days[date][id] || 0);
    data.days[date][id] = Math.max(0, Math.min(999, amount));
    if (window.PROGRESS && item) {
      const next = data.days[date][id];
      if (next >= item.target && previous < item.target) {
        PROGRESS.add("activity.completions");
        PROGRESS.set("activity.last", item.title);
        PROGRESS.list("activity.done", date + "|" + item.id);
        PROGRESS.event("game_completed", "activity-tracker");
      }
      PROGRESS.set("activity.doneToday", doneCount(todayKey));
      PROGRESS.set("activity.streak", currentStreak());
    }
    save();
    render();
  }

  function doneCount(date) {
    return data.activities.filter((item) => entryFor(date, item.id) >= item.target).length;
  }

  function renderDate() {
    const key = selectedKey();
    if (key === todayKey) dateLabel.textContent = "Сегодня";
    else {
      const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
      dateLabel.textContent = key === dayKey(yesterday) ? "Вчера" : selectedDate.toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" });
    }
    document.getElementById("nextDay").disabled = key >= todayKey;
  }

  function currentStreak() {
    let cursor = new Date(); cursor.setHours(0, 0, 0, 0);
    if (doneCount(dayKey(cursor)) === 0) cursor.setDate(cursor.getDate() - 1);
    let streak = 0;
    while (doneCount(dayKey(cursor)) > 0 && streak < 3650) { streak++; cursor.setDate(cursor.getDate() - 1); }
    return streak;
  }

  function renderProgress() {
    const total = data.activities.length;
    const done = doneCount(selectedKey());
    const percent = total ? Math.round(done / total * 100) : 0;
    progressRing.style.setProperty("--progress", `${percent}%`);
    document.getElementById("progressPercent").textContent = `${percent}%`;
    document.getElementById("doneSummary").textContent = `${done} / ${total}`;
    document.getElementById("streakValue").textContent = String(currentStreak());
  }

  function renderWeek() {
    const chart = document.getElementById("weekChart");
    const week = [];
    for (let offset = 6; offset >= 0; offset--) {
      const date = new Date(selectedDate); date.setDate(date.getDate() - offset);
      const key = dayKey(date);
      const count = doneCount(key);
      const percent = data.activities.length ? count / data.activities.length : 0;
      week.push(`<div class="week-day" title="${escapeText(date.toLocaleDateString("ru-RU"))}: ${count} завершено"><i class="week-bar ${key === selectedKey() ? "today" : ""}" style="height:${Math.max(4, Math.round(percent * 70))}px"></i><small>${date.toLocaleDateString("ru-RU", { weekday: "short" }).slice(0, 2)}</small></div>`);
    }
    chart.innerHTML = week.join("");
  }

  function escapeText(text) { return String(text).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]); }

  function renderActivities() {
    const date = selectedKey();
    activityList.innerHTML = data.activities.map((item, index) => {
      const amount = entryFor(date, item.id);
      const percent = Math.min(100, Math.round(amount / item.target * 100));
      const isDone = amount >= item.target;
      return `<article class="activity-card ${isDone ? "done" : ""}" style="--activity-accent:${item.accent || accents[index % accents.length]}" data-activity="${escapeText(item.id)}">
        <span class="activity-icon" aria-hidden="true">${escapeText(item.icon || "✦")}</span>
        <div class="activity-info"><div class="activity-heading"><h3>${escapeText(item.title)}</h3><span class="activity-category">${escapeText(item.category)}</span></div>
          <div class="activity-progress-copy"><span>${isDone ? "ЦЕЛЬ ВЫПОЛНЕНА" : "ЦЕЛЬ НА ДЕНЬ"}</span><strong>${amount} / ${item.target} ${escapeText(item.unit)}</strong></div>
          <div class="progress-track"><i style="--activity-progress:${percent}%"></i></div>
        </div>
        <div class="activity-controls"><button class="step-button" type="button" data-action="minus" aria-label="Уменьшить">−</button><button class="step-button" type="button" data-action="plus" aria-label="Увеличить">+</button><button class="complete-button ${isDone ? "done" : ""}" type="button" data-action="complete">${isDone ? "ГОТОВО ✓" : "ОТМЕТИТЬ"}</button><button class="delete-activity" type="button" data-action="delete" aria-label="Удалить активность" title="Удалить">×</button></div>
      </article>`;
    }).join("");
    document.getElementById("emptyList").hidden = data.activities.length !== 0;
    activityList.hidden = data.activities.length === 0;
  }

  function render() {
    renderDate();
    renderActivities();
    renderProgress();
    renderWeek();
    renderCalories();
    dailyNote.value = data.notes[selectedKey()] || "";
  }

  function calorieEntriesFor(date) {
    if (!Array.isArray(data.calories.entries[date])) data.calories.entries[date] = [];
    return data.calories.entries[date];
  }

  function renderCalories() {
    const entries = calorieEntriesFor(selectedKey());
    const total = entries.reduce((sum, item) => sum + Math.max(0, Number(item.calories) || 0), 0);
    const target = Math.max(0, Number(data.calories.target) || 0);
    document.getElementById("calorieGoal").value = String(target);
    document.getElementById("caloriesTotal").textContent = String(total);
    document.getElementById("caloriesBar").style.setProperty("--calorie-progress", `${target ? Math.min(100, total / target * 100) : 0}%`);
    const remaining = target - total;
    document.getElementById("caloriesRemaining").textContent = target ? remaining >= 0 ? `до цели — ${remaining} ккал` : `выше ориентира на ${Math.abs(remaining)} ккал` : "ориентир не задан";
    document.getElementById("calorieEmpty").hidden = entries.length > 0;
    document.getElementById("calorieEntries").innerHTML = entries.map((item) => `<div class="calorie-entry"><small>${escapeText(item.meal)}</small><span>${escapeText(item.name)}</span><strong>${Number(item.calories)} ккал</strong><button type="button" data-remove-calorie="${escapeText(item.id)}" aria-label="Удалить запись">×</button></div>`).join("");
  }

  function changeDate(amount) {
    selectedDate.setDate(selectedDate.getDate() + amount);
    if (selectedKey() > todayKey) selectedDate.setDate(selectedDate.getDate() - amount);
    render();
  }

  document.getElementById("previousDay").addEventListener("click", () => changeDate(-1));
  document.getElementById("nextDay").addEventListener("click", () => changeDate(1));
  document.getElementById("todayButton").addEventListener("click", () => { selectedDate = new Date(); selectedDate.setHours(0,0,0,0); render(); });
  document.getElementById("calorieGoal").addEventListener("change", (event) => {
    data.calories.target = Math.max(0, Math.min(10000, Number(event.currentTarget.value) || 0));
    save();
    renderCalories();
  });
  document.getElementById("calorieForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.getElementById("foodName").value.trim();
    const calories = Number(document.getElementById("foodCalories").value);
    if (!name || !Number.isFinite(calories) || calories < 0) return;
    calorieEntriesFor(selectedKey()).push({ id: `food-${Date.now()}-${Math.random().toString(36).slice(2,6)}`, name, calories: Math.round(calories), meal: document.getElementById("mealType").value });
    save();
    event.currentTarget.reset();
    renderCalories();
  });
  document.getElementById("calorieEntries").addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-calorie]");
    if (!button) return;
    data.calories.entries[selectedKey()] = calorieEntriesFor(selectedKey()).filter((item) => item.id !== button.dataset.removeCalorie);
    save();
    renderCalories();
  });
  activityList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    const card = event.target.closest("[data-activity]");
    if (!button || !card) return;
    const item = data.activities.find((activity) => activity.id === card.dataset.activity);
    if (!item) return;
    const action = button.dataset.action;
    const amount = entryFor(selectedKey(), item.id);
    if (action === "plus") setEntry(selectedKey(), item.id, amount + item.step);
    else if (action === "minus") setEntry(selectedKey(), item.id, amount - item.step);
    else if (action === "complete") setEntry(selectedKey(), item.id, amount >= item.target ? 0 : item.target);
    else if (action === "delete") {
      data.activities = data.activities.filter((activity) => activity.id !== item.id);
      Object.values(data.days).forEach((day) => { delete day[item.id]; });
      save(); render();
    }
  });

  dailyNote.addEventListener("input", () => {
    data.notes[selectedKey()] = dailyNote.value.slice(0, 500);
    save();
  });

  const form = document.getElementById("activityForm");
  document.getElementById("addActivity").addEventListener("click", () => { form.reset(); document.getElementById("activityTarget").value = "1"; document.getElementById("activityUnit").value = "раз"; activityDialog.showModal(); });
  document.getElementById("closeDialog").addEventListener("click", () => activityDialog.close());
  document.getElementById("cancelDialog").addEventListener("click", () => activityDialog.close());
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = document.getElementById("activityName").value.trim();
    if (!title) return;
    const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    data.activities.push({ id, title, category: document.getElementById("activityCategory").value, target: Math.max(1, Number(document.getElementById("activityTarget").value) || 1), unit: document.getElementById("activityUnit").value.trim() || "раз", step: 1, accent: accents[data.activities.length % accents.length], icon: "✦" });
    save(); render(); activityDialog.close();
  });
  activityDialog.addEventListener("click", (event) => { if (event.target === activityDialog) activityDialog.close(); });

  render();
})();
