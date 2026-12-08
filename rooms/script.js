(() => {
  "use strict";
  const config = window.TIHIY_SUPABASE_CONFIG;
  const statusEl = document.getElementById("status");
  const lobby = document.getElementById("lobby");
  const roomView = document.getElementById("roomView");
  let client = null;
  let user = null;
  let activeRoom = null;
  let channel = null;
  let heartbeat = 0;
  let globalPresenceHeartbeat = 0;
  let inviteNotificationChannel = null;
  let loggedCompletion = false;
  let refreshPending = false;

  function status(text, error = false) {
    statusEl.textContent = text || "";
    statusEl.dataset.error = String(error);
  }
  function rpcError(error) {
    const message = (error && error.message) || "";
    if (/room not found/i.test(message)) return "Комната не найдена или уже закрыта.";
    if (/room is full/i.test(message)) return "В комнате уже есть два игрока.";
    if (/not your turn/i.test(message)) return "Сейчас ход другого игрока.";
    if (/cell is occupied/i.test(message)) return "Эта клетка уже занята.";
    if (/rate limit/i.test(message)) return "Слишком много сообщений. Подожди немного.";
    return "Не удалось выполнить действие. Проверь подключение и повтори.";
  }

  async function loadOpenRooms() {
    const list = document.getElementById("openRooms");
    const { data, error } = await client.rpc("list_open_rooms");
    list.replaceChildren();
    if (error) { const e=document.createElement("p");e.className="empty";e.textContent="Список комнат временно недоступен.";list.append(e);return; }
    if (!data?.length) { const e=document.createElement("p");e.className="empty";e.textContent="Открытых комнат пока нет.";list.append(e);return; }
    data.forEach((room) => {
      const item=document.createElement("div");item.className="room-item";
      const copy=document.createElement("div");const code=document.createElement("strong");code.textContent=room.room_code;
      const host=document.createElement("small");host.textContent="Хозяин: "+room.host_name;copy.append(code,host);
      const join=document.createElement("button");join.type="button";join.textContent="Подключиться";
      join.addEventListener("click",()=>void joinRoom(room.room_code));item.append(copy,join);list.append(item);
    });
  }

  async function loadRoomInvites() {
    const list=document.getElementById("roomInvitations");
    const {data,error}=await client.rpc("list_room_invitations");
    list.replaceChildren();
    if(error){const empty=document.createElement("p");empty.className="empty";empty.textContent="Приглашения временно недоступны.";list.append(empty);return;}
    if(!data?.length){const empty=document.createElement("p");empty.className="empty";empty.textContent="Новых приглашений нет.";list.append(empty);return;}
    data.forEach((invite)=>{
      const item=document.createElement("div");item.className="room-item";
      const copy=document.createElement("div");const title=document.createElement("strong");title.textContent=invite.room_code;
      const host=document.createElement("small");host.textContent=`${invite.inviter_name} (@${invite.inviter_username}) пригласил в крестики-нолики`;
      copy.append(title,host);
      const actions=document.createElement("div");actions.className="invite-actions";
      const accept=document.createElement("button");accept.type="button";accept.textContent="Принять";accept.addEventListener("click",()=>void acceptInvitation(invite.invitation_id));
      const decline=document.createElement("button");decline.type="button";decline.className="secondary";decline.textContent="Отклонить";decline.addEventListener("click",async()=>{const {error:err}=await client.rpc("decline_room_invitation",{p_invitation_id:invite.invitation_id});if(err)status(rpcError(err),true);else await loadRoomInvites();});
      actions.append(accept,decline);item.append(copy,actions);list.append(item);
    });
  }

  async function acceptInvitation(invitationId) {
    const {data,error}=await client.rpc("accept_room_invitation",{p_invitation_id:invitationId});
    if(error){status(rpcError(error),true);await loadRoomInvites();return;}
    const room=Array.isArray(data)?data[0]:data;
    await enterRoom(room.room_id);
    history.replaceState(null,"",location.pathname);
  }

  async function loadInviteFriends() {
    const select=document.getElementById("inviteFriendSelect");
    const {data,error}=await client.rpc("list_friends");
    select.replaceChildren();
    if(error||!data?.length){const option=document.createElement("option");option.value="";option.textContent="Нет доступных друзей";select.append(option);return;}
    data.forEach((friend)=>{const option=document.createElement("option");option.value=friend.id;option.textContent="@"+friend.username+" · "+friend.display_name;select.append(option);});
  }

  async function sendRoomInvite(event) {
    event.preventDefault();
    if(!activeRoom)return;
    const friendId=document.getElementById("inviteFriendSelect").value;
    if(!friendId){status("Выбери друга для приглашения.",true);return;}
    const button=event.currentTarget.querySelector("button");button.disabled=true;
    try{
      const {error}=await client.rpc("invite_friend_to_room",{p_room_id:activeRoom,p_friend_id:friendId});
      if(error)status(rpcError(error),true);else status("Приглашение отправлено.");
    }finally{button.disabled=false;}
  }

  async function enterRoom(roomId) {
    activeRoom=roomId;loggedCompletion=false;lobby.hidden=true;roomView.hidden=false;
    status("Подключаюсь к комнате…");
    await refreshRoom();await loadMessages();await loadInviteFriends();
    if (channel) await client.removeChannel(channel);
    channel=client.channel("room:"+roomId);
    ["room_members","room_game_state","game_rooms","room_messages"].forEach((table) => {
      const filter=table==="game_rooms"?`id=eq.${roomId}`:`room_id=eq.${roomId}`;
      channel.on("postgres_changes",{event:"*",schema:"public",table,filter},()=>{void scheduleRefresh();});
    });
    channel.subscribe((state)=>{if(state==="SUBSCRIBED"){status("Связь с комнатой установлена.");void scheduleRefresh();}});
    window.clearInterval(heartbeat);
    heartbeat=window.setInterval(()=>{if(activeRoom)void client.rpc("ping_room",{p_room_id:activeRoom});},20000);
  }

  async function scheduleRefresh() {
    if(refreshPending)return;refreshPending=true;
    try { await Promise.all([refreshRoom(),loadMessages()]); }
    finally { refreshPending=false; }
  }

  async function refreshRoom() {
    if(!activeRoom)return;
    const {data,error}=await client.rpc("get_room_snapshot",{p_room_id:activeRoom});
    if(error){status("Не удалось обновить комнату. Возможно, тебя удалили из неё.",true);return;}
    const room=Array.isArray(data)?data[0]:data;
    if(!room)return;
    document.getElementById("currentCode").textContent=room.room_code;
    const me=room.members.find((member)=>member.id===user.id);
    document.getElementById("roomStatus").textContent=room.status==="waiting"?"Ждём второго игрока…":room.status==="finished"?(room.winner_id?room.winner_id===user.id?"Ты выиграл.":"Победил соперник.":"Ничья."):"Игра началась. Сервер проверяет очередь ходов.";
    const inviteForm=document.getElementById("inviteFriendForm");
    inviteForm.hidden=!(room.status==="waiting"&&room.host_id===user.id&&room.members.length<2);
    const playerList=document.getElementById("players");playerList.replaceChildren();
    room.members.forEach((member)=>{
      const row=document.createElement("div");row.className="player-item";
      const name=document.createElement("span");
      const dot=document.createElement("i");dot.className=member.online?"online-dot":"offline-dot";
      name.append(dot,document.createTextNode(`${member.display_name} · ${member.player_number===1?"X":"O"}${member.id===user.id?" · ты":""}`));
      const handle=document.createElement("small");handle.textContent="@"+member.username;row.append(name,handle);playerList.append(row);
    });
    const board=document.getElementById("board");board.replaceChildren();
    room.board.forEach((value,index)=>{
      const cell=document.createElement("button");cell.type="button";cell.className="cell";cell.setAttribute("role","gridcell");
      cell.setAttribute("aria-label",value?`Клетка ${index+1}: ${value===1?"X":"O"}`:`Пустая клетка ${index+1}`);
      cell.textContent=value===1?"X":value===2?"O":"";
      cell.disabled=room.status!=="playing"||room.current_turn!==user.id||value!==0;
      cell.addEventListener("click",async()=>{cell.disabled=true;const {error:moveError}=await client.rpc("make_ttt_move",{p_room_id:activeRoom,p_cell:index});if(moveError)status(rpcError(moveError),true);await refreshRoom();});
      board.appendChild(cell);
    });
    const turn=room.current_turn===user.id?"Твой ход.":room.current_turn?"Ход соперника.":"Партия завершена.";
    document.getElementById("turnLabel").textContent=turn;
    if(room.status==="playing"&&!stateStarted){stateStarted=true;if(window.PROGRESS){const seen=PROGRESS.list("rooms.started");if(seen.indexOf(room.room_id)<0){PROGRESS.list("rooms.started",room.room_id);PROGRESS.event("game_started","tic-tac-toe");}}}
    if(room.status==="finished"&&!loggedCompletion){loggedCompletion=true;if(window.PROGRESS){const seen=PROGRESS.list("rooms.finished");if(seen.indexOf(room.room_id)<0){PROGRESS.list("rooms.finished",room.room_id);PROGRESS.event("game_completed","tic-tac-toe");if(room.winner_id===user.id)PROGRESS.event("score_reported","tic-tac-toe",1);}}}
  }

  async function loadMessages() {
    if(!activeRoom)return;
    const {data,error}=await client.from("room_messages").select("id,sender_id,body,created_at").eq("room_id",activeRoom).order("created_at",{ascending:true}).limit(100);
    if(error)return;
    const list=document.getElementById("messages");list.replaceChildren();
    const snapshot=await client.rpc("get_room_snapshot",{p_room_id:activeRoom});
    const names=new Map((snapshot.data?.[0]?.members||[]).map((m)=>[m.id,m.display_name]));
    (data||[]).forEach((message)=>{
      const item=document.createElement("article");item.className="chat-message";
      const name=document.createElement("strong");name.textContent=names.get(message.sender_id)||"Игрок";
      const body=document.createElement("span");body.textContent=message.body;
      const time=document.createElement("time");time.dateTime=message.created_at;time.textContent=new Date(message.created_at).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"});
      item.append(name,body,time);list.appendChild(item);
    });
    list.scrollTop=list.scrollHeight;
  }

  async function createRoom(event) {
    event.preventDefault();
    const {data,error}=await client.rpc("create_game_room",{p_private:document.getElementById("privateRoom").checked});
    if(error){status(rpcError(error),true);return;}
    const room=Array.isArray(data)?data[0]:data;
    await enterRoom(room.room_id);
  }
  async function joinRoom(code) {
    const {data,error}=await client.rpc("join_game_room",{p_room_code:String(code||"").trim().toUpperCase()});
    if(error){status(rpcError(error),true);return;}
    const room=Array.isArray(data)?data[0]:data;await enterRoom(room.room_id);
  }

  async function init() {
    if(!config||!window.supabase?.createClient){status("Не загрузился клиент Supabase.",true);return;}
    client=window.supabase.createClient(config.url,config.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:"pkce"}});
    const {data,error}=await client.auth.getSession();
    if(error||!data.session){document.getElementById("signInHint").hidden=false;status("Войди, чтобы создавать и открывать комнаты.");return;}
    user=data.session.user;lobby.hidden=false;status("Подключён как игрок.");
    await client.rpc("heartbeat_presence");
    globalPresenceHeartbeat=window.setInterval(()=>{void client.rpc("heartbeat_presence");},30000);
    if(inviteNotificationChannel)await client.removeChannel(inviteNotificationChannel);
    inviteNotificationChannel=client.channel("room-notices:"+user.id)
      .on("postgres_changes",{event:"INSERT",schema:"public",table:"user_notifications",filter:`recipient_id=eq.${user.id}`},()=>{void loadRoomInvites();})
      .subscribe((state)=>{if(state==="SUBSCRIBED")void loadRoomInvites();});
    await Promise.all([loadOpenRooms(),loadRoomInvites()]);
    const invitationId=new URLSearchParams(location.search).get("invite");
    if(invitationId)await acceptInvitation(invitationId);
  }

  document.getElementById("createRoomForm").addEventListener("submit",(event)=>void createRoom(event));
  document.getElementById("inviteFriendForm").addEventListener("submit",(event)=>void sendRoomInvite(event));
  document.getElementById("joinRoomForm").addEventListener("submit",(event)=>{event.preventDefault();void joinRoom(document.getElementById("roomCode").value);});
  document.getElementById("messageForm").addEventListener("submit",async(event)=>{
    event.preventDefault();const input=document.getElementById("messageInput");const body=input.value.trim();if(!body||!activeRoom)return;
    const button=event.currentTarget.querySelector("button");button.disabled=true;
    try{const {error}=await client.rpc("send_room_message",{p_room_id:activeRoom,p_body:body});if(error)status(rpcError(error),true);else{input.value="";await loadMessages();}}
    finally{button.disabled=false;}
  });
  document.getElementById("leaveRoom").addEventListener("click",async()=>{
    if(!activeRoom)return;const id=activeRoom;
    if(channel){await client.removeChannel(channel);channel=null;}window.clearInterval(heartbeat);activeRoom=null;
    const {error}=await client.rpc("leave_game_room",{p_room_id:id});roomView.hidden=true;lobby.hidden=false;
    status(error?rpcError(error):"Ты покинул комнату.",!!error);await loadOpenRooms();
  });
  document.getElementById("copyCode").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(document.getElementById("currentCode").textContent);status("Код комнаты скопирован.");}catch(_){status("Не удалось скопировать код. Выдели его вручную.",true);}});
  window.addEventListener("beforeunload",()=>{window.clearInterval(heartbeat);window.clearInterval(globalPresenceHeartbeat);if(channel&&client)void client.removeChannel(channel);if(inviteNotificationChannel&&client)void client.removeChannel(inviteNotificationChannel);});
  let stateStarted=false;
  void init();
})();
