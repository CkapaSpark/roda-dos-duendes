"use strict";

const outcomes = [
  { title: "1 Doce", label: ["1 Doce"], odds: 20, prize: true, color: "#b77a2d", elf: "Sandra.jpg", message: "O saco do Pai Natal abriu uma nesga. Vai buscar o teu doce!" },
  { title: "Bolacha de Natal", label: ["Bolacha", "de Natal"], odds: 10, prize: true, color: "#286851", elf: "Maria.jpg", message: "Ganhaste uma bolacha de Natal. Bom apetite!" },
  { title: "Prémio surpresa", label: ["Prémio", "surpresa"], odds: 15, prize: true, color: "#a33035", elf: "Carlos.jpg", message: "Os duendes guardaram-te uma surpresa. Pede o teu prémio à organização!" },
  { title: "Conta uma piada", label: ["Conta", "uma piada"], odds: 10, color: "#27624e", elf: "Joana.jpg", message: "Conta uma piada à sala. Piadas secas também contam!" },
  { title: "Dança de Natal", label: ["Dança", "de Natal"], odds: 10, color: "#97313a", elf: "Sandra.jpg", message: "Cinco segundos de dança natalícia. Vale improvisar!" },
  { title: "Segunda oportunidade", label: ["Segunda", "oportunidade"], odds: 10, color: "#286851", elf: "Maria.jpg", message: "Os duendes deram-te mais uma jogada. Gira outra vez!" },
  { title: "Ups! O Pai Natal esqueceu-se de ti", label: ["Ups! O Pai", "Natal esqueceu-se"], odds: 10, color: "#b07730", elf: "Joana.jpg", message: "O trenó passou a voar e o teu nome ficou no rascunho." },
  { title: "Ho Ho... Nada!", label: ["Ho Ho…", "Nada!"], odds: 10, color: "#a33035", elf: "Carlos.jpg", message: "Abriste a caixa e saiu uma bela corrente de ar natalícia." },
  { title: "Erro 404 — Prémio não encontrado", label: ["Erro 404"], odds: 5, color: "#223c35", elf: "It boy.jpg", message: "O duende de IT encontrou o erro. O prémio continua desaparecido." },
];

const find = (id) => document.getElementById(id);
const canvas = find("wheel");
const ctx = canvas.getContext("2d");
const player = find("game-audio");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const soundKey = "carmofarm-roda-natal-2026-som";
const turn = Math.PI * 2;
const wrap = (value) => ((value % turn) + turn) % turn;

const segments = makeSegments();
let muted = readMutePreference();
let rotation = -(segments[0].end / 2);
let spinning = false;
let playback = 0;
let soundBlocked = false;
let effects = [];

function readMutePreference() {
  try {
    const saved = localStorage.getItem(soundKey);
    if (saved !== null) return saved === "muted";
    return JSON.parse(localStorage.getItem("carmofarm-roda-natal-2026-v1"))?.muted === true;
  } catch {
    return false;
  }
}

function saveMutePreference() {
  try {
    localStorage.setItem(soundKey, muted ? "muted" : "on");
  } catch {
    // Keep the current session playable when browser storage is unavailable.
  }
}

function makeSegments() {
  let cumulative = 0;
  return outcomes.map((outcome) => {
    const start = turn * cumulative / 100;
    cumulative += outcome.odds;
    return { ...outcome, start, end: turn * cumulative / 100 };
  });
}

function drawWheel() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(500, 500);
  const rim = ctx.createLinearGradient(-360, -400, 360, 460);
  rim.addColorStop(0, "#fff0b0");
  rim.addColorStop(.38, "#e1a74f");
  rim.addColorStop(.64, "#ffe7a0");
  rim.addColorStop(1, "#9b5b20");
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(0, 0, 494, 0, turn);
  ctx.fill();
  ctx.fillStyle = "#493217";
  ctx.beginPath();
  ctx.arc(0, 0, 453, 0, turn);
  ctx.fill();

  ctx.save();
  ctx.rotate(rotation - Math.PI / 2);
  for (const segment of segments) {
    const { start, end, color, label } = segment;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 441, start, end);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (segments.length > 1) {
      ctx.strokeStyle = "#edd08a";
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
    const angle = (start + end) / 2;
    ctx.save();
    ctx.rotate(angle);
    ctx.translate(291, 0);
    if (Math.cos(angle + rotation - Math.PI / 2) < 0) ctx.rotate(Math.PI);
    const fontSize = Math.min(37, Math.max(19, (end - start) * 145 / label.length));
    ctx.font = "800 " + fontSize + "px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff8de";
    ctx.shadowColor = "#21160b";
    ctx.shadowBlur = 4;
    label.forEach((line, index) => ctx.fillText(line, 0, (index - (label.length - 1) / 2) * (fontSize + 3), 244));
    ctx.restore();
  }
  ctx.restore();

  for (let index = 0; index < 36; index++) {
    const angle = index * turn / 36;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * 473, Math.sin(angle) * 473, index % 3 ? 5 : 8, 0, turn);
    ctx.fillStyle = index % 3 ? "#80501e" : "#fff3c9";
    ctx.fill();
  }
  ctx.restore();
}

function updateControls() {
  find("spin").disabled = spinning;
  find("test-sound").disabled = spinning;
  find("spin").textContent = spinning ? "A girar" : "Girar";
  find("prompt").textContent = spinning ? "Os duendes estão a decidir…"
    : "Carrega no centro da roda para jogar.";
}

function playSound(file) {
  if (muted) return;
  const attempt = ++playback;
  const source = "sounds/" + file + ".wav";
  if (player.getAttribute("src") !== source) player.src = source;
  else player.currentTime = 0;
  player.volume = 1;
  player.play().then(
    () => {
      if (attempt !== playback) return;
      soundBlocked = false;
      updateSound();
    },
    () => {
      if (attempt !== playback) return;
      soundBlocked = true;
      updateSound();
    },
  );
}

function celebrate() {
  if (motion.matches) return;
  const container = find("confetti");
  effects.forEach((animation) => animation.cancel());
  container.replaceChildren();
  const palette = ["#ffda78", "#f6646d", "#8bddab", "#fff1bd"];
  effects = Array.from({ length: 64 }, (_, index) => {
    const paper = document.createElement("i");
    paper.className = "paper";
    paper.style.left = Math.random() * 100 + "%";
    paper.style.background = palette[index % palette.length];
    container.append(paper);
    const animation = paper.animate([
      { transform: "translate(0, -20px) rotate(0deg)", opacity: 1 },
      { transform: "translate(" + (Math.random() * 200 - 100) + "px, 105vh) rotate(670deg)", opacity: .8 },
    ], { duration: 1700 + Math.random() * 1200, delay: Math.random() * 330 });
    animation.onfinish = () => paper.remove();
    return animation;
  });
}

function openResult(outcome) {
  find("popup-elf").src = "images/" + encodeURIComponent(outcome.elf);
  find("popup-label").textContent = outcome.prize ? "Ganhaste!" : "Resultado da jogada";
  find("popup-title").textContent = outcome.title;
  find("popup-copy").textContent = outcome.message;
  find("result-dialog").showModal();
}

function finishSpin(outcome) {
  spinning = false;
  rotation = wrap(rotation);
  updateControls();
  playSound(outcome.prize ? "premio" : "resultado");
  if (outcome.prize) celebrate();
  openResult(outcome);
}

function spin() {
  if (spinning || document.querySelector("dialog[open]")) return;
  const reduced = motion.matches;
  playSound(reduced ? "arranque" : "roda");
  const pick = Math.random() * turn;
  const winner = segments.find(({ end }) => pick < end) ?? segments.at(-1);
  const targetAngle = winner.start + (winner.end - winner.start) * (.25 + Math.random() * .5);
  const from = rotation;
  const distance = 6 * turn + wrap(-targetAngle - from);
  const duration = reduced ? 370 : 4900;
  let startTime;
  spinning = true;
  updateControls();

  function frame(now) {
    startTime ??= now;
    const t = Math.min((now - startTime) / duration, 1);
    const ramp = .14;
    const checkpoint = 3 * ramp / (2 + ramp);
    const travel = t < ramp ? checkpoint * (t / ramp) ** 2
      : 1 - (1 - checkpoint) * ((1 - t) / (1 - ramp)) ** 3;
    if (!reduced || t === 1) {
      rotation = from + distance * travel;
      drawWheel();
    }
    if (t < 1) requestAnimationFrame(frame);
    else finishSpin(winner);
  }
  requestAnimationFrame(frame);
}

function updateSound() {
  find("sound").setAttribute("aria-pressed", String(!muted));
  find("sound-label").textContent = muted ? "Som desligado" : soundBlocked ? "Som indisponível" : "Som ligado";
}

find("spin").addEventListener("click", spin);
find("result-dialog").addEventListener("close", () => {
  find("popup-title").textContent = "";
  find("popup-copy").textContent = "";
  find("spin").focus({ preventScroll: true });
});
function testSound() {
  muted = false;
  saveMutePreference();
  updateSound();
  playSound(spinning && !motion.matches ? "roda" : "premio");
}

find("test-sound").addEventListener("click", testSound);
find("sound").addEventListener("click", () => {
  if (muted || soundBlocked) {
    testSound();
    return;
  }
  muted = true;
  ++playback;
  player.pause();
  saveMutePreference();
  updateSound();
});

const fullscreen = find("fullscreen");
function updateFullscreenLabel() {
  const active = document.fullscreenElement || document.body.classList.contains("presentation");
  find("fullscreen-label").textContent = active ? "Sair do ecrã inteiro" : "Ecrã inteiro";
}

function endPresentation() {
  document.body.classList.remove("presentation");
  updateFullscreenLabel();
  updateControls();
}

fullscreen.addEventListener("click", async () => {
  if (document.body.classList.contains("presentation")) {
    endPresentation();
    return;
  }
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    if (!document.fullscreenElement) {
      document.body.classList.add("presentation");
      updateFullscreenLabel();
      find("prompt").textContent = "Modo apresentação. Carrega em F11 para ocultar a barra do navegador.";
    }
  }
});
document.addEventListener("fullscreenchange", updateFullscreenLabel);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && document.body.classList.contains("presentation") && !document.querySelector("dialog[open]")) {
    endPresentation();
  }
});

const bulbs = ["#ff695f", "#ffcf63", "#7ee5a3", "#70b8f1"];
for (let index = 0; index < 28; index++) {
  const bulb = document.createElement("i");
  bulb.style.setProperty("--color", bulbs[index % bulbs.length]);
  find("lights").append(bulb);
}
for (let index = 0; index < 42; index++) {
  const flake = document.createElement("i");
  flake.className = "flake";
  flake.style.setProperty("--size", 1.5 + Math.random() * 3 + "px");
  flake.style.setProperty("--opacity", .2 + Math.random() * .55);
  flake.style.setProperty("--x", Math.random() * 100 + "%");
  flake.style.setProperty("--duration", 9 + Math.random() * 13 + "s");
  flake.style.setProperty("--delay", -Math.random() * 22 + "s");
  flake.style.setProperty("--drift", (Math.random() - .5) * 130 + "px");
  find("snow").append(flake);
}

drawWheel();
updateSound();
updateControls();
