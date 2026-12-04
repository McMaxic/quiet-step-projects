(() => {
  "use strict";

  const palettes = ["#aab18b", "#8da9a6", "#c3b58d", "#ae9bb3", "#c19b7f", "#9cae9c"];
  function boxTile(x,y,color){ctx.fillStyle=color;ctx.fillRect(x-58,y-58,116,116);}
  const groups = [
    { engine:"breath", category:"breath", categoryLabel:"ДЫХАНИЕ", icon:"◯", accent:"#aab18b", controls:"Следи за кругом · кликни в удобный момент", games:[
      ["Утренний туман","Медленно следуй за расширением и сжатием круга.","Вдох — круг растёт, выдох — становится меньше."],
      ["Мягкий квадрат","Углы квадрата плавно превращаются в круг.","Наблюдай за движением формы и дыши в своём ритме."],
      ["Лунное дыхание","Луна медленно появляется и скрывается за облаком.","Попробуй вдохнуть, пока луна видна, и выдохнуть, пока она прячется."],
      ["Тихий океан","Волна подходит к берегу и отступает.","Следи за береговой линией — никаких правильных темпов нет."],
      ["Нежный круг","Несколько прозрачных кругов расходятся от центра.","Смотри на один круг и отпускай лишние мысли."],
    ]},
    { engine:"ripple", category:"water", categoryLabel:"ВОДА", icon:"≈", accent:"#8da9a6", controls:"Кликни или коснись воды", games:[
      ["Капля на озере","Оставляй круги на тихой воде одним лёгким касанием.","Кольца будут мягко исчезать сами."],
      ["Дождь на пруду","Создавай маленький дождь из кругов на поверхности пруда.","Можно просто смотреть, как волны встречаются."],
      ["Лунная заводь","Прикоснись к отражению луны и наблюдай за рябью.","Никаких очков — только тихая вода."],
      ["Круги и тишина","Поставь несколько точек на воде и дождись, пока круги затихнут.","Начни новую волну, когда захочется."],
      ["Тёплый дождь","Медленно стучи по воде, создавая широкие волны.","Чем мягче касание, тем нежнее круги."],
    ]},
    { engine:"draw", category:"art", categoryLabel:"РИСОВАНИЕ", icon:"⌁", accent:"#c19b7f", controls:"Зажми и веди мышью или пальцем", games:[
      ["Линии облаков","Рисуй спокойные линии поверх вечернего неба.","Каждый штрих постепенно растворяется."],
      ["Сад из точек","Расставляй точки, из которых вырастают тонкие ветви.","Заполни холст так, как хочется."],
      ["Тёплые круги","Оставляй полупрозрачные круги разных размеров.","Круги складываются в мягкую абстракцию."],
      ["Письмо ветру","Нарисуй одну непрерывную линию и отпусти её плыть.","Движение кисти превращается в ветер."],
      ["Акварельный берег","Раскрась поверхность спокойными полупрозрачными пятнами.","Можно начать заново в любой момент."],
    ]},
    { engine:"constellation", category:"nature", categoryLabel:"ЗВЁЗДЫ", icon:"✧", accent:"#ae9bb3", controls:"Соединяй точки по порядку", games:[
      ["Созвездие Лиса","Соедини звёзды и открой фигуру созвездия.","Линии будут светиться и медленно угасать."],
      ["Созвездие Кита","Проложи путь по точкам, чтобы нарисовать кита.","Не нужно спешить — звёзды дождутся."],
      ["Северный огонёк","Найди короткий путь от первой звезды к последней.","Следуй за редкими огнями в небе."],
      ["Звёздная нить","Проведи линию через все точки одним маршрутом.","В конце появится тонкий световой узор."],
      ["Тихая галактика","Собери звёзды в дугу, начиная с самой тусклой.","Расположи точки по мягкому изгибу."],
    ]},
    { engine:"pairs", category:"puzzle", categoryLabel:"ПАЗЛЫ", icon:"◇", accent:"#9cae9c", controls:"Открывай карточки и ищи пары", games:[
      ["Пары ракушек","Найди одинаковые ракушки на перевёрнутых карточках.","Поле небольшое, можно запоминать без спешки."],
      ["Тени листьев","Соедини лист и его мягкую тень.","Пары похожи по силуэту, но отличаются оттенком."],
      ["Камешки у берега","Открой два камешка с одинаковым узором.","Найденные пары остаются видимыми."],
      ["Птичьи перья","Найди пары перьев одного цвета.","Цвета спокойные и легко различимые."],
      ["Морские находки","Собери пары морских символов и очисти поле.","Можно играть столько раз, сколько хочется."],
    ]},
    { engine:"petals", category:"nature", categoryLabel:"ЛЕПЕСТКИ", icon:"❀", accent:"#c19b7f", controls:"Кликай по лепесткам, пока они плывут", games:[
      ["Лепесток по ветру","Лови лепестки, медленно плывущие через экран.","Ничего страшного, если какой-то улетит."],
      ["Снежное кружение","Касайся снежинок и смотри, как они тают.","Каждая снежинка оставляет короткий след."],
      ["Пух одуванчика","Собирай пушинки, которые поднимаются вверх.","Их движение меняется от лёгкого ветра."],
      ["Тихие светлячки","Коснись огонька, чтобы он мягко погас.","Поймай несколько светлячков на тёмном фоне."],
      ["Осенний листопад","Перетаскивай листья в корзину у нижнего края.","Листья можно аккуратно вернуть на место и попробовать снова."],
    ]},
    { engine:"garden", category:"nature", categoryLabel:"САД", icon:"♧", accent:"#aab18b", controls:"Кликай на пустые места, чтобы посадить цветок", games:[
      ["Маленький сад","Выращивай цветы в тех местах, которые тебе нравятся.","Касайся пустых участков — и смотри, как раскрываются бутоны."],
      ["Сад после дождя","Посади несколько ростков и полей их лёгким касанием.","Цветы раскрываются постепенно."],
      ["Лунные растения","Размести светящиеся, но мягкие ночные цветы.","Собери свой тихий ночной сад."],
      ["Три горшка","Выбери места для трёх растений и наблюдай за ростом.","Каждое растение развивается по-своему."],
      ["Сад бабочек","Создай поляну, куда прилетят маленькие бабочки.","Бабочки появляются рядом с распустившимися цветами."],
    ]},
    { engine:"sand", category:"art", categoryLabel:"ПЕСОК", icon:"⌁", accent:"#c3b58d", controls:"Веди пальцем или мышью, рисуя по песку", games:[
      ["Рисунок на песке","Проводи линии по мягкому песку и наблюдай за волнами.","Каждый новый штрих медленно сглаживается."],
      ["Сад камней","Расставляй камни и рисуй вокруг них круги.","Можно менять узор сколько угодно раз."],
      ["Круги прибоя","Нарисуй несколько больших кругов, будто их оставил прилив.","Песок сам завершит узор."],
      ["Тихие дорожки","Проложи извилистую дорожку через песчаное поле.","Следы не нужно стирать вручную."],
      ["Береговая линия","Нарисуй край моря одним плавным движением.","Волна мягко повторит твою линию."],
    ]},
    { engine:"tiles", category:"puzzle", categoryLabel:"ПЛИТКИ", icon:"▦", accent:"#8da9a6", controls:"Нажимай плитки, поворачивая их", games:[
      ["Ручей в саду","Поверни плитки, чтобы соединить ручей от начала до конца.","Вода течёт только по совпавшим линиям."],
      ["Путь лунного света","Собери отражённый путь света через зеркало-плитки.","Каждое нажатие поворачивает плитку."],
      ["Тропинка среди травы","Поверни углы дорожки, чтобы создать непрерывный маршрут.","Не торопись, все части на месте."],
      ["Окна маяка","Поверни ставни, чтобы провести луч через все окна.","Свет меняет направление на каждой плитке."],
      ["Тихий водопад","Соедини капли сверху с бассейном внизу.","Найди непрерывную линию воды."],
    ]},
    { engine:"lightpath", category:"puzzle", categoryLabel:"СВЕТ", icon:"✧", accent:"#ae9bb3", controls:"Поворачивай зеркала кликом", games:[
      ["Лунный луч","Поверни зеркала так, чтобы луч достиг луны.","Луч покажет путь после каждого поворота."],
      ["Свеча у окна","Направь свет свечи к окну через несколько зеркал.","Найди нужные углы отражения."],
      ["Звёздный сигнал","Соедини световые точки отражённым лучом.","Ничего не взорвётся — можно спокойно искать."],
      ["Тёплый фонарь","Поверни отражатели, чтобы осветить маленький дом.","Дом загорается, когда луч попадает в цель."],
      ,"Помоги светлячку найти выход, направляя мягкий свет.","Плитки вращаются по одному щелчку."],
    ]},
    { engine:"shore", category:"nature", categoryLabel:"БЕРЕГ", icon:"☼", accent:"#c3b58d", controls:"Только наблюдай · ничего не нужно нажимать", games:[
      ["Камень у моря","На тёплом берегу лежит гладкий камень, а солнце медленно садится над морем.","Пассивная сцена без задач и управления — просто смотри на море."]
    ]},
  ];

  const games=[];
  groups.forEach((group,groupIndex)=>group.games.forEach(([title,description,subtext],index)=>games.push({id:`${group.engine}-${index}`,number:games.length+1,title,description,detail:subtext,engine:group.engine,category:group.category,categoryLabel:group.categoryLabel,icon:group.icon,accent:group.accent,variant:index,controls:group.controls})));
  const categoryInfo={all:"Все",breath:"Дыхание",water:"Вода",art:"Рисование",nature:"Природа",puzzle:"Пазлы",favorites:"Избранное"};
  const grid=document.getElementById("relaxGrid");
  const search=document.getElementById("searchInput");
  const count=document.getElementById("resultsCount");
  const empty=document.getElementById("emptyState");
  const dialog=document.getElementById("playDialog");
  const canvas=document.getElementById("experienceCanvas");
  const ctx=canvas.getContext("2d");
  const W=canvas.width,H=canvas.height;
  let filter="all", favorites=new Set(), current=null, state="ready", raf=0, last=0, elapsed=0, strokes=[], particles=[], objects=[], pointer=null;

  try{favorites=new Set(JSON.parse(localStorage.getItem("quiet-relax-favorites")||"[]"));}catch(_){favorites=new Set();}
  function safe(text){return String(text).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function filtered(){const q=search.value.trim().toLowerCase();return games.filter(g=>(filter==="all"||(filter==="favorites"?favorites.has(g.id):g.category===filter))&&(!q||`${g.title} ${g.description} ${g.detail} ${g.categoryLabel}`.toLowerCase().includes(q)));}
  function render(){const shown=filtered();grid.innerHTML=shown.map(g=>`<article class="relax-card" data-id="${g.id}" style="--relax-accent:${g.accent}" tabindex="0" role="button" aria-label="Открыть ${safe(g.title)}"><div class="relax-card-top"><span class="game-number">ИГРА ${String(g.number).padStart(2,"0")}</span><button class="relax-fav ${favorites.has(g.id)?"active":""}" data-fav="${g.id}" type="button" aria-label="Избранное">${favorites.has(g.id)?"♥":"♡"}</button></div><span class="relax-icon">${g.icon}</span><h3>${safe(g.title)}</h3><p>${safe(g.description)}</p><span class="game-category">${g.categoryLabel}</span></article>`).join("");count.textContent=`${shown.length} ${shown.length===1?"занятие":shown.length<5?"занятия":"занятий"}`;empty.hidden=shown.length>0;grid.hidden=shown.length===0;}
  function updateGame(g){current=g;state="ready";elapsed=0;last=0;strokes=[];particles=[];objects=[];pointer=null;document.getElementById("playCategory").textContent=g.categoryLabel;document.getElementById("playTitle").textContent=g.title;document.getElementById("overlayTitle").textContent=g.title;document.getElementById("overlayText").textContent=g.detail;document.getElementById("experienceHint").textContent=g.controls.toUpperCase();document.getElementById("experienceProgress").textContent="· · ·";document.getElementById("experienceOverlay").classList.remove("hidden");draw();dialog.showModal();}
  function start(){if(!current)return;state="playing";last=0;document.getElementById("experienceOverlay").classList.add("hidden");raf=requestAnimationFrame(loop);}
  function close(){cancelAnimationFrame(raf);state="ready";dialog.close();}
  function base(){ctx.clearRect(0,0,W,H);const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#34372d");g.addColorStop(1,"#20231d");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
  function circle(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
  function text(t,x,y,size,color="#d9dacd"){ctx.fillStyle=color;ctx.font=`${size}px Manrope, sans-serif`;ctx.textAlign="center";ctx.fillText(t,x,y);}
  function draw(){if(!current)return;base();switch(current.engine){
    case"breath":{const cycle=5.5,phase=((elapsed%cycle)/cycle+(current.moonOffset||0))%1,scale=.55+.45*(phase<.5?phase*2:(1-phase)*2),cx=W/2,cy=H/2;ctx.strokeStyle=current.accent;ctx.lineWidth=2;if(current.variant===0){const r=70+scale*95;circle(cx,cy,r+35,"rgba(177,185,151,.055)");circle(cx,cy,r,"rgba(177,185,151,.11)");ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();}else if(current.variant===1){const side=120+scale*145;ctx.globalAlpha=.12;ctx.fillStyle=current.accent;ctx.fillRect(cx-side/2,cy-side/2,side,side);ctx.globalAlpha=1;ctx.beginPath();ctx.roundRect(cx-side/2,cy-side/2,side,side,30);ctx.stroke();}else if(current.variant===2){circle(cx,cy,105,"#c6ba96");circle(cx+Math.cos(phase*Math.PI*2)*55,cy,105,"#252922");}else if(current.variant===3){ctx.beginPath();for(let x=0;x<=W;x+=4){const y=cy+Math.sin(x*.018+elapsed*1.3)*(45+scale*40)+(current.waveOffset||0);x?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();}else{for(let i=0;i<4;i++){const r=45+i*28+scale*28;ctx.globalAlpha=.2+i*.12;ctx.beginPath();ctx.arc(cx+Math.sin(elapsed+i)*16,cy+Math.cos(elapsed+i)*16,r,0,Math.PI*2);ctx.stroke();}ctx.globalAlpha=1;}text(phase<.5?"ВДОХ":"ВЫДОХ",cx,cy+7,17);text("дыши в комфортном ритме",cx,H-35,11,"#a0a395");break;}
    case"ripple":drawRipple();break;case"shore":drawShore();break;
    case"draw":case"sand":drawStrokes();break;
    case"constellation":{ctx.fillStyle="#1a2024";ctx.fillRect(0,0,W,H);current.points.forEach((p,i)=>{circle(p.x,p.y,i===current.next?8:4,i<current.next?"#d4c69d":"#b2b7ad");if(i<current.next)text("✦",p.x,p.y+5,13,"#e1d5b3");});ctx.strokeStyle="rgba(190,198,181,.55)";ctx.lineWidth=1.4;ctx.beginPath();current.points.slice(0,current.next).forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();text("соедини точки по порядку",W/2,H-24,11,"#9fa69f");break;}
    case"pairs":{current.cards.forEach((c,i)=>{const x=150+(i%4)*160,y=105+Math.floor(i/4)*155;ctx.fillStyle=c.open||c.matched?(current.variant===3&&c.tone?"#738b8b":"#858b76"):"#394137";ctx.fillRect(x,y,118,112);if(c.open||c.matched){text(current.variant===2?String(c.value):c.icon,x+59,y+72,35,c.shadow?"#4a5047":"#e1dac6");if(c.shadow){ctx.strokeStyle="#d1c7af";ctx.lineWidth=2;ctx.strokeRect(x+32,y+26,54,58);}}});break;}
    case"petals":{ctx.fillStyle="#30372d";ctx.fillRect(0,0,W,H);objects.forEach(o=>{ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.rot);if(current.variant===2&&o.large){for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.strokeStyle="#c5b88f";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(Math.cos(a)*7,Math.sin(a)*7);ctx.lineTo(Math.cos(a)*28,Math.sin(a)*28);ctx.stroke();}circle(0,0,10,"#d4c69d");}else if(current.variant===1){text("❄",0,7,26,"#c8d3d1");}else{ctx.fillStyle=o.color;ctx.beginPath();ctx.ellipse(0,0,current.variant===3?10:8,current.variant===3?10:18,0,0,Math.PI*2);ctx.fill();if(current.variant===3)circle(0,0,3,"#eee2b8");}ctx.restore();if(current.variant===3)text(String(o.order+1),o.x,o.y+30,9,"#c4c6b8");});if(current.variant===4){ctx.strokeStyle="#b6a887";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(W/2-70,H-78);ctx.lineTo(W/2-58,H-25);ctx.lineTo(W/2+58,H-25);ctx.lineTo(W/2+70,H-78);ctx.stroke();}text(current.variant===2?`РАСКРОЙ ОДУВАНЧИКИ · ${current.score||0}/5`:current.variant===3?`СВЕТЛЯЧКИ ПО ПОРЯДКУ · ${current.nextPetal||0}/5`:`поймано ${current.score||0}`,W/2,35,12,"#c5c6b6");break;}
    case"garden":{ctx.fillStyle="#263329";ctx.fillRect(0,0,W,H);current.plots.forEach((p,i)=>{circle(p.x,p.y,25,"#4c5844");if(p.bloom){for(let k=0;k<6;k++){const a=k*Math.PI/3;circle(p.x+Math.cos(a)*11,p.y+Math.sin(a)*11,7,p.color);}circle(p.x,p.y,6,"#d8c99e");}else circle(p.x,p.y,5,"#78846d");});if(current.variant===1&&current.gardenNext<current.plots.length){const target=current.plots[current.gardenNext];ctx.strokeStyle="#d4c69d";ctx.lineWidth=2;ctx.beginPath();ctx.arc(target.x,target.y,34+Math.sin(elapsed*3)*3,0,Math.PI*2);ctx.stroke();}if(current.variant===4&&current.plots.every(p=>p.bloom)){for(let i=0;i<5;i++){const x=150+i*150+Math.sin(elapsed*2+i)*15,y=115+(i%2)*45+Math.cos(elapsed*1.7+i)*12;text("ʚ",x,y,20,"#d4c69d");}}text(["посади цветы","расцвети кусты после дождя","лунные растения","выбери три горшка","привлеки бабочек"][current.variant],W/2,35,12,"#bdc1ae");break;}
    case"tiles":{current.tiles.forEach((tile,i)=>{const x=185+(i%3)*180,y=110+Math.floor(i/3)*150;boxTile(x,y,tile.connected?"#343b31":"#242820");ctx.save();ctx.translate(x,y);ctx.rotate(tile.rot*Math.PI/2);ctx.strokeStyle="#aeb69a";ctx.lineWidth=7;ctx.lineCap="round";if(tile.type===0){ctx.beginPath();ctx.moveTo(-44,0);ctx.lineTo(44,0);ctx.stroke();}else if(tile.type===1){ctx.beginPath();ctx.moveTo(-44,0);ctx.lineTo(0,0);ctx.lineTo(0,-44);ctx.stroke();}else{ctx.beginPath();ctx.moveTo(-44,0);ctx.lineTo(0,0);ctx.lineTo(44,0);ctx.moveTo(0,0);ctx.lineTo(0,44);ctx.stroke();}ctx.restore();});text("поворачивай плитки и соедини путь",W/2,H-23,11,"#9fa395");break;}
    case"lightpath":{current.mirrors.forEach((m,i)=>{const x=220+(i%4)*155,y=130+Math.floor(i/4)*145;ctx.save();ctx.translate(x,y);ctx.rotate(m.rot*Math.PI/2);ctx.strokeStyle="#d0c8aa";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-27,27);ctx.lineTo(27,-27);ctx.stroke();ctx.restore();circle(x,y,31,"rgba(177,185,151,.07)");});ctx.strokeStyle="#b6c09d";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(60,H/2);ctx.lineTo(current.beamX,H/2);ctx.stroke();text("поверни отражатели к цели",W/2,H-24,11,"#9fa395");break;}
  }}
  function drawRipple(){
    const v=current.variant;ctx.fillStyle=v===2?"#25333a":"#293b3a";ctx.fillRect(0,0,W,H);
    ctx.strokeStyle="rgba(182,202,193,.12)";
    for(let y=70;y<H;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.quadraticCurveTo(W*.5,y+Math.sin(elapsed+y)*8,W,y);ctx.stroke();}
    if(v===1&&current.leaf){ctx.save();ctx.translate(current.leaf.x,current.leaf.y);ctx.rotate(Math.sin(elapsed)*.2);ctx.fillStyle="#c3b58d";ctx.beginPath();ctx.ellipse(0,0,10,23,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#7e866e";ctx.beginPath();ctx.moveTo(0,19);ctx.lineTo(0,-18);ctx.stroke();ctx.restore();}
    if(v===2)objects.forEach(b=>{circle(b.x,b.y,b.r,"rgba(198,213,211,.22)");ctx.strokeStyle="rgba(215,225,216,.45)";ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.stroke();});
    particles.forEach(p=>{ctx.globalAlpha=Math.max(0,1-p.age/2.5);if(v===3){ctx.strokeStyle=current.accent;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x-28,p.y);ctx.quadraticCurveTo(p.x,p.y-Math.sin(p.age*4)*22,p.x+28,p.y);ctx.stroke();}else{ctx.strokeStyle=current.accent;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(p.x,p.y,p.age*34,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(p.x,p.y,p.age*20,0,Math.PI*2);ctx.stroke();}});
    ctx.globalAlpha=1;
    if(v===4&&current.waterTargets){current.waterTargets.forEach((p,i)=>{if(i>=current.waterIndex)circle(p.x,p.y,8,i===current.waterIndex?"#d7cba8":"#70817a");});}
    text(["каснись воды","перемести лист","лопай пузыри","нарисуй волну","коснись точек по порядку"][v],W/2,40,12,"#bbc8bd");
  }
  function drawShore(){
    const time=elapsed,horizon=205,sunX=615+Math.sin(time*.018)*7,sunY=145;
    const shoreY=x=>385-x*.055+Math.sin(x*.006+time*.05)*5;
    const sky=ctx.createLinearGradient(0,0,0,horizon);
    sky.addColorStop(0,"#33414a");sky.addColorStop(.42,"#d28c72");sky.addColorStop(1,"#f0bd85");
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    const glow=ctx.createRadialGradient(sunX,sunY,14,sunX,sunY,270);
    glow.addColorStop(0,"rgba(255,221,153,.48)");glow.addColorStop(.38,"rgba(245,174,121,.17)");glow.addColorStop(1,"rgba(245,174,121,0)");
    ctx.fillStyle=glow;ctx.fillRect(0,0,W,horizon+65);

    ctx.fillStyle="rgba(237,188,153,.26)";
    [[175,70,95,13],[230,79,72,10],[758,82,106,12],[700,90,68,9]].forEach(([x,y,w,h])=>{
      ctx.beginPath();ctx.ellipse(x,y,w/2,h/2,0,0,Math.PI*2);ctx.fill();
    });
    ctx.fillStyle="#26333a";ctx.beginPath();ctx.moveTo(0,198);ctx.lineTo(0,185);ctx.quadraticCurveTo(70,170,135,190);ctx.quadraticCurveTo(210,205,286,187);ctx.lineTo(286,211);ctx.closePath();ctx.fill();
    ctx.fillStyle="#344046";ctx.beginPath();ctx.moveTo(680,208);ctx.quadraticCurveTo(770,182,900,197);ctx.lineTo(900,216);ctx.closePath();ctx.fill();

    ctx.fillStyle="rgba(237,191,145,.88)";ctx.beginPath();ctx.arc(sunX,sunY,38,0,Math.PI*2);ctx.fill();
    const sunCore=ctx.createRadialGradient(sunX-9,sunY-12,2,sunX,sunY,43);
    sunCore.addColorStop(0,"#fff0c1");sunCore.addColorStop(.72,"#ffd38f");sunCore.addColorStop(1,"#e9a47e");
    ctx.fillStyle=sunCore;ctx.beginPath();ctx.arc(sunX,sunY,31,0,Math.PI*2);ctx.fill();
    for(let i=0;i<3;i++){
      ctx.strokeStyle="rgba(255,225,172,"+(0.12-i*.025)+")";ctx.lineWidth=1;
      ctx.beginPath();ctx.ellipse(sunX,sunY,53+i*13,53+i*13,0,0,Math.PI*2);ctx.stroke();
    }

    const sand=ctx.createLinearGradient(0,300,0,H);
    sand.addColorStop(0,"#b99672");sand.addColorStop(.36,"#c9a477");sand.addColorStop(1,"#e3c18b");
    ctx.fillStyle=sand;ctx.beginPath();ctx.moveTo(0,shoreY(0));
    for(let x=0;x<=W;x+=12)ctx.lineTo(x,shoreY(x));
    ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();

    const sea=ctx.createLinearGradient(0,horizon,0,430);
    sea.addColorStop(0,"#657b79");sea.addColorStop(.4,"#3e6265");sea.addColorStop(1,"#294b50");
    ctx.save();ctx.beginPath();ctx.moveTo(0,horizon);ctx.lineTo(W,horizon);
    for(let x=W;x>=0;x-=10)ctx.lineTo(x,shoreY(x));ctx.closePath();ctx.clip();ctx.fillStyle=sea;ctx.fillRect(0,horizon,W,H-horizon);

    const reflection=ctx.createLinearGradient(sunX-52,0,sunX+52,0);
    reflection.addColorStop(0,"rgba(255,220,160,0)");reflection.addColorStop(.5,"rgba(255,221,166,.31)");reflection.addColorStop(1,"rgba(255,220,160,0)");
    ctx.fillStyle=reflection;ctx.fillRect(sunX-55,horizon,110,210);
    for(let row=0;row<10;row++){
      const y=222+row*17,shift=(time*11+row*73)%180;
      ctx.beginPath();
      for(let x=-30;x<=W+30;x+=12){const yy=y+Math.sin((x+shift)*.018+row)*2.4+Math.sin(x*.006+time*.35)*1.2;x===-30?ctx.moveTo(x,yy):ctx.lineTo(x,yy);}
      ctx.strokeStyle=row%3===0?"rgba(224,215,181,.25)":"rgba(177,201,187,.16)";ctx.lineWidth=row%3===0?1.5:1;ctx.stroke();
    }
    for(let i=0;i<18;i++){
      const x=sunX-42+((i*37+time*15)%(84)),y=220+i*6;
      ctx.globalAlpha=.22+Math.sin(time*1.4+i)*.1;ctx.fillStyle="#ffe0a6";ctx.fillRect(x,y,5+(i%4)*3,1.3);
    }
    ctx.globalAlpha=1;ctx.restore();

    ctx.beginPath();for(let x=0;x<=W;x+=10){const y=shoreY(x)+Math.sin(x*.026+time*.75)*2;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);}
    ctx.strokeStyle="rgba(248,225,187,.78)";ctx.lineWidth=4;ctx.stroke();
    ctx.beginPath();for(let x=0;x<=W;x+=16){const y=shoreY(x)+6+Math.sin(x*.018-time*.6)*2;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);}
    ctx.strokeStyle="rgba(255,238,208,.26)";ctx.lineWidth=2;ctx.stroke();

    for(let i=0;i<90;i++){
      const x=(i*127+Math.sin(i*12.7)*31+W*2)%W,y=shoreY(x)+24+((i*53)%175);
      ctx.fillStyle=i%4===0?"rgba(255,235,194,.18)":"rgba(111,83,60,.13)";
      ctx.beginPath();ctx.ellipse(x,y,1+(i%3)*.65,.7,0,0,Math.PI*2);ctx.fill();
    }

    ctx.fillStyle="rgba(55,43,35,.28)";ctx.beginPath();ctx.ellipse(420,467,114,23,-.04,0,Math.PI*2);ctx.fill();
    const stone=ctx.createLinearGradient(350,375,495,463);
    stone.addColorStop(0,"#9d9688");stone.addColorStop(.34,"#77766d");stone.addColorStop(.72,"#555b58");stone.addColorStop(1,"#394449");
    ctx.beginPath();ctx.moveTo(324,451);ctx.quadraticCurveTo(325,425,344,411);ctx.quadraticCurveTo(351,385,382,381);ctx.quadraticCurveTo(397,360,426,372);ctx.quadraticCurveTo(450,365,466,391);ctx.quadraticCurveTo(491,397,495,424);ctx.quadraticCurveTo(505,447,481,458);ctx.quadraticCurveTo(449,471,397,463);ctx.quadraticCurveTo(353,467,324,451);ctx.closePath();ctx.fillStyle=stone;ctx.fill();
    ctx.save();ctx.clip();
    ctx.fillStyle="rgba(213,205,186,.18)";ctx.beginPath();ctx.moveTo(345,422);ctx.quadraticCurveTo(365,384,395,387);ctx.quadraticCurveTo(412,396,427,406);ctx.quadraticCurveTo(390,412,369,439);ctx.closePath();ctx.fill();
    ctx.fillStyle="rgba(31,43,47,.23)";ctx.beginPath();ctx.moveTo(423,405);ctx.quadraticCurveTo(459,393,485,421);ctx.lineTo(501,470);ctx.lineTo(414,475);ctx.quadraticCurveTo(439,446,423,405);ctx.closePath();ctx.fill();
    ctx.strokeStyle="rgba(232,222,199,.3)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(349,415);ctx.quadraticCurveTo(376,379,408,383);ctx.stroke();
    for(let i=0;i<20;i++){const x=345+(i*29)%140,y=400+(i*43)%60;ctx.fillStyle=i%2?"rgba(229,219,196,.1)":"rgba(25,34,37,.1)";ctx.beginPath();ctx.arc(x,y,1+(i%3),0,Math.PI*2);ctx.fill();}
    ctx.restore();
    ctx.fillStyle="#646762";ctx.beginPath();ctx.ellipse(294,469,19,7,-.14,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#858176";ctx.beginPath();ctx.ellipse(531,455,12,5,.18,0,Math.PI*2);ctx.fill();
  }
  function drawShore(){
    const t=elapsed,horizon=205,sunX=615+Math.sin(t*.018)*7,sunY=145;
    const coast=x=>385-x*.055+Math.sin(x*.006+t*.05)*5;
    const sky=ctx.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,"#33414a");sky.addColorStop(.45,"#d28c72");sky.addColorStop(1,"#f0bd85");ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    const glow=ctx.createRadialGradient(sunX,sunY,5,sunX,sunY,265);glow.addColorStop(0,"rgba(255,221,153,.48)");glow.addColorStop(.45,"rgba(245,174,121,.18)");glow.addColorStop(1,"rgba(245,174,121,0)");ctx.fillStyle=glow;ctx.fillRect(0,0,W,horizon+65);
    ctx.fillStyle="rgba(237,188,153,.25)";[[175,70,95,13],[230,79,72,10],[758,82,106,12],[700,90,68,9]].forEach(([x,y,w,h])=>{ctx.beginPath();ctx.ellipse(x,y,w/2,h/2,0,0,Math.PI*2);ctx.fill();});
    ctx.fillStyle="#26333a";ctx.beginPath();ctx.moveTo(0,198);ctx.lineTo(0,185);ctx.quadraticCurveTo(100,174,166,193);ctx.quadraticCurveTo(235,204,286,187);ctx.lineTo(286,211);ctx.closePath();ctx.fill();
    ctx.fillStyle="rgba(237,191,145,.88)";ctx.beginPath();ctx.arc(sunX,sunY,38,0,Math.PI*2);ctx.fill();const orb=ctx.createRadialGradient(sunX-9,sunY-12,2,sunX,sunY,40);orb.addColorStop(0,"#fff0c1");orb.addColorStop(.72,"#ffd38f");orb.addColorStop(1,"#e9a47e");ctx.fillStyle=orb;ctx.beginPath();ctx.arc(sunX,sunY,31,0,Math.PI*2);ctx.fill();
    const sand=ctx.createLinearGradient(0,300,0,H);sand.addColorStop(0,"#b99672");sand.addColorStop(.4,"#c9a477");sand.addColorStop(1,"#e3c18b");ctx.fillStyle=sand;ctx.beginPath();ctx.moveTo(0,coast(0));for(let x=0;x<=W;x+=12)ctx.lineTo(x,coast(x));ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();
    const sea=ctx.createLinearGradient(0,horizon,0,430);sea.addColorStop(0,"#657b79");sea.addColorStop(.42,"#3e6265");sea.addColorStop(1,"#294b50");ctx.save();ctx.beginPath();ctx.moveTo(0,horizon);ctx.lineTo(W,horizon);for(let x=W;x>=0;x-=10)ctx.lineTo(x,coast(x));ctx.closePath();ctx.clip();ctx.fillStyle=sea;ctx.fillRect(0,horizon,W,H-horizon);
    const reflection=ctx.createLinearGradient(sunX-55,0,sunX+55,0);reflection.addColorStop(0,"rgba(255,220,160,0)");reflection.addColorStop(.5,"rgba(255,221,166,.32)");reflection.addColorStop(1,"rgba(255,220,160,0)");ctx.fillStyle=reflection;ctx.fillRect(sunX-55,horizon,110,210);
    for(let row=0;row<11;row++){const y=222+row*16,shift=(t*11+row*73)%180;ctx.beginPath();for(let x=-25;x<=W+25;x+=12){const yy=y+Math.sin((x+shift)*.018+row)*2+Math.sin(x*.006+t*.35);x===-25?ctx.moveTo(x,yy):ctx.lineTo(x,yy);}ctx.strokeStyle=row%3===0?"rgba(224,215,181,.25)":"rgba(177,201,187,.16)";ctx.lineWidth=row%3===0?1.5:1;ctx.stroke();}
    for(let i=0;i<16;i++){const x=sunX-40+((i*37+t*15)%80),y=222+i*7;ctx.globalAlpha=.2+Math.sin(t*1.4+i)*.1;ctx.fillStyle="#ffe0a6";ctx.fillRect(x,y,6+(i%4)*3,1.4);}ctx.globalAlpha=1;ctx.restore();
    ctx.beginPath();for(let x=0;x<=W;x+=10){const y=coast(x)+Math.sin(x*.026+t*.75)*2;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);}ctx.strokeStyle="rgba(248,225,187,.82)";ctx.lineWidth=4;ctx.stroke();
    for(let i=0;i<84;i++){const x=(i*127+Math.sin(i*12.7)*31+W*2)%W,y=coast(x)+24+(i*53)%175;ctx.fillStyle=i%4===0?"rgba(255,235,194,.18)":"rgba(111,83,60,.13)";ctx.beginPath();ctx.ellipse(x,y,1+(i%3)*.65,.7,0,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle="rgba(55,43,35,.3)";ctx.beginPath();ctx.ellipse(420,467,114,23,-.04,0,Math.PI*2);ctx.fill();const rock=ctx.createLinearGradient(350,375,495,463);rock.addColorStop(0,"#a29a8c");rock.addColorStop(.34,"#77766d");rock.addColorStop(.72,"#555b58");rock.addColorStop(1,"#394449");
    ctx.beginPath();ctx.moveTo(324,451);ctx.quadraticCurveTo(325,425,344,411);ctx.quadraticCurveTo(351,385,382,381);ctx.quadraticCurveTo(397,360,426,372);ctx.quadraticCurveTo(450,365,466,391);ctx.quadraticCurveTo(491,397,495,424);ctx.quadraticCurveTo(505,447,481,458);ctx.quadraticCurveTo(449,471,397,463);ctx.quadraticCurveTo(353,467,324,451);ctx.closePath();ctx.fillStyle=rock;ctx.fill();ctx.save();ctx.clip();
    ctx.fillStyle="rgba(220,211,191,.2)";ctx.beginPath();ctx.moveTo(345,422);ctx.quadraticCurveTo(365,384,395,387);ctx.quadraticCurveTo(412,396,427,406);ctx.quadraticCurveTo(390,412,369,439);ctx.closePath();ctx.fill();ctx.fillStyle="rgba(31,43,47,.24)";ctx.beginPath();ctx.moveTo(423,405);ctx.quadraticCurveTo(459,393,485,421);ctx.lineTo(501,470);ctx.lineTo(414,475);ctx.quadraticCurveTo(439,446,423,405);ctx.closePath();ctx.fill();ctx.strokeStyle="rgba(239,228,203,.35)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(349,415);ctx.quadraticCurveTo(376,379,408,383);ctx.stroke();ctx.restore();
    ctx.fillStyle="#646762";ctx.beginPath();ctx.ellipse(294,469,19,7,-.14,0,Math.PI*2);ctx.fill();ctx.fillStyle="#858176";ctx.beginPath();ctx.ellipse(531,455,12,5,.18,0,Math.PI*2);ctx.fill();
  }
  function boxTile(x,y,color){ctx.fillStyle=color;ctx.fillRect(x-58,y-58,116,116);}
  function drawStrokes(){
    ctx.fillStyle=current.engine==="sand"?"#a99d7e":"#29302b";ctx.fillRect(0,0,W,H);
    if(current.engine==="sand"&&current.variant===2){ctx.strokeStyle="rgba(75,67,52,.28)";for(let y=45;y<H;y+=34){ctx.beginPath();ctx.moveTo(0,y);ctx.quadraticCurveTo(W/2,y+10,W,y);ctx.stroke();}}
    strokes.forEach(s=>{
      ctx.globalAlpha=s.alpha??.65;
      if(current.engine==="draw"&&current.variant===1){s.points.forEach(p=>circle(p.x,p.y,2.4,s.color));return;}
      if(current.engine==="draw"&&current.variant===2){s.points.forEach((p,i)=>circle(p.x,p.y,4+(i%4)*2,s.color));return;}
      if(current.engine==="sand"&&current.variant===1){s.points.forEach((p,i)=>{if(i%3===0){circle(p.x,p.y,5,"#d1c5a5");circle(p.x-1,p.y-1,2,"#8d846d");}});return;}
      ctx.strokeStyle=s.color;ctx.lineWidth=current.engine==="sand"?(current.variant===3?2:6):3;ctx.lineCap="round";ctx.lineJoin="round";
      if(current.engine==="sand"&&current.variant===4){s.points.forEach(p=>{ctx.beginPath();ctx.arc(p.x,p.y,8,0,Math.PI*2);ctx.stroke();});return;}
      ctx.beginPath();s.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();
      if(current.engine==="draw"&&current.variant===4){ctx.globalAlpha=(s.alpha??.65)*.4;ctx.beginPath();s.points.forEach((p,i)=>i?ctx.lineTo(W-p.x,p.y):ctx.moveTo(W-p.x,p.y));ctx.stroke();}
    });ctx.globalAlpha=1;
  }
  function loop(ts){if(state!=="playing")return;const dt=last?Math.min((ts-last)/1000,.04):1/60;last=ts;elapsed+=dt;update(dt);draw();raf=requestAnimationFrame(loop);}
  function update(dt){switch(current.engine){
    case"breath":{const phase=(elapsed%5.5)/5.5;if(phase<.02){current.cycles=(current.cycles||0)+1;document.getElementById("experienceProgress").textContent=`ЦИКЛ ${current.cycles}`;}break;}
    case"ripple":particles.forEach(p=>p.age+=dt);particles=particles.filter(p=>p.age<2.5);if(current.variant===2)objects.forEach(b=>{b.y-=12*dt;b.x+=Math.sin(elapsed+b.y)*3*dt;if(b.y<60)b.y=H-35;});if(current.variant===1&&current.leaf)current.leaf.x+=Math.sin(elapsed)*.2;break;
    case"draw":if(current.variant===3){strokes.forEach(s=>{s.points.forEach(p=>p.y-=11*dt);s.alpha=Math.max(.08,(s.alpha??.65)-dt*.012);});strokes=strokes.filter(s=>s.points.some(p=>p.y>-20));}break;
    case"constellation":break;
    case"petals":objects.forEach(o=>{o.x+=o.vx*dt;o.y+=o.vy*dt;o.rot+=dt*.15;if(o.y>H+30){o.y=-20;o.x=Math.random()*W;}});break;
  }}
  function prepareExperience(){
    if(current.engine==="breath"){current.cycles=0;current.moonOffset=0;current.waveOffset=0;}
    if(current.engine==="ripple"){
      current.leaf={x:170,y:H/2};
      if(current.variant===2)objects=Array.from({length:11},(_,i)=>({x:90+(i*79)%720,y:110+(i*67)%340,r:6+(i%3)*3}));
      if(current.variant===4){current.waterTargets=[[160,175],[330,330],[515,190],[700,365]];current.waterIndex=0;}
    }
    if(current.engine==="constellation"){const shapes=[[[150,300],[250,180],[340,250],[430,150],[540,250],[650,190],[750,300]],[[120,260],[235,190],[350,155],[470,175],[585,220],[700,265],[790,300]],[[145,360],[250,275],[355,220],[460,190],[565,205],[670,250],[760,315]],[[180,300],[250,190],[400,145],[550,190],[625,300],[550,405],[400,430]],[[205,170],[330,130],[455,165],[565,240],[625,330],[520,380],[390,370]]];current.points=shapes[current.variant].map(([x,y])=>({x,y}));current.next=1;}
    if(current.engine==="pairs"){
      if(current.variant===2){current.cards=[[1,9],[2,8],[3,7],[4,6],[5,5],[0,10]].flatMap((pair,group)=>pair.map(value=>({value,group,open:false,matched:false}))).sort(()=>Math.random()-.5);}
      else{const symbols=["◯","✦","⌂","❀","◔","◇"];const deck=symbols.flatMap(icon=>current.variant===3?[{icon,shape:icon,tone:0},{icon,shape:icon,tone:1}]:[{icon,shape:icon,tone:0,shadow:current.variant===1},{icon,shape:icon,tone:0,shadow:false}]);current.cards=deck.sort(()=>Math.random()-.5).map(card=>({...card,open:false,matched:false}));}
      current.open=[];
    }
    if(current.engine==="petals"){
      current.score=0;current.nextPetal=0;
      objects=current.variant===2?Array.from({length:5},(_,i)=>({x:130+i*145,y:160+(i%2)*210,vx:(Math.random()-.5)*8,vy:4,rot:Math.random()*6,color:"#d0c69e",large:true,order:i})):
        Array.from({length:current.variant===3?5:13},(_,i)=>({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*17,vy:16+Math.random()*24,rot:Math.random()*6,color:["#b7a5a9","#c1b895","#9caaa0","#c19c84"][i%4],order:i}));
    }
    if(current.engine==="garden"){const count=current.variant===3?3:10;current.gardenNext=0;current.plots=Array.from({length:count},(_,i)=>{let x,y;if(current.variant===2){const a=Math.PI+i/(count-1)*Math.PI;x=W/2+Math.cos(a)*280;y=320+Math.sin(a)*165;}else if(current.variant===3){x=250+i*200;y=300;}else{x=105+(i%5)*170;y=145+Math.floor(i/5)*205;}return{x,y,index:i,bloom:false,color:["#b7a5a9","#c1b895","#9caaa0","#c19c84"][i%4]};});}
    if(current.engine==="tiles"){const targets=[[0,1,1,0,1,0,1,1,0],[1,1,0,2,3,1,0,2,2],[0,0,1,3,0,1,2,2,1],[1,0,1,2,3,0,3,1,2],[0,2,2,1,0,3,1,1,0]][current.variant];current.tiles=targets.map((target,i)=>({type:[0,1,1,0,2,0,1,1,0][i],target,rot:(target+1+Math.floor(Math.random()*3))%4,connected:false}));}
    if(current.engine==="lightpath"){const targets=[[0,1,1,0,2,2,1,0],[1,3,0,2,2,0,3,1],[0,2,2,1,3,1,0,2],[3,1,0,2,1,3,2,0],[0,3,1,2,2,1,3,0]][current.variant];current.mirrors=targets.map(target=>({target,rot:(target+1+Math.floor(Math.random()*3))%4}));current.beamX=60;}
  }
  function startCurrent(){if(!current)return;state="playing";elapsed=0;last=0;document.getElementById("experienceOverlay").classList.add("hidden");document.getElementById("experienceProgress").textContent="· · ·";draw();raf=requestAnimationFrame(loop);}

  grid.addEventListener("click",event=>{const fav=event.target.closest("[data-fav]");if(fav){event.stopPropagation();toggleFavorite(fav.dataset.fav);return;}const card=event.target.closest(".relax-card");if(card)openGame(games.find(g=>g.id===card.dataset.id));});
  grid.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){const card=event.target.closest(".relax-card");if(card){event.preventDefault();openGame(games.find(g=>g.id===card.dataset.id));}}});
  function toggleFavorite(id){if(favorites.has(id))favorites.delete(id);else favorites.add(id);localStorage.setItem("quiet-relax-favorites",JSON.stringify([...favorites]));render();}
  function openGame(game){current=game;document.getElementById("playCategory").textContent=game.categoryLabel;document.getElementById("playTitle").textContent=game.title;document.getElementById("overlayTitle").textContent=game.title;document.getElementById("overlayText").textContent=game.detail;document.getElementById("experienceHint").textContent=experienceControls(game);dialog.showModal();resetExperience();const passive=game.engine==="shore";document.getElementById("resetGame").hidden=passive;if(passive)startCurrent();}
  function experienceControls(game){const hints={breath:["Наблюдай за кругом; SPACE — отметить выдох.","SPACE — нажми на выдохе, чтобы раскрыть квадрат.","Касайся луны, чтобы мягко менять её фазу.","Веди пальцем или мышью, направляя волну.","SPACE — синхронизируй орбитальные кольца."],ripple:["Кликни по воде, создавая кольца.","Зажми лист и перетащи его по глади.","Касайся пузырьков, чтобы они тихо лопались.","Кликай по воде и создавай волны.","Касайся точек по очереди."],draw:["Рисуй свободно.","Ставь точки, создавая садовый узор.","Нажимай, чтобы рассыпать цветные круги.","Нарисуй линию и смотри, как она уплывает.","Рисуй, а симметричная половина появится сама."],sand:["Проведи борозду по песку.","Расставляй камешки лёгкими касаниями.","Рисуй поперёк волн песчаной гряды.","Оставь тонкий след одним движением.","Нарисуй круги на песке."],garden:["Расцвети все места сада.","Сажай цветы в нужном порядке.","Расположи ночные цветы полукругом.","Посади по цветку в три горшка.","Расцвети сад и дождись бабочек."] ,shore:["Только смотри — ничего не нужно нажимать."]};return hints[game.engine]?.[game.variant]||game.controls;}
  function resetExperience(){cancelAnimationFrame(raf);state="ready";elapsed=0;particles=[];objects=[];strokes=[];pointer=null;prepareExperience();draw();document.getElementById("experienceOverlay").classList.remove("hidden");}
  document.getElementById("beginGame").addEventListener("click",startCurrent);
  document.getElementById("resetGame").addEventListener("click",resetExperience);
  document.getElementById("closePlay").addEventListener("click",()=>{cancelAnimationFrame(raf);state="ready";dialog.close();});
  dialog.addEventListener("close",()=>{cancelAnimationFrame(raf);state="ready";});
  dialog.addEventListener("click",event=>{if(event.target===dialog){cancelAnimationFrame(raf);dialog.close();}});
  canvas.addEventListener("pointerdown",event=>{if(!current||state!=="playing"||current.engine!=="breath")return;const r=canvas.getBoundingClientRect(),p={x:(event.clientX-r.left)*W/r.width,y:(event.clientY-r.top)*H/r.height};if(current.variant===2){current.moonOffset=((current.moonOffset||0)+.16)%1;current.cycles=(current.cycles||0)+1;document.getElementById("experienceProgress").textContent=`ФАЗА ЛУНЫ ${current.cycles}`;}else if(current.variant===3){pointer=p;current.waveOffset=(p.y-H/2)*.28;}draw();},true);
  function handleRippleTap(p){
    const v=current.variant;
    if(v===0||v===3){particles.push({x:p.x,y:p.y,age:0});document.getElementById("experienceProgress").textContent=v===0?`КРУГОВ ${particles.length}`:"ВОЛНА ДОБАВЛЕНА";}
    else if(v===1){pointer=p;current.leaf=p;}
    else if(v===2){const i=objects.findIndex(b=>Math.hypot(b.x-p.x,b.y-p.y)<b.r+12);if(i>=0){objects.splice(i,1);current.popped=(current.popped||0)+1;document.getElementById("experienceProgress").textContent=`ПУЗЫРЬКИ ${current.popped}`;objects.push({x:60+Math.random()*(W-120),y:H-60,r:7+Math.random()*5});}}
    else if(v===4){const target=current.waterTargets[current.waterIndex];if(target&&Math.hypot(target[0]-p.x,target[1]-p.y)<42){current.waterIndex++;document.getElementById("experienceProgress").textContent=`ТОЧКИ ${current.waterIndex}/4`;}}
    draw();
  }
  canvas.addEventListener("pointerdown",event=>{if(!current||state!=="playing"||current.engine!=="ripple")return;event.preventDefault();event.stopImmediatePropagation();const r=canvas.getBoundingClientRect();handleRippleTap({x:(event.clientX-r.left)*W/r.width,y:(event.clientY-r.top)*H/r.height});},true);
  function chooseRelaxPair(index){const card=current.cards[index];if(!card||card.matched||card.open||current.open.length>=2)return;card.open=true;current.open.push(index);if(current.open.length<2)return;const [a,b]=current.open,first=current.cards[a],second=current.cards[b];const matched=current.variant===2?first.value+second.value===10:current.variant===3?first.shape===second.shape&&first.tone!==second.tone:first.icon===second.icon;if(matched){first.matched=second.matched=true;current.open=[];document.getElementById("experienceProgress").textContent=`ПАРЫ ${current.cards.filter(c=>c.matched).length/2}/6`;}else setTimeout(()=>{if(!current||current.engine!=="pairs")return;first.open=second.open=false;current.open=[];draw();},700);}
  canvas.addEventListener("pointerdown",event=>{if(!current||state!=="playing"||current.engine!=="pairs")return;event.preventDefault();event.stopImmediatePropagation();const r=canvas.getBoundingClientRect(),x=(event.clientX-r.left)*W/r.width,y=(event.clientY-r.top)*H/r.height,col=Math.floor((x-91)/160),row=Math.floor((y-84)/155);if(col<0||col>3||row<0||row>2)return;chooseRelaxPair(row*4+col);},true);
  canvas.addEventListener("pointerdown",event=>{if(!current||state!=="playing"||current.engine!=="garden"||current.variant!==1)return;event.preventDefault();event.stopImmediatePropagation();const r=canvas.getBoundingClientRect(),x=(event.clientX-r.left)*W/r.width,y=(event.clientY-r.top)*H/r.height,target=current.plots[current.gardenNext];if(target&&Math.hypot(target.x-x,target.y-y)<48){target.bloom=true;current.gardenNext++;document.getElementById("experienceProgress").textContent=`ЦВЕТЫ ${current.gardenNext}/${current.plots.length}`;}else document.getElementById("experienceProgress").textContent="СЛЕДУЙ ЗА ПОДСВЕТКОЙ";},true);
  canvas.addEventListener("pointerdown",event=>{if(!current||state!=="playing")return;const r=canvas.getBoundingClientRect(),p={x:(event.clientX-r.left)*W/r.width,y:(event.clientY-r.top)*H/r.height};if(current.engine==="ripple"){particles.push({x:p.x,y:p.y,age:0});document.getElementById("experienceProgress").textContent=`КРУГОВ ${particles.length}`;}else if(current.engine==="draw"||current.engine==="sand"){pointer={x:p.x,y:p.y};strokes.push({color:current.engine==="sand"?"#d0c5a4":palettes[current.variant%palettes.length],alpha:current.engine==="sand"?.42:.65,width:current.engine==="sand"?5:3,points:[p]});}else if(current.engine==="constellation"){const i=current.points.findIndex((q,index)=>index>=current.next-1&&Math.hypot(q.x-p.x,q.y-p.y)<24);if(i===current.next){current.next++;document.getElementById("experienceProgress").textContent=`ЗВЁЗДЫ ${current.next}/7`;if(current.next>=current.points.length)document.getElementById("experienceProgress").textContent="СОЗВЕЗДИЕ ГОТОВО";}}else if(current.engine==="pairs"){const col=Math.floor((p.x-150)/160),row=Math.floor((p.y-105)/155),i=row*4+col;if(col<0||col>3||row<0||row>2||p.x<150+col*160||p.x>268+col*160||p.y<105+row*155||p.y>217+row*155||!current.cards[i]||current.cards[i].matched||current.cards[i].open)return;current.cards[i].open=true;current.open.push(i);if(current.open.length===2){const [a,b]=current.open;if(current.cards[a].icon===current.cards[b].icon){current.cards[a].matched=current.cards[b].matched=true;current.open=[];document.getElementById("experienceProgress").textContent=`ПАРЫ ${current.cards.filter(c=>c.matched).length/2}/6`;}else setTimeout(()=>{if(!current)return;current.cards[a].open=current.cards[b].open=false;current.open=[];draw();},700);}}else if(current.engine==="garden"){const plot=current.plots.reduce((best,q)=>Math.hypot(q.x-p.x,q.y-p.y)<Math.hypot(best.x-p.x,best.y-p.y)?q:best,current.plots[0]);if(Math.hypot(plot.x-p.x,plot.y-p.y)<48){plot.bloom=true;document.getElementById("experienceProgress").textContent=`ЦВЕТЫ ${current.plots.filter(q=>q.bloom).length}/${current.plots.length}`;}}else if(current.engine==="tiles"){const col=Math.floor((p.x-142)/170),row=Math.floor((p.y-67)/150),i=row*3+col;if(col<0||col>2||row<0||row>2)return;current.tiles[i].rot=(current.tiles[i].rot+1)%4;current.tiles[i].connected=current.tiles[i].rot===current.tiles[i].target;if(current.tiles.every(t=>t.connected))document.getElementById("experienceProgress").textContent="ПУТЬ СОБРАН";}else if(current.engine==="lightpath"){const col=Math.floor((p.x-142)/155),row=Math.floor((p.y-58)/145),i=row*4+col;if(col<0||col>3||row<0||row>1)return;current.mirrors[i].rot=(current.mirrors[i].rot+1)%4;const aligned=current.mirrors.every(m=>m.rot===m.target);if(aligned){current.beamX=830;document.getElementById("experienceProgress").textContent="СВЕТ ДОШЁЛ ДО ЦЕЛИ";}}draw();});
  canvas.addEventListener("pointermove",event=>{if(!pointer||!current)return;const r=canvas.getBoundingClientRect(),p={x:(event.clientX-r.left)*W/r.width,y:(event.clientY-r.top)*H/r.height};if(current.engine==="ripple"&&current.variant===1){current.leaf=p;draw();return;}if(current.engine==="breath"&&current.variant===3){current.waveOffset=(p.y-H/2)*.28;draw();return;}if(current.engine==="petals"&&current.variant===4&&current.draggedLeaf!==undefined){const leaf=objects[current.draggedLeaf];if(leaf){leaf.x=p.x;leaf.y=p.y;draw();}return;}const stroke=strokes[strokes.length-1];if(stroke){stroke.points.push(p);pointer=p;draw();}});
  canvas.addEventListener("pointerup",()=>{if(current?.engine==="petals"&&current.variant===4&&current.draggedLeaf!==undefined){const leaf=objects[current.draggedLeaf];if(leaf&&Math.abs(leaf.x-W/2)<82&&leaf.y>H-115){objects.splice(current.draggedLeaf,1);current.score=(current.score||0)+1;document.getElementById("experienceProgress").textContent=`ЛИСТЬЯ В КОРЗИНЕ ${current.score}`;}current.draggedLeaf=undefined;}pointer=null;draw();});
  canvas.addEventListener("pointerdown",event=>{if(!current||state!=="playing"||current.engine!=="petals")return;const r=canvas.getBoundingClientRect(),x=(event.clientX-r.left)*W/r.width,y=(event.clientY-r.top)*H/r.height;const index=objects.findIndex(o=>Math.hypot(o.x-x,o.y-y)<(o.large?38:25));if(index<0)return;const item=objects[index];if(current.variant===4){current.draggedLeaf=index;pointer={x,y};canvas.setPointerCapture(event.pointerId);}else if(current.variant===2){if(!item.large)return;objects.splice(index,1);current.score++;for(let i=0;i<5;i++)objects.push({x:item.x,y:item.y,vx:(Math.random()-.5)*35,vy:-15-Math.random()*26,rot:Math.random()*6,color:"#d0c69e",large:false,order:i});document.getElementById("experienceProgress").textContent=`ОДУВАНЧИКИ ${current.score}/5`;if(current.score>=5)document.getElementById("experienceProgress").textContent="СЕМЕНА РАЗЛЕТЕЛИСЬ";}else if(current.variant===3){if(item.order!==current.nextPetal)return;objects.splice(index,1);current.nextPetal++;document.getElementById("experienceProgress").textContent=`СВЕТЛЯЧКИ ${current.nextPetal}/5`;}else{objects.splice(index,1);current.score=(current.score||0)+1;document.getElementById("experienceProgress").textContent=`ПОЙМАНО ${current.score}`;}});
  document.addEventListener("keydown",event=>{if(!dialog.open||state!=="playing")return;if(current.engine==="breath"&&event.code==="Space"){event.preventDefault();const phase=((elapsed%5.5)/5.5+(current.moonOffset||0))%1;const good=current.variant===1?phase>.55&&phase<.9:current.variant===4?phase<.08||phase>.92:phase>.35&&phase<.65;if(good){current.cycles++;document.getElementById("experienceProgress").textContent=current.variant===1?`КВАДРАТОВ ${current.cycles}`:current.variant===4?`ОРБИТЫ ${current.cycles}`:`ЦИКЛ ${current.cycles}`;}}});
  function render(){const shown=filtered();grid.innerHTML=shown.map(g=>`<article class="relax-card" data-id="${g.id}" style="--relax-accent:${g.accent}" tabindex="0" role="button" aria-label="Открыть ${safe(g.title)}"><div class="relax-card-top"><span class="game-number">ИГРА ${String(g.number).padStart(2,"0")}</span><button class="relax-fav ${favorites.has(g.id)?"active":""}" data-fav="${g.id}" type="button" aria-label="Избранное">${favorites.has(g.id)?"♥":"♡"}</button></div><span class="relax-icon">${g.icon}</span><h3>${safe(g.title)}</h3><p>${safe(g.description)}</p><span class="game-category">${g.categoryLabel}</span></article>`).join("");count.textContent=`${shown.length} ${shown.length===1?"занятие":shown.length<5?"занятия":"занятий"}`;empty.hidden=shown.length>0;grid.hidden=shown.length===0;}

  render();
})();
