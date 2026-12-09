(() => {
  "use strict";
  const config = window.TIHIY_SUPABASE_CONFIG;
  const status = document.getElementById("status");
  const dashboard = document.getElementById("dashboard");
  const denied = document.getElementById("accessDenied");
  let client;
  let offset = 0;
  let query = "";
  let visibleUsers = [];
  const pageSize = 50;

  function message(text, isError = false) {
    status.textContent = text;
    status.hidden = !text;
    status.dataset.kind = isError ? "error" : "info";
  }

  function stat(label, value) {
    const card = document.createElement("article");
    card.className = "stat-card";
    const number = document.createElement("strong");
    number.className = "stat-value";
    number.textContent = String(value ?? 0);
    const title = document.createElement("span");
    title.className = "stat-label";
    title.textContent = label;
    card.append(number, title);
    return card;
  }

  async function loadStats() {
    const { data, error } = await client.rpc("admin_dashboard_stats");
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    const grid = document.getElementById("stats");
    grid.replaceChildren(
      stat("ПОЛЬЗОВАТЕЛИ", row?.total_users),
      stat("ДРУЗЬЯ", row?.total_friendships),
      stat("ОЖИДАЮТ ЗАЯВКИ", row?.pending_requests),
      stat("БЛОКИРОВКИ", row?.blocked_pairs)
    );
  }

  async function loadUsers() {
    const { data, error } = await client.rpc("admin_list_users", {
      p_search: query,
      p_limit: pageSize,
      p_offset: offset
    });
    if (error) throw error;
    const rows = data || [];
    visibleUsers = rows;
    const body = document.getElementById("userRows");
    body.replaceChildren();
    rows.forEach((user) => {
      const tr = document.createElement("tr");
      const username = document.createElement("td");
      username.textContent = "@" + user.username;
      const display = document.createElement("td");
      display.textContent = user.display_name;
      const joined = document.createElement("td");
      const parsed = new Date(user.joined_at);
      joined.textContent = Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString("ru-RU");
      const role = document.createElement("td");
      role.textContent = user.is_admin ? "Администратор" : "Игрок";
      const actions = document.createElement("td");
      const details = document.createElement("button");
      details.type = "button";
      details.className = "details-button";
      details.textContent = "События";
      details.addEventListener("click", () => {
        document.getElementById("eventAudience").value = "player";
        document.getElementById("eventAudience").dispatchEvent(new Event("change", { bubbles: true }));
        document.getElementById("eventTarget").value = user.user_id;
        void loadPlayer(user.user_id);
      });
      actions.appendChild(details);
      tr.append(username, display, joined, role, actions);
      body.appendChild(tr);
    });
    const target = document.getElementById("eventTarget");
    const previous = target.value;
    target.replaceChildren();
    rows.forEach((user) => {
      const option = document.createElement("option");
      option.value = user.user_id;
      option.textContent = "@" + user.username + " · " + user.display_name;
      target.appendChild(option);
    });
    if (rows.some((user) => user.user_id === previous)) target.value = previous;
    document.getElementById("emptyUsers").hidden = rows.length > 0;
    document.getElementById("pageLabel").textContent = `Страница ${Math.floor(offset / pageSize) + 1}`;
    document.getElementById("previousPage").disabled = offset === 0;
    document.getElementById("nextPage").disabled = rows.length < pageSize;
  }

  async function loadPlayer(userId) {
    message("Загружаю профиль и историю…");
    const [summary, events, cloudProgress] = await Promise.all([
      client.rpc("admin_player_summary", { p_user_id: userId }),
      client.rpc("admin_player_events", { p_user_id: userId, p_limit: 50, p_offset: 0 }),
      client.rpc("admin_player_progress", { p_user_id: userId })
    ]);
    if (summary.error || events.error || cloudProgress.error) {
      message("Не удалось загрузить данные игрока.", true);
      return;
    }
    const profile = Array.isArray(summary.data) ? summary.data[0] : summary.data;
    if (!profile) { message("Профиль не найден.", true); return; }
    const summaryNode = document.getElementById("playerSummary");
    summaryNode.replaceChildren();
    [
      ["Никнейм", "@" + profile.username],
      ["Имя", profile.display_name],
      ["О себе", profile.bio || "—"],
      ["Запуски", profile.starts],
      ["Завершения", profile.completions],
      ["Сообщённые рекорды", profile.reported_scores],
      ["Лучший сообщённый результат", profile.best_reported_score ?? "—"],
      ["Регистрация", new Date(profile.joined_at).toLocaleDateString("ru-RU")]
    ].forEach(([label, value]) => {
      const item = document.createElement("div"); item.className = "summary-item";
      const key = document.createElement("span"); key.textContent = label;
      const val = document.createElement("strong"); val.textContent = String(value ?? "—");
      item.append(key, val); summaryNode.appendChild(item);
    });
    const cloudNode=document.getElementById("playerCloudProgress");cloudNode.replaceChildren();
    const cloudRow=Array.isArray(cloudProgress.data)?cloudProgress.data[0]:cloudProgress.data;
    const cloudLabels={arcade_total:"Раунды аркады",arcade_wins:"Победы аркады",arcade_passed_count:"Пройдено мини-игр",snake_starts:"Запуски Змейки",snake_wins:"Победы Змейки",snake_losses:"Поражения Змейки",snake_best:"Рекорд Змейки",meowl_starts:"Полёты Meowl",meowl_best:"Дистанция Meowl",meowl_feathers:"Собрано перьев",relax_starts:"Запуски отдыха",relax_passed_count:"Пройдено занятий",relax_favorites_count:"Избранное",click_pet_actions:"Действия с питомцем",click_bubbles:"Пузырьки",click_spins:"Вращения",activity_completions:"Цели трекера",activity_done_today:"Цели сегодня",activity_streak:"Серия"};
    if(cloudRow?.summary){Object.entries(cloudLabels).forEach(([key,label])=>{if(cloudRow.summary[key]===undefined)return;const item=document.createElement("div");item.className="summary-item";const name=document.createElement("span");name.textContent=label;const value=document.createElement("strong");value.textContent=String(cloudRow.summary[key]);item.append(name,value);cloudNode.appendChild(item);});}
    if(!cloudNode.children.length){const empty=document.createElement("p");empty.className="empty";empty.textContent="Синхронизированных счётчиков пока нет.";cloudNode.appendChild(empty);}
    const eventRows = document.getElementById("playerEventRows");
    eventRows.replaceChildren();
    (events.data || []).forEach((event) => {
      const row = document.createElement("tr");
      [event.event_type, event.game_slug, event.score ?? "—", new Date(event.occurred_at).toLocaleString("ru-RU")].forEach((value) => {
        const cell = document.createElement("td"); cell.textContent = String(value); row.appendChild(cell);
      });
      eventRows.appendChild(row);
    });
    document.getElementById("noPlayerEvents").hidden = (events.data || []).length > 0;
    document.getElementById("playerDetails").hidden = false;
    document.getElementById("playerDetails").scrollIntoView({ behavior: "smooth", block: "start" });
    message("События от игр — отчёты клиента, они не являются защищёнными от накрутки.");
  }

  async function loadPlatformEvents() {
    const { data, error } = await client.rpc("admin_list_platform_events", { p_limit: 50, p_offset: 0 });
    if (error) throw error;
    const list = document.getElementById("adminEvents");
    list.replaceChildren();
    (data || []).forEach((event) => {
      const item = document.createElement("article"); item.className = "event-item";
      const heading = document.createElement("strong"); heading.textContent = event.title;
      const kind = document.createElement("small"); kind.textContent = `${event.event_type} · ${event.audience === "global" ? "всем" : "игроку"}`;
      const body = document.createElement("p"); body.textContent = event.body;
      const date = document.createElement("time"); date.textContent = new Date(event.starts_at).toLocaleString("ru-RU");
      item.append(heading, kind, body, date); list.appendChild(item);
    });
    if (!data?.length) { const empty = document.createElement("p"); empty.className="empty"; empty.textContent="Событий пока нет."; list.appendChild(empty); }
  }

  async function publishEvent(event) {
    event.preventDefault();
    const audience = document.getElementById("eventAudience").value;
    const targetId = document.getElementById("eventTarget").value || null;
    if (audience === "player" && !targetId) { message("Сначала найди игрока в списке.", true); return; }
    const button = event.currentTarget.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const { error } = await client.rpc("admin_publish_platform_event", {
        p_event_type: document.getElementById("eventType").value,
        p_audience: audience,
        p_target_user_id: audience === "player" ? targetId : null,
        p_title: document.getElementById("eventTitle").value.trim(),
        p_body: document.getElementById("eventBody").value.trim()
      });
      if (error) { message("Не удалось опубликовать событие. Проверь текст и права.", true); return; }
      document.getElementById("eventTitle").value = "";
      document.getElementById("eventBody").value = "";
      message("Событие опубликовано.");
      await loadPlatformEvents();
    } catch (_) {
      message("Не удалось опубликовать событие. Проверь соединение и права.", true);
    } finally { button.disabled = false; }
  }

  async function refresh() {
    message("Загружаю административные данные…");
    try {
      await Promise.all([loadStats(), loadUsers(), loadPlatformEvents()]);
      dashboard.hidden = false;
      denied.hidden = true;
      message("");
    } catch (_) {
      message("Не удалось загрузить данные. Проверь доступ и миграции.", true);
    }
  }

  async function init() {
    if (!config || !window.supabase?.createClient) {
      message("Клиент Supabase не загрузился.", true);
      return;
    }
    client = window.supabase.createClient(config.url, config.publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
    });
    const { data, error } = await client.auth.getSession();
    if (error || !data.session) {
      dashboard.hidden = true;
      denied.hidden = false;
      message("Сначала войди в аккаунт.", true);
      return;
    }
    const { data: allowed, error: roleError } = await client.rpc("is_project_admin");
    if (roleError || allowed !== true) {
      dashboard.hidden = true;
      denied.hidden = false;
      message("Права администратора не подтверждены сервером.", true);
      return;
    }
    await refresh();
  }

  document.getElementById("searchForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    query = document.getElementById("userSearch").value.trim().toLowerCase();
    offset = 0;
    await refresh();
  });
  document.getElementById("previousPage").addEventListener("click", async () => {
    offset = Math.max(0, offset - pageSize);
    await refresh();
  });
  document.getElementById("nextPage").addEventListener("click", async () => {
    offset += pageSize;
    await refresh();
  });
  document.getElementById("eventAudience").addEventListener("change", (event) => {
    const personal = event.currentTarget.value === "player";
    document.getElementById("targetLabel").hidden = !personal;
    document.getElementById("eventTarget").hidden = !personal;
  });
  document.getElementById("eventForm").addEventListener("submit", (event) => { void publishEvent(event); });

  void init();
})();
