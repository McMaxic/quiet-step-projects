(() => {
  "use strict";

  const speedNames = ["СПОКОЙНЫЙ ТЕМП", "ОБЫЧНЫЙ ТЕМП", "БЫСТРЫЙ ТЕМП"];
  const originalGames = [
    { id: "orig-snake", number: 1, title: "Змейка", category: "original", categoryLabel: "ЗМЕЙКА", icon: "⌁", accent: "#aab18b", detail: "Собирай яблоки, расти и не сталкивайся со своим хвостом.", controls: "Стрелки / WASD · Space — пауза", difficulty: "КЛАССИКА", href: "../snake-game/index.html?game=snake", legacy: true },
    { id: "orig-flappy", number: 2, title: "Флэппи Бёрд", category: "original", categoryLabel: "ФЛЭППИ", icon: "↟", accent: "#c28b75", detail: "Удержи птицу в воздухе и пролетай между трубами.", controls: "Пробел / ↑ / клик", difficulty: "КЛАССИКА", href: "../snake-game/index.html?game=flappy", legacy: true },
    { id: "orig-ricochet", number: 3, title: "Рикошет", category: "original", categoryLabel: "РИКОШЕТ", icon: "◉", accent: "#c3b58d", detail: "Отбивай мяч платформой и разбивай блоки.", controls: "← / → или A / D", difficulty: "КЛАССИКА", href: "../snake-game/index.html?game=ricochet", legacy: true },
    { id: "orig-pong", number: 4, title: "Понг", category: "original", categoryLabel: "ПОНГ", icon: "↔", accent: "#8da9a6", detail: "Короткий матч против бота или на двоих.", controls: "W / S · второй игрок: ↑ / ↓", difficulty: "КЛАССИКА", href: "../snake-game/index.html?game=pong", legacy: true },
    { id: "orig-meowl", number: 5, title: "Meowl: свободный полёт", category: "original", categoryLabel: "MEOWL", icon: "✦", accent: "#ae9bb3", detail: "Вылетай из клетки, исследуй мир и собирай перья.", controls: "WASD / стрелки · Shift — ускорение", difficulty: "КЛАССИКА", href: "../meowl-flight/index.html", legacy: true },
  ];

  const miniGroups = [
    { engine: "reaction", category: "reaction", label: "РЕАКЦИЯ", icon: "◉", accent: "#c28b75", controls: "Клик / пробел", games: [
      ["Зелёный сигнал", "Жди зелёный свет и нажми ровно один раз.", "Не нажимай, пока экран красный."],
      ["Фальшивая тревога", "Реагируй только на круглый сигнал, игнорируй ложные вспышки.", "Ошибка завершает раунд."],
      ["Двойной звонок", "После короткого и длинного сигнала нажми в правильном ритме.", "Поймай серию из трёх сигналов."],
      ["Светофор наоборот", "На зелёный жди, на красный нажимай.", "Проверь, не действует ли привычка."],
      ["Ловец искры", "Нажми на вспыхнувшую искру, пока она не погасла.", "С каждым попаданием окно короче."],
    ]},
    { engine: "aim", category: "precision", label: "МЕТКОСТЬ", icon: "⊙", accent: "#c3b58d", controls: "Клик по цели", games: [
      ["Тихий тир", "Попади по мишеням, которые меняют место после каждого выстрела.", "Не нажимай мимо — промах стоит очка."],
      ["Только маленькие", "Целься только в маленькие мишени, большие — ловушка.", "Набери пять точных попаданий."],
      ["Летающие пуговицы", "Щёлкай по движущимся пуговицам, пока они не улетели.", "Попади по шести целям."],
      ["Попади в тень", "Настоящая цель движется рядом со своей тенью.", "Целься в светлый круг."],
      ["Снайперский круг", "Мишень сужается после каждого попадания.", "Сохрани точность до конца серии."],
    ]},
    { engine: "dodge", category: "movement", label: "УКЛОНЕНИЕ", icon: "↗", accent: "#8da9a6", controls: "WASD / стрелки", games: [
      ["Дождь из камешков", "Уклоняйся от падающих камней и продержись до сигнала.", "Касание камня завершает забег."],
      ["Тень за спиной", "Уходи от тени, которая медленно преследует игрока.", "Продержись 20 секунд."],
      ["Штормовая полоса", "Пересекай поле между волнами бокового ветра.", "Ищи безопасные паузы между порывами."],
      ["Скользкие льдины", "Управляй фигурой с инерцией и избегай трещин.", "Доберись до безопасного угла."],
      ["Падающие фонари", "Уклоняйся от фонарей, падающих по разным траекториям.", "С каждым раундом их становится больше."],
    ]},
    { engine: "collect", category: "movement", label: "СБОР", icon: "✦", accent: "#aab18b", controls: "WASD / стрелки", games: [
      ["Сбор звёзд", "Собери все звёзды на поле, не задевая тёмные пятна.", "Каждая звезда меняет расположение следующей."],
      ["Почтовый маршрут", "Собери письма в указанном порядке: сначала синий конверт.", "Маршрут меняется после каждой доставки."],
      ["Садовник", "Полей отмеченные ростки, пока не закончился запас воды.", "Серые ростки трогать не нужно."],
      ["Осколки луны", "Найди разбросанные осколки и собери их в одну линию.", "Ориентируйся по компасу."],
      ["Секретный маршрут", "Собери ключи и открой выход на другой стороне поля.", "Ключи видны только рядом с игроком."],
    ]},
    { engine: "memory", category: "memory", label: "ПАМЯТЬ", icon: "▦", accent: "#ae9bb3", controls: "1–4 или клик по плиткам", games: [
      ["Эхо-кнопки", "Повтори последовательность цветных вспышек.", "Каждый раунд добавляет один цвет."],
      ["Ночной порядок", "Запомни, какие окна зажглись, и повтори порядок.", "Нажимай окна по очереди."],
      ["Музыкальная память", "Повтори короткую последовательность нот-кнопок.", "Ошибся — начинай сначала."],
      ["Где был знак?", "Запомни символ на мгновение и укажи ту же клетку.", "Каждый следующий раунд сложнее."],
      ["Светлячки", "Повтори путь светлячка среди четырёх огоньков.", "Запоминай направление, а не цвет."],
    ]},
    { engine: "pairs", category: "memory", label: "ПАРЫ", icon: "◇", accent: "#8da9a6", controls: "Клик по карточкам", games: [
      ["Пары листьев", "Открывай карточки и находи одинаковые листья.", "Постарайся уложиться в лимит ходов."],
      ["Тени предметов", "Соедини предмет с его тенью, открывая по две карты.", "Пары здесь не выглядят одинаково."],
      ["Сумма десять", "Открывай числа, которые в паре дают сумму десять.", "Например: 2 и 8 или 4 и 6."],
      ["Пара по форме", "Найди карточки одной формы, даже если их цвет разный.", "Сравнивай контур, не оттенок."],
      ["Письма-близнецы", "Собери пары конвертов с одинаковыми отметками.", "Поле перемешивается после каждой игры."],
    ]},
    { engine: "math", category: "logic", label: "ЧИСЛА", icon: "＋", accent: "#c3b58d", controls: "Клик по ответу", games: [
      ["Сумма на лету", "Реши пять примеров на сложение подряд.", "Не торопись нажимать наугад."],
      ["Минус один", "Решай вычитание в уме и выбирай результат.", "Сложность растёт с каждым ответом."],
      ["Умножь быстро", "Найди произведение двух чисел среди вариантов.", "Ошибки отнимают время."],
      ["Числовые ворота", "Открой ворота, выбрав число, которое делится на три.", "Правило показано вверху экрана."],
      ["Верный знак", "Вставь знак сравнения, чтобы равенство стало верным.", "Выбирай между <, > и =."],
    ]},
    { engine: "word", category: "words", label: "СЛОВА", icon: "Aa", accent: "#c19b7f", controls: "Введи ответ", games: [
      ["Перемешанные буквы", "Собери русское слово из перемешанных букв.", "Подсказка — тема слова."],
      ["Слово по силуэту", "Угадай короткое слово по числу букв и подсказке.", "У тебя ограничено число попыток."],
      ["Буквенный мост", "Замени одну гласную в слове КОТ, чтобы получить морское животное.", "Поменяй только одну букву."],
      ["Спрятанная гласная", "Восстанови слово, в котором пропали гласные.", "Подсказка сообщает категорию."],
      ["Рифмолов", "Введи слово, которое рифмуется с показанным.", "Принимается любой осмысленный вариант из списка."],
    ]},
    { engine: "timing", category: "precision", label: "ТАЙМИНГ", icon: "◷", accent: "#aab18b", controls: "Клик / пробел — остановить", games: [
      ["Стоп-кадр", "Останови бегущую отметку внутри узкой зоны.", "Попади в зону три раза подряд."],
      ["Маятник", "Нажми, когда маятник проходит через середину.", "Каждый промах смещает следующий центр."],
      ["Точный вдох", "Останови кольцо, когда оно совпадёт с контуром.", "Контур меняет размер после попадания."],
      ["Касание ритма", "Нажми в момент, когда движущаяся точка войдёт в окно.", "Серия из пяти точных нажатий."],
      ["Красная линия", "Поймай стрелку на центральной отметке.", "Полоса ускоряется после каждого успеха."],
    ]},
    { engine: "maze", category: "logic", label: "ЛАБИРИНТ", icon: "⌗", accent: "#aab18b", controls: "Стрелки / WASD", games: [
      ["Коридор хранителя", "Найди выход из лабиринта за ограниченное число шагов.", "Тупики можно распознать по стенам."],
      ["Ключ и дверь", "Сначала найди ключ, затем доберись до двери.", "Без ключа дверь не откроется."],
      ["Один поворот", "Выйди из лабиринта, используя только один поворот.", "Планируй путь заранее."],
      ["Слепой маршрут", "Карта скрыта — запоминай стены по мере движения.", "Выход отмечен маленьким флажком."],
      ["Две комнаты", "Перейди между комнатами через единственный проход.", "Найди правильную дверь."],
    ]},
    { engine: "trace", category: "precision", label: "ЛИНИЯ", icon: "⌁", accent: "#8da9a6", controls: "Зажми мышь и веди / проведи пальцем", games: [
      ["Тонкая тропа", "Проведи линию от старта до финиша, не выходя за края.", "Чем аккуратнее линия, тем лучше результат."],
      ["Обведи луну", "Обведи контур, удерживая курсор рядом с пунктиром.", "Не отрывай палец до конца пути."],
      ["Змеиный след", "Пройди извилистый маршрут одним непрерывным движением.", "На пути есть узкие повороты."],
      ["Соедини острова", "Проведи линию через точки в правильном порядке.", "Пропуск точки сбрасывает попытку."],
      ["Круг без дрожи", "Нарисуй круг, замкнув линию у стартовой точки.", "Форма должна быть достаточно ровной."],
    ]},
    { engine: "stack", category: "arcade", label: "БАШНЯ", icon: "▤", accent: "#c19b7f", controls: "Клик / пробел — поставить", games: [
      ["Башня на ветру", "Ставь блоки друг на друга, пока башня не потеряет равновесие.", "Каждый блок уже предыдущего."],
      ["Стопка книг", "Поймай момент и поставь книгу точно на нижнюю.", "Собери этажи без промаха."],
      ["Мостик", "Укладывай плиты, каждый раз смещаясь на другую сторону.", "Чередуй левый и правый выступ."],
      ["Высокий пирог", "Добавляй слои на движущуюся основу.", "Собери шесть аккуратных слоёв."],
      ["Каменная колонна", "Останавливай тяжёлые блоки и держи колонну ровно.", "Широкий ровный стык обязателен."],
    ]},
    { engine: "sort", category: "logic", label: "СОРТИРОВКА", icon: "⇄", accent: "#c3b58d", controls: "← / → или клик по корзине", games: [
      ["Чётное — влево", "Разложи числа по корзинам: чётные и нечётные.", "Отвечай до падения карточки."],
      ["Тёплые и холодные", "Распредели цвета по температуре оттенка.", "Сомнительные оттенки проверят внимательность."],
      ["Большое-маленькое", "Отправляй числа в корзину больше или меньше пяти.", "Правило отображается над лотками."],
      ["Формы по домам", "Распредели фигуры по числу углов.", "Круг — исключение, у него нет углов."],
      ["Сортировщик фруктов", "Отдели фрукты от предметов, которые ими не являются.", "Не перепутай цвет с категорией."],
    ]},
    { engine: "rhythm", category: "rhythm", label: "РИТМ", icon: "♪", accent: "#ae9bb3", controls: "Стрелки в указанном порядке", games: [
      ["Барабанная дорожка", "Повтори серию направлений в ритме барабана.", "Не опережай сигнал."],
      ["Четыре удара", "Нажимай стрелку, которая появляется на такте.", "Серия становится быстрее."],
      ["Эхо мелодии", "Запомни и сыграй последовательность стрелок.", "Каждая ошибка сбрасывает цепочку."],
      ["Тихий бит", "Попадай по направлению только на сильную долю.", "Слабые доли — ловушка."],
      ["Пульс города", "Собери ритм из мигающих стрелок.", "Дойди до конца короткой партии."],
    ]},
    { engine: "shooter", category: "precision", label: "ТИР", icon: "⊕", accent: "#c28b75", controls: "Клик по целям, не трогай ловушки", games: [
      ["Космический дозор", "Сбивай метеоры, пока они не достигли нижней линии.", "Не трать выстрелы на пустое небо."],
      ["Тир без промаха", "Попади в движущиеся мишени с ограниченным запасом выстрелов.", "Ложные цели не засчитываются."],
      ["Защити маяк", "Нажимай на падающие тени до того, как они коснутся маяка.", "Сохрани три жизни."],
      ["Светлячок в прицеле", "Лови только светящиеся цели, игнорируя тёмные.", "Набери нужную серию попаданий."],
      ["Охота за точкой", "Цель перемещается после каждого выстрела.", "Попади пять раз подряд."],
    ]},
    { engine: "catcher", category: "arcade", label: "ЛОВЕЦ", icon: "⌑", accent: "#aab18b", controls: "← / → или A / D", games: [
      ["Корзина яблок", "Лови яблоки корзиной и пропускай камни.", "Набери шесть фруктов."],
      ["Поймай звёзды", "Двигай платформу под падающими звёздами.", "Тёмные шарики лучше пропустить."],
      ["Снежный улов", "Лови снежинки, не касаясь ледяных осколков.", "Ускоряющийся снег усложнит задачу."],
      ["Письма с неба", "Поймай конверты нужного цвета.", "Другой цвет отнимает очко."],
      ["Золотая рыбка", "Лови рыбок в ведро и избегай старых ботинок.", "Собери пять рыбок."],
    ]},
    { engine: "balance", category: "arcade", label: "БАЛАНС", icon: "⟷", accent: "#8da9a6", controls: "A / D или ← / →", games: [
      ["Не качни лодку", "Удерживай равновесие, компенсируя порывы ветра.", "Не дай индикатору коснуться края."],
      ["Башня на шаре", "Балансируй платформу, чтобы шар не скатился.", "Сохрани центр в течение 15 секунд."],
      ["Канатоходец", "Подруливай в сторону наклона и не падай с каната.", "Сильный наклон требует быстрой реакции."],
      ["Чаши весов", "Сбалансируй чаши короткими нажатиями влево и вправо.", "Сохрани стрелку в зелёной зоне."],
      ["Воздушный шар", "Держи шар между двумя воздушными потоками.", "Не прижимайся к верхней или нижней границе."],
    ]},
    { engine: "sequence", category: "logic", label: "ПОРЯДОК", icon: "123", accent: "#c3b58d", controls: "Клик по плиткам", games: [
      ["Числа по порядку", "Нажимай числа от одного до девяти.", "Плитки расположены в случайном порядке."],
      ["Обратный счёт", "Собери числа в обратном порядке, начиная с наибольшего.", "Не отвлекайся на таймер."],
      ["Сначала символы", "Нажимай фигуры в порядке от самой маленькой к самой большой.", "Сравнивай размер, а не цвет."],
      ["Календарный ряд", "Расставь дни недели в правильной последовательности.", "Начинай с подсвеченного дня."],
      ["Лестница чисел", "Выбирай числа по возрастанию, пропуская кратные трём.", "Следи за двумя правилами сразу."],
    ]},
    { engine: "lights", category: "logic", label: "СВЕТ", icon: "✧", accent: "#c3b58d", controls: "Клик переключает клетку и соседей", games: [
      ["Погаси огни", "Погаси все лампы: клик меняет лампу и соседние.", "Найди последовательность переключений."],
      ["Один светлячок", "Оставь включённой ровно одну лампу.", "Каждое нажатие меняет крест из пяти клеток."],
      ["Светлая рамка", "Зажги только клетки по краю квадрата.", "Центр поля должен остаться тёмным."],
      ["Звёздная сетка", "Собери шахматный узор: лампы должны гореть через одну.", "Переключай клетки и их соседей крестом."],
      ["Полное сияние", "Зажги все лампы на поле.", "Каждый клик меняет клетку и соседей."],
    ]},
  ];

  const miniIcons = {
    reaction: ["◉", "!", "♪", "↻", "✦"], aim: ["⊙", "⌖", "➤", "◑", "◎"], dodge: ["☄", "◌", "〰", "❄", "⚑"],
    collect: ["✧", "✉", "♧", "◆", "⚿"], memory: ["●", "▣", "♫", "⌖", "✦"], pairs: ["♧", "◐", "10", "◇", "✉"],
    math: ["＋", "−", "×", "÷", "<"], word: ["Aa", "?", "↔", "_", "♪"], timing: ["◷", "↻", "◉", "⊙", "⇢"],
    maze: ["⌗", "⚿", "↱", "◌", "▦"], trace: ["⌁", "◔", "〰", "•", "○"], stack: ["▤", "▦", "═", "▱", "▰"],
    sort: ["⇄", "◐", "↔", "△", "♧"], rhythm: ["♪", "♩", "♫", "♬", "◖"], shooter: ["⊕", "◎", "✦", "✧", "⊙"],
    catcher: ["●", "✦", "❄", "✉", "♧"], balance: ["⟷", "◒", "⌁", "⚖", "☁"], sequence: ["123", "321", "◯", "▦", "1↗"], lights: ["✧", "◉", "▣", "▦", "☼"],
  };
  const miniAccents = ["#aab18b", "#c28b75", "#8da9a6", "#c3b58d", "#ae9bb3", "#c19b7f", "#9cae9c"];
  const games = [...originalGames];
  miniGroups.forEach((group) => group.games.forEach(([title, detail, rule], index) => {
    games.push({
      id: `${group.engine}-${index + 1}`,
      number: games.length + 1,
      title,
      category: group.category,
      categoryLabel: group.label,
      icon: miniIcons[group.engine][index],
      accent: miniAccents[(index + group.engine.length) % miniAccents.length],
      difficulty: ["СПОКОЙНО", "В САМЫЙ РАЗ", "НА ПРЕДЕЛЕ"][(index + miniGroups.indexOf(group)) % 3],
      detail,
      description: rule,
      controls: group.controls,
      engine: group.engine,
      variant: index,
      legacy: false,
    });
  }));

  if (games.length !== 100) console.warn(`Каталог должен содержать 100 игр, сейчас: ${games.length}`);

  const gameGrid = document.getElementById("gameGrid");
  const searchInput = document.getElementById("searchInput");
  const resultsCount = document.getElementById("resultsCount");
  const emptyState = document.getElementById("emptyState");
  const detailsDialog = document.getElementById("detailsDialog");
  const playDialog = document.getElementById("playDialog");
  const gameFrame = document.getElementById("gameFrame");
  const microStage = document.getElementById("microStage");
  const microCanvas = document.getElementById("microCanvas");
  const miniTouchControls = document.getElementById("miniTouchControls");
  const mctx = microCanvas.getContext("2d");
  const microOverlay = document.getElementById("microOverlay");
  const microAnswerForm = document.getElementById("microAnswerForm");
  const microAnswer = document.getElementById("microAnswer");
  const M_W = microCanvas.width;
  const M_H = microCanvas.height;
  let activeFilter = "all";
  let selectedGame = null;
  let mini = null;
  let miniFrame = 0;
  let miniPrevious = 0;
  let favorites = new Set();

  try { favorites = new Set(JSON.parse(localStorage.getItem("quiet-arcade-favorites") || "[]")); } catch (_) { favorites = new Set(); }

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }
  function filteredGames() {
    const query = searchInput.value.trim().toLowerCase();
    return games.filter((game) => {
      const categoryMatch = activeFilter === "all" || (activeFilter === "favorites" ? favorites.has(game.id) : game.category === activeFilter);
      const textMatch = !query || `${game.title} ${game.categoryLabel} ${game.description} ${game.detail}`.toLowerCase().includes(query);
      return categoryMatch && textMatch;
    });
  }
  function render() {
    const visible = filteredGames();
    gameGrid.innerHTML = visible.map((game) => `
      <article class="game-card" data-id="${game.id}" style="--game-accent:${game.accent}" tabindex="0" role="button" aria-label="Открыть игру ${escapeHtml(game.title)}">
        <div class="card-top"><span class="game-number">ИГРА ${String(game.number).padStart(3, "0")}</span><button class="favorite-button ${favorites.has(game.id) ? "active" : ""}" type="button" data-favorite="${game.id}" aria-label="${favorites.has(game.id) ? "Убрать из" : "Добавить в"} избранное">${favorites.has(game.id) ? "♥" : "♡"}</button></div>
        <span class="game-icon" aria-hidden="true">${game.icon}</span><h3>${escapeHtml(game.title)}</h3><p>${escapeHtml(game.description || game.detail)}</p>
        <div class="game-meta"><span class="game-tag">${game.categoryLabel}</span><span>${game.legacy ? "АРКАДА" : game.difficulty}</span></div>
      </article>`).join("");
    resultsCount.textContent = `${visible.length} ${visible.length === 1 ? "игра" : visible.length > 1 && visible.length < 5 ? "игры" : "игр"}`;
    emptyState.hidden = visible.length !== 0;
    gameGrid.hidden = visible.length === 0;
  }
  function toggleFavorite(id) {
    if (favorites.has(id)) favorites.delete(id); else favorites.add(id);
    localStorage.setItem("quiet-arcade-favorites", JSON.stringify([...favorites]));
    render();
  }
  function openDetails(game) {
    selectedGame = game;
    document.getElementById("detailSeries").textContent = game.legacy ? "ЛЮБИМАЯ АРКАДА" : `МИНИ-ИГРА ${String(game.number).padStart(3, "0")} / 100`;
    document.getElementById("detailTitle").textContent = game.title;
    document.getElementById("detailCategory").textContent = game.categoryLabel;
    document.getElementById("detailIcon").textContent = game.icon;
    document.getElementById("detailCover").style.setProperty("--game-accent", game.accent);
    document.getElementById("detailDifficulty").textContent = game.difficulty;
    document.getElementById("detailSpeed").textContent = game.legacy ? "ИГРОВОЙ МИР" : "ОТДЕЛЬНЫЕ ПРАВИЛА";
    document.getElementById("detailDescription").textContent = game.detail;
    document.getElementById("detailControls").textContent = game.controls;
    document.getElementById("detailNote").textContent = game.legacy ? "Классическая игра из созданной ранее аркады." : "Самостоятельная короткая игра с отдельной целью и управлением.";
    const favoriteButton = document.getElementById("detailFavorite");
    favoriteButton.classList.toggle("active", favorites.has(game.id));
    favoriteButton.textContent = favorites.has(game.id) ? "♥ В ИЗБРАННОМ" : "♡ В ИЗБРАННОЕ";
    detailsDialog.showModal();
  }

  function startSelectedGame(game) {
    if (!game) return;
    document.getElementById("playingTitle").textContent = game.title;
    detailsDialog.close();
    playDialog.showModal();
    if (game.legacy) {
      cancelMini();
      microStage.hidden = true;
      gameFrame.hidden = false;
      gameFrame.src = game.href;
    } else {
      gameFrame.src = "about:blank";
      gameFrame.hidden = true;
      microStage.hidden = false;
      setupMini(game);
    }
  }

  function cancelMini() {
    cancelAnimationFrame(miniFrame);
    miniFrame = 0;
    mini = null;
  }

  function setupMini(game) {
    cancelMini();
    miniTouchControls.hidden = true;
    mini = { game, state: "ready", time: 0, score: 0, hits: 0, player: { x: 400, y: 400 }, objects: [], keys: new Set(), round: 0 };
    microAnswerForm.hidden = game.engine !== "word";
    microAnswer.value = "";
    document.getElementById("microTitle").textContent = game.title;
    document.getElementById("microText").textContent = game.detail;
    document.getElementById("microKicker").textContent = `${game.categoryLabel} · ИГРА ${String(game.number).padStart(3, "0")}`;
    document.getElementById("microControls").textContent = game.controls.toUpperCase();
    document.getElementById("microStatus").textContent = "ГОТОВ К ИГРЕ";
    document.getElementById("microScore").textContent = "0";
    microOverlay.classList.remove("hidden");
    initMiniState();
    drawMini();
  }

  function initMiniState() {
    const v = mini.game.variant;
    switch (mini.game.engine) {
      case "reaction": mini.phase = "wait"; mini.wait = 1.2 + Math.random() * 1.7; mini.flash = "ЖДИ СИГНАЛ"; mini.reactionSequence = ["red", "green", "red", "green", "green"]; mini.reactionIndex = 0; mini.doubleClicks = 0; mini.signal = v === 3 ? "red" : "green"; break;
      case "aim": mini.target = randomTarget(); mini.limit = 5 + v % 3; if(v===1||v===3)mini.shadow={x:mini.target.x+55,y:mini.target.y+25,r:v===1?34:mini.target.r+4}; break;
      case "dodge": mini.player = { x: M_W / 2, y: M_H - 70, r: 17, vx: 0 }; mini.spawn = 0; mini.objects = []; if(v===1)mini.chaser={x:70,y:M_H-70,r:18}; break;
      case "collect": mini.player = { x: 90, y: M_H - 80, r: 14 }; mini.items = Array.from({ length: 5 + v % 4 }, (_, i) => ({ x: 110 + (i * 103) % 620, y: 90 + (i * 71 + v * 27) % 330, found: false, order: i + 1 })); mini.limit = mini.items.length; mini.exit={x:M_W-75,y:M_H-75}; break;
      case "memory": mini.sequence = Array.from({ length: v===3?1:3 + v % 4 }, () => Math.floor(Math.random() * 4)); mini.inputIndex = 0; mini.showIndex = -1; mini.phase = "show"; mini.flashTime = 0; break;
      case "pairs": {
        if(v===2){const sums=[[1,9],[2,8],[3,7],[4,6],[5,5],[0,10]];mini.cards=sums.flatMap((pair,group)=>pair.map((value,index)=>({value,group,open:false,matched:false}))).sort(()=>Math.random()-.5);}
        else{const pairs=Array.from({length:6+(v%2)*2},(_,i)=>i);const deck=pairs.flatMap(value=>v===3?[{value,group:value,tone:0},{value,group:value,tone:1}]:[{value,group:value,tone:0,shadow:v===1},{value,group:value,tone:0,shadow:false}]);mini.cards=deck.sort(()=>Math.random()-.5).map(card=>({...card,open:false,matched:false}));}
        mini.cols = 4; mini.rows = mini.cards.length / 4; mini.openCards = []; mini.mismatch = 0; mini.turns=0; mini.moveLimit=16;
        break;
      }
      case "math": makeMathProblem(); mini.problemCount = 0; mini.problemLimit = 5; break;
      case "word": {
        const wordSets = ["КРОНА", "ВЕТЕР", "ОБЛАКО", "ЯБЛОКО", "ЗВЕЗДА"];
        mini.word = wordSets[(v + Math.floor(Math.random() * wordSets.length)) % wordSets.length];
        mini.scramble = mini.word.split("").sort(() => Math.random() - .5).join("");
        if (mini.scramble === mini.word) mini.scramble = mini.word.slice(1) + mini.word[0];
        if(v===1){mini.word="РАДУГА";mini.wordPrompt="Подсказка: цветная дуга после дождя · 6 букв";}
        if(v===2){mini.word="КИТ";mini.wordPrompt="Замени одну гласную в слове КОТ, чтобы вышло морское животное.";}
        if(v===3){mini.word="СОЛНЦЕ";mini.wordPrompt=`Вставь гласные: ${mini.word.replace(/[АЕЁИОУЫЭЮЯ]/g,"_")}`;}
        if(v===4){mini.word="КОТ";mini.rhymes=["РОТ","ПОТ","БОТ","МОТ"];mini.wordPrompt="Введи рифму к слову КОТ (например, РОТ).";}
        break;
      }
      case "timing": mini.marker = 0; mini.markerDir = 1; mini.zone = v===1?.5:v===2?.2+Math.random()*.6:v===3?.575:.25+Math.random()*.5; mini.rounds = 0; break;
      case "maze": {
        mini.cols = 10; mini.rows = 7; mini.cell = 42; mini.mazePlayer = { x: 0, y: 0 }; mini.exit = { x: 9, y: 6 }; mini.walls = new Set(); mini.turns=0;mini.lastDirection="";mini.hasKey=false;mini.key={x:5,y:2};mini.steps=0;mini.stepLimit=v===0?24:99;
        if(v===4){for(let y=0;y<7;y++)if(y!==3)mini.walls.add(`4,${y}`);}
        else for (let x = 2; x < 9; x += 2) { const gap = (x * 3 + v) % 7; for (let y = 0; y < 7; y++) if (y !== gap) mini.walls.add(`${x},${y}`); }
        break;
      }
      case "trace": mini.path = makeTracePath(v); mini.traceProgress = 0; mini.tracing = false; break;
      case "stack": mini.stack = [{ x: 400, y: 420, w: v===4?230:280 }]; mini.blockX = 100; mini.blockDir = 1; mini.blockW = v===4?230:280; mini.stackCount = 0; mini.lastShift=0; break;
      case "sort": makeSortItem(); mini.sortRound = 0; mini.sortLimit = 7; break;
      case "rhythm": mini.beats = Array.from({ length: 6 + v % 3 }, () => ["arrowup", "arrowdown", "arrowleft", "arrowright"][Math.floor(Math.random() * 4)]); mini.beatIndex = 0; break;
      case "shooter": mini.target = randomTarget(); mini.shots = 0; mini.ammo = 8; mini.lives = 3; mini.limit = 6; if(v===0||v===2)mini.target.y=75; if(v===3)mini.decoys=Array.from({length:3},()=>randomTarget()); break;
      case "catcher": mini.player = { x: M_W / 2, y: M_H - 55, w: 72 }; mini.spawn = 0; mini.missed = 0; mini.objects = []; break;
      case "balance": mini.balance = 0; mini.velocity = 0; mini.hold = 0; mini.gust = 0; mini.balanceTarget=0; break;
      case "sequence": {
        const v=mini.game.variant;
        let values;
        if(v===2) values=Array.from({length:9},(_,i)=>({label:"",rank:i+1,size:8+i*2}));
        else if(v===3) values=["ПН","ВТ","СР","ЧТ","ПТ","СБ","ВС"].map((label,i)=>({label,rank:i+1}));
        else if(v===4) values=[1,2,4,5,7,8,10,11].map((label,i)=>({label:String(label),rank:i+1}));
        else values=Array.from({length:9},(_,i)=>({label:String(i+1),rank:i+1}));
        if(v===1) values.forEach(item=>item.rank=values.length-item.rank+1);
        mini.seqTiles=values.sort(()=>Math.random()-.5);mini.seqIndex=0;break;
      }
      case "lights":
        mini.lightN = 3 + (v % 2);
        mini.targetLights=Array.from({length:mini.lightN*mini.lightN},(_,i)=>{
          const x=i%mini.lightN,y=Math.floor(i/mini.lightN);
          if(v===0)return false;
          if(v===1)return x===Math.floor(mini.lightN/2)&&y===Math.floor(mini.lightN/2);
          if(v===2)return x===0||y===0||x===mini.lightN-1||y===mini.lightN-1;
          if(v===3)return (x+y)%2===0;
          return true;
        });
        mini.lights=mini.targetLights.slice();
        for (let i = 0; i < 6 + v % 5; i++) toggleLight(Math.floor(Math.random() * mini.lights.length));
        break;
    }
  }

  function startMini() {
    if (!mini) return;
    mini.state = "playing";
    miniTouchControls.hidden = !["dodge", "collect", "maze", "rhythm", "catcher", "balance"].includes(mini.game.engine);
    mini.time = 0;
    miniPrevious = 0;
    microOverlay.classList.add("hidden");
    document.getElementById("microStatus").textContent = "ИГРА ИДЁТ";
    if (mini.game.engine === "memory") { mini.phase = "show"; mini.showIndex = -1; mini.flashTime = 0; }
    miniFrame = requestAnimationFrame(miniLoop);
  }

  function finishMini(win, message) {
    if (!mini) return;
    mini.state = win ? "won" : "lost";
    miniTouchControls.hidden = true;
    cancelAnimationFrame(miniFrame);
    document.getElementById("microStatus").textContent = win ? "ПРОЙДЕНО" : "ПОПРОБУЙ ЕЩЁ";
    document.getElementById("microScore").textContent = `${mini.score}`;
    document.getElementById("microKicker").textContent = win ? "ИСПЫТАНИЕ ПРОЙДЕНО" : "РАУНД ЗАВЕРШЁН";
    document.getElementById("microTitle").textContent = win ? "Отличная работа!" : "Ещё одна попытка?";
    document.getElementById("microText").textContent = message || mini.game.detail;
    document.getElementById("microStart").innerHTML = `${win ? "Играть ещё" : "Повторить"} <span>↗</span>`;
    microOverlay.classList.remove("hidden");
  }

  function miniLoop(timestamp) {
    if (!mini || mini.state !== "playing") return;
    const dt = miniPrevious ? Math.min((timestamp - miniPrevious) / 1000, .04) : 1 / 60;
    miniPrevious = timestamp;
    mini.time += dt;
    updateMini(dt);
    drawMini();
    if (mini && mini.state === "playing") miniFrame = requestAnimationFrame(miniLoop);
  }

  function updateMini(dt) {
    const v = mini.game.variant;
    switch (mini.game.engine) {
      case "reaction":
        if (mini.phase === "wait") { mini.wait -= dt; if (mini.wait <= 0) { mini.phase = "signal"; mini.time = 0; mini.flash = v === 3 ? "КРАСНЫЙ — ЖМИ!" : "ЖМИ СЕЙЧАС!"; } }
        else if (mini.time > 2.4) finishMini(false, "Сигнал прошёл — попробуй быть быстрее.");
        break;
      case "aim":
      case "shooter":
        mini.target.x += Math.sin(mini.time * (1.8 + v * .2)) * 1.7;
        mini.target.y += Math.cos(mini.time * (1.4 + v * .13)) * 1.2;
        mini.target.x = clamp(mini.target.x, 60, M_W - 60); mini.target.y = clamp(mini.target.y, 80, M_H - 80);
        if (mini.game.engine === "shooter") { mini.shots += dt; if (mini.shots > 18) finishMini(false, "Цели ушли за горизонт."); }
        else if (mini.time > 18) finishMini(false, "Время вышло — попробуй ещё.");
        break;
      case "dodge":
        mini.player.x = clamp(mini.player.x + ((mini.keys?.has("arrowright") || mini.keys?.has("d") ? 1 : 0) - (mini.keys?.has("arrowleft") || mini.keys?.has("a") ? 1 : 0)) * 340 * dt, 25, M_W - 25);
        mini.spawn -= dt;
        if (mini.spawn <= 0) { mini.objects.push({ x: 20 + Math.random() * (M_W - 40), y: -20, r: 10 + Math.random() * 9 }); mini.spawn = Math.max(.22, .72 - v * .07); }
        mini.objects.forEach((o) => { o.y += (190 + v * 24) * dt; if (Math.hypot(o.x - mini.player.x, o.y - mini.player.y) < o.r + mini.player.r) finishMini(false, "Столкновение! Уклоняйся в стороны."); });
        mini.objects = mini.objects.filter((o) => o.y < M_H + 30);
        if (mini.time >= 14 + v * 1.2) finishMini(true, "Продержался до конца раунда!");
        break;
      case "collect": {
        const input = directionInput(mini.keys);
        mini.player.x = clamp(mini.player.x + input.x * 250 * dt, 22, M_W - 22);
        mini.player.y = clamp(mini.player.y + input.y * 250 * dt, 22, M_H - 22);
        mini.items.forEach((item) => { if (!item.found && Math.hypot(item.x - mini.player.x, item.y - mini.player.y) < 27) { item.found = true; mini.score += 1; } });
        document.getElementById("microScore").textContent = `${mini.score} / ${mini.limit}`;
        if (mini.score >= mini.limit) finishMini(true, "Все цели собраны. Отличный маршрут!");
        else if (mini.time > 32) finishMini(false, "Не успел собрать всё — попробуй другой маршрут.");
        break;
      }
      case "memory":
        if (mini.phase === "show") {
          mini.flashTime += dt;
          if (mini.flashTime > .52) { mini.flashTime = 0; mini.showIndex += 1; if (mini.showIndex >= mini.sequence.length) { mini.phase = "input"; mini.showIndex = -1; } }
        }
        break;
      case "pairs":
        if (mini.mismatch > 0) { mini.mismatch -= dt; if (mini.mismatch <= 0) mini.openCards.forEach((i) => { if (!mini.cards[i].matched) mini.cards[i].open = false; }); }
        break;
      case "timing":
        mini.marker += mini.markerDir * (.65 + v * .12) * dt;
        if (mini.marker > 1 || mini.marker < 0) { mini.markerDir *= -1; mini.marker = clamp(mini.marker, 0, 1); }
        break;
      case "stack":
        mini.blockX += mini.blockDir * (220 + v * 35) * dt;
        if (mini.blockX > M_W - 100 || mini.blockX < 100) mini.blockDir *= -1;
        break;
      case "shooter":
        if (mini.shots > 18) finishMini(false, "Цели ушли за горизонт.");
        break;
      case "catcher":
        mini.player.x = clamp(mini.player.x + ((mini.keys?.has("arrowright") || mini.keys?.has("d") ? 1 : 0) - (mini.keys?.has("arrowleft") || mini.keys?.has("a") ? 1 : 0)) * 380 * dt, 42, M_W - 42);
        mini.spawn -= dt;
        if (mini.spawn <= 0) { mini.objects.push({ x: 24 + Math.random() * (M_W - 48), y: -20, good: Math.random() > .28, r: 11 }); mini.spawn = .7; }
        mini.objects.forEach((o) => {
          o.y += 220 * dt;
          if (!o.counted && o.y > M_H - 70 && o.y < M_H - 35 && Math.abs(o.x - mini.player.x) < 52) {
            o.counted = true;
            if (o.good) mini.score += 1; else mini.misses += 1;
          }
          if (!o.counted && o.y > M_H + 15) { o.counted = true; if (o.good) mini.misses += 1; }
        });
        mini.objects = mini.objects.filter((o) => o.y < M_H + 30);
        document.getElementById("microScore").textContent = `${mini.score} / 6`;
        if (mini.score >= 6) finishMini(true, "Поймал всё нужное и избежал ловушек!");
        else if (mini.misses >= 3) finishMini(false, "Слишком много промахов или неверных предметов.");
        break;
      case "balance":
        mini.gust += dt;
        if (mini.gust > .6) { mini.velocity += (Math.random() - .5) * 2.4; mini.gust = 0; }
        mini.velocity += ((mini.keys?.has("arrowright") || mini.keys?.has("d") ? 1 : 0) - (mini.keys?.has("arrowleft") || mini.keys?.has("a") ? 1 : 0)) * 4 * dt;
        mini.velocity *= .985;
        mini.balance = clamp(mini.balance + mini.velocity * dt, -1, 1);
        if (Math.abs(mini.balance) < .22) mini.hold += dt; else mini.hold = Math.max(0, mini.hold - dt * .5);
        document.getElementById("microScore").textContent = `${Math.floor(mini.hold)} / 10 с`;
        if (mini.hold >= 10) finishMini(true, "Равновесие удержано!");
        if (Math.abs(mini.balance) >= .98) finishMini(false, "Платформа накренилась — попробуй ещё раз.");
        break;
    }
  }

  function directionInput(set) {
    const left = set?.has("arrowleft") || set?.has("a");
    const right = set?.has("arrowright") || set?.has("d");
    const up = set?.has("arrowup") || set?.has("w");
    const down = set?.has("arrowdown") || set?.has("s");
    return { x: Number(Boolean(right)) - Number(Boolean(left)), y: Number(Boolean(down)) - Number(Boolean(up)) };
  }

  function randomTarget() { const v=mini?.game.variant||0, small=mini?.game.engine==="aim"&&v===1; return { x: 80 + Math.random() * (M_W - 160), y: 100 + Math.random() * (M_H - 200), r: small?13:v===4?29:25 }; }
  function makeMathProblem() {
    const a = 2 + Math.floor(Math.random() * 10);
    const b = 1 + Math.floor(Math.random() * 9);
    const op = ["+", "−", "×", "+", "−"][mini.game.variant];
    const answer = op === "+" ? a + b : op === "−" ? a - b : a * b;
    mini.question = { a, b, op, answer };
    mini.options = [...new Set([answer, answer + 1 + Math.floor(Math.random() * 4), answer - 1 - Math.floor(Math.random() * 4), answer + 6])].slice(0, 4).sort(() => Math.random() - .5);
  }
  function makeSortItem() {
    const variant = mini.game.variant;
    mini.sortValue = variant === 0 || variant === 4 ? Math.floor(Math.random() * 30) + 1 : Math.floor(Math.random() * 10);
    mini.sortSide = variant === 0 ? (mini.sortValue % 2 === 0 ? 0 : 1) : variant === 2 ? (mini.sortValue < 5 ? 0 : 1) : variant === 3 ? (mini.sortValue % 2 === 0 ? 0 : 1) : (mini.sortValue % 3 === 0 ? 0 : 1);
  }
  function makeTracePath(variant) {
    const paths = [
      [[65, 250], [200, 130], [350, 340], [510, 150], [730, 250]],
      [[70, 400], [210, 380], [280, 170], [480, 130], [720, 100]],
      [[80, 100], [220, 200], [360, 130], [480, 350], [720, 400]],
      [[60, 280], [200, 100], [350, 400], [540, 100], [740, 280]],
      [[70, 400], [220, 160], [400, 100], [600, 350], [730, 120]],
    ];
    return paths[variant];
  }
  function toggleLight(index) {
    const n = mini.lightN;
    const x = index % n, y = Math.floor(index / n);
    [[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy]) => {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < n && ny >= 0 && ny < n) mini.lights[ny * n + nx] = !mini.lights[ny * n + nx];
    });
  }

  function drawBase() {
    mctx.clearRect(0, 0, M_W, M_H);
    mctx.fillStyle = "#171a15"; mctx.fillRect(0, 0, M_W, M_H);
    mctx.strokeStyle = "rgba(203,207,181,.04)"; mctx.lineWidth = 1;
    for (let x = 0; x < M_W; x += 40) { mctx.beginPath(); mctx.moveTo(x, 0); mctx.lineTo(x, M_H); mctx.stroke(); }
    for (let y = 0; y < M_H; y += 40) { mctx.beginPath(); mctx.moveTo(0, y); mctx.lineTo(M_W, y); mctx.stroke(); }
    mctx.fillStyle = "#aaa"; mctx.font = '10px "DM Mono", monospace'; mctx.textAlign = "left";
    mctx.fillText(mini.game.categoryLabel, 20, 25);
  }
  function fillCircle(x,y,r,fill) { mctx.fillStyle = fill; mctx.beginPath(); mctx.arc(x,y,r,0,Math.PI*2); mctx.fill(); }
  function box(x,y,w,h,fill,r=8) {
    const q=Math.min(r,w/2,h/2); mctx.fillStyle=fill; mctx.beginPath(); mctx.moveTo(x+q,y); mctx.arcTo(x+w,y,x+w,y+h,q); mctx.arcTo(x+w,y+h,x,y+h,q); mctx.arcTo(x,y+h,x,y,q); mctx.arcTo(x,y,x+w,y,q); mctx.closePath(); mctx.fill();
  }
  function label(text,x,y,size=18,color="#e4e3d9") { mctx.fillStyle=color; mctx.font=`600 ${size}px Manrope, sans-serif`; mctx.textAlign="center"; mctx.fillText(text,x,y); }

  function drawMini() {
    if (!mini) return;
    drawBase();
    const v=mini.game.variant;
    switch(mini.game.engine) {
      case "reaction":
        const signal=mini.phase==="signal";
        const signalRed=mini.signal==="red";
        fillCircle(400,235,82,signal?(signalRed?"#a65e51":"#78865e"):"#4b5146");
        label(mini.flash,400,365,22);
        if(v===1)label(`СИГНАЛ ${mini.reactionIndex+1}/5 · ЖМИ ТОЛЬКО НА ЗЕЛЁНЫЙ`,400,420,10,"#85887b");
        else if(v===2)label(`ДВОЙНОЙ КЛИК · ${mini.doubleClicks||0}/2`,400,420,11,"#85887b");
        else if(v===4)label("ОКНО КОРОТКОЕ — НЕ МЕДЛИ",400,420,11,"#85887b");
        else if(mini.phase==="wait")label("НЕ СПЕШИ",400,420,11,"#85887b");
        break;
      case "aim": case "shooter":
        label(mini.game.engine==="shooter"?"ЗАЩИТИ МАЯК":"ПОПАДИ ПО МИШЕНИ",400,70,15);
        if(mini.shadow){fillCircle(mini.shadow.x,mini.shadow.y,mini.shadow.r+8,"rgba(130,135,121,.18)");fillCircle(mini.shadow.x,mini.shadow.y,mini.shadow.r,"#555a50");}
        if(mini.game.engine==="shooter"&&(v===0||v===2)){mctx.strokeStyle="#9c6657";mctx.setLineDash([8,8]);mctx.beginPath();mctx.moveTo(80,430);mctx.lineTo(720,430);mctx.stroke();mctx.setLineDash([]);}
        if(mini.game.engine==="shooter"&&v===3)mini.decoys.forEach(o=>fillCircle(o.x,o.y,o.r+5,"#444940"));
        fillCircle(mini.target.x,mini.target.y,mini.target.r+10,"rgba(180,190,150,.14)");
        fillCircle(mini.target.x,mini.target.y,mini.target.r,"#b9bd9b");
        fillCircle(mini.target.x,mini.target.y,mini.target.r*.55,"#505848");
        fillCircle(mini.target.x,mini.target.y,5,"#e4e0ca");
        label(mini.game.engine==="shooter"&&v===1?`ПОПАДАНИЯ ${mini.hits}/${mini.limit} · ВЫСТРЕЛЫ ${mini.ammo}`:`${mini.hits} / ${mini.limit}`,400,470,14,"#b7bc9c");
        break;
      case "dodge":
        mini.objects.forEach(o=>fillCircle(o.x,o.y,o.r,"#9f705d"));
        if(mini.chaser)fillCircle(mini.chaser.x,mini.chaser.y,mini.chaser.r,"#555a50");
        fillCircle(mini.player.x,mini.player.y,mini.player.r,"#b7bd98");
        label("УКЛОНЯЙСЯ",400,60,15); label(`${Math.max(0,Math.ceil(15+v-mini.time))} c`,400,95,12,"#aaa");
        break;
      case "collect":
        mini.items.forEach(o=>{if(!o.found){const shade=v===1?(o.order===mini.score+1?"#8caab0":"#b8b78d"):v===2?"#7d9c8c":v===3?"#b8b3a0":v===4?"#c3b58d":"#b8b78d";fillCircle(o.x,o.y,12,shade);if(v===3){mctx.fillStyle="#e2ddc1";mctx.beginPath();mctx.moveTo(o.x,o.y-8);mctx.lineTo(o.x+7,o.y);mctx.lineTo(o.x,o.y+8);mctx.lineTo(o.x-7,o.y);mctx.closePath();mctx.fill();}else label(v===1?String(o.order):v===2?"•":v===4?"⌑":"✦",o.x,o.y+4,11,"#30352d");}});
        if(v===4&&mini.score>=mini.limit){box(mini.exit.x-25,mini.exit.y-30,50,60,"#70795e",6);label("ВЫХОД",mini.exit.x,mini.exit.y+48,10,"#c3c8ad");}
        fillCircle(mini.player.x,mini.player.y,mini.player.r,"#9ba68b");
        label(v===1?`СЛЕДУЮЩЕЕ ПИСЬМО · ${mini.score+1}/${mini.limit}`:v===2?`ПОЛЕЙ РОСТКИ · ${mini.score}/${mini.limit}`:`СОБЕРИ ВСЁ · ${mini.score}/${mini.limit}`,400,45,14);
        break;
      case "memory":
        label(mini.phase==="show"?"ЗАПОМНИ":"ПОВТОРИ ПО ПОРЯДКУ",400,70,16);
        [[230,180],[410,180],[230,360],[410,360]].forEach(([x,y],i)=>{box(x-60,y-60,120,120,(mini.showIndex===i?"#b7bd98":"#30352d"),18);const glyph=mini.game.variant===4?["↑","→","←","↓"][i]:mini.game.variant===2?["♪","♫","♩","♬"][i]:String(i+1);label(glyph,x,y+7,20,mini.showIndex===i?"#20231d":"#c0c2b5");});
        label(`${mini.inputIndex||0} / ${mini.sequence.length}`,640,450,14,"#bbb");
        break;
      case "pairs":
        mini.cards.forEach((card,i)=>{
          const x=225+(i%mini.cols)*90, y=115+Math.floor(i/mini.cols)*76;
          const tint=mini.game.variant===3&&card.tone?"#8493a0":"#aaa98b";
          box(x-34,y-28,68,56,card.matched?"#626e55":card.open?tint:"#34392f",7);
          if(card.open||card.matched) label(mini.game.variant===2?String(card.value):"●◆▲✦⬟♥"[card.value%6],x,y+7,mini.game.variant===2?20:20,card.shadow?"#5a6056":"#1c201a");
        });
        label(`НАЙДЕНО ${mini.cards.filter(c=>c.matched).length/2} / ${mini.cards.length/2}`,400,465,13);
        break;
      case "math":
        label(mini.question.prompt,400,170,38);
        {const width=130,gap=35,total=mini.options.length*width+(mini.options.length-1)*gap,start=(M_W-total)/2;mini.options.forEach((n,i)=>{const x=start+i*(width+gap);box(x,260,width,90,"#353a30",10);label(String(n),x+65,315,23);});}
        label(`${mini.problemCount} / ${mini.problemLimit}`,400,430,14,"#aab18b");
        break;
      case "word":
        label(["СОБЕРИ СЛОВО","УГАДАЙ ПО ПОДСКАЗКЕ","МОСТ ИЗ БУКВ","ВЕРНИ ГЛАСНЫЕ","НАЙДИ РИФМУ"][v],400,145,15,"#aab18b");
        label(v===0?mini.scramble.split("").join("  "):v===1?"_ _ _ _ _ _":v===2?"КОТ  →  ?":v===3?mini.wordPrompt.split(": ")[1]:"КОТ  →  ?",400,255,39);
        label(mini.wordPrompt||"Перемешай буквы и собери слово",400,345,13,"#9b9d91");
        break;
      case "timing":
        if(v===1){const angle=(mini.marker-.5)*2.5,bobX=400+Math.sin(angle)*190,bobY=115+Math.cos(angle)*190;mctx.strokeStyle="#454b40";mctx.lineWidth=5;mctx.beginPath();mctx.moveTo(400,115);mctx.lineTo(bobX,bobY);mctx.stroke();fillCircle(400,115,11,"#9aa087");fillCircle(bobX,bobY,18,"#d3c69f");box(365,284,70,42,"rgba(132,151,102,.3)",8);}
        else if(v===2){const radius=35+mini.marker*185,targetRadius=35+mini.zone*185;fillCircle(400,250,radius,"rgba(176,183,150,.08)");mctx.strokeStyle="#626c53";mctx.lineWidth=5;mctx.beginPath();mctx.arc(400,250,targetRadius,0,Math.PI*2);mctx.stroke();fillCircle(400,250,8,"#d3c69f");}
        else if(v===3){box(390,110,20,300,"#383d33",9);box(372,260,56,45,"#667250",8);fillCircle(400,110+mini.marker*300,15,"#d3c69f");}
        else{box(120,240,560,16,"#383d33",8);box(120+mini.zone*560-30,225,60,46,"#667250",8);fillCircle(120+mini.marker*560,248,15,"#d3c69f");}
        label("ОСТАНОВИ В ЗЕЛЁНОЙ ЗОНЕ",400,180,14);label(`${mini.rounds} / 3`,400,340,14,"#b7bc9c");
        break;
      case "maze": {
        const size=mini.cell,ox=(M_W-mini.cols*size)/2,oy=(M_H-mini.rows*size)/2;
        for(let y=0;y<mini.rows;y++)for(let x=0;x<mini.cols;x++){
          const wall=mini.walls.has(`${x},${y}`);box(ox+x*size+2,oy+y*size+2,size-4,size-4,wall?(mini.game.variant===3?"#242920":"#626658"):"#242920",4);
        }
        if(mini.game.variant===1&&!mini.hasKey){const kx=ox+mini.key.x*size+size/2,ky=oy+mini.key.y*size+size/2;fillCircle(kx,ky,11,"#d4c69d");label("⌑",kx,ky+5,12,"#262a22");}
        box(ox+mini.exit.x*size+5,oy+mini.exit.y*size+5,size-10,size-10,mini.game.variant===1&&!mini.hasKey?"#6b5744":"#aab18b",6);
        fillCircle(ox+mini.mazePlayer.x*size+size/2,oy+mini.mazePlayer.y*size+size/2,12,"#d4c69d");
        label("НАЙДИ ВЫХОД",400,55,14);
        break;
      }
      case "trace":
        mctx.strokeStyle="#59634f";mctx.lineWidth=23;mctx.lineCap="round";mctx.lineJoin="round";mctx.beginPath();mini.path.forEach(([x,y],i)=>i?mctx.lineTo(x,y):mctx.moveTo(x,y));mctx.stroke();
        mctx.strokeStyle="#b7bd98";mctx.lineWidth=3;mctx.setLineDash([7,8]);mctx.stroke();mctx.setLineDash([]);
        mini.path.forEach(([x,y],i)=>fillCircle(x,y,i===0||i===mini.path.length-1?15:5,i===0?"#d1c69c":"#abb18b"));
        if(mini.tracePoint)fillCircle(mini.tracePoint.x,mini.tracePoint.y,7,"#e0c992");
        label("ПРОВЕДИ ПО ЛИНИИ",400,55,14);
        break;
      case "stack":
        mini.stack.forEach((b,i)=>{const colors=[["#747d62","#aab18b"],["#778b91","#b1c0be"],["#8c816c","#b8aa8d"],["#a27e70","#d2ad9b"],["#777d7f","#b9c0c0"]][v];box(b.x-b.w/2,b.y,b.w,25,colors[i%2],v===4?8:4);if(v===1){mctx.fillStyle="rgba(238,232,213,.4)";mctx.fillRect(b.x-b.w/2+6,b.y+5,b.w-12,2);}});
        box(mini.blockX-mini.blockW/2,120,mini.blockW,25,["#c2ab83","#b1c0be","#8c816c","#d2ad9b","#b9c0c0"][v],v===4?8:4);
        label(`ПОСТАВЬ БЛОК · ${mini.stackCount}/6`,400,70,14);
        break;
      case "sort":
        label(mini.sortPrompt,400,130,17);box(145,245,210,105,"#343a30",10);box(445,245,210,105,"#343a30",10);
        label(mini.sortLeft,250,306,18);label(mini.sortRight,550,306,18);if(mini.sortColor){fillCircle(400,220,26,mini.sortColor);}else label(String(mini.sortVisual),400,225,mini.game.variant===4?42:30,"#d3c69d");
        label(`${mini.sortRound}/${mini.sortLimit}`,400,405,13);
        break;
      case "rhythm":
        label("ПОВТОРИ СТРЕЛКУ",400,135,15);label(({arrowup:"↑",arrowdown:"↓",arrowleft:"←",arrowright:"→"})[mini.beats[mini.beatIndex]]||"✓",400,285,92,"#c0c6a2");
        label(`${mini.beatIndex}/${mini.beats.length}`,400,405,14);
        break;
      case "catcher":
        mini.objects.forEach(o=>{const icons=[["●","◆"],["✦","•"],["❄","✧"],["A","B"],["♧","×"]][v];const colors=[["#b7bd98","#9c6657"],["#d0c59f","#555a50"],["#d9e0df","#84949c"],["#8da9a6","#ae7660"],["#8da876","#8f6957"]][v];fillCircle(o.x,o.y,o.r,colors[o.good?0:1]);label(icons[o.good?0:1],o.x,o.y+5,13,"#242820");});
        box(mini.player.x-42,430,84,20,"#879174",7);label(`${mini.score}/6`,400,50,14);
        break;
      case "balance":
        box(115,230,570,26,"#343a30",13);box(115+((mini.balance+1)/2)*570-15,220,30,46,"#c4b98f",10);
        box(115+((mini.balanceTarget+1)/2)*570-63,225,126,36,"rgba(132,151,102,.28)",9);
        label("УДЕРЖИВАЙ МАРКЕР В ЦЕНТРЕ",400,170,15);label(`${Math.floor(mini.hold)} / 10 с`,400,330,14);
        break;
      case "sequence":
        mini.seqTiles.forEach((tile,i)=>{const x=220+(i%3)*180,y=150+Math.floor(i/3)*100;if(mini.game.variant===2){fillCircle(x,y,8+tile.rank*2,"#9ba68b");}else{box(x-52,y-35,104,70,"#33382f",10);label(tile.label,x,y+9,mini.game.variant===3?16:23);} });
        label(`СЛЕДУЮЩИЙ: ${mini.seqTiles.find(tile=>tile.rank===mini.seqIndex+1)?.label||mini.seqIndex+1}`,400,470,14,"#c3b58d");
        break;
      case "lights": {
        const n=mini.lightN,size=68,ox=(M_W-n*size)/2,oy=(M_H-n*size)/2;
        mini.lights.forEach((on,i)=>{const x=ox+(i%n)*size,y=oy+Math.floor(i/n)*size;box(x+4,y+4,size-8,size-8,on?"#c6bb91":"#34392f",9);if(on)fillCircle(x+size/2,y+size/2,8,"#ece2bd");});
        label(["ПОГАСИ ВСЕ ОГНИ","ОСТАВЬ ОДИН","ЗАЖГИ РАМКУ","ШАХМАТНЫЙ УЗОР","ЗАЖГИ ВСЕ ОГНИ"][mini.game.variant],400,55,14);
        break;
      }
    }
  }

  function updateMini(dt) {
    const v=mini.game.variant;
    switch(mini.game.engine) {
      case "reaction":
        if(mini.phase==="wait"){
          mini.wait-=dt;
          if(mini.wait<=0){mini.phase="signal";mini.time=0;mini.signal=v===1?mini.reactionSequence[mini.reactionIndex]:v===3?"red":"green";mini.flash=mini.signal==="red"?"КРАСНЫЙ":"ЗЕЛЁНЫЙ — ЖМИ";}
        }else if(v===1&&mini.signal==="red"&&mini.time>.55){
          mini.reactionIndex++;
          if(mini.reactionIndex>=mini.reactionSequence.length)finishMini(true,"Ложные сигналы пропущены — серия пройдена!");
          else{mini.phase="wait";mini.wait=.35;mini.flash="СЛЕДИ ЗА СИГНАЛОМ";}
        }else if(v===1&&mini.signal==="green"&&mini.time>.8)finishMini(false,"Зелёный сигнал пропущен.");
        else if(v===2&&mini.doubleClicks>0&&mini.time>.42)finishMini(false,"Второй удар прозвучал слишком поздно.");
        else if(v!==1&&mini.time>(v===4?.65:v===2?1.5:2))finishMini(false,"Сигнал прошёл мимо.");
        break;
      case "aim":
        mini.target.x+=Math.sin(mini.time*2.3)*1.6;mini.target.y+=Math.cos(mini.time*1.6)*1.1;
        mini.target.x=clamp(mini.target.x,50,M_W-50);mini.target.y=clamp(mini.target.y,70,M_H-70);
        if(mini.shadow){mini.shadow.x=clamp(mini.target.x+55,45,M_W-45);mini.shadow.y=clamp(mini.target.y+25,65,M_H-65);}
        if(v===4)mini.target.r=Math.max(12,29-mini.time*.8);
        if(mini.time>20)finishMini(false,"Время вышло.");
        break;
      case "dodge": {
        const dir=directionInput(mini.keys);
        if(v===1){
          mini.player.x=clamp(mini.player.x+dir.x*300*dt,20,M_W-20);
          const dx=mini.player.x-mini.chaser.x,dy=mini.player.y-mini.chaser.y,len=Math.hypot(dx,dy)||1;
          mini.chaser.x+=dx/len*(95+v*10)*dt;mini.chaser.y+=dy/len*(95+v*10)*dt;
          if(Math.hypot(mini.chaser.x-mini.player.x,mini.chaser.y-mini.player.y)<mini.player.r+mini.chaser.r)finishMini(false,"Тень догнала тебя.");
        }else{
          if(v===3){mini.player.vx=(mini.player.vx||0)+dir.x*900*dt;mini.player.vx*=Math.pow(.94,dt*60);mini.player.x=clamp(mini.player.x+mini.player.vx*dt,20,M_W-20);}
          else mini.player.x=clamp(mini.player.x+dir.x*330*dt+(v===2?Math.sin(mini.time*2)*38*dt:0),20,M_W-20);
          mini.objects.forEach(o=>o.y+=o.speed*dt);
          mini.spawn-=dt;
          if(mini.spawn<=0){mini.objects.push({x:20+Math.random()*(M_W-40),y:-18,r:10+Math.random()*10,speed:180+v*28});mini.spawn=Math.max(.22,.68-v*.06);}
          mini.objects=mini.objects.filter(o=>o.y<M_H+20);
          if(mini.objects.some(o=>Math.hypot(o.x-mini.player.x,o.y-mini.player.y)<o.r+15))finishMini(false,"Задело препятствие.");
        }
        if(mini.time>13+v*1.4)finishMini(true,"Ты продержался до конца!");
        break;
      }
      case "collect": {
        const d=directionInput(mini.keys);mini.player.x=clamp(mini.player.x+d.x*260*dt,18,M_W-18);mini.player.y=clamp(mini.player.y+d.y*260*dt,18,M_H-18);
        mini.items.forEach(o=>{if(!o.found&&Math.hypot(o.x-mini.player.x,o.y-mini.player.y)<27){if(v===1&&o.order!==mini.score+1)return;o.found=true;mini.score++;}});
        document.getElementById("microScore").textContent=`${mini.score}/${mini.limit}`;
        if(mini.score===mini.limit&&v!==4)finishMini(true,v===1?"Все письма доставлены по порядку!":"Маршрут собран целиком!");
        if(v===4&&mini.score===mini.limit&&Math.hypot(mini.exit.x-mini.player.x,mini.exit.y-mini.player.y)<48)finishMini(true,"Ключи собраны, выход открыт!");
        if(mini.time>30)finishMini(false,"Время вышло.");break;
      }
      case "memory": if(mini.phase==="show"){mini.flashTime+=dt;if(mini.flashTime>.55){mini.flashTime=0;mini.showIndex++;if(mini.showIndex>=mini.sequence.length){mini.phase="input";mini.showIndex=-1;}}}break;
      case "pairs": if(mini.mismatch>0){mini.mismatch-=dt;if(mini.mismatch<=0){mini.openCards.forEach(i=>{if(!mini.cards[i].matched)mini.cards[i].open=false;});mini.openCards=[];}}break;
      case "timing":mini.marker+=mini.markerDir*(.65+v*.13+(v===4?mini.rounds*.35:0))*dt;if(mini.marker>1||mini.marker<0){mini.markerDir*=-1;mini.marker=clamp(mini.marker,0,1);}break;
      case "stack":mini.blockX+=mini.blockDir*(205+v*40)*dt;if(mini.blockX>690||mini.blockX<110)mini.blockDir*=-1;break;
      case "shooter":
        if(v===0||v===2){mini.target.y+=(v===0?100:165)*dt;mini.target.x+=Math.sin(mini.time*3)*75*dt;if(mini.target.y>430)finishMini(false,"Цель достигла маяка.");}
        else{mini.target.x+=Math.sin(mini.time*3)*2;mini.target.y+=Math.cos(mini.time*2)*1.4;if(mini.decoys)mini.decoys.forEach((o,i)=>{o.x+=Math.sin(mini.time*2+i)*.7;o.y+=Math.cos(mini.time*1.7+i)*.5;});}
        if(mini.time>18)finishMini(false,"Цели скрылись.");
        break;
      case "catcher": {const dir=directionInput(mini.keys);mini.player.x=clamp(mini.player.x+dir.x*380*dt,42,M_W-42);mini.objects.forEach(o=>o.y+=220*dt);mini.spawn-=dt;if(mini.spawn<=0){mini.objects.push({x:22+Math.random()*(M_W-44),y:-20,good:Math.random()>.3});mini.spawn=.65;}mini.objects.forEach(o=>{if(!o.done&&o.y>420&&Math.abs(o.x-mini.player.x)<52){o.done=true;if(o.good)mini.score++;else mini.misses++;}if(!o.done&&o.y>M_H){o.done=true;if(o.good)mini.misses++;}});mini.objects=mini.objects.filter(o=>o.y<M_H+20);document.getElementById("microScore").textContent=`${mini.score}/6`;if(mini.score>=6)finishMini(true,"Нужные предметы пойманы!");if(mini.misses>=3)finishMini(false,"Слишком много промахов.");break;}
      case "balance": {const dir=directionInput(mini.keys);mini.gust-=dt;if(mini.gust<=0){mini.velocity+=(Math.random()-.5)*2.3;mini.gust=.5;}mini.velocity-=dir.x*3.7*dt;mini.velocity*=.985;mini.balance=clamp(mini.balance+mini.velocity*dt,-1,1);mini.balanceTarget=v===0?0:v===1?Math.sin(mini.time*.8)*.34:v===2?Math.sin(mini.time*1.1)*.48:v===3?(Math.floor(mini.time*1.3)%2?-.32:.32):Math.sin(mini.time*.55)*.2;if(Math.abs(mini.balance-mini.balanceTarget)<.22)mini.hold+=dt;else mini.hold=Math.max(0,mini.hold-dt*.5);document.getElementById("microScore").textContent=`${Math.floor(mini.hold)}/10с`;if(mini.hold>=10)finishMini(true,"Удержал равновесие!");if(Math.abs(mini.balance)>.99)finishMini(false,"Баланс потерян.");break;}
    }
  }

  function pointerMini(event) {
    const rect=microCanvas.getBoundingClientRect();
    return {x:(event.clientX-rect.left)*M_W/rect.width,y:(event.clientY-rect.top)*M_H/rect.height};
  }
  function handleMiniClick(event) {
    if(!mini||mini.state!=="playing")return;
    const p=pointerMini(event),v=mini.game.variant;
    switch(mini.game.engine){
      case "reaction":
        if(v===1){if(mini.phase==="signal"&&mini.signal==="green"){mini.reactionIndex++;mini.score=mini.reactionIndex;document.getElementById("microScore").textContent=`${mini.reactionIndex}/5`;if(mini.reactionIndex>=mini.reactionSequence.length)finishMini(true,"Все ложные сигналы пройдены!");else{mini.phase="wait";mini.wait=.35;mini.flash="СЛЕДИ ЗА СИГНАЛОМ";}}else finishMini(false,"Нажимать нужно только на зелёный сигнал.");}
        else if(v===2){if(mini.phase!=="signal")finishMini(false,"Слишком рано.");else if(mini.doubleClicks===0){mini.doubleClicks=1;mini.time=0;mini.flash="ЕЩЁ ОДИН УДАР!";}else finishMini(true,"Двойной сигнал пойман!");}
        else if(mini.phase==="signal"&&mini.signal===(v===3?"red":"green"))finishMini(true,`Реакция: ${Math.round(mini.time*1000)} мс.`);
        else finishMini(false,"Слишком рано или неверный цвет!");
        break;
      case "aim":
        if(mini.shadow&&Math.hypot(p.x-mini.shadow.x,p.y-mini.shadow.y)<mini.shadow.r){finishMini(false,v===1?"Большая мишень — ловушка!":"Ты попал в тень.");break;}
        if(Math.hypot(p.x-mini.target.x,p.y-mini.target.y)<mini.target.r+8){mini.hits++;mini.score=mini.hits;document.getElementById("microScore").textContent=`${mini.hits}/${mini.limit}`;if(mini.hits>=mini.limit)finishMini(true,"Все мишени поражены!");else{mini.target=randomTarget();if(mini.shadow){mini.shadow.x=mini.target.x+55;mini.shadow.y=mini.target.y+25;mini.shadow.r=v===1?34:mini.target.r+4;}}}
        break;
      case "shooter": {
        const decoyIndex=mini.decoys?.findIndex(o=>Math.hypot(p.x-o.x,p.y-o.y)<o.r+8)??-1;
        if(decoyIndex>=0){mini.lives--;document.getElementById("microScore").textContent=`${mini.hits}/${mini.limit} · ♥${mini.lives}`;if(mini.lives<=0)finishMini(false,"Ложные цели сбили прицел.");break;}
        const hit=Math.hypot(p.x-mini.target.x,p.y-mini.target.y)<mini.target.r+8;
        if(v===1){mini.ammo--;document.getElementById("microScore").textContent=`${mini.hits}/${mini.limit} · ${mini.ammo} выстр.`;}
        if(hit){mini.hits++;mini.score=mini.hits;document.getElementById("microScore").textContent=`${mini.hits}/${mini.limit}${v===1?` · ${mini.ammo} выстр.`:""}`;if(mini.hits>=mini.limit){finishMini(true,"Маяк защищён!");break;}}
        else if(v!==1){mini.lives--;if(mini.lives<=0){finishMini(false,"Боезапас закончился.");break;}}
        if(v===0||v===2){mini.target.x=70+Math.random()*(M_W-140);mini.target.y=65;}
        else mini.target=randomTarget();
        if(mini.decoys)mini.decoys=Array.from({length:3},()=>randomTarget());
        if(v===1&&mini.ammo<=0&&mini.hits<mini.limit)finishMini(false,"Патроны закончились раньше мишеней.");
        break;
      }
      case "memory":{if(mini.phase!=="input")break;const centers=[[230,180],[410,180],[230,360],[410,360]];const index=centers.findIndex(([x,y])=>Math.abs(p.x-x)<60&&Math.abs(p.y-y)<60);if(index>=0)submitMemory(index);break;}
      case "pairs":{const col=Math.floor((p.x-191)/90),row=Math.floor((p.y-87)/76),i=row*mini.cols+col;if(col<0||col>=mini.cols||row<0||row>=mini.rows||!mini.cards[i]||mini.cards[i].matched||mini.cards[i].open||mini.mismatch>0)return;mini.cards[i].open=true;mini.openCards.push(i);if(mini.openCards.length===2){mini.turns++;const [a,b]=mini.openCards;const first=mini.cards[a],second=mini.cards[b];const isPair=v===2?first.value+second.value===10:v===3?first.value===second.value&&first.tone!==second.tone:first.value===second.value;if(isPair){first.matched=second.matched=true;mini.openCards=[];mini.score++;}else mini.mismatch=.65;document.getElementById("microScore").textContent=`${mini.score}/${mini.cards.length/2} · ${mini.turns}/${mini.moveLimit} ходов`;if(mini.cards.every(c=>c.matched))finishMini(true,"Все пары найдены!");else if(v===0&&mini.turns>=mini.moveLimit)finishMini(false,"Лимит ходов закончился.");}break;}
      case "math":{const width=130,gap=35,total=mini.options.length*width+(mini.options.length-1)*gap,start=(M_W-total)/2;const i=mini.options.findIndex((_,index)=>{const x=start+index*(width+gap);return p.x>=x&&p.x<=x+width&&p.y>=260&&p.y<=350;});if(i<0)return;if(mini.options[i]===mini.question.answer){mini.problemCount++;mini.score=mini.problemCount;document.getElementById("microScore").textContent=`${mini.problemCount}/${mini.problemLimit}`;if(mini.problemCount>=mini.problemLimit)finishMini(true,"Все ответы верны!");else makeMathProblem();}else finishMini(false,"Ответ неверный. Попробуй ещё раз.");break;}
      case "timing":{const tolerance=v===2?.11:v===1?.055:v===4?.045:.075;const good=Math.abs(mini.marker-mini.zone)<tolerance;if(!good){finishMini(false,"Нужно точнее попасть в зону.");break;}mini.rounds++;mini.score=mini.rounds;document.getElementById("microScore").textContent=`${mini.rounds}/3`;if(mini.rounds>=3)finishMini(true,"Три точных попадания!");else{mini.zone=v===1?.5:v===3?.575:.2+Math.random()*.6;mini.marker=0;mini.markerDir=1;}break;}
      case "stack":{const previous=mini.stack[mini.stack.length-1],shift=Math.sign(mini.blockX-previous.x),left=Math.max(previous.x-previous.w/2,mini.blockX-mini.blockW/2),right=Math.min(previous.x+previous.w/2,mini.blockX+mini.blockW/2),w=right-left;if(w<15||(v===1&&Math.abs(mini.blockX-previous.x)>42)||(v===2&&mini.stackCount>0&&shift===mini.lastShift)||(v===4&&w<previous.w*.62)){finishMini(false,v===2?"Для моста чередуй стороны.":"Башня потеряла равновесие.");break;}mini.stack.push({x:(left+right)/2,y:previous.y-30,w});mini.blockW=w;mini.lastShift=shift;mini.stackCount++;mini.score=mini.stackCount;document.getElementById("microScore").textContent=`${mini.stackCount}/6`;if(mini.stackCount>=6)finishMini(true,"Башня стоит ровно!");break;}
      case "sort":{const side=p.x<M_W/2?0:1;if(side===mini.sortSide){mini.sortRound++;mini.score=mini.sortRound;document.getElementById("microScore").textContent=`${mini.sortRound}/${mini.sortLimit}`;if(mini.sortRound>=mini.sortLimit)finishMini(true,"Всё разложено правильно!");else makeSortItem();}else finishMini(false,"Предмет попал не в ту корзину.");break;}
      case "sequence":{const col=Math.floor((p.x-168)/180),row=Math.floor((p.y-115)/100),i=row*3+col;if(col<0||col>=3||row<0||i>=mini.seqTiles.length)return;const tile=mini.seqTiles[i];if(tile.rank===mini.seqIndex+1){mini.seqIndex++;mini.score++;document.getElementById("microScore").textContent=`${mini.seqIndex}/${mini.seqTiles.length}`;if(mini.seqIndex>=mini.seqTiles.length)finishMini(true,"Последовательность собрана!");}else finishMini(false,"Сбился с порядка.");break;}
      case "lights":{const n=mini.lightN,size=68,ox=(M_W-n*size)/2,oy=(M_H-n*size)/2,col=Math.floor((p.x-ox)/size),row=Math.floor((p.y-oy)/size);if(col<0||col>=n||row<0||row>=n)return;toggleLight(row*n+col);if(mini.lights.every((on,i)=>on===mini.targetLights[i]))finishMini(true,"Узор собран!");break;}
    }
  }

  function handleMiniKey(event) {
    if(!mini||mini.state!=="playing")return;
    const key=event.key.toLowerCase();
    if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(key))event.preventDefault();
    mini.keys ||= new Set();
    if(mini.game.engine==="memory"&&mini.phase==="input") { const n=Number(key)-1; if(n>=0&&n<4)submitMemory(n); return; }
    if(mini.game.engine==="rhythm"){
      if(key===mini.beats[mini.beatIndex]){mini.beatIndex++;mini.score=mini.beatIndex;document.getElementById("microScore").textContent=`${mini.beatIndex}/${mini.beats.length}`;if(mini.beatIndex>=mini.beats.length)finishMini(true,"Ритм пойман!");}else finishMini(false,"Не тот такт.");return;
    }
    if(mini.game.engine==="maze"){
      const d={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]}[key];if(!d)return;const direction=`${d[0]},${d[1]}`;if(mini.game.variant===2&&mini.lastDirection&&mini.lastDirection!==direction){mini.turns++;if(mini.turns>1){finishMini(false,"Использован второй поворот.");return;}}const nx=mini.mazePlayer.x+d[0],ny=mini.mazePlayer.y+d[1];if(nx<0||nx>=mini.cols||ny<0||ny>=mini.rows||mini.walls.has(`${nx},${ny}`)){if(mini.game.variant===3)document.getElementById("microStatus").textContent="СТЕНА СКРЫТА В ТУМАНЕ";return;}mini.lastDirection=direction;mini.mazePlayer={x:nx,y:ny};mini.steps++;mini.score++;document.getElementById("microScore").textContent=mini.game.variant===0?`${mini.steps}/${mini.stepLimit} шагов`:`${mini.steps} шагов`;if(mini.game.variant===0&&mini.steps>mini.stepLimit){finishMini(false,"Превышен лимит шагов.");return;}if(mini.game.variant===1&&!mini.hasKey&&nx===mini.key.x&&ny===mini.key.y){mini.hasKey=true;document.getElementById("microStatus").textContent="КЛЮЧ НАЙДЕН";}if(nx===mini.exit.x&&ny===mini.exit.y){if(mini.game.variant===1&&!mini.hasKey)document.getElementById("microStatus").textContent="СНАЧАЛА НАЙДИ КЛЮЧ";else finishMini(true,mini.game.variant===1?"Ключ открыл дверь!":"Выход найден!");}return;
    }
    if(mini.game.engine==="timing"&&key===" "){handleMiniClick({clientX:microCanvas.getBoundingClientRect().left+microCanvas.getBoundingClientRect().width*(.15+mini.marker*.7),clientY:microCanvas.getBoundingClientRect().top+microCanvas.getBoundingClientRect().height*.5});return;}
    mini.keys.add(key);
  }

  function submitMemory(index){
    if(index===mini.sequence[mini.inputIndex]){mini.inputIndex++;mini.score=mini.inputIndex;document.getElementById("microScore").textContent=`${mini.inputIndex}/${mini.sequence.length}`;if(mini.inputIndex>=mini.sequence.length)finishMini(true,"Последовательность повторена!");}
    else finishMini(false,"Последовательность сбилась.");
  }

  function handleMiniKeyUp(event){if(mini?.keys)mini.keys.delete(event.key.toLowerCase());}
  function makeMathProblem(){const v=mini.game.variant;if(v===3){const n=6+Math.floor(Math.random()*35),answer=n%3===0?"ДА":"НЕТ";mini.question={prompt:`${n} ДЕЛИТСЯ НА 3?`,answer};mini.options=["ДА","НЕТ"];return;}if(v===4){const a=1+Math.floor(Math.random()*20),b=1+Math.floor(Math.random()*20),answer=a<b?"<":a>b?">":"=";mini.question={prompt:`${a}  ?  ${b}`,answer};mini.options=["<",">","="];return;}const a=2+Math.floor(Math.random()*10),b=1+Math.floor(Math.random()*9),op=["+","−","×"][v],answer=op==="+"?a+b:op==="−"?a-b:a*b;mini.question={prompt:`${a} ${op} ${b} = ?`,answer};mini.options=[answer,answer+2,answer-1,answer+5].sort(()=>Math.random()-.5);}
  function makeSortItem(){
    const v=mini.game.variant;
    mini.sortColor=null;
    if(v===1){
      const palette=[{name:"ТЁПЛЫЙ",color:"#bd795f",side:0},{name:"ХОЛОДНЫЙ",color:"#718d9b",side:1},{name:"ТЁПЛЫЙ",color:"#c0a06e",side:0},{name:"ХОЛОДНЫЙ",color:"#8185a0",side:1}];
      const item=palette[Math.floor(Math.random()*palette.length)];mini.sortValue=item.name;mini.sortColor=item.color;mini.sortSide=item.side;mini.sortVisual="";
    }else if(v===3){
      const shapes=[{label:"▲",corners:3},{label:"□",corners:4},{label:"⬟",corners:5},{label:"○",corners:0}];
      const item=shapes[Math.floor(Math.random()*shapes.length)];mini.sortValue=item.corners;mini.sortVisual=item.label;mini.sortSide=item.corners===3||item.corners===4?0:1;
    }else if(v===4){
      const objects=[{label:"🍎",fruit:true},{label:"🍐",fruit:true},{label:"⌚",fruit:false},{label:"🍇",fruit:true},{label:"⚽",fruit:false},{label:"🍊",fruit:true}];
      const item=objects[Math.floor(Math.random()*objects.length)];mini.sortValue=item.label;mini.sortVisual=item.label;mini.sortSide=item.fruit?0:1;
    }else{
      mini.sortValue=Math.floor(Math.random()*20)+1;mini.sortVisual=String(mini.sortValue);
      mini.sortSide=v===0?(mini.sortValue%2===0?0:1):v===2?(mini.sortValue<10?0:1):(mini.sortValue%3===0?0:1);
    }
    mini.sortLeft=["ЧЁТНЫЕ","ТЁПЛЫЕ","МЕНЬШЕ 10","3–4 УГЛА","ФРУКТЫ"][v];
    mini.sortRight=["НЕЧЁТНЫЕ","ХОЛОДНЫЕ","10 И БОЛЬШЕ","0 ИЛИ 5+ УГЛОВ","ПРЕДМЕТЫ"][v];
    mini.sortPrompt=["Разложи по чётности","Определи температуру цвета","Меньше или больше десяти?","Сколько углов у фигуры?","Фрукт или другой предмет?"][v];
  }
  function makeTracePath(variant){const paths=[[[65,250],[200,130],[350,340],[510,150],[730,250]],[[70,400],[210,380],[280,170],[480,130],[720,100]],[[80,100],[220,200],[360,130],[480,350],[720,400]],[[60,280],[200,100],[350,400],[540,100],[740,280]]];if(variant===4)return Array.from({length:13},(_,i)=>{const a=-Math.PI/2+i*Math.PI*2/12;return[400+165*Math.cos(a),250+165*Math.sin(a)];});return paths[variant%paths.length];}
  function toggleLight(index){const n=mini.lightN,x=index%n,y=Math.floor(index/n);[[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const xx=x+dx,yy=y+dy;if(xx>=0&&xx<n&&yy>=0&&yy<n)mini.lights[yy*n+xx]=!mini.lights[yy*n+xx];});}

  gameGrid.addEventListener("click", (event) => {
    const favorite=event.target.closest("[data-favorite]");
    if(favorite){event.stopPropagation();toggleFavorite(favorite.dataset.favorite);return;}
    const card=event.target.closest(".game-card");
    if(card){const game=games.find(item=>item.id===card.dataset.id);if(game)openDetails(game);}
  });
  gameGrid.addEventListener("keydown",event=>{if(event.key!=="Enter"&&event.key!==" ")return;const card=event.target.closest(".game-card");if(card){event.preventDefault();openDetails(games.find(item=>item.id===card.dataset.id));}});
  document.querySelectorAll(".filter-chip").forEach(button=>button.addEventListener("click",()=>{activeFilter=button.dataset.filter;document.querySelectorAll(".filter-chip").forEach(chip=>chip.classList.toggle("active",chip===button));render();}));
  searchInput.addEventListener("input",render);
  document.getElementById("clearSearch").addEventListener("click",()=>{searchInput.value="";activeFilter="all";document.querySelectorAll(".filter-chip").forEach(chip=>chip.classList.toggle("active",chip.dataset.filter==="all"));render();searchInput.focus();});
  document.getElementById("randomButton").addEventListener("click",()=>{const list=filteredGames();if(list.length)openDetails(list[Math.floor(Math.random()*list.length)]);});
  document.getElementById("closeDetails").addEventListener("click",()=>detailsDialog.close());
  document.getElementById("playSelected").addEventListener("click",()=>startSelectedGame(selectedGame));
  document.getElementById("detailFavorite").addEventListener("click",()=>{if(!selectedGame)return;toggleFavorite(selectedGame.id);const button=document.getElementById("detailFavorite");button.classList.toggle("active",favorites.has(selectedGame.id));button.textContent=favorites.has(selectedGame.id)?"♥ В ИЗБРАННОМ":"♡ В ИЗБРАННОЕ";});
  document.getElementById("closePlay").addEventListener("click",()=>playDialog.close());
  playDialog.addEventListener("close",()=>{if(!playDialog.open){cancelMini();gameFrame.src="about:blank";gameFrame.hidden=false;microStage.hidden=true;}});
  document.getElementById("microStart").addEventListener("click",()=>{if(mini?.state==="won"||mini?.state==="lost")setupMini(mini.game);startMini();});
  document.getElementById("microRestart").addEventListener("click",()=>{if(mini)setupMini(mini.game);});
  microCanvas.addEventListener("click",handleMiniClick);
  document.querySelectorAll(".mini-touch-key").forEach((button) => {
    const key = button.dataset.miniKey;
    const release = () => {
      if (button.dataset.pressed !== "true") return;
      button.dataset.pressed = "false";
      button.classList.remove("pressed");
      handleMiniKeyUp({ key });
    };
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (button.dataset.pressed === "true") return;
      button.dataset.pressed = "true";
      button.classList.add("pressed");
      if (button.setPointerCapture) button.setPointerCapture(event.pointerId);
      handleMiniKey({ key, preventDefault() {} });
    });
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  });
  microCanvas.addEventListener("pointerdown",event=>{if(mini?.game.engine!=="trace"||mini.state!=="playing")return;event.preventDefault();const p=miniPointer(event);if(Math.hypot(p.x-mini.path[0][0],p.y-mini.path[0][1])<40){mini.tracing=true;mini.traceProgress=0;mini.tracePoint=p;microCanvas.setPointerCapture(event.pointerId);}});
  microCanvas.addEventListener("pointermove",event=>{if(!mini?.tracing)return;const p=miniPointer(event),next=mini.path[Math.min(mini.traceProgress+1,mini.path.length-1)];mini.tracePoint=p;if(Math.hypot(p.x-next[0],p.y-next[1])<32){mini.traceProgress++;mini.score=mini.traceProgress;document.getElementById("microScore").textContent=`${mini.traceProgress}/${mini.path.length-1}`;if(mini.traceProgress>=mini.path.length-1)finishMini(true,"Маршрут пройден одним движением!");}});
  microCanvas.addEventListener("pointerup",()=>{if(mini?.tracing&&mini.state==="playing"&&mini.traceProgress<mini.path.length-1){mini.tracing=false;finishMini(false,"Линия оборвалась. Попробуй ещё раз.");}});
  microCanvas.addEventListener("pointercancel",()=>{if(mini)mini.tracing=false;});
  microAnswerForm.addEventListener("submit",event=>{event.preventDefault();if(mini?.game.engine!=="word")return;const answer=microAnswer.value.trim().toUpperCase();const correct=mini.game.variant===4?mini.rhymes.includes(answer):answer===mini.word;if(correct)finishMini(true,mini.game.variant===4?"Рифма найдена!":"Слово разгадано!");else{microAnswer.value="";document.getElementById("microStatus").textContent="НЕ ТОТ ОТВЕТ";}});
  document.addEventListener("keydown",event=>{if(playDialog.open&&!gameFrame.hidden) return;handleMiniKey(event);});
  document.addEventListener("keyup",handleMiniKeyUp);
  playDialog.addEventListener("click",event=>{if(event.target===playDialog)playDialog.close();});

  function miniPointer(event){const r=microCanvas.getBoundingClientRect();return{x:(event.clientX-r.left)*M_W/r.width,y:(event.clientY-r.top)*M_H/r.height};}

  render();
})();
