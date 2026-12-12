const $ = (id) => document.getElementById(id);

const HISTORY_KEY = "palette-history-v1";
const COUNT_KEY = "palette-count-total";

let current = [];
let locked = [false, false, false, false, false];

const PRESETS = [
  { label: "Ocean", colors: ["#0B3954", "#16697A", "#489FB5", "#82C0CC", "#EDE7E3"] },
  { label: "Sunset", colors: ["#2D142C", "#EE4540", "#F38A5E", "#FFB26B", "#FFE9C9"] },
  { label: "Forest", colors: ["#1B4332", "#2D6A4F", "#40916C", "#74C69D", "#D8F3DC"] },
  { label: "Lavender", colors: ["#3D348B", "#7678ED", "#F7B801", "#F18701", "#F35B04"] },
  { label: "Coffee", colors: ["#2B2118", "#6F4E37", "#A67C52", "#D9B48F", "#F5EBE0"] },
];

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; } catch { return []; }
}
function saveHistory(list) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 5))); } catch { /* private mode */ }
}
function totalPalettes() {
  return parseInt(localStorage.getItem(COUNT_KEY) || "0", 10) || 0;
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; b = 0; }
  else if (h < 120) { r = x; g = c; b = 0; }
  else if (h < 180) { r = 0; g = c; b = x; }
  else if (h < 240) { r = 0; g = x; b = c; }
  else if (h < 300) { r = x; g = 0; b = c; }
  else { r = c; g = 0; b = x; }
  const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, "0").toUpperCase();
  return "#" + toHex(r) + toHex(g) + toHex(b);
}

function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h: h, s: s * 100, l: l * 100 };
}

function hexToRgb(hex) {
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16),
  };
}

function isLight(hex) {
  const c = hexToRgb(hex);
  return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) > 150;
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function generateColors(mode, baseHex) {
  const base = hexToHsl(baseHex);
  const hue = base.h;
  const sat = Math.max(45, base.s);
  const out = [];
  if (mode === "analogous") {
    [-30, -15, 0, 15, 30].forEach((d, i) => {
      out.push(hslToHex(hue + d, sat, [38, 50, 62, 50, 72][i]));
    });
  } else if (mode === "monochromatic") {
    [28, 40, 52, 64, 78].forEach((l) => out.push(hslToHex(hue, sat, l)));
  } else if (mode === "complementary") {
    [hue, hue + 180, hue, hue + 180, hue].forEach((h, i) => {
      out.push(hslToHex(h, sat, [35, 55, 65, 45, 80][i]));
    });
  } else if (mode === "triadic") {
    [hue, hue + 120, hue + 240, hue + 120, hue + 240].forEach((h, i) => {
      out.push(hslToHex(h, sat, [40, 55, 60, 70, 82][i]));
    });
  } else if (mode === "pastel") {
    for (let i = 0; i < 5; i++) out.push(hslToHex(rand(0, 360), rand(45, 70), rand(78, 88)));
  } else {
    for (let i = 0; i < 5; i++) out.push(hslToHex(rand(0, 360), rand(55, 85), rand(35, 70)));
  }
  return out;
}

function renderPalette() {
  const strip = $("paletteStrip");
  strip.innerHTML = "";
  current.forEach((hex, i) => {
    const rgb = hexToRgb(hex);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch" + (isLight(hex) ? " light" : "");
    btn.style.background = hex;
    btn.title = "Click to copy " + hex;
    const hexSpan = document.createElement("span");
    hexSpan.className = "hex";
    hexSpan.textContent = hex;
    const rgbSpan = document.createElement("span");
    rgbSpan.className = "rgb";
    rgbSpan.textContent = "rgb(" + rgb.r + ", " + rgb.g + ", " + rgb.b + ")";
    const lockBtn = document.createElement("button");
    lockBtn.type = "button";
    lockBtn.className = "lock";
    lockBtn.textContent = locked[i] ? "🔒" : "🔓";
    lockBtn.title = locked[i] ? "Unlock this color" : "Lock this color";
    lockBtn.setAttribute("aria-label", (locked[i] ? "Unlock " : "Lock ") + hex);
    lockBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      locked[i] = !locked[i];
      renderPalette();
    });
    btn.appendChild(lockBtn);
    btn.appendChild(hexSpan);
    btn.appendChild(rgbSpan);
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(hex);
        hexSpan.textContent = "✓ Copied";
        setTimeout(() => { hexSpan.textContent = hex; }, 1200);
      } catch { /* clipboard unavailable */ }
    });
    strip.appendChild(btn);
  });
  $("paletteHexes").textContent = current.join("  ·  ");
  $("statLast").textContent = current[0] || "—";
  $("statMode").textContent = $("modeSelect").selectedOptions[0].textContent.split(" — ")[0];
}

function generate(record) {
  const mode = $("modeSelect").value;
  const fresh = generateColors(mode, $("baseColor").value);
  current = fresh.map((hex, i) => (locked[i] && current[i] ? current[i] : hex));
  renderPalette();
  if (record) {
    try { localStorage.setItem(COUNT_KEY, String(totalPalettes() + 1)); } catch { /* private mode */ }
    $("statPalettes").textContent = String(totalPalettes());
  }
}

function renderHistory() {
  const list = $("historyList");
  const history = loadHistory();
  $("statSaved").textContent = String(history.length);
  if (!history.length) {
    list.innerHTML = "<li class=\"muted\">Nothing saved yet — your last 5 saved palettes will show up here.</li>";
    return;
  }
  list.innerHTML = "";
  history.forEach((entry) => {
    const li = document.createElement("li");
    entry.colors.forEach((hex) => {
      const dot = document.createElement("span");
      dot.className = "mini";
      dot.style.background = hex;
      li.appendChild(dot);
    });
    li.appendChild(document.createTextNode(" " + entry.colors.join(" · ") + " (" + entry.when + ")"));
    li.addEventListener("click", () => {
      current = entry.colors.slice();
      locked = [false, false, false, false, false];
      renderPalette();
    });
    list.appendChild(li);
  });
}

function renderPresets() {
  const list = $("presetList");
  PRESETS.forEach((p) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preset";
    btn.textContent = p.label + " — " + p.colors.join(" ");
    btn.addEventListener("click", () => {
      current = p.colors.slice();
      locked = [false, false, false, false, false];
      renderPalette();
    });
    list.appendChild(btn);
  });
}

async function copyText(text, btn, doneLabel) {
  try {
    await navigator.clipboard.writeText(text);
    const old = btn.textContent;
    btn.textContent = doneLabel;
    setTimeout(() => { btn.textContent = old; }, 1800);
  } catch { /* clipboard unavailable */ }
}

$("generateBtn").addEventListener("click", () => generate(true));
$("modeSelect").addEventListener("change", () => generate(false));
$("baseColor").addEventListener("input", () => generate(false));
$("saveBtn").addEventListener("click", () => {
  const history = loadHistory();
  history.unshift({ colors: current.slice(), when: new Date().toLocaleString() });
  saveHistory(history);
  renderHistory();
});
$("copyPaletteBtn").addEventListener("click", (e) => copyText(current.join(", "), e.currentTarget, "✓ Copied"));
$("copyCssBtn").addEventListener("click", (e) => {
  const css = current.map((hex, i) => "--color-" + (i + 1) + ": " + hex + ";").join("\n");
  copyText(":root {\n" + css + "\n}", e.currentTarget, "✓ Copied CSS");
});
$("clearHistoryBtn").addEventListener("click", () => {
  saveHistory([]);
  renderHistory();
});
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && !["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(document.activeElement.tagName)) {
    e.preventDefault();
    generate(true);
  }
});

$("statPalettes").textContent = String(totalPalettes());
renderPresets();
renderHistory();
generate(false);
