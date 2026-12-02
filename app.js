/* app.js - user interface, events, animations */
const $ = id => document.getElementById(id);
const expr = $("expr"), result = $("result");
let degrees = true, soundOn = true, audio, history = [];
try { history = JSON.parse(localStorage.getItem("calctoon")) || []; } catch {}

/* ---------- robot, sound, voice ---------- */
let moodTimer;
function say(text, mood = "happy", speak = false) {
  $("bubble").textContent = text;
  clearTimeout(moodTimer);
  $("robot").setAttribute("class", mood);
  if (mood === "talking") moodTimer = setTimeout(() => $("robot").setAttribute("class", "happy"), 2500);
  if (speak && soundOn && window.speechSynthesis) {
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  }
}
function beep(freq = 500, time = 0.08) {
  if (!soundOn) return;
  try {
    audio = audio || new AudioContext();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + time);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + time);
  } catch {}
}
function confetti() {
  const c = $("confetti"), ctx = c.getContext("2d");
  c.width = innerWidth; c.height = innerHeight;
  const bits = Array.from({ length: 90 }, () => ({ x: c.width / 2, y: c.height / 2, vx: Math.random() * 14 - 7, vy: Math.random() * -13 - 2, h: Math.random() * 360 }));
  let frame = 0;
  (function draw() {
    ctx.clearRect(0, 0, c.width, c.height);
    if (++frame > 90) return;
    for (const b of bits) {
      b.x += b.vx; b.y += b.vy; b.vy += 0.4;
      ctx.fillStyle = `hsl(${b.h},90%,60%)`;
      ctx.fillRect(b.x, b.y, 9, 9);
    }
    requestAnimationFrame(draw);
  })();
}

/* ---------- calculator ---------- */
function fill(box, keys) {
  for (const [label, value, cls] of keys) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label; b.dataset.v = value;
    if (cls) b.className = cls;
    box.appendChild(b);
  }
}
fill($("keys"), [["C","clear","del"],["⌫","back","del"],["( )","paren","fn"],["÷","÷","op"],
  ["7","7"],["8","8"],["9","9"],["×","×","op"],["4","4"],["5","5"],["6","6"],["−","−","op"],
  ["1","1"],["2","2"],["3","3"],["+","+","op"],["0","0","zero"],[".","."],["=","equals","eq"]]);
fill($("sciKeys"), ["sin(","cos(","tan(","log(","ln(","√(","^","!","%","π","e","(",")","abs(","x²"]
  .map(k => [k.replace(/(?<=.)\($/, ""), k === "x²" ? "^2" : k, "fn"]));

function insert(v) {
  const s = expr.selectionStart ?? expr.value.length, e = expr.selectionEnd ?? s;
  expr.setRangeText(v, s, e, "end");
  preview();
}
function press(v) {
  beep(v === "equals" ? 750 : 420 + Math.random() * 120);
  if (v === "clear") { expr.value = ""; preview(); say("All clean!"); }
  else if (v === "back") {
    const s = expr.selectionStart, e = expr.selectionEnd;
    expr.setRangeText("", s === e ? Math.max(0, s - 1) : s, e, "end"); preview();
  } else if (v === "equals") solve();
  else if (v === "paren") {
    const open = (expr.value.match(/\(/g) || []).length - (expr.value.match(/\)/g) || []).length;
    insert(open > 0 && /[\d)πe!%]$/.test(expr.value) ? ")" : "(");
  } else insert(v);
}
function preview() {
  try { result.textContent = "= " + Engine.evaluate(expr.value || "0", { degrees }).value; }
  catch { result.textContent = "= …"; }
}
function solve(text = expr.value, explain = true) {
  if (!text.trim()) { say("Type a sum first!", "thinking"); return null; }
  try {
    const { value, steps } = Engine.evaluate(text, { degrees });
    expr.value = text;
    result.textContent = "= " + value;
    result.classList.remove("bump"); void result.offsetWidth; result.classList.add("bump");
    showList($("stepList"), steps.length ? steps : [`The value is ${value}`]);
    history.unshift({ text, value });
    history = history.slice(0, 30);
    save();
    if (explain) say(`The answer is ${value}`, "talking", true);
    confetti();
    return value;
  } catch (err) {
    result.textContent = "= ?";
    say(err.message, "sad", true); beep(150, 0.3);
    return null;
  }
}
function showList(el, items) {
  el.replaceChildren(...items.map((t, i) => {
    const li = document.createElement("li");
    li.textContent = t; li.style.animationDelay = i * 0.15 + "s";
    return li;
  }));
}
function save() {
  try { localStorage.setItem("calctoon", JSON.stringify(history)); } catch {}
  showList($("historyList"), history.map(h => `${h.text} = ${h.value}`));
  [...$("historyList").children].forEach((li, i) => li.onclick = () => { expr.value = history[i].text; preview(); });
}
for (const box of [$("keys"), $("sciKeys")]) {
  box.addEventListener("mousedown", e => e.preventDefault());
  box.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (document.activeElement !== expr) document.activeElement?.blur(); press(b.dataset.v); });
}
expr.addEventListener("input", preview);
document.addEventListener("keydown", e => {
  const typing = e.target.tagName === "INPUT" && e.target !== expr;
  if (typing || e.ctrlKey || e.metaKey || (e.target.tagName === "BUTTON" && (e.key === "Enter" || e.key === " "))) return;
  const map = { Enter: "equals", "=": "equals", Escape: "clear", "*": "×", "/": "÷", "-": "−" };
  if (e.target === expr) { if (e.key === "Enter" || e.key === "=") { e.preventDefault(); press("equals"); } else if (e.key === "Escape") press("clear"); return; }
  const v = map[e.key] || (e.key === "Backspace" ? "back" : /^[\d.+()^!%]$/.test(e.key) ? e.key : null);
  if (v) { e.preventDefault(); press(v); }
});
$("sciBtn").onclick = () => $("sciKeys").hidden = !$("sciKeys").hidden;
$("angleBtn").onclick = () => { degrees = !degrees; $("angleBtn").textContent = degrees ? "DEG" : "RAD"; preview(); };
$("themeBtn").onclick = () => { const n = document.body.classList.toggle("night"); $("themeBtn").textContent = n ? "☀️ Day" : "🌙 Night"; };
$("soundBtn").onclick = () => { soundOn = !soundOn; $("soundBtn").textContent = soundOn ? "🔊 Sound on" : "🔇 Sound off"; if (!soundOn) window.speechSynthesis?.cancel(); };
$("clearHistory").onclick = () => { history = []; save(); };
document.querySelector(".tabs").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  document.querySelectorAll(".tabs button, .tab").forEach(el => el.classList.remove("active"));
  b.classList.add("active"); $(b.dataset.tab).classList.add("active");
  if (b.dataset.tab === "graph") draw();
});

/* ---------- AI chat ---------- */
function message(text, who) {
  const d = document.createElement("div");
  d.className = "msg " + who; d.textContent = text;
  $("chat").appendChild(d); $("chat").scrollTop = $("chat").scrollHeight;
  return d;
}
$("askForm").addEventListener("submit", async e => {
  e.preventDefault();
  const q = $("question").value.trim(); if (!q) return;
  $("question").value = "";
  message(q, "me");
  const reply = message("Thinking… 🤔", "bot");
  say("Hmm, let me think…", "thinking");
  const key = $("apiKey").value.trim();
  try {
    let expression, explanation = "";
    if (key) ({ expression, explanation } = await AI.online(q, key, $("model").value.trim()));
    else expression = AI.offline(q);
    if (expression) {
      const value = solve(expression, false);
      if (value === null) { reply.textContent = $("bubble").textContent; return; }
      reply.textContent = `${explanation ? explanation + "\n" : ""}🧮 ${expression}\n✅ Answer: ${value}`;
      say(`The answer is ${value}`, "talking", true);
    } else {
      reply.textContent = explanation || "I could not find a sum there.";
      say("I explained it in the chat!", "talking");
    }
  } catch (err) {
    reply.textContent = "😕 " + err.message;
    say("I got confused. Try asking another way.", "sad");
  }
});
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
$("micBtn").onclick = () => {
  if (!Speech) return say("Voice input is not supported here. Try Chrome.", "sad");
  const r = new Speech(); r.lang = "en-IN";
  r.onresult = e => { $("question").value = e.results[0][0].transcript; $("askForm").requestSubmit(); };
  r.onerror = () => say("I couldn't hear you. Check the mic permission.", "sad");
  r.start(); say("I'm listening… 👂", "thinking");
};

/* ---------- graph ---------- */
function draw() {
  const c = $("canvas"), g = c.getContext("2d"), W = c.width, H = c.height, S = 25;
  g.clearRect(0, 0, W, H); g.lineWidth = 1; g.strokeStyle = "#dde";
  g.beginPath();
  for (let i = W / 2 % S; i < W; i += S) { g.moveTo(i, 0); g.lineTo(i, H); }
  for (let j = H / 2 % S; j < H; j += S) { g.moveTo(0, j); g.lineTo(W, j); }
  g.stroke();
  g.strokeStyle = "#26214a"; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke();
  g.strokeStyle = "#ff4f70"; g.lineWidth = 3; g.beginPath();
  let pen = false, points = 0;
  for (let px = 0; px <= W; px++) {
    try {
      const y = Engine.evaluate($("fx").value, { degrees, x: (px - W / 2) / S }).value;
      const py = H / 2 - y * S;
      if (py < -H || py > 2 * H) { pen = false; continue; }
      pen ? g.lineTo(px, py) : g.moveTo(px, py);
      pen = true; points++;
    } catch { pen = false; }
  }
  g.stroke();
  if (!points) say("I can't draw that. Try x^2/4", "sad");
}
$("graphForm").addEventListener("submit", e => { e.preventDefault(); draw(); });

/* ---------- quiz game ---------- */
let score = 0, streak = 0;
const rand = n => Math.floor(Math.random() * n) + 1;
function nextQuestion() {
  const op = ["+", "−", "×", "÷"][rand(4) - 1], max = 10 + Math.min(score, 40);
  let a = rand(max), b = rand(op === "×" || op === "÷" ? 10 : max);
  if (op === "÷") a *= b;
  const answer = Engine.evaluate(`${a}${op}${b}`).value;
  const choices = new Set([answer]);
  while (choices.size < 4) choices.add(answer + rand(10) * (Math.random() < 0.5 ? -1 : 1));
  $("quizQ").textContent = `${a} ${op} ${b} = ?`;
  $("nextQ").textContent = "Skip / Next";
  let done = false;
  $("options").replaceChildren(...[...choices].sort(() => Math.random() - 0.5).map(n => {
    const btn = document.createElement("button");
    btn.textContent = n;
    btn.onclick = () => {
      if (done) return; done = true;
      if (n === answer) { btn.className = "right"; score++; streak++; confetti(); beep(900, 0.2); say("Super! You got it! 🎉", "talking"); }
      else { btn.className = "wrong"; streak = 0; beep(150, 0.3); say(`Good try! It was ${answer}.`, "sad"); }
      $("score").textContent = `Score: ${score} ⭐ Streak: ${streak} 🔥`;
    };
    return btn;
  }));
}
$("nextQ").onclick = nextQuestion;

save();
message("Ask me things like:\n• add 45 and 78\n• average of 10, 20 and 36\n• area of circle with radius 7\n• square root of 625", "bot");
