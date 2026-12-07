(() => {
  "use strict";
  const config = window.TIHIY_SUPABASE_CONFIG;
  const status = document.getElementById("status");
  const dashboard = document.getElementById("dashboard");
  const denied = document.getElementById("accessDenied");
  let client;
  let offset = 0;
  let query = "";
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
      tr.append(username, display, joined, role);
      body.appendChild(tr);
    });
    document.getElementById("emptyUsers").hidden = rows.length > 0;
    document.getElementById("pageLabel").textContent = `Страница ${Math.floor(offset / pageSize) + 1}`;
    document.getElementById("previousPage").disabled = offset === 0;
    document.getElementById("nextPage").disabled = rows.length < pageSize;
  }

  async function refresh() {
    message("Загружаю административные данные…");
    try {
      await Promise.all([loadStats(), loadUsers()]);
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

  void init();
})();
