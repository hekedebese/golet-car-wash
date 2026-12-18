// Номер WhatsApp (с Google Maps). Ещё встречается в index.html
const WA = "905418118744";
const waLink = (text) => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;

// ===== Все кнопки WhatsApp: сразу с готовым текстом =====
document.querySelectorAll("[data-wa]").forEach((a) => { a.href = waLink(a.dataset.wa); });

// ===== Часы работы, минуты от полуночи: [открытие, закрытие], 0 = воскресенье =====
const D = [570, 1260];
const HOURS = [D, D, D, D, D, [570, 1290], [570, 1320]];
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

function istanbulNow() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Istanbul", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  return {
    day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday")),
    min: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

function updateStatus() {
  const { day, min } = istanbulNow();
  const [from, to] = HOURS[day];
  const open = min >= from && min < to;
  let main = "Şu an açık";
  let sub = `Bugün ${hhmm(to)} kapanış`;
  if (!open) {
    main = "Şu an kapalı";
    sub = min < from ? `Bugün ${hhmm(from)} açılış` : `Yarın ${hhmm(HOURS[(day + 1) % 7][0])} açılış`;
  }
  document.querySelectorAll("[data-status]").forEach((el) => {
    el.classList.toggle("is-open", open);
    el.classList.toggle("is-closed", !open);
    el.querySelector("[data-status-main]").textContent = main;
    el.querySelector("[data-status-sub]").textContent = sub;
  });
  document.querySelectorAll("#hours tr").forEach((tr) => {
    tr.classList.toggle("is-today", Number(tr.dataset.day) === day);
  });
  return { closedForToday: min >= to };
}
const { closedForToday } = updateStatus();
setInterval(updateStatus, 60000);

// ===== Шапка и нижняя панель =====
const header = document.getElementById("header");
const dock = document.getElementById("dock");
const hero = document.querySelector(".hero");
function onScroll() {
  header.classList.toggle("is-solid", window.scrollY > 20);
  dock.classList.toggle("is-visible", window.scrollY > hero.offsetHeight * 0.6);
}
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);
onScroll();

// ===== Бургер =====
const burger = document.getElementById("burger");
const menu = document.getElementById("menu");
function setMenu(open) {
  menu.hidden = !open;
  document.documentElement.classList.toggle("menu-open", open);
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Menüyü kapat" : "Menüyü aç");
}
burger.addEventListener("click", () => setMenu(menu.hidden));
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !menu.hidden) { setMenu(false); burger.focus(); }
});
// повернули телефон или растянули окно: меню не должно зависнуть поверх десктопа
window.matchMedia("(min-width: 960px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });

// ===== Заявка: выбор -> готовое сообщение =====
const form = document.getElementById("form");
const preview = document.getElementById("preview");

// после закрытия «сегодня» уже не предлагаем
if (closedForToday) {
  const today = form.querySelector('input[value="Bugün"]');
  today.checked = false;
  today.disabled = true;
  today.closest("label").hidden = true;
  form.querySelector('input[value="Yarın"]').checked = true;
}

const WHEN = {
  "Bugün": "Bugün gelmek istiyorum.",
  "Yarın": "Yarın gelmek istiyorum.",
  "Hafta sonu": "Hafta sonu gelmek istiyorum.",
  "Fark etmez": "",
};
function message() {
  const fd = new FormData(form);
  const jobs = fd.getAll("is");
  return [
    `Merhaba, aracım: ${fd.get("arac")}.`,
    jobs.length ? `İstediğim işlem: ${jobs.join(", ")}.` : "",
    WHEN[fd.get("gun")],
    "Fiyat ne kadar, müsait saatiniz var mı?",
  ].filter(Boolean).join(" ");
}
const showMessage = () => { preview.textContent = message(); };
form.addEventListener("change", showMessage);
showMessage();

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const url = waLink(message());
  if (!window.open(url, "_blank")) window.location.href = url; // если браузер заблокировал новую вкладку
});
