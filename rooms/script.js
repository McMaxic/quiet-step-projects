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

  async function enterRoom(roomId) {
    activeRoom=roomId;loggedCompletion=false;lobby.hidden=true;roomView.hidden=false;
    status("Подключаюсь к комнате…");
    await refreshRoom();await loadMessages();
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
    user=data.session.user;lobby.hidden=false;status("Подключён как игрок.");await loadOpenRooms();
  }

  document.getElementById("createRoomForm").addEventListener("submit",(event)=>void createRoom(event));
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
  window.addEventListener("beforeunload",()=>{window.clearInterval(heartbeat);if(channel&&client)void client.removeChannel(channel);});
  let stateStarted=false;
  void init();
})();
