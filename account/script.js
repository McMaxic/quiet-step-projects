(() => {
  "use strict";

  const config = window.TIHIY_SUPABASE_CONFIG;
  const status = document.getElementById("statusMessage");
  const authPanel = document.getElementById("authPanel");
  const profilePanel = document.getElementById("profilePanel");
  const loginForm = document.getElementById("loginForm");
  const signupForm = document.getElementById("signupForm");
  const recoveryForm = document.getElementById("recoveryForm");
  const newPasswordForm = document.getElementById("newPasswordForm");
  const profileForm = document.getElementById("profileForm");
  const modeButtons = [...document.querySelectorAll(".mode-button[data-mode]")];
  let client = null;
  let profileLoadId = 0;

  function showMessage(message, kind = "info") {
    status.textContent = message || "";
    status.dataset.kind = kind;
  }

  function switchMode(mode) {
    loginForm.hidden = mode !== "login";
    signupForm.hidden = mode !== "signup";
    recoveryForm.hidden = mode !== "recovery";
    newPasswordForm.hidden = mode !== "new-password";
    modeButtons.forEach((button) => {
      const active = button.dataset.mode === mode;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    showMessage("");
  }

  function readableError(error, operation) {
    const code = error && error.code;
    if (code === "23505") return "Этот никнейм уже занят. Выбери другой.";
    if (code === "PGRST205" || code === "42P01") return "Таблица профилей ещё не создана. Администратору нужно применить миграцию Supabase.";
    if (operation === "login") return "Не удалось войти. Проверь почту и пароль.";
    if (operation === "signup") return "Не удалось создать аккаунт. Проверь данные и попробуй ещё раз.";
    if (operation === "recovery") return "Не удалось отправить ссылку. Проверь адрес почты и настройки Supabase Auth.";
    if (operation === "profile") return "Не удалось сохранить профиль. Проверь никнейм и попробуй ещё раз.";
    if (error && error.message && /fetch|network|failed to/i.test(error.message)) return "Нет соединения с сервером. Проверь интернет и повтори попытку.";
    return "Не удалось выполнить действие. Попробуй ещё раз.";
  }

  async function setBusy(button, action) {
    const original = button.textContent;
    button.disabled = true;
    button.textContent = "Подожди…";
    try { await action(); }
    catch (error) { showMessage(readableError(error, "generic"), "error"); }
    finally { button.disabled = false; button.textContent = original; }
  }

  function validForm(form) {
    if (form.reportValidity()) return true;
    showMessage("Проверь поля формы.", "error");
    return false;
  }

  function fillProfile(profile, user) {
    const metadata = (user && user.user_metadata) || {};
    document.getElementById("profileDisplayName").value = profile?.display_name || metadata.display_name || "";
    document.getElementById("profileUsername").value = profile?.username || metadata.username || "";
    document.getElementById("profileBio").value = profile?.bio || "";
    document.getElementById("accountEmail").textContent = user?.email ? `Вошёл как ${user.email}` : "";
  }

  async function showSession(session) {
    if (!session) {
      profileLoadId++;
      authPanel.hidden = false;
      profilePanel.hidden = true;
      return;
    }

    authPanel.hidden = true;
    profilePanel.hidden = false;
    fillProfile(null, session.user);
    const loadId = ++profileLoadId;
    const { data, error } = await client
      .from("profiles")
      .select("username,display_name,bio,avatar_url")
      .eq("id", session.user.id)
      .maybeSingle();
    if (loadId !== profileLoadId) return;
    if (error) {
      showMessage(readableError(error, "profile"), "error");
      return;
    }
    if (!data) {
      showMessage("Аккаунт создан, но профиль не найден. Примените миграцию профилей в Supabase, затем войдите снова.", "error");
      return;
    }
    fillProfile(data, session.user);
    showMessage("Ты вошёл. Профиль хранится в Supabase.", "success");
  }

  function setup() {
    if (!config || !window.supabase || typeof window.supabase.createClient !== "function") {
      showMessage("Не загрузился клиент Supabase. Проверь подключение к интернету и обнови страницу.", "error");
      return;
    }

    client = window.supabase.createClient(config.url, config.publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
    });

    client.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        authPanel.hidden = false;
        profilePanel.hidden = true;
        switchMode("new-password");
      } else if (["INITIAL_SESSION", "SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) {
        window.setTimeout(() => { void showSession(session); }, 0);
      }
    });

    client.auth.getSession().then(({ data, error }) => {
      if (error) showMessage("Не удалось прочитать сессию. Перезагрузи страницу.", "error");
      else void showSession(data.session);
    });
  }

  modeButtons.forEach((button) => button.addEventListener("click", () => switchMode(button.dataset.mode)));
  document.querySelector('#recoveryForm [data-mode="login"]').addEventListener("click", () => switchMode("login"));
  document.getElementById("forgotPassword").addEventListener("click", () => {
    document.getElementById("recoveryEmail").value = document.getElementById("loginEmail").value.trim();
    switchMode("recovery");
    document.getElementById("recoveryEmail").focus();
  });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!validForm(loginForm)) return;
    const button = loginForm.querySelector('[type="submit"]');
    await setBusy(button, async () => {
      const { error } = await client.auth.signInWithPassword({
        email: document.getElementById("loginEmail").value.trim(),
        password: document.getElementById("loginPassword").value
      });
      if (error) showMessage(readableError(error, "login"), "error");
    });
  });

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!validForm(signupForm)) return;
    const username = document.getElementById("signupUsername").value.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(username)) {
      showMessage("Никнейм: 3–24 латинских буквы, цифры или подчёркивания.", "error");
      return;
    }
    const button = signupForm.querySelector('[type="submit"]');
    await setBusy(button, async () => {
      const { data: existingProfile, error: lookupError } = await client
        .from("profiles")
        .select("id")
        .eq("username", username)
        .maybeSingle();
      if (lookupError) {
        showMessage(readableError(lookupError, "profile"), "error");
        return;
      }
      if (existingProfile) {
        showMessage("Этот никнейм уже занят. Выбери другой.", "error");
        return;
      }
      const { data, error } = await client.auth.signUp({
        email: document.getElementById("signupEmail").value.trim(),
        password: document.getElementById("signupPassword").value,
        options: {
          emailRedirectTo: new URL("./", window.location.href).href,
          data: {
            username,
            display_name: document.getElementById("signupDisplayName").value.trim()
          }
        }
      });
      if (error) {
        showMessage(readableError(error, "signup"), "error");
      } else if (data.session) {
        showMessage("Аккаунт создан. Загружаю профиль…", "success");
        void showSession(data.session);
      } else {
        showMessage("Проверь почту и подтверди адрес, чтобы завершить регистрацию.", "success");
      }
    });
  });

  recoveryForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!validForm(recoveryForm)) return;
    const button = recoveryForm.querySelector('[type="submit"]');
    await setBusy(button, async () => {
      const { error } = await client.auth.resetPasswordForEmail(
        document.getElementById("recoveryEmail").value.trim(),
        { redirectTo: new URL("./", window.location.href).href }
      );
      if (error) showMessage(readableError(error, "recovery"), "error");
      else showMessage("Если аккаунт с таким адресом существует, ссылка для восстановления отправлена.", "success");
    });
  });

  newPasswordForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!validForm(newPasswordForm)) return;
    const button = newPasswordForm.querySelector('[type="submit"]');
    await setBusy(button, async () => {
      const { error } = await client.auth.updateUser({ password: document.getElementById("newPassword").value });
      if (error) showMessage("Не удалось изменить пароль. Запроси новую ссылку восстановления.", "error");
      else {
        document.getElementById("newPassword").value = "";
        switchMode("login");
        showMessage("Пароль обновлён. Теперь можно войти.", "success");
      }
    });
  });

  profileForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!validForm(profileForm)) return;
    const username = document.getElementById("profileUsername").value.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(username)) {
      showMessage("Никнейм: 3–24 латинских буквы, цифры или подчёркивания.", "error");
      return;
    }
    const button = profileForm.querySelector('[type="submit"]');
    await setBusy(button, async () => {
      const { data: sessionData, error: sessionError } = await client.auth.getSession();
      if (sessionError || !sessionData.session) {
        showMessage("Сессия истекла. Войди снова.", "error");
        return;
      }
      const { data, error } = await client.from("profiles").update({
        username,
        display_name: document.getElementById("profileDisplayName").value.trim(),
        bio: document.getElementById("profileBio").value.trim()
      }).eq("id", sessionData.session.user.id).select("id").maybeSingle();
      if (error) showMessage(readableError(error, "profile"), "error");
      else if (!data) showMessage("Профиль не найден. Примени миграцию Supabase и войди снова.", "error");
      else showMessage("Профиль сохранён.", "success");
    });
  });

  document.getElementById("signOutButton").addEventListener("click", async (event) => {
    await setBusy(event.currentTarget, async () => {
      const { error } = await client.auth.signOut();
      if (error) showMessage("Не удалось завершить сеанс. Попробуй ещё раз.", "error");
      else showMessage("Ты вышел из аккаунта.", "success");
    });
  });

  setup();
})();
