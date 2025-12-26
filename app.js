/* ========= بيانات ========= */
const LOCS = ["لوس", "ساندي", "بوليتو", "خارج الخدمة"];

let rows = []; // {id, code, name, loc}
let editingId = null;

const $ = (id) => document.getElementById(id);

/* ========= عناصر ========= */
const rowsTbody = $("rowsTbody");
const finalText = $("finalText");

const receiverName = $("receiverName");
const receiverCode = $("receiverCode");
const deputyName = $("deputyName");
const deputyCode = $("deputyCode");
const notesEl = $("notes");

const imageInput = $("imageInput");
const dropzone = $("dropzone");
const pickBtn = $("pickBtn");
const runBtn = $("runBtn");

/* Progress */
const progressWrap = $("progressWrap");
const progressText = $("progressText");
const progressFill = $("progressFill");

/* Intro + header logos */
const intro = $("intro");
const introLogo = $("introLogo");
const brandLeft = $("brandLeft");
const brandRight = $("brandRight");

/* ========= مودال ========= */
const modalOverlay = $("modalOverlay");
const modalTitle = $("modalTitle");
const modalClose = $("modalClose");
const modalSave = $("modalSave");
const modalDelete = $("modalDelete");
const mCode = $("mCode");
const mName = $("mName");
const mLoc = $("mLoc");

/* Buttons */
const addRowBtn = $("addRowBtn");
const copyBtn = $("copyBtn");
const clearAllBtn = $("clearAllBtn");

/* ========= أدوات ========= */
const uid = () => Math.random().toString(36).slice(2, 10);

function sanitizeArabicName(s) {
  return (s || "")
    .replace(/[^\u0600-\u06FF\sـ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sanitizeCode(s) {
  return (s || "")
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .replace(/-/g, "")
    .trim();
}

function removeJunkSymbols(s) {
  return (s || "").replace(/[#!@\$%\^&\*\(\)\[\]\{\}_=+\\|;:'",.<>\/\?~`]+/g, " ");
}

function looksLikeCodeText(text) {
  const t = sanitizeCode(text);
  return /^[A-Z]{1,4}\d{1,3}$/.test(t);
}

function extractCodeAndNameFromText(text) {
  let clean = removeJunkSymbols(text)
    .replace(/\u200f|\u200e/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!clean) return null;

  const codeMatch = clean.match(/([A-Za-z]{1,4}\s*-\s*\d{1,3}|[A-Za-z]{1,4}\s*\d{1,3})/);
  if (!codeMatch) return null;

  const rawCode = codeMatch[0];
  const code = sanitizeCode(rawCode);

  let namePart = clean.replace(rawCode, " ").trim();
  let name = sanitizeArabicName(namePart);

  if (!name) {
    const arabicChunks = clean.match(/[\u0600-\u06FF\sـ]{3,}/g);
    if (arabicChunks) name = sanitizeArabicName(arabicChunks.join(" "));
  }

  if (!code || !name) return null;
  return { code, name };
}

function autoSplitToModalFields(text) {
  const item = extractCodeAndNameFromText(text);
  if (!item) return false;
  mCode.value = item.code;
  mName.value = item.name;
  return true;
}

/* ========= رندر ========= */
function renderRows() {
  const html = rows.map(r => {
    const locPill = `<span class="pill">${escapeHtml(r.loc)}</span>`;
    return `
      <tr data-id="${r.id}">
        <td>${escapeHtml(r.code)}</td>
        <td>${escapeHtml(r.name)}</td>
        <td>${locPill}</td>
        <td>
          <div class="t-actions">
            <button class="btn small btn-secondary" data-action="edit">تعديل</button>
            <button class="btn small btn-ghost" data-action="dup">نسخ</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");

  rowsTbody.innerHTML = html;
  rebuildFinalText();
}

function escapeHtml(s){
  return String(s || "")
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}

/* ========= النص النهائي ========= */
function rebuildFinalText() {
  const rName = sanitizeArabicName(receiverName.value);
  const rCode = sanitizeCode(receiverCode.value);
  const dName = sanitizeArabicName(deputyName.value);
  const dCode = sanitizeCode(deputyCode.value);
  const notes = (notesEl.value || "تحديث").trim() || "تحديث";

  const groups = { "لوس": [], "ساندي": [], "بوليتو": [], "خارج الخدمة": [] };
  for (const r of rows) (groups[r.loc] ||= []).push(r);

  let inFieldCount = 0;
  if (dName && dCode) inFieldCount += 1;
  for (const loc of ["لوس", "ساندي", "بوليتو"]) inFieldCount += (groups[loc]?.length || 0);
  const offCount = (groups["خارج الخدمة"]?.length || 0);

  const lines = [];
  lines.push("استلام العمليات");
  lines.push("");
  lines.push(`المستلم : ${rName || "—"}${rCode ? " | " + rCode : ""}`);
  lines.push("");
  lines.push(`النائب : ${dName || "—"}${dCode ? " | " + dCode : ""}`);
  lines.push("");
  lines.push(`عدد و اسماء الوحدات الاسعافيه في الميدان :{${inFieldCount}}`);
  lines.push("");
  lines.push("مستشفى لوس");
  lines.push(formatGroup(groups["لوس"]));
  lines.push("");
  lines.push("مستشفى ساندي");
  lines.push(formatGroup(groups["ساندي"]));
  lines.push("");
  lines.push("مستشفى بوليتو");
  lines.push(formatGroup(groups["بوليتو"]));
  lines.push("");
  lines.push(`خارج الخدمة : (${offCount})`);
  if (offCount > 0) lines.push(formatGroup(groups["خارج الخدمة"]));
  lines.push("");
  lines.push("تم استلام العمليات و جاهزون للتعامل مع البلاغات");
  lines.push("");
  lines.push(`الملاحظات : ${notes}`);

  finalText.value = lines.join("\n");
}

function formatGroup(arr){
  if (!arr || arr.length === 0) return "—";
  return arr.map(x => `${x.name} | ${x.code}`).join("\n");
}

/* ========= مودال ========= */
function openModal(mode, row) {
  modalOverlay.classList.remove("hidden");
  if (mode === "add") {
    editingId = null;
    modalTitle.textContent = "إضافة سطر";
    modalDelete.classList.add("hidden");
    mCode.value = "";
    mName.value = "";
    mLoc.value = "لوس";
    mCode.focus();
  } else {
    editingId = row.id;
    modalTitle.textContent = "تعديل السطر";
    modalDelete.classList.remove("hidden");
    mCode.value = row.code;
    mName.value = row.name;
    mLoc.value = row.loc;
    mName.focus();
  }
}

function closeModal() {
  modalOverlay.classList.add("hidden");
  editingId = null;
}

function saveModal() {
  autoSplitToModalFields(mCode.value);
  autoSplitToModalFields(mName.value);

  const code = sanitizeCode(mCode.value);
  const name = sanitizeArabicName(mName.value);
  const loc = LOCS.includes(mLoc.value) ? mLoc.value : "لوس";

  if (!code || !name) { alert("لازم الكود + الاسم."); return; }

  if (editingId) {
    const idx = rows.findIndex(r => r.id === editingId);
    if (idx !== -1) rows[idx] = { ...rows[idx], code, name, loc };
  } else {
    rows.unshift({ id: uid(), code, name, loc });
  }

  closeModal();
  renderRows();
}

function deleteModal() {
  if (!editingId) return;
  rows = rows.filter(r => r.id !== editingId);
  closeModal();
  renderRows();
}

["paste","input"].forEach(evt=>{
  mCode.addEventListener(evt, ()=> queueMicrotask(()=> autoSplitToModalFields(mCode.value)));
  mName.addEventListener(evt, ()=> queueMicrotask(()=> autoSplitToModalFields(mName.value)));
});

/* ========= إدخال صورة (سحب + اختيار + لصق CTRL+V) ========= */
let selectedImageFile = null;

function setSelectedFile(file){
  selectedImageFile = file;
  if (file) {
    dropzone.querySelector(".dz-sub").textContent = "تم اختيار صورة — اضغط تشغيل للبدء.";
  } else {
    dropzone.querySelector(".dz-sub").textContent = "بعد الانتهاء يتم إضافة (الكود + الاسم) مباشرة داخل القائمة.";
  }
}

pickBtn.addEventListener("click", ()=> imageInput.click());
dropzone.addEventListener("click", ()=> imageInput.click());

imageInput.addEventListener("change", (e) => {
  const f = e.target.files?.[0] || null;
  setSelectedFile(f);
});

dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
dropzone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropzone.classList.remove("dragover");
  const f = e.dataTransfer.files?.[0] || null;
  if (f) setSelectedFile(f);
});

// CTRL+V paste image anywhere
document.addEventListener("paste", (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (const it of items) {
    if (it.type && it.type.startsWith("image/")) {
      const blob = it.getAsFile();
      if (blob) {
        setSelectedFile(blob);
        // منع لصق أي شيء آخر
        e.preventDefault();
        break;
      }
    }
  }
});

/* ========= معالجة الصورة قبل القراءة ========= */
async function preprocessImageToCanvas(file) {
  const img = new Image();
  img.decoding = "async";
  const url = URL.createObjectURL(file);
  try {
    await new Promise((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error("Image load failed"));
      img.src = url;
    });

    const scale = 3;
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(img.width * scale);
    canvas.height = Math.floor(img.height * scale);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;

    // compute average luminance to decide invert
    let sum = 0;
    const step = 16; // sample
    for (let i = 0; i < d.length; i += 4*step) {
      const r = d[i], g = d[i+1], b = d[i+2];
      sum += (0.299*r + 0.587*g + 0.114*b);
    }
    const avg = sum / (d.length / (4*step));
    const darkBg = avg < 110; // like your screenshot (dark list)

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i+1], b = d[i+2];
      let v = (0.299*r + 0.587*g + 0.114*b);

      // contrast
      v = (v - 128) * 1.45 + 128;

      // invert if dark background (we want black text on white)
      if (darkBg) v = 255 - v;

      // threshold
      const t = v > 155 ? 255 : 0;

      d[i] = d[i+1] = d[i+2] = t;
      d[i+3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* Progress */
function setProgress(pct) {
  const v = Math.max(0, Math.min(100, Math.round(pct)));
  progressWrap.setAttribute("aria-hidden", "false");
  progressText.textContent = v + "%";
  progressFill.style.width = v + "%";
}
function resetProgress() {
  progressWrap.setAttribute("aria-hidden", "true");
  progressText.textContent = "0%";
  progressFill.style.width = "0%";
}

/* استخراج قوي من words */
function extractFromWords(words) {
  if (!Array.isArray(words) || !words.length) return [];

  const buckets = [];
  const tol = 14;

  for (const w of words) {
    const t0 = (w.text || "").trim();
    if (!t0) continue;

    // نظّف الرموز
    const t = removeJunkSymbols(t0).trim();
    if (!t) continue;

    const y = (w.bbox?.y0 ?? 0);
    let b = buckets.find(x => Math.abs(x.y - y) <= tol);
    if (!b) { b = { y, items: [] }; buckets.push(b); }
    b.items.push({ text: t, x: (w.bbox?.x0 ?? 0) });
  }

  buckets.sort((a,b)=>a.y-b.y);

  const out = [];
  for (const b of buckets) {
    b.items.sort((a,b)=>a.x-b.x);

    // دمّج العناصر كسطر
    const full = b.items.map(x=>x.text).join(" ");
    const parsed = extractCodeAndNameFromText(full);
    if (parsed) { out.push(parsed); continue; }

    // خطة ثانية: ابحث عن توكن كود واعمل اسم من بقية التوكنات العربية
    let codeTok = null;
    let codeIdx = -1;
    for (let i=0;i<b.items.length;i++){
      const cand = sanitizeCode(b.items[i].text);
      if (/^[A-Z]{1,4}\d{1,3}$/.test(cand)) { codeTok = cand; codeIdx = i; break; }
    }
    if (!codeTok) continue;

    const nameParts = b.items
      .filter((_,i)=>i!==codeIdx)
      .map(x=>x.text)
      .join(" ");
    const name = sanitizeArabicName(nameParts);
    if (name) out.push({ code: codeTok, name });
  }

  // unique
  const seen = new Set();
  const unique = [];
  for (const it of out) {
    const k = it.code + "::" + it.name;
    if (!seen.has(k)) { seen.add(k); unique.push(it); }
  }
  return unique;
}

function extractFromText(text){
  const lines = (text || "").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const out = [];
  for (const line of lines) {
    const item = extractCodeAndNameFromText(line);
    if (item) out.push(item);
  }
  return out;
}

function addExtractedRows(extracted) {
  if (!extracted.length) return;
  const newRows = extracted.map(x => ({ id: uid(), code: x.code, name: x.name, loc: "لوس" }));
  const seen = new Set(rows.map(r => `${r.code}::${r.name}`));
  for (const r of newRows) {
    const k = `${r.code}::${r.name}`;
    if (!seen.has(k)) { rows.push(r); seen.add(k); }
  }
}

runBtn.addEventListener("click", async () => {
  if (!selectedImageFile) { alert("اختر صورة أولاً."); return; }

  runBtn.disabled = true;
  runBtn.textContent = "جارٍ العمل...";
  setProgress(0);

  try {
    const canvas = await preprocessImageToCanvas(selectedImageFile);

    const result = await Tesseract.recognize(canvas, "ara+eng", {
      logger: (m) => {
        if (m?.status === "recognizing text" && typeof m.progress === "number") {
          setProgress(m.progress * 100);
        }
      }
    });

    const data = result?.data || {};
    const text = (data.text || "").trim();

    let extracted = extractFromWords(data.words || []);
    if (!extracted.length) extracted = extractFromText(text);

    addExtractedRows(extracted);
    renderRows();
    setProgress(100);

    if (!extracted.length) {
      alert("تمت القراءة لكن ما طلع (كود + اسم). جرّب قص القائمة فقط أو صورة أوضح.");
    }
  } catch (err) {
    console.error(err);
    alert("صار خطأ. جرّب صورة أوضح.");
  } finally {
    runBtn.disabled = false;
    runBtn.textContent = "تشغيل";
    setTimeout(() => resetProgress(), 1200);
  }
});

/* ========= أحداث عامة ========= */
addRowBtn.addEventListener("click", () => openModal("add"));

modalClose.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => { if (e.target === modalOverlay) closeModal(); });
modalSave.addEventListener("click", saveModal);
modalDelete.addEventListener("click", deleteModal);

rowsTbody.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const tr = e.target.closest("tr");
  if (!tr) return;

  const id = tr.getAttribute("data-id");
  const row = rows.find(r => r.id === id);
  if (!row) return;

  const action = btn.getAttribute("data-action");
  if (action === "edit") openModal("edit", row);
  else if (action === "dup") { rows.unshift({ ...row, id: uid() }); renderRows(); }
});

copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(finalText.value || "");
    copyBtn.textContent = "تم النسخ ✅";
    setTimeout(() => (copyBtn.textContent = "نسخ للحافظة"), 900);
  } catch {
    alert("ما قدرت أنسخ.");
  }
});

clearAllBtn.addEventListener("click", () => {
  if (!confirm("متأكد تبغى مسح كل البيانات؟")) return;
  rows = [];
  receiverName.value = "";
  receiverCode.value = "";
  deputyName.value = "";
  deputyCode.value = "";
  notesEl.value = "تحديث";
  renderRows();
});

[receiverName, receiverCode, deputyName, deputyCode].forEach(el => {
  el.addEventListener("input", () => rebuildFinalText());
});
notesEl.addEventListener("input", () => {
  if (!notesEl.value.trim()) notesEl.value = "تحديث";
  rebuildFinalText();
});

/* ========= Intro + logo placement ========= */
function placeOneLogo() {
  // pick which logo file + side
  const logos = ["./assets/logo-left.png", "./assets/logo-right.png"];
  const chosen = logos[Math.floor(Math.random()*logos.length)];
  const side = Math.random() < 0.5 ? "left" : "right";

  // intro logo
  introLogo.src = chosen;

  // header: only one logo placed on chosen side
  const img = document.createElement("img");
  img.className = "logo";
  img.src = chosen;
  img.alt = "Logo";

  brandLeft.innerHTML = "";
  brandRight.innerHTML = "";
  if (side === "left") brandLeft.appendChild(img);
  else brandRight.appendChild(img);
}

function playIntro() {
  // hide after a short cinematic
  setTimeout(()=> {
    intro.classList.add("hide");
    setTimeout(()=> intro.remove(), 700);
  }, 1800);
}

/* ========= تشغيل أولي ========= */
if (!notesEl.value.trim()) notesEl.value = "تحديث";
resetProgress();
placeOneLogo();
renderRows();
playIntro();
