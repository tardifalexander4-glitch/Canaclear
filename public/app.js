const chat = document.getElementById("chat");
const form = document.getElementById("composer");
const input = document.getElementById("input");
const sendBtn = document.getElementById("send");
const resetBtn = document.getElementById("reset");

// Historique conversationnel envoyé à l'API à chaque tour (API stateless).
let history = [];

const SECTIONS = ["À dire au client", "Pourquoi ça marche", "Prochaine étape"];

// Rendu léger : titres de section -> <h4>, **gras** -> <strong>.
function render(text) {
  const lines = text.split("\n");
  let html = "";
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const bare = line.replace(/\*\*/g, "").replace(/[:：]\s*$/, "").trim();
    if (SECTIONS.includes(bare)) {
      html += `<h4>${bare}</h4>`;
    } else {
      const withBold = line.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
      html += `<p>${withBold}</p>`;
    }
  }
  return html;
}

function addMessage(role, text) {
  document.querySelector(".welcome")?.remove();
  const el = document.createElement("div");
  el.className = `msg ${role}`;
  el.innerHTML = role === "assistant" ? render(text) : escapeHtml(text);
  chat.appendChild(el);
  chat.scrollTop = chat.scrollHeight;
  return el;
}

function escapeHtml(s) {
  return s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
}

async function ask(message) {
  addMessage("user", message);
  history.push({ role: "user", content: message });

  const el = addMessage("assistant", "");
  el.innerHTML = '<span class="cursor">▋</span>';
  setBusy(true);

  let acc = "";
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history }),
    });
    if (!res.ok || !res.body) throw new Error("Réponse serveur invalide");

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop();
      for (const part of parts) {
        const line = part.replace(/^data: /, "").trim();
        if (!line || line === "[DONE]") continue;
        const data = JSON.parse(line);
        if (data.error) throw new Error(data.error);
        if (data.delta) {
          acc += data.delta;
          el.innerHTML = render(acc) + '<span class="cursor">▋</span>';
          chat.scrollTop = chat.scrollHeight;
        }
      }
    }
    el.innerHTML = render(acc);
    history.push({ role: "assistant", content: acc });
  } catch (err) {
    el.innerHTML = `<p style="color:#ff6b6b">⚠️ ${escapeHtml(err.message)}</p>`;
  } finally {
    setBusy(false);
  }
}

function setBusy(b) {
  sendBtn.disabled = b;
  input.disabled = b;
  if (!b) input.focus();
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  input.style.height = "auto";
  ask(text);
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 160) + "px";
});

input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    form.requestSubmit();
  }
});

chat.addEventListener("click", (e) => {
  if (e.target.classList.contains("chip")) ask(e.target.textContent);
});

resetBtn.addEventListener("click", () => {
  history = [];
  chat.innerHTML = `
    <div class="welcome">
      <h2>Prêt pour le closing 🎯</h2>
      <p>Décris la situation de l'appel, je te donne la réponse au format
        <strong>À dire / Pourquoi / Prochaine étape</strong>.</p>
      <div class="chips">
        <button class="chip">Le client trouve ça cher</button>
        <button class="chip">Il veut juste le canapé</button>
        <button class="chip">Il hésite sur la date</button>
        <button class="chip">Je suis à l'ouverture, qu'est-ce que je demande ?</button>
        <button class="chip">Il veut comparer avec un concurrent</button>
        <button class="chip">Prêt à signer mais veut négocier</button>
      </div>
    </div>`;
  input.focus();
});

input.focus();
