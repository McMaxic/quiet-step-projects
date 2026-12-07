(() => {
  "use strict";

  const key = "quiet-click-playground-v1";
  const pets = {
    cat: { name: "Моти", emoji: "🐱" },
    fox: { name: "Лис", emoji: "🦊" },
    frog: { name: "Ква", emoji: "🐸" },
  };
  const kindWords = {
    cat: { pet: "мурлычет", feed: "довольно хрустит угощением", play: "прыгает за игрушкой" },
    fox: { pet: "довольно машет хвостом", feed: "радостно принимает угощение", play: "весело скачет" },
    frog: { pet: "довольно квакает", feed: "ловко ловит угощение", play: "подпрыгивает от радости" },
  };
  const kindMood = ["Сонное", "Спокойное", "Довольное", "Радостное"];
  const kindMessages = [
    "Ты хорошо справляешься — даже маленький отдых важен.",
    "Можно никуда не спешить. Этот момент уже твой.",
    "Сделай мягкий вдох и расслабь плечи.",
    "Пусть сегодня будет хотя бы одна приятная мелочь.",
    "Ты заслужил небольшую передышку.",
    "Не обязательно всё успеть прямо сейчас.",
    "Хорошо, что ты здесь. Побудь немного в покое.",
  ];

  const $ = (selector) => document.querySelector(selector);
  const petCharacter = $("#petCharacter");
  const petStage = $("#petStage");
  const bubbleGrid = $("#bubbleGrid");
  const spinnerButton = $("#spinnerButton");
  const lampCard = $("#lampCard");
  let state = loadState();
  let spinnerAngle = 0;
  let speechTimer = 0;
  let messageIndex = -1;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "{}");
      return {
        pet: pets[saved.pet] ? saved.pet : "cat",
        affection: Math.max(0, Math.min(100, Number(saved.affection) || 35)),
        petCount: Math.max(0, Number(saved.petCount) || 0),
        bubblePops: Math.max(0, Number(saved.bubblePops) || 0),
        spins: Math.max(0, Number(saved.spins) || 0),
        lamp: saved.lamp === true,
      };
    } catch (_) {
      return { pet: "cat", affection: 35, petCount: 0, bubblePops: 0, spins: 0, lamp: false };
    }
  }

  function save() {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch (_) { /* Keep the toys usable if storage is unavailable. */ }
  }

  function renderPet() {
    const pet = pets[state.pet];
    $("#petName").textContent = pet.name;
    $("#petEmoji").textContent = pet.emoji;
    $("#petCount").textContent = String(state.petCount);
    $("#moodBar").style.setProperty("--mood", `${state.affection}%`);
    const labelIndex = state.affection < 25 ? 0 : state.affection < 55 ? 1 : state.affection < 82 ? 2 : 3;
    $("#moodLabel").textContent = kindMood[labelIndex];
    document.querySelectorAll(".pet-choice").forEach((button) => {
      const selected = button.dataset.pet === state.pet;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function speak(message, animation = "bounce") {
    const speech = $("#petSpeech");
    speech.textContent = message;
    speech.classList.add("visible");
    petCharacter.classList.remove("bounce", "happy");
    void petCharacter.offsetWidth;
    petCharacter.classList.add(animation);
    window.clearTimeout(speechTimer);
    speechTimer = window.setTimeout(() => speech.classList.remove("visible"), 2100);
  }

  function petAction(action) {
    const word = kindWords[state.pet][action];
    const messages = {
      pet: `${pets[state.pet].name} ${word}.`,
      feed: `${pets[state.pet].name} ${word}. Спасибо!`,
      play: `${pets[state.pet].name} ${word}!`,
    };
    state.petCount += 1;
    if (window.PROGRESS && state.petCount === 1) PROGRESS.event("game_started", "click-playground");
    state.affection = Math.min(100, state.affection + (action === "pet" ? 5 : action === "feed" ? 12 : 9));
    if (window.PROGRESS) {
      PROGRESS.add("click.petActions");
      PROGRESS.set("click.pet", state.pet);
      PROGRESS.set("click.affection", state.affection);
      if (state.affection >= 100) PROGRESS.list("click.achievements", "affection100");
    }
    renderPet();
    save();
    speak(messages[action], action === "feed" ? "happy" : "bounce");
  }

  function createBubbles() {
    bubbleGrid.innerHTML = "";
    for (let index = 0; index < 24; index++) {
      const bubble = document.createElement("button");
      bubble.className = "bubble";
      bubble.type = "button";
      bubble.setAttribute("aria-label", "Лопнуть пузырёк");
      bubble.dataset.index = String(index);
      bubble.addEventListener("click", () => {
        if (bubble.classList.contains("popped")) return;
        bubble.classList.add("popped");
        state.bubblePops += 1;
        $("#bubbleCount").textContent = String(state.bubblePops);
        if (window.PROGRESS) PROGRESS.add("click.bubbles");
        save();
        window.setTimeout(() => bubble.classList.remove("popped"), 850);
      });
      bubbleGrid.appendChild(bubble);
    }
    $("#bubbleCount").textContent = String(state.bubblePops);
  }

  function spin() {
    spinnerAngle += 720 + 360 * (1 + Math.random());
    spinnerButton.style.setProperty("--spin-rotation", `${spinnerAngle}deg`);
    spinnerButton.classList.remove("spinning");
    void spinnerButton.offsetWidth;
    spinnerButton.classList.add("spinning");
    state.spins += 1;
    $("#spinCount").textContent = String(state.spins);
    if (window.PROGRESS) PROGRESS.add("click.spins");
    save();
  }

  function toggleLamp() {
    state.lamp = !state.lamp;
    lampCard.classList.toggle("on", state.lamp);
    $("#lampButton").setAttribute("aria-pressed", String(state.lamp));
    $("#lampButton").setAttribute("aria-label", state.lamp ? "Выключить ночник" : "Включить ночник");
    $("#lampStatus").textContent = state.lamp ? "включён" : "выключен";
    if (window.PROGRESS) PROGRESS.set("click.lamp", state.lamp);
    save();
  }

  $("#petCharacter").addEventListener("click", () => petAction("pet"));
  document.querySelectorAll(".pet-action").forEach((button) => button.addEventListener("click", () => petAction(button.dataset.action)));
  document.querySelectorAll(".pet-choice").forEach((button) => button.addEventListener("click", () => {
    state.pet = button.dataset.pet;
    renderPet();
    save();
    speak(`${pets[state.pet].name} теперь с тобой.`, "happy");
  }));
  $("#spinnerButton").addEventListener("click", spin);
  $("#lampButton").addEventListener("click", toggleLamp);
  $("#surpriseButton").addEventListener("click", () => {
    let next = Math.floor(Math.random() * kindMessages.length);
    if (kindMessages.length > 1 && next === messageIndex) next = (next + 1) % kindMessages.length;
    messageIndex = next;
    $("#surpriseMessage").textContent = kindMessages[next];
  });

  renderPet();
  $("#spinCount").textContent = String(state.spins);
  lampCard.classList.toggle("on", state.lamp);
  $("#lampButton").setAttribute("aria-pressed", String(state.lamp));
  $("#lampButton").setAttribute("aria-label", state.lamp ? "Выключить ночник" : "Включить ночник");
  $("#lampStatus").textContent = state.lamp ? "включён" : "выключен";
  createBubbles();
})();
