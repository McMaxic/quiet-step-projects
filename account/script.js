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
  const syncConsent = document.getElementById("syncProgressConsent");
  const syncButton = document.getElementById("syncProgressButton");
  const syncStatus = document.getElementById("syncProgressStatus");
  const cloudProgressSummary = document.getElementById("cloudProgressSummary");
  const modeButtons = [...document.querySelectorAll(".mode-button[data-mode]")];
  let client = null;
  let profileLoadId = 0;
  let currentUserId = null;
  let currentDisplayName = "";
  let friendsCache = [];
  let activeDmFriend = null;
  let dmChannel = null;
  let notificationChannel = null;
  let friendPresence = new Map();
  let presenceTimer = 0;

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
    if ((operation === "signup" || operation === "recovery") && error && (error.status === 429 || /email.{0,30}rate limit|rate limit.{0,30}email|over_email_send_rate_limit/i.test(error.message || ""))) {
      return "Supabase временно ограничил отправку писем: сейчас лимит проекта — 2 письма в час. Подожди сброса лимита; повторные попытки не помогут. Для большего лимита нужен свой SMTP-сервис.";
    }
    if (error && /pending request already exists/i.test(error.message || "")) return "Между вами уже есть ожидающая заявка.";
    if (error && /already friends/i.test(error.message || "")) return "Вы уже друзья.";
    if (error && /rate limit/i.test(error.message || "")) return "Слишком много заявок за короткое время. Попробуй позже.";
    if (error && /friend request unavailable/i.test(error.message || "")) return "Действие недоступно для этого пользователя.";
    if (operation === "login") return "Не удалось войти. Проверь почту и пароль.";
    if (operation === "signup") return "Не удалось создать аккаунт. Проверь данные и попробуй ещё раз.";
    if (operation === "recovery") return "Не удалось отправить ссылку. Проверь адрес почты и настройки Supabase Auth.";
    if (operation === "profile") return "Не удалось сохранить профиль. Проверь никнейм и попробуй ещё раз.";
    if (error && /rate limit/i.test(error.message || "")) return "Слишком много действий за короткое время. Попробуй позже.";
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
    currentDisplayName = profile?.display_name || metadata.display_name || "";
    document.getElementById("profileDisplayName").value = currentDisplayName;
    document.getElementById("profileUsername").value = profile?.username || metadata.username || "";
    document.getElementById("profileBio").value = profile?.bio || "";
    document.getElementById("accountEmail").textContent = user?.email ? `Вошёл как ${user.email}` : "";
  }

  async function showSession(session) {
    if (!session) {
      profileLoadId++;
      currentUserId = null;
      activeDmFriend = null;
      friendsCache = [];
      friendPresence = new Map();
      window.clearInterval(presenceTimer); presenceTimer = 0;
      if (dmChannel && client) void client.removeChannel(dmChannel);
      if (notificationChannel && client) void client.removeChannel(notificationChannel);
      dmChannel = null; notificationChannel = null;
      authPanel.hidden = false;
      profilePanel.hidden = true;
      document.getElementById("friendSearchResults").replaceChildren();
      document.getElementById("friendRequests").replaceChildren();
      document.getElementById("friendsList").replaceChildren();
      document.getElementById("blockedList").replaceChildren();
      document.getElementById("platformEvents").replaceChildren();
      document.getElementById("userNotifications").replaceChildren();
      document.getElementById("directMessages").replaceChildren();
      document.getElementById("dmForm").hidden = true;
      return;
    }

    if (currentUserId && currentUserId !== session.user.id) {
      if (dmChannel && client) void client.removeChannel(dmChannel);
      dmChannel = null; activeDmFriend = null;
    }
    currentUserId = session.user.id;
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
    const { data: isAdmin } = await client.rpc("is_project_admin");
    document.getElementById("adminPanelLink").hidden = isAdmin !== true;
    if (window.PROGRESS && typeof PROGRESS.flushEvents === "function") await PROGRESS.flushEvents(client);
    showMessage("Ты вошёл. Профиль хранится в Supabase.", "success");
    if (notificationChannel && client) void client.removeChannel(notificationChannel);
    notificationChannel=client.channel("notifications:"+currentUserId)
      .on("postgres_changes",{event:"INSERT",schema:"public",table:"user_notifications",filter:`recipient_id=eq.${currentUserId}`},()=>{void loadNotifications();})
      .subscribe((state)=>{if(state==="SUBSCRIBED")void loadNotifications();});
    await Promise.all([loadSocial(), loadPlatformEvents(), loadNotifications(), loadCompetitiveData(), loadCloudProgress()]);
    void heartbeatPresence();
    window.clearInterval(presenceTimer);
    presenceTimer=window.setInterval(()=>{void heartbeatPresence();},30000);
  }

  const progressFieldMap={arcade_total:"arcade100.total",arcade_wins:"arcade100.wins",snake_starts:"snake.starts",snake_wins:"snake.wins",snake_losses:"snake.losses",snake_best:"snake.best",meowl_starts:"meowl.starts",meowl_best:"meowl.best",meowl_feathers:"meowl.feathers",relax_starts:"relax.starts",activity_completions:"activity.completions",activity_done_today:"activity.doneToday",activity_streak:"activity.streak"};
  function numberOrZero(value){const n=Number(value);return Number.isFinite(n)&&n>=0?Math.min(1000000000,Math.floor(n)):0;}
  function safeLocalJson(key,fallback){try{return JSON.parse(localStorage.getItem(key)||"null")||fallback;}catch(_){return fallback;}}
  function buildProgressSummary(){
    const all=window.PROGRESS?PROGRESS.all():{};const summary={};
    Object.keys(progressFieldMap).forEach((field)=>{summary[field]=numberOrZero(all[progressFieldMap[field]]);});
    summary.arcade_passed=Array.isArray(all["arcade100.passed"])?all["arcade100.passed"].filter(x=>typeof x==="string"&&/^[a-z0-9-]{1,48}$/.test(x)).slice(0,100):[];
    summary.arcade_passed_count=summary.arcade_passed.length;
    summary.relax_passed=Array.isArray(all["relax.passed"])?all["relax.passed"].filter(x=>typeof x==="string"&&/^[a-z0-9-]{1,48}$/.test(x)).slice(0,100):[];
    summary.relax_passed_count=summary.relax_passed.length;
    const favorites=safeLocalJson("quiet-relax-favorites",[]);summary.relax_favorites=Array.isArray(favorites)?favorites.filter(x=>typeof x==="string"&&/^[a-z0-9-]{1,48}$/.test(x)).slice(0,100):[];summary.relax_favorites_count=summary.relax_favorites.length;
    const click=safeLocalJson("quiet-click-playground-v1",{});
    summary.click_pet_actions=numberOrZero(click.petCount);summary.click_bubbles=numberOrZero(click.bubblePops);summary.click_spins=numberOrZero(click.spins);
    summary.snake_best=Math.max(summary.snake_best,numberOrZero(localStorage.getItem("quiet-snake-best")));
    summary.meowl_best=Math.max(summary.meowl_best,numberOrZero(localStorage.getItem("meowl-flight-best")));
    return summary;
  }
  function mergeProgressSummary(summary){
    if(!window.PROGRESS||!summary)return;
    Object.entries(progressFieldMap).forEach(([field,key])=>{if(summary[field]!==undefined)PROGRESS.set(key,Math.max(numberOrZero(PROGRESS.get(key)),numberOrZero(summary[field])));});
    [["arcade_passed","arcade100.passed"],["relax_passed","relax.passed"]].forEach(([field,key])=>{if(Array.isArray(summary[field]))summary[field].forEach((id)=>PROGRESS.list(key,id));});
    if(Array.isArray(summary.relax_favorites)){const favorites=new Set(safeLocalJson("quiet-relax-favorites",[]));summary.relax_favorites.forEach((id)=>favorites.add(id));try{localStorage.setItem("quiet-relax-favorites",JSON.stringify([...favorites]));}catch(_){}}
    ["quiet-snake-best","meowl-flight-best"].forEach((key)=>{const field=key==="quiet-snake-best"?"snake_best":"meowl_best";if(summary[field]!==undefined)try{localStorage.setItem(key,String(Math.max(numberOrZero(localStorage.getItem(key)),numberOrZero(summary[field]))));}catch(_){}});
    const click=safeLocalJson("quiet-click-playground-v1",{});
    click.petCount=Math.max(numberOrZero(click.petCount),numberOrZero(summary.click_pet_actions));
    click.bubblePops=Math.max(numberOrZero(click.bubblePops),numberOrZero(summary.click_bubbles));
    click.spins=Math.max(numberOrZero(click.spins),numberOrZero(summary.click_spins));
    try{localStorage.setItem("quiet-click-playground-v1",JSON.stringify(click));}catch(_){}
  }
  function renderCloudProgress(summary,updatedAt){
    cloudProgressSummary.replaceChildren();
    if(!summary){const p=document.createElement("p");p.className="empty-copy";p.textContent="В облаке пока нет прогресса. Нажми синхронизацию, чтобы сохранить игровые счётчики.";cloudProgressSummary.appendChild(p);return;}
    const labels={arcade_total:"Раунды аркады",arcade_wins:"Победы аркады",arcade_passed_count:"Пройдено мини-игр",snake_starts:"Запуски Змейки",snake_wins:"Победы Змейки",snake_losses:"Поражения Змейки",snake_best:"Рекорд Змейки",meowl_starts:"Полёты Meowl",meowl_best:"Дистанция Meowl",meowl_feathers:"Собрано перьев",relax_starts:"Запуски комнаты отдыха",relax_passed_count:"Пройдено занятий",relax_favorites_count:"Избранные занятия",click_pet_actions:"Действия с питомцем",click_bubbles:"Пузырьки",click_spins:"Вращения",activity_completions:"Цели трекера выполнены",activity_done_today:"Цели сегодня",activity_streak:"Текущая серия"};
    Object.entries(labels).forEach(([key,label])=>{const row=document.createElement("div");row.className="social-item";const name=document.createElement("span");name.textContent=label;const value=document.createElement("strong");value.textContent=String(numberOrZero(summary[key]));row.append(name,value);cloudProgressSummary.appendChild(row);});
    const stamp=document.createElement("small");stamp.className="empty-copy";stamp.textContent=updatedAt?"Обновлено: "+new Date(updatedAt).toLocaleString("ru-RU"):"";cloudProgressSummary.appendChild(stamp);
  }
  async function loadCloudProgress(){
    const {data,error}=await client.rpc("get_my_progress");
    if(error){syncStatus.textContent="Облачное сохранение пока недоступно.";return;}
    const row=Array.isArray(data)?data[0]:data;
    if(row?.summary&&syncConsent.checked)mergeProgressSummary(row.summary);
    renderCloudProgress(row?.summary||null,row?.updated_at||null);
  }

  function makeSocialButton(label, action, className = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    if (className) button.className = className;
    button.addEventListener("click", async () => {
      button.disabled = true;
      try { await action(); }
      catch (error) { showMessage(readableError(error, "social"), "error"); }
      finally { button.disabled = false; }
    });
    return button;
  }

  function makeSocialItem(name, handle) {
    const item = document.createElement("div");
    item.className = "social-item";
    const person = document.createElement("div");
    person.className = "social-person";
    const title = document.createElement("strong");
    title.textContent = name || handle || "Игрок";
    const subtitle = document.createElement("small");
    subtitle.textContent = handle ? "@" + handle : "";
    person.append(title, subtitle);
    item.appendChild(person);
    return { item, person };
  }

  async function loadSocial() {
    if (!client || !currentUserId) return;
    const targets = [
      ["friendRequests", "Заявок пока нет."],
      ["friendsList", "Пока нет друзей."],
      ["blockedList", "Список пуст."]
    ];
    targets.forEach(([id, message]) => {
      const empty = document.createElement("p");
      empty.className = "empty-copy";
      empty.textContent = message;
      document.getElementById(id).replaceChildren(empty);
    });
    try {
      const [requests, friends, blocked, presence] = await Promise.all([
        client.rpc("list_friend_requests"),
        client.rpc("list_friends"),
        client.rpc("list_blocked_users"),
        client.rpc("list_friend_presence")
      ]);
      const failure = requests.error || friends.error || blocked.error || presence.error;
      if (failure) {
        showMessage("Не удалось загрузить друзей. Проверь, что миграция списка друзей применена.", "error");
        return;
      }
      friendsCache=friends.data||[];
      friendPresence=new Map((presence.data||[]).map((item)=>[item.user_id,!!item.is_online]));
      renderRequests(requests.data || []);
      renderFriends(friendsCache);
      renderBlocked(blocked.data || []);
    } catch (error) {
      showMessage(readableError(error, "social"), "error");
    }
  }

  function renderRequests(rows) {
    const list = document.getElementById("friendRequests");
    list.replaceChildren();
    if (!rows.length) {
      const empty = document.createElement("p"); empty.className = "empty-copy"; empty.textContent = "Заявок пока нет."; list.appendChild(empty); return;
    }
    rows.forEach((request) => {
      const { item } = makeSocialItem(request.display_name, request.username);
      const actions = document.createElement("div"); actions.className = "social-actions";
      if (request.direction === "incoming") {
        actions.append(
          makeSocialButton("Принять", async () => { const { error } = await client.rpc("respond_friend_request", { p_request_id: request.request_id, p_accept: true }); if (error) showMessage(readableError(error, "social"), "error"); else { showMessage("Теперь вы друзья.", "success"); await loadSocial(); } }),
          makeSocialButton("Отклонить", async () => { const { error } = await client.rpc("respond_friend_request", { p_request_id: request.request_id, p_accept: false }); if (error) showMessage(readableError(error, "social"), "error"); else await loadSocial(); })
        );
      } else {
        const pending = document.createElement("small"); pending.className = "empty-copy"; pending.textContent = "Ожидает ответа"; actions.appendChild(pending);
      }
      item.appendChild(actions); list.appendChild(item);
    });
  }

  async function heartbeatPresence() {
    if(!client||!currentUserId)return;
    await client.rpc("heartbeat_presence");
    const {data,error}=await client.rpc("list_friend_presence");
    if(error)return;
    friendPresence=new Map((data||[]).map((item)=>[item.user_id,!!item.is_online]));
    renderFriends(friendsCache);
  }

  function renderFriends(rows) {
    const list = document.getElementById("friendsList");
    if (activeDmFriend && !rows.some((friend) => friend.id === activeDmFriend.id)) {
      if (dmChannel && client) void client.removeChannel(dmChannel);
      dmChannel = null; activeDmFriend = null; document.getElementById("dmForm").hidden = true;
      document.getElementById("directMessages").replaceChildren();
    }
    const select = document.getElementById("dmFriend");
    const previous = select.value;
    select.replaceChildren();
    rows.forEach((friend) => { const option=document.createElement("option");option.value=friend.id;option.textContent="@"+friend.username+" · "+friend.display_name;select.appendChild(option); });
    select.disabled = rows.length === 0;
    if (rows.some((friend) => friend.id === previous)) select.value = previous;
    list.replaceChildren();
    if (!rows.length) {
      const empty = document.createElement("p"); empty.className = "empty-copy"; empty.textContent = "Пока нет друзей."; list.appendChild(empty); return;
    }
    rows.forEach((friend) => {
      const { item } = makeSocialItem(friend.display_name, friend.username);
      const state=document.createElement("small");state.className="friend-presence";state.textContent=friendPresence.get(friend.id)?"В сети":"Не в сети";
      item.querySelector(".social-person").appendChild(state);
      const actions = document.createElement("div"); actions.className = "social-actions";
      actions.append(
        makeSocialButton("Сообщение", async () => { select.value=friend.id; await openDirectMessages(friend); }),
        makeSocialButton("Убрать", async () => { const { error } = await client.rpc("remove_friend", { p_friend_user_id: friend.id }); if (error) showMessage(readableError(error, "social"), "error"); else { showMessage("Друг удалён из списка.", "success"); await loadSocial(); } }),
        makeSocialButton("Заблокировать", async () => { const { error } = await client.rpc("block_user", { p_target_user_id: friend.id }); if (error) showMessage(readableError(error, "social"), "error"); else { showMessage("Пользователь заблокирован.", "success"); await loadSocial(); } })
      );
      item.appendChild(actions); list.appendChild(item);
    });
  }

  function renderBlocked(rows) {
    const list = document.getElementById("blockedList");
    list.replaceChildren();
    if (!rows.length) {
      const empty = document.createElement("p"); empty.className = "empty-copy"; empty.textContent = "Список пуст."; list.appendChild(empty); return;
    }
    rows.forEach((user) => {
      const { item } = makeSocialItem(user.display_name, user.username);
      const actions = document.createElement("div"); actions.className = "social-actions";
      actions.appendChild(makeSocialButton("Разблокировать", async () => { const { error } = await client.rpc("unblock_user", { p_target_user_id: user.id }); if (error) showMessage(readableError(error, "social"), "error"); else { showMessage("Пользователь разблокирован.", "success"); await loadSocial(); } }));
      item.appendChild(actions); list.appendChild(item);
    });
  }

  async function openDirectMessages(friend) {
    if (!friend || !currentUserId) return;
    activeDmFriend = friend;
    document.getElementById("dmForm").hidden = false;
    await loadDirectMessages();
    if (dmChannel) await client.removeChannel(dmChannel);
    dmChannel = client.channel("direct:" + currentUserId + ":" + friend.id)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages", filter: `sender_id=eq.${currentUserId}` }, () => { void loadDirectMessages(); })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages", filter: `recipient_id=eq.${currentUserId}` }, () => { void loadDirectMessages(); })
      .subscribe((state) => { if (state === "SUBSCRIBED") void loadDirectMessages(); });
  }

  async function loadDirectMessages() {
    const list = document.getElementById("directMessages");
    if (!activeDmFriend || !currentUserId) {
      list.replaceChildren();
      const empty=document.createElement("p");empty.className="empty-copy";empty.textContent="Выбери друга, чтобы открыть чат.";list.appendChild(empty);return;
    }
    const [sent, received] = await Promise.all([
      client.from("direct_messages").select("id,sender_id,body,created_at").eq("sender_id",currentUserId).eq("recipient_id",activeDmFriend.id).order("created_at",{ascending:true}).limit(100),
      client.from("direct_messages").select("id,sender_id,body,created_at").eq("sender_id",activeDmFriend.id).eq("recipient_id",currentUserId).order("created_at",{ascending:true}).limit(100)
    ]);
    list.replaceChildren();
    const error=sent.error||received.error;
    if(error){const empty=document.createElement("p");empty.className="empty-copy";empty.textContent="Не удалось загрузить переписку.";list.appendChild(empty);return;}
    const messages=[...(sent.data||[]),...(received.data||[])].sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
    if(!messages.length){const empty=document.createElement("p");empty.className="empty-copy";empty.textContent="Начни разговор — отправь первое сообщение.";list.appendChild(empty);return;}
    messages.forEach((message)=>{
      const item=document.createElement("article");item.className="dm-message"+(message.sender_id===currentUserId?" own":"");
      const who=document.createElement("strong");who.textContent=message.sender_id===currentUserId?"Ты":activeDmFriend.display_name;
      const body=document.createElement("p");body.textContent=message.body;
      const time=document.createElement("time");time.dateTime=message.created_at;time.textContent=new Date(message.created_at).toLocaleString("ru-RU");
      item.append(who,body,time);list.appendChild(item);
    });
    list.scrollTop=list.scrollHeight;
  }

  async function loadNotifications() {
    if(!client||!currentUserId)return;
    const list=document.getElementById("userNotifications");
    const {data,error}=await client.rpc("list_notifications",{p_limit:50});
    list.replaceChildren();
    if(error){const empty=document.createElement("p");empty.className="empty-copy";empty.textContent="Уведомления временно недоступны.";list.appendChild(empty);return;}
    if(!data?.length){const empty=document.createElement("p");empty.className="empty-copy";empty.textContent="Новых уведомлений нет.";list.appendChild(empty);return;}
    const labels={friend_request:"Заявка в друзья",friend_accepted:"Дружба подтверждена",direct_message:"Личное сообщение",room_invite:"Приглашение в комнату",achievement:"Достижение получено"};
    data.forEach((notice)=>{
      const item=document.createElement("article");item.className="social-item platform-event";
      const copy=document.createElement("div");copy.className="social-person";
      const title=document.createElement("strong");title.textContent=labels[notice.kind]||"Уведомление";
      const body=document.createElement("span");body.className="event-copy";body.textContent=notice.actor_name?`${notice.actor_name}: ${notice.body}`:notice.body;
      const time=document.createElement("small");time.textContent=new Date(notice.created_at).toLocaleString("ru-RU");
      copy.append(title,body,time);item.appendChild(copy);
      if(notice.kind==="room_invite"&&notice.entity_id){const link=document.createElement("a");link.className="notification-link";link.href="../rooms/?invite="+encodeURIComponent(notice.entity_id);link.textContent="Открыть комнату";item.appendChild(link);}
      if(!notice.read_at)item.appendChild(makeSocialButton("Прочитано",async()=>{const {error:readError}=await client.rpc("mark_notification_read",{p_notification_id:notice.notification_id});if(readError)showMessage("Не удалось отметить уведомление прочитанным.","error");else await loadNotifications();}));
      list.appendChild(item);
    });
  }

  async function searchFriends(query) {
    const results = document.getElementById("friendSearchResults");
    results.replaceChildren();
    const term = query.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(term)) {
      const empty = document.createElement("p"); empty.className = "empty-copy"; empty.textContent = "Введи не менее 3 символов никнейма."; results.appendChild(empty); return;
    }
    const { data, error } = await client.rpc("search_profiles", { p_query: term });
    if (error) { showMessage("Поиск игроков временно недоступен. Проверь миграцию друзей.", "error"); return; }
    if (!data?.length) {
      const empty = document.createElement("p"); empty.className = "empty-copy"; empty.textContent = "Игроки не найдены."; results.appendChild(empty); return;
    }
    data.forEach((user) => {
      const { item } = makeSocialItem(user.display_name, user.username);
      const actions = document.createElement("div"); actions.className = "social-actions";
      actions.append(
        makeSocialButton("Добавить", async () => { const { error: requestError } = await client.rpc("send_friend_request", { p_target_user_id: user.id }); if (requestError) showMessage(readableError(requestError, "social"), "error"); else { showMessage("Заявка отправлена.", "success"); await loadSocial(); } }),
        makeSocialButton("Заблокировать", async () => { const { error: blockError } = await client.rpc("block_user", { p_target_user_id: user.id }); if (blockError) showMessage(readableError(blockError, "social"), "error"); else { showMessage("Пользователь заблокирован.", "success"); results.replaceChildren(); await loadSocial(); } })
      );
      item.appendChild(actions); results.appendChild(item);
    });
  }

  async function loadPlatformEvents() {
    if (!client || !currentUserId) return;
    const list = document.getElementById("platformEvents");
    const { data, error } = await client.rpc("my_platform_events", { p_limit: 50 });
    list.replaceChildren();
    if (error) {
      const empty = document.createElement("p"); empty.className="empty-copy"; empty.textContent="События сейчас недоступны."; list.appendChild(empty); return;
    }
    if (!data?.length) {
      const empty = document.createElement("p"); empty.className="empty-copy"; empty.textContent="Новых событий нет."; list.appendChild(empty); return;
    }
    data.forEach((event) => {
      const item = document.createElement("article"); item.className="social-item platform-event";
      const copy = document.createElement("div"); copy.className="social-person";
      const title = document.createElement("strong"); title.textContent=event.title;
      const body = document.createElement("span"); body.className="event-copy"; body.textContent=event.body;
      const meta = document.createElement("small"); meta.textContent=`${event.event_type} · ${new Date(event.starts_at).toLocaleDateString("ru-RU")}`;
      copy.append(title,body,meta); item.appendChild(copy);
      if (!event.is_read) item.appendChild(makeSocialButton("Прочитано", async () => {
        const { error: readError } = await client.rpc("mark_platform_event_read", { p_event_id: event.event_id });
        if (readError) showMessage("Не удалось отметить событие прочитанным.", "error");
        else await loadPlatformEvents();
      }));
      list.appendChild(item);
    });
  }

  async function loadCompetitiveData() {
    if(!client||!currentUserId)return;
    const statsNode=document.getElementById("verifiedGameStats");
    const achievementsNode=document.getElementById("myAchievements");
    const leaderboardNode=document.getElementById("tttLeaderboard");
    const [stats,achievements,leaderboard]=await Promise.all([
      client.rpc("my_verified_game_stats"),
      client.rpc("my_achievements"),
      client.rpc("ttt_leaderboard",{p_limit:20})
    ]);
    [statsNode,achievementsNode,leaderboardNode].forEach((node)=>node.replaceChildren());
    if(stats.error||achievements.error||leaderboard.error){
      const empty=document.createElement("p");empty.className="empty-copy";empty.textContent="Статистика и таблица лидеров пока недоступны.";statsNode.appendChild(empty);return;
    }
    const rows=stats.data||[];
    if(!rows.length){const empty=document.createElement("p");empty.className="empty-copy";empty.textContent="Серверно проверенные результаты появятся после первой сетевой партии.";statsNode.appendChild(empty);}
    rows.forEach((row)=>{
      const item=document.createElement("div");item.className="social-item";
      const copy=document.createElement("div");copy.className="social-person";
      const title=document.createElement("strong");title.textContent="Крестики-нолики";
      const detail=document.createElement("small");detail.textContent=`Матчи: ${row.matches} · Победы: ${row.wins} · Ничьи: ${row.draws} · Очки: ${row.points}`;
      copy.append(title,detail);item.appendChild(copy);statsNode.appendChild(item);
    });
    if(!(achievements.data||[]).length){const empty=document.createElement("p");empty.className="empty-copy";empty.textContent="Пока нет достижений.";achievementsNode.appendChild(empty);}
    (achievements.data||[]).forEach((achievement)=>{
      const item=document.createElement("div");item.className="social-item";
      const copy=document.createElement("div");copy.className="social-person";
      const title=document.createElement("strong");title.textContent=achievement.title;
      const detail=document.createElement("small");detail.textContent=achievement.description;
      copy.append(title,detail);item.appendChild(copy);achievementsNode.appendChild(item);
    });
    if(!(leaderboard.data||[]).length){const empty=document.createElement("p");empty.className="empty-copy";empty.textContent="Пока нет завершённых матчей.";leaderboardNode.appendChild(empty);}
    (leaderboard.data||[]).forEach((player,index)=>{
      const item=document.createElement("div");item.className="social-item";
      const copy=document.createElement("div");copy.className="social-person";
      const title=document.createElement("strong");title.textContent=`${index+1}. ${player.display_name} (@${player.username})${player.user_id===currentUserId?" · ты":""}`;
      const detail=document.createElement("small");detail.textContent=`${player.points} очков · ${player.wins} побед · ${player.matches} матчей`;
      copy.append(title,detail);item.appendChild(copy);leaderboardNode.appendChild(item);
    });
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
      const { data: available, error: lookupError } = await client.rpc("is_username_available", { p_username: username });
      if (lookupError) {
        showMessage(readableError(lookupError, "profile"), "error");
        return;
      }
      if (!available) {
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

  document.getElementById("friendSearchForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('[type="submit"]');
    await setBusy(button, () => searchFriends(document.getElementById("friendSearch").value));
  });
  document.getElementById("dmFriend").addEventListener("change", () => {
    const friend = friendsCache.find((item) => item.id === document.getElementById("dmFriend").value);
    if (friend) void openDirectMessages(friend);
  });
  document.getElementById("dmForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!activeDmFriend) return;
    const input = document.getElementById("dmInput");
    const body = input.value.trim();
    if (!body) return;
    const button = event.currentTarget.querySelector('[type="submit"]');
    await setBusy(button, async () => {
      const { error } = await client.rpc("send_direct_message", { p_recipient_id: activeDmFriend.id, p_body: body });
      if (error) showMessage(readableError(error, "social"), "error");
      else { input.value = ""; await loadDirectMessages(); }
    });
  });

  try { syncConsent.checked = localStorage.getItem("tihiy-khod-progress-sync-consent") === "1"; } catch (_) {}
  syncButton.disabled = !syncConsent.checked;
  syncConsent.addEventListener("change", () => {
    try { localStorage.setItem("tihiy-khod-progress-sync-consent", syncConsent.checked ? "1" : "0"); } catch (_) {}
    syncButton.disabled = !syncConsent.checked;
    if (syncConsent.checked) void loadCloudProgress();
  });
  syncButton.addEventListener("click", async () => {
    if (!syncConsent.checked) return;
    await setBusy(syncButton, async () => {
      syncStatus.textContent = "Сохраняю выбранные игровые счётчики…";
      const { error } = await client.rpc("save_my_progress", { p_summary: buildProgressSummary() });
      if (error) { syncStatus.textContent = "Не удалось синхронизировать. Проверь применение миграции и подключение."; return; }
      syncStatus.textContent = "Игровой прогресс синхронизирован.";
      await loadCloudProgress();
    });
  });

  setup();
})();
