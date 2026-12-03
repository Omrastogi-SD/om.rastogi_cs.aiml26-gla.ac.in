// ===== Entrofy script =====
// 1. User types a plant/tree name
// 2. We send it to /api/plant
// 3. We show: biological name -> about -> benefits for the body

const form = document.getElementById("search-form");
const input = document.getElementById("plant-input");
const button = document.getElementById("search-btn");
const loading = document.getElementById("loading");
const errorBox = document.getElementById("error");
const result = document.getElementById("result");

// Where the plant search lives. On the Netlify site we use the short path.
// Anywhere else (e.g. GitHub Pages or opening the file locally) we use the full link.
const API_URL = location.hostname.endsWith("entrofy-plant-info.netlify.app")
  ? "/api/plant"
  : "https://entrofy-plant-info.netlify.app/api/plant";

// Turn any text into safe text (so nothing weird gets into the page)
function safe(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

function show(el) { el.hidden = false; }
function hide(el) { el.hidden = true; }

// ---------- Search ----------
async function searchPlant(name) {
  name = name.trim();
  if (!name) return;

  input.value = name;
  hide(result);
  hide(errorBox);
  show(loading);
  button.disabled = true;

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || "Something went wrong.");

    if (!data.found) {
      showError(data.message || `Hmm, "${name}" doesn't look like a plant or tree. Try another name!`);
      return;
    }

    showPlant(data);
    saveRecent(data.commonName || name);
  } catch (err) {
    showError(err.message || "Something went wrong. Please try again.");
  } finally {
    hide(loading);
    button.disabled = false;
  }
}

function showError(message) {
  errorBox.textContent = "🍂 " + message;
  show(errorBox);
}

// ---------- Show the result ----------
function showPlant(p) {
  // 1. Biological name
  document.getElementById("bio-name").textContent = p.biologicalName || "Unknown";
  document.getElementById("common-name").textContent = p.commonName || "";

  const badges = [];
  if (p.plantType) badges.push("🌳 " + p.plantType);
  if (p.family) badges.push("👪 Family: " + p.family);
  document.getElementById("badges").innerHTML = badges
    .map((b) => `<span class="badge">${safe(b)}</span>`)
    .join("");

  const otherNames = document.getElementById("other-names");
  otherNames.textContent =
    p.otherNames && p.otherNames.length ? "Also called: " + p.otherNames.join(", ") : "";

  // 2. About
  document.getElementById("about").textContent = p.about || "";
  document.getElementById("facts").innerHTML = (p.quickFacts || [])
    .map((f) => `<li><b>${safe(f.label)}</b>${safe(f.value)}</li>`)
    .join("");

  // 3. Benefits for the body
  const benefits = document.getElementById("benefits");
  if (p.hasBenefits && p.benefits && p.benefits.length) {
    benefits.innerHTML = p.benefits
      .map(
        (b) => `<li>
          <span class="tick">✓</span>
          <div><strong>${safe(b.title)}</strong><span class="detail">${safe(b.detail)}</span></div>
        </li>`
      )
      .join("");
  } else {
    benefits.innerHTML = `<li class="no-benefits">This plant has no well-known benefits for the human body.</li>`;
  }

  const caution = document.getElementById("caution");
  if (p.caution) {
    caution.textContent = "⚠️ " + p.caution;
    show(caution);
  } else {
    hide(caution);
  }

  show(result);
  result.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ---------- Recent searches (saved in the browser) ----------
const RECENT_KEY = "entrofy-recent";

function getRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY)) || [];
  } catch {
    return [];
  }
}

function saveRecent(name) {
  const list = getRecent().filter((n) => n.toLowerCase() !== name.toLowerCase());
  list.unshift(name);
  localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 8)));
  renderRecent();
}

function renderRecent() {
  const list = getRecent();
  const box = document.getElementById("recent-box");
  const wrap = document.getElementById("recent");
  if (!list.length) return hide(box);

  wrap.innerHTML = "";
  list.forEach((name) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = name;
    chip.addEventListener("click", () => searchPlant(name));
    wrap.appendChild(chip);
  });
  show(box);
}

// ---------- Events ----------
form.addEventListener("submit", (e) => {
  e.preventDefault();
  searchPlant(input.value);
});

document.querySelectorAll(".examples .chip").forEach((chip) => {
  chip.addEventListener("click", () => searchPlant(chip.textContent));
});

renderRecent();
