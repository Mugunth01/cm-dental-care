// WhatsApp number that receives appointment requests (country code first, digits only)
const WHATSAPP = "919894957985";

const $ = id => document.getElementById(id);
const all = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;
root.classList.add("js");

// Booking form ---------------------------------------------------------------
const form = $("form"), service = $("service"), date = $("date"), sent = $("sent");
const here = document.querySelector("main").dataset.service;
if (here) service.value = here;                      // a service page selects its own service

const now = new Date(), pad = n => String(n).padStart(2, "0");
date.min = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

function setError(field, message) {
  $(field.id + "-err").textContent = message;
  field.setAttribute("aria-invalid", message ? "true" : "false");
}

form.addEventListener("submit", e => {
  e.preventDefault();
  const name = $("name"), comment = $("comment").value.trim();
  setError(name, name.value.trim() ? "" : "Enter your name.");
  setError(service, service.value ? "" : "Select a service.");
  setError(date, !date.value ? "Choose a date." : date.value < date.min ? "Choose today or a later date." : "");
  const bad = form.querySelector("[aria-invalid=true]");
  if (bad) return bad.focus();

  const [y, m, d] = date.value.split("-").map(Number);
  const day = new Date(y, m - 1, d).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const text = [
    "Hello CM Dental Care, I would like to book an appointment.", "",
    "Name: " + name.value.trim(),
    "Service: " + service.value,
    "Preferred date: " + day,
    ...(comment ? ["Comments: " + comment] : [])
  ].join("\n");

  const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
  $("wa-link").href = url;
  sent.hidden = false;
  window.open(url, "_blank", "noopener");
  $("wa-link").focus({ preventScroll: true });
});
$("edit").addEventListener("click", () => { sent.hidden = true; $("name").focus(); });

// Menus ----------------------------------------------------------------------
const drop = document.querySelector(".drop"), dropBtn = drop.querySelector("button");
const toggleDrop = open => { drop.classList.toggle("open", open); dropBtn.setAttribute("aria-expanded", open); };
dropBtn.addEventListener("click", () => toggleDrop(!drop.classList.contains("open")));

const burger = document.querySelector(".burger"), menu = $("menu");
const toggle = open => { menu.classList.toggle("open", open); burger.setAttribute("aria-expanded", open); };
burger.addEventListener("click", () => toggle(!menu.classList.contains("open")));
menu.addEventListener("click", e => e.target.closest("a") && (toggle(false), toggleDrop(false)));
document.addEventListener("click", e => drop.contains(e.target) || toggleDrop(false));
document.addEventListener("keydown", e => { if (e.key === "Escape") { toggleDrop(false); toggle(false); } });

const header = document.querySelector(".top");
const stick = () => header.classList.toggle("stuck", scrollY > 8);
addEventListener("scroll", stick, { passive: true });
stick();

// Sliders: swipe, arrows, thumbnails, and a slow automatic advance ------------
all("[data-slider]").forEach(box => {
  const track = box.querySelector(".track"), slides = [...track.children], thumbs = all(".thumbs button", box);
  let visible = false, hover = false, touched = false;
  const pos = i => slides[i].offsetLeft - slides[0].offsetLeft;
  const index = () => slides.reduce((best, _, i) => Math.abs(pos(i) - track.scrollLeft) < Math.abs(pos(best) - track.scrollLeft) ? i : best, 0);
  const go = i => track.scrollTo({ left: pos(i), behavior: calm ? "auto" : "smooth" });
  const step = dir => {
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    if (dir > 0) go(atEnd ? 0 : Math.min(index() + 1, slides.length - 1));
    else go(track.scrollLeft < 4 ? slides.length - 1 : index() - 1);
  };
  const byHand = fn => () => { touched = true; fn(); };
  box.querySelector(".prev")?.addEventListener("click", byHand(() => step(-1)));
  box.querySelector(".next")?.addEventListener("click", byHand(() => step(1)));
  thumbs.forEach((t, i) => t.addEventListener("click", byHand(() => go(i))));
  track.addEventListener("scroll", () => { const n = index(); thumbs.forEach((t, i) => t.setAttribute("aria-current", i === n)); }, { passive: true });
  track.addEventListener("pointerdown", () => touched = true);
  box.addEventListener("pointerenter", () => hover = true);
  box.addEventListener("pointerleave", () => hover = false);
  new IntersectionObserver(([e]) => visible = e.isIntersecting, { threshold: .4 }).observe(track);
  if (!calm) setInterval(() => visible && !hover && !touched && !box.matches(":focus-within") && !document.hidden && step(1), 4200);
});

// Gallery viewer -------------------------------------------------------------
const viewer = $("viewer");
if (viewer) {
  let list = [], at = 0;
  const show = i => {
    at = (i + list.length) % list.length;
    const img = list[at].querySelector("img");
    viewer.querySelector("img").src = img.dataset.full || img.src;
    viewer.querySelector("img").alt = img.alt;
    viewer.querySelector("p").textContent = img.alt;
  };
  all("[data-view]").forEach(group => {
    const items = all("button", group);
    items.forEach((b, i) => b.addEventListener("click", () => { list = items; show(i); viewer.showModal(); }));
  });
  viewer.querySelector(".prev").addEventListener("click", () => show(at - 1));
  viewer.querySelector(".next").addEventListener("click", () => show(at + 1));
  viewer.querySelector(".close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", e => e.target === viewer && viewer.close());
  viewer.addEventListener("keydown", e => { if (e.key === "ArrowRight") show(at + 1); if (e.key === "ArrowLeft") show(at - 1); });
}

// Scroll transitions ----------------------------------------------------------
all(".chars").forEach(h => {
  const text = h.textContent; let n = 0;
  h.setAttribute("aria-label", text);
  h.innerHTML = text.split(" ").map(w => `<span class="w" aria-hidden="true">${[...w].map(c => `<i style="--i:${n++}">${c}</i>`).join("")}</span>`).join(" ");
});
const moving = ".chars, .wipe, .up, .from-r, .pop";
const count = el => {                                  // numbers count up from zero
  const end = +el.dataset.count, whole = Number.isInteger(end), t0 = performance.now();
  const tick = t => {
    const p = Math.min((t - t0) / 1600, 1), v = end * (1 - (1 - p) ** 3);
    el.textContent = whole ? Math.round(v) : v.toFixed(1);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const reveal = new IntersectionObserver(list => list.forEach(({ isIntersecting, target }) => {
  if (!isIntersecting) return;
  reveal.unobserve(target);
  if (target.dataset.count) return calm || count(target);
  target.classList.add("in");
}), { rootMargin: "0px 0px -8% 0px" });
all(moving + ", [data-count]").forEach(el => {         // items side by side follow one another
  const i = [...el.parentNode.children].filter(x => x.matches(moving)).indexOf(el);
  el.style.setProperty("--d", (i > 0 ? (i % 4) * .14 : 0) + "s");
});

// Sliding banners ---------------------------------------------------------------
all("[data-hero]").forEach(box => {
  const slides = [...box.querySelector(".slides").children], dots = all(".dots i", box);
  let at = 0;
  dots[0].classList.add("on");
  if (!calm) setInterval(() => {
    if (document.hidden || !box.offsetParent && !box.clientHeight) return;
    const next = (at + 1) % slides.length;
    slides.forEach((s, i) => { if (i !== at && i !== next) { s.style.transition = "none"; s.classList.remove("was"); } });
    slides[next].style.transition = "none"; slides[next].classList.remove("was"); slides[next].offsetWidth;
    slides.forEach(s => s.style.transition = "");
    slides[at].classList.replace("on", "was"); slides[next].classList.add("on");
    dots[at].classList.remove("on"); dots[next].classList.add("on");
    at = next;
  }, 5500);
});

// Loading screen: fades out when the page is ready, and covers the page before the next one opens
const start = () => {
  if (root.classList.contains("loaded")) return;
  root.classList.add("loaded");
  all(moving + ", [data-count]").forEach(el => reveal.observe(el));
};
// The full loading screen plays once per visit; later pages open quickly
let seen = false;
try { seen = sessionStorage.getItem("seen"); sessionStorage.setItem("seen", "1"); } catch {}
const ready = () => setTimeout(start, calm ? 0 : seen ? 80 : 700);
document.readyState === "complete" ? ready() : addEventListener("load", ready);
setTimeout(start, 3000);                               // never wait longer than this
addEventListener("pageshow", () => root.classList.remove("leaving"));
document.addEventListener("click", e => {
  const a = e.target.closest("a[href$='.html']");
  if (!a || calm || e.ctrlKey || e.metaKey || e.shiftKey || a.target) return;
  e.preventDefault();
  root.classList.add("leaving");
  setTimeout(() => location.href = a.href, 260);
});

// The WhatsApp button introduces itself once, then folds away
const wa = document.querySelector(".wa");
const hello = () => {                                  // after the first scroll, so it never covers the banner
  if (scrollY < 500) return;
  removeEventListener("scroll", hello);
  wa.classList.add("hello");
  setTimeout(() => wa.classList.remove("hello"), 4500);
};
addEventListener("scroll", hello, { passive: true });
