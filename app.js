"use strict";
// Tweakerdex, the facelift: pages, search, cards and the weekly opening.
// The features underneath (viewer, uploads, quizzes, pins…) live in engine.js.

const state = { dex: null, fresh: new Set(), region: localStorage.getItem("tdx-region") || "" };
const regionQuery = (lead = "?") => (state.region ? `${lead}region=${encodeURIComponent(state.region)}` : "");
// The view-only copy online (tools/publicdex): nothing that changes the dex.
const PUBLIC = !!window.TDX_PUBLIC;
const isAU = () => state.region === "AU" || !state.region;
const post = async (url, body) => {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.ok === false) throw new Error(j.error || "failed");
  return j;
};
const count = (n, one, many) => `${n} ${n === 1 ? one : many || one + "s"}`;
const day = (s) => (s ? new Date(s.slice(0, 10) + "T12:00").toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" }) : "");
const localDay = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); };
const heroSrc = (c) => c.card || c.display || c.thumb || "";
const openDetail = (slug) => { if (location.hash === "#/bird/" + slug) return render(); go("#/bird/" + slug); };

const ST = { NSW: "New South Wales", VIC: "Victoria", QLD: "Queensland", SA: "South Australia", WA: "Western Australia", TAS: "Tasmania", NT: "Northern Territory", ACT: "Australian Capital Territory" };
GROUPS.forEach((g) => { g.tokens = norm(`${g.label} ${g.words}`).split(" "); });

/* ---------- the register ---------- */
let mine = new Map(), birds = [];
const info = new Map(), wants = new Map();
const key = (s) => norm(s).replace(/\bgrey\b/g, "gray").replace(/\bgrey/g, "gray");
async function loadDex() {
  const early = window.EARLY_DEX; window.EARLY_DEX = null;      // index.html asked already; good for the first load only
  const r = (early && await early) || await fetch("/api/dex" + regionQuery());
  if (!r.ok) throw new Error("the Pi answered " + r.status);
  const d = state.dex = await r.json();
  if (d.region_code) state.region = d.region_code;
  mine = new Map(d.collected.map((b) => [b.slug, b]));
  const listed = new Set(d.region_species.map((b) => b.slug));
  birds = [...d.region_species, ...d.collected.filter((b) => !listed.has(b.slug))]
    .map((b) => ({ ...b, k: key([b.common_name, b.local_name, b.scientific_name, b.family_common].join(" ")) }));
  info.clear(); wants.clear();
  paintMenu();
  if (loadDex.ready) render();
}
function bird(slug) {
  if (info.has(slug)) return Promise.resolve(info.get(slug));
  if (!wants.has(slug)) wants.set(slug, fetch("/api/species/" + encodeURIComponent(slug) + regionQuery()).then((r) => (r.ok ? r.json() : null))
    .then((d) => { if (d) info.set(slug, d); wants.delete(slug); return d; }).catch(() => { wants.delete(slug); return null; }));
  return wants.get(slug);
}
const shot = (m) => !!m && !m.seen_only && m.capture_count > 0;
// Photographed in the wild. A bird only ever photographed in a collection (a zoo, the London Wetland Centre) shows, but doesn’t count.
const wild = (m) => shot(m) && !m.captive;
// The picture that stands for a bird everywhere: yours once you've shot it, the reference photo until then.
const ours = (slug) => { const m = mine.get(slug); return shot(m) && !m.hero_ref && m.hero_thumb ? m : null; };
const face = (b) => { const m = ours(b.slug); return m ? `media/${m.hero_thumb}` : b.ref_thumb || b.thumb || ""; };
const stat = (s, d) => {
  const m = mine.get(s) || (d && !d.locked ? d : null);     // on its own page: yours even if it's not on this country's list
  return `<span class="st ${shot(m) ? "p" : m ? "s" : "n"}">${shot(m) ? `${m.captive ? "In a collection" : "Photographed"}, ${count(m.capture_count, "photo")}` : m ? "Seen, no photo yet" : "Not seen yet"}</span>`;
};

/* ---------- the week's bird ---------- */
const roster = () => { const L = WEEKS.filter((w) => w.in === state.region); return L.length ? L : WEEKS.filter((w) => w.in === "AU"); };
const peek = () => WEEKS.find((w) => w.slug === sessionStorage.getItem("tdx-peek") && w.in === state.region);
const week = () => { const L = roster(); return peek() || L[Math.floor((localDay() + 3) / 7) % L.length]; };
let onStage = "";
async function scene() {
  const w = week(), land = LAND[w.art], b = document.body, name = birds.find((x) => x.slug === w.slug)?.common_name || w.slug;
  if (onStage !== w.slug) {
    onStage = w.slug;
    document.querySelectorAll(".far").forEach((e) => { e.src = `a/${w.art}-far.avif`; });
    document.querySelectorAll(".near").forEach((e) => { e.src = `a/${w.art}-near.avif`; });
    for (const [k, v] of Object.entries({ ...land, pos: w.pos, mpos: w.mpos, c: w.beat + "s", s: w.cross + "s", flap: `url(a/${w.slug}.avif)`, photo: `url(a/day-${w.slug}.avif)` })) b.style.setProperty("--" + k, v);
    b.dataset.art = w.art; b.dataset.side = w.side; b.classList.toggle("walk", !!w.walk); b.classList.toggle("tiny", !!w.small);
    document.querySelector('meta[name="theme-color"]').content = land.sky;
  }
  $("#wn").textContent = name;
  const longest = Math.max(...name.split(/[ -]/).map((x) => x.length));
  $("#wn").style.setProperty("--fit", Math.min(1, w.side === "b" ? 17 / name.length : 6.3 / longest, 17 / name.length + (w.side === "b" ? 0 : .35)).toFixed(2));
  $("#wa").href = "#/bird/" + w.slug;
  $("#ws").innerHTML = stat(w.slug);
  $("#wc").innerHTML = `Photo: ${w.id ? `<a href="https://www.inaturalist.org/photos/${w.id}" target="_blank" rel="noopener">${esc(w.by)}</a>` : esc(w.by)}`;
  $("#cue").textContent = peek() ? "Back to this week’s bird" : `This week’s bird is ${w.walk ? "walking past" : "flying over"}. Scroll to meet it.`;
  const d = await bird(w.slug);
  if (d && week().slug === w.slug) $("#wb").textContent = d.blurb || "";
}
$("#cue").onclick = () => {
  if (peek()) { sessionStorage.removeItem("tdx-peek"); scene(); return; }
  scrollTo({ top: innerHeight, behavior: REDUCED.matches ? "auto" : "smooth" });
};
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)");
function onScroll() {
  const h = innerHeight, home = !$("#home").hidden, b = document.body, r = $("#day").getBoundingClientRect();
  if (home) document.documentElement.style.setProperty("--p", Math.max(0, Math.min(1, (scrollY - h * .12) / (h * .88))).toFixed(3));
  b.classList.toggle("over", home && r.top < 30 && r.bottom > 40);
  b.classList.toggle("solid", !home || r.bottom < 70);
  b.classList.toggle("deep", home && r.top < -8);
  b.classList.toggle("still", !home || r.top < 2);          // opening covered: stop animating it
}
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", onScroll);

// A photo whose web copy is missing on the Pi: show the reference picture rather than a broken one.
document.addEventListener("error", (e) => {
  const im = e.target; if (im.tagName !== "IMG" || im.dataset.tried) return;
  const path = decodeURIComponent(im.getAttribute("src") || ""), m = state.dex?.collected.find((b) => b.hero_thumb && path.endsWith(b.hero_thumb));
  const slug = m?.slug || im.closest('a[href^="#/bird/"]')?.getAttribute("href").split("/").pop();
  if (!slug || path.includes("/ref/")) return;
  im.dataset.tried = "1"; im.removeAttribute("width"); im.removeAttribute("height"); im.src = `media/ref/${slug}.jpg`;
}, true);

/* ---------- home ---------- */
const whole = (c, slug, alt) => `<img src="${esc(heroSrc(c))}"${c.width && c.height ? ` width="${c.width}" height="${c.height}"` : ""} alt="${esc(alt)}">`;
function lead(d) {                                          // the photo that stands for a bird you've shot
  const L = (d.captures || []).filter((c) => c.display || c.thumb), hero = (mine.get(d.slug)?.hero_thumb || "").split("/").pop().split(/[_.]/)[0];
  return L.find((c) => c.starred) || L.find((c) => c.kind === "video" && c.video) || (hero && L.find((c) => (c.thumb || "").includes(hero))) || L[0];
}
let homeFor = "";
async function renderHome() {
  scene();
  const A = dayPick(birds.filter((b) => b.ref_thumb), 7919), own = state.dex.collected.filter((b) => b.hero_thumb), B = dayPick(own.filter((b) => b.slug !== A?.slug), 104729), region = state.region;
  const recent = [...own].sort((a, b) => (b.last_seen || "").localeCompare(a.last_seen || "")).slice(0, 14);
  $("#newest").innerHTML = recent.length ? `<div class="head"><h2>Your newest</h2><a class="link" href="#/mine">All ${state.dex.collected.length} of your birds</a></div><div class="strip" tabindex="0" aria-label="Your newest birds">${recent.map((m) =>
    `<a href="#/bird/${m.slug}"><img src="media/${esc(m.hero_thumb)}" loading="lazy" alt=""><b>${esc(m.common_name)}</b><small>${day(m.last_seen)}</small></a>`).join("")}</div>` : "";
  if (homeFor !== region) {
    homeFor = region;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; io.disconnect(); startQuiz($("#callQuiz")); startPlateQuiz($("#plateQuiz")); }), { rootMargin: "600px" });
    $("#callQuiz").innerHTML = "<h2>Call quiz</h2>"; $("#plateQuiz").innerHTML = "<h2>Photo quiz</h2>";
    io.observe($("#quizzes"));
  }
  const [a, b] = await Promise.all([A && bird(A.slug), B && bird(B.slug)]);
  if (region !== state.region) return;
  const pic = (d, c) => { const r = c ? (c.width && c.height ? (c.width / c.height).toFixed(4) : 1.5) : .7143;
    return `style="--r:${r}"><a href="#/bird/${d.slug}">${!c ? `<img src="${esc(d.ref_photo || "")}" alt="">` : c.kind === "video" && c.video ? `<video src="${esc(c.video)}" poster="${esc(c.display || "")}" muted autoplay loop playsinline></video>` : whole(c, d.slug, "Your photo")}</a>`; };
  const c = b && lead(b), ac = a && ours(a.slug) ? lead(a) : null, blurb = (d) => `<p>${esc(d.blurb || "")}</p>`;
  $("#today").innerHTML = (a ? `<article class="pick" ${pic(a, ac)}<div><small>Today’s bird, from all ${birds.length}</small><h2><a href="#/bird/${a.slug}">${esc(a.common_name)}</a></h2>${blurb(a)}${callBar(a)}${stat(a.slug)}</div></article>` : "")
    + (b && c ? `<article class="pick own" ${pic(b, c)}<div><small>From your birds${c.taken_at ? `, ${day(c.taken_at)}` : ""}</small><h2><a href="#/bird/${b.slug}">${esc(b.common_name)}</a></h2>${blurb(b)}${callBar(b)}${stat(b.slug)}</div></article>` : "");
  bindCallPlayer($("#today"));
}

/* ---------- search: type, Enter, type, Enter ---------- */
let tags = [], lim = 48, hi = -1, order = [], listHash = "#/all";
const q = $("#q"), one = (w) => (w.length > 4 ? w.replace(/s$/, "") : w);
const STAT = [["photographed", "photo", "Photographed"], ["seen", "seen", "Seen, no photo"], ["not yet", "not", "Not yet"], ["missing", "not", "Not yet"]];
const RARE = [["common", "Common"], ["uncommon", "Uncommon"], ["scarce", "Rare"], ["rare", "Legendary"]];
function has(b, t) {
  if (t.t === "state") return !(b.states || []).length || b.states.includes(t.v);
  if (t.t === "group") return GROUP_BY_ID[t.v].test(b);
  if (t.t === "trip") return (mine.get(b.slug)?.trips || []).includes(t.v);
  if (t.t === "rarity") return b.rarity === t.v;
  if (t.t === "mine") { const m = mine.get(b.slug); return t.v === "photo" ? wild(m) : t.v === "seen" ? !!m && !shot(m) : !m; }
  return key(t.v).split(" ").every((w) => (" " + b.k).includes(" " + one(w)) || (w.length > 3 && b.k.includes(one(w))));
}
const bySlug = (s) => birds.find((b) => b.slug === s);
const tally = (L) => birds.reduce((n, b) => n + L.every((t) => has(b, t)), 0);
function offers(text) {
  const n = key(text); if (!n) return [];
  const words = n.split(" ").map(one), word = { t: "word", v: text.trim(), l: text.trim() };
  const st = isAU() ? Object.entries(ST).filter(([c, l]) => c.toLowerCase() === n || (n.length > 2 && norm(l).split(" ").some((_, i, a) => a.slice(i).join(" ").startsWith(n)))).slice(0, 2).map(([c, l]) => ({ t: "state", v: c, l })) : [];
  const my = STAT.filter((x) => n.length > 2 && x[0].startsWith(n)).slice(0, 1).map((x) => ({ t: "mine", v: x[1], l: x[2] }));
  const ra = isAU() ? RARE.filter((x) => n.length > 3 && x[0].startsWith(n)).map((x) => ({ t: "rarity", v: x[1], l: RLABEL[x[1]] })) : [];
  const gr = n.length > 2 ? GROUPS.filter((g) => wordsStart(words, g.tokens)).slice(0, 2).map((g) => ({ t: "group", v: g.id, l: g.label })) : [];
  const tr = n.length > 1 ? (state.dex.trips || []).filter((t) => wordsStart(n.split(" "), key(t).split(" "))).slice(0, 2).map((t) => ({ t: "trip", v: t, l: t })) : [];
  const c = tally([...tags, word]), exact = st.some((x) => x.v.toLowerCase() === n) || my.length || ra.length || tr.length;
  const rest = [...gr, ...tr].map((x) => ({ ...x, c: tally([...tags, x]) })).filter((x) => x.c);
  const top = [...st, ...my, ...ra].map((x) => ({ ...x, c: tally([...tags, x]) }));
  const known = birds.some((b) => b.k.split(" ").some((z) => z.startsWith(n)));
  const out = c && !exact && (known || !top.length) ? [{ ...word, c }, ...top, ...rest] : [...top, ...rest, ...(c ? [{ ...word, c }] : [])];
  const names = birdHits(birdIndex().filter((b) => { const x = bySlug(b.slug); return !tags.length || (x && tags.every((t) => has(x, t))); }), text, 4).map((b) => ({ t: "bird", v: b.slug, l: b.common_name, b }));
  return [...out, ...names];
}
const KIND = { state: "State", group: "Group", trip: "Trip", mine: "Your birds", rarity: "How common", word: "Name" };
function menu() {
  const o = offers(q.value); if (hi >= o.length) hi = -1;
  $("#sug").hidden = !o.length; q.setAttribute("aria-expanded", String(!!o.length));
  $("#sug").innerHTML = o.map((x, i) => x.t === "bird"
    ? `<button type="button" role="option" class="b${i === hi ? " on" : ""}" data-i="${i}"><img src="${esc(face(x.b))}" alt=""><span>${esc(x.l)}<i>${esc(x.b.scientific_name || "")}</i></span><small>${x.b.in_dex ? "Yours" : ""}</small></button>`
    : `<button type="button" role="option" class="${i === (hi < 0 ? 0 : hi) ? "on" : ""}" data-i="${i}"><span>${esc(x.l)}</span><small>${KIND[x.t]}, ${count(x.c, "bird")}</small></button>`).join("");
}
function shut() { $("#sug").hidden = true; hi = -1; q.setAttribute("aria-expanded", "false"); }
function chips() {
  $("#box").querySelectorAll(".tag").forEach((e) => e.remove());
  q.insertAdjacentHTML("beforebegin", tags.map((t, i) => `<button type="button" class="tag" data-i="${i}" aria-label="Remove ${esc(t.l)}">${esc(t.l)}</button>`).join(""));
  q.placeholder = !tags.length ? (isAU() ? "Type a bird, press Enter, then a state" : "Type a bird, press Enter") : isAU() && !tags.some((t) => t.t === "state") ? "Now a state, then Enter" : "Narrow it down";
}
function add(x) {
  shut(); q.value = "";
  if (x.t === "bird") return openDetail(x.v);
  if (x.t !== "word") tags = tags.filter((t) => t.t !== x.t);
  tags.push({ t: x.t, v: x.v, l: x.l }); lim = 48;
  toFind(); q.focus({ preventScroll: true });
}
function toFind() { chips(); if (location.hash !== "#/find") go("#/find"); else { drawFind(); scrollTo(0, 0); } }
let typing;
q.addEventListener("input", () => { hi = -1; menu(); clearTimeout(typing); typing = setTimeout(() => { if (q.value.trim() || location.hash === "#/find") toFind(); }, 180); });
q.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault(); clearTimeout(typing);
    const o = offers(q.value); if (o.length) return add(o[Math.max(0, hi)]);
    if (!q.value && order.length === 1 && location.hash === "#/find") openDetail(order[0]);
  } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    const n = $("#sug").childElementCount; if (!n || $("#sug").hidden) return;
    e.preventDefault(); hi = hi < 0 ? (e.key === "ArrowDown" ? Math.min(1, n - 1) : n - 1) : (hi + (e.key === "ArrowDown" ? 1 : n - 1)) % n; menu();
    $("#sug").children[hi].scrollIntoView({ block: "nearest" });
  } else if (e.key === "Backspace" && !q.value && tags.length) { tags.pop(); lim = 48; toFind(); }
  else if (e.key === "Escape" && !["#viewer", "#compare", "#panel", "#upload", "#plates"].some(isOpen)) { e.stopPropagation(); if (!$("#sug").hidden) shut(); else if (q.value) { q.value = ""; toFind(); } else q.blur(); }
});
$("#sug").onmousedown = (e) => e.preventDefault();
$("#sug").onclick = (e) => { const b = e.target.closest("button"); if (b) add(offers(q.value)[+b.dataset.i]); };
q.addEventListener("focus", () => { if (q.value.trim()) menu(); });
q.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== q) shut(); }, 120));
$("#box").onclick = (e) => { const t = e.target.closest(".tag"); if (t) { tags.splice(+t.dataset.i, 1); toFind(); } q.focus({ preventScroll: true }); };

/* ---------- lists ---------- */
const firstBits = (d) => {                                  // enough to check it without opening it
  const note = (d.id_note || "").split("Confusion:")[0].trim().replace(/^((?:[^.]|\.\d)+\.(?:\s(?:[^.]|\.\d)+\.)?).*/s, "$1");
  return note || (d.blurb || "").replace(/^((?:[^.]|\.\d)+\.).*/s, "$1");
};
const spread = (v, s) => (v == null ? "" : v > .75 ? "Across most of " + s : v > .4 ? "Over a good part of " + s : v > .05 ? "A few parts of " + s : "Hardly ever in " + s);
// Where a region has its own records (app/data/local_<REGION>.csv): how far the bird is spread, and when it's about.
const reach = (v, s) => (v == null ? "" : v > .75 ? "Most of " + s : v > .4 ? "Much of " + s : v > .12 ? "Parts of " + s : v > .02 ? "A few parts of " + s : "Very few places in " + s);
const about = (x) => { const w = x && reach(x.spread, NAMES[state.region]); return w ? w + (x.season ? ", " + x.season.replace(/^(All|Mostly)/, (m) => m.toLowerCase()) : "") : ""; };
const meta = (b) => (isAU() && RLABEL[b.rarity]) || about(b);
// The bird's name there, when it's a different one: Guillemot for Common Murre, but not Wigeon for Eurasian Wigeon.
const flat = (s) => norm(s || "").replace(/ /g, "");
const localName = (name, local) => (local && !flat(name).includes(flat(local)) ? `<span class="aka">${esc(local)} in ${NAMES[state.region]}</span>` : "");
const card = (b, st) => `<a class="card" href="#/bird/${b.slug}" data-slug="${b.slug}"><img src="${esc(face(b))}"${ours(b.slug) ? ' class="own"' : ""} width="480" height="672" loading="lazy" alt=""><div>${stat(b.slug)}${ours(b.slug)?.has_video ? ` <span class="hasfilm" title="Has film">${PLAYMARK}</span>` : ""}<h3>${esc(b.common_name)}</h3>${localName(b.common_name, b.local_name)}<i>${esc(b.scientific_name || "")}</i><p></p><small data-st="${st || ""}">${esc(meta(b))}</small></div></a>`;
function fill(el) {
  bird(el.dataset.slug).then((d) => {
    if (!d || !el.isConnected) return;
    el.querySelector("p").textContent = firstBits(d);
    const s = el.querySelector("small"), w = s.dataset.st && spread(d.coverage?.[s.dataset.st], s.dataset.st);
    if (w) s.textContent = w;
  });
}
const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { near.unobserve(e.target); fill(e.target); } }), { rootMargin: "500px" });
function drawCards(box, hit, st) {
  order = hit.map((b) => b.slug);
  box.querySelector(".cards").innerHTML = hit.slice(0, lim).map((b) => card(b, st)).join("");
  box.querySelectorAll(".card").forEach((c) => near.observe(c));
  const more = box.querySelector(".morebtn"); more.hidden = hit.length <= lim;
  more.onclick = () => { const from = lim; lim += 96; box.querySelector(".cards").insertAdjacentHTML("beforeend", hit.slice(from, lim).map((b) => card(b, st)).join("")); box.querySelectorAll(".card").forEach((c, i) => i >= from && near.observe(c)); more.hidden = hit.length <= lim; };
}
const shell = (h, sub, extra = "") => `<h1>${h}</h1><p class="sub" aria-live="polite">${sub}</p>${extra}<div class="cards"></div><button type="button" class="btn morebtn" hidden>Show more</button>`;
const totals = (hit) => { const got = hit.filter((b) => wild(mine.get(b.slug))).length, cap = hit.filter((b) => mine.get(b.slug)?.captive).length, sn = hit.filter((b) => mine.has(b.slug)).length - got - cap; return `${got} photographed, ${sn} seen${cap ? `, ${cap} in a collection` : ""}, ${hit.length - got - sn - cap} still to find`; };
let run = 0;
async function drawFind() {
  const me = ++run, live = q.value.trim() && offers(q.value).find((x) => x.t !== "bird"), all = [...tags, ...(live ? [live] : [])];
  const none = q.value.trim() && !live, hit = none ? [] : birds.filter((b) => all.every((t) => has(b, t)));
  const st = all.find((t) => t.t === "state"), gr = all.find((t) => t.t === "group"), trip = all.find((t) => t.t === "trip"), word = all.filter((t) => t.t === "word").map((t) => t.l).join(" "), n = hit.length;
  const what = word ? (n === 1 ? one(word) : /s$/.test(word) ? word : word + "s") : gr ? gr.l.toLowerCase() : n === 1 ? "bird" : "birds";
  $("#list").innerHTML = shell(esc(`${n} ${what}${st ? " in " + st.l : ""}${trip ? " on " + trip.l : ""}`), n ? totals(hit) : "Nothing matches. Press Backspace to take the last tag off.");
  drawCards($("#list"), hit, st?.v);
  if (st && n > 1 && n <= 90) {                             // the most at home in that state first
    await Promise.all(hit.map((b) => bird(b.slug)));
    if (me !== run || location.hash !== "#/find") return;
    hit.sort((a, b) => (info.get(b.slug)?.coverage?.[st.v] || 0) - (info.get(a.slug)?.coverage?.[st.v] || 0));
    drawCards($("#list"), hit, st.v);
  }
}
function drawAll() {
  $("#list").innerHTML = shell(`All ${birds.length} birds`, `${esc(state.dex.region)}, in field-guide order. ${totals(birds)}.`);
  drawCards($("#list"), birds);
}

/* ---------- your birds: whole photos, never cropped ---------- */
const PLAYMARK = '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
const mount = (m) => `<a class="mount" href="#/bird/${m.slug}" data-slug="${m.slug}"><span class="mat"><img src="${esc(thumbFor(m))}" loading="lazy" alt=""></span><b>${esc(m.common_name)}</b><small>${state.fresh.has(m.slug) ? '<em class="new">New</em> ' : ""}${m.seen_only ? `Seen ${day(m.seen_at || m.first_seen)}` : `${day(m.last_seen)}${m.capture_count > 1 ? `, ${m.capture_count} photos` : ""}`}${m.has_video ? ` <span title="Has film">${PLAYMARK}</span>` : ""}</small></a>`;
function drawMine() {
  const d = state.dex, got = d.collected.filter(wild).sort((a, b) => (b.last_seen || "").localeCompare(a.last_seen || "")), kept = d.collected.filter((m) => shot(m) && m.captive).sort((a, b) => (b.last_seen || "").localeCompare(a.last_seen || "")), seen = d.collected.filter((m) => !shot(m)).sort((a, b) => (b.seen_at || "").localeCompare(a.seen_at || ""));
  order = [...got, ...seen, ...kept].map((m) => m.slug);
  $("#list").innerHTML = `<h1>My birds</h1><p class="sub">${d.region === "Australia" ? "" : esc(d.region) + ": "}${got.length} photographed and ${seen.length} seen, out of ${d.dex_size}.${kept.length ? ` Plus ${kept.length} in a collection, not counted.` : ""}</p>
    ${got.length ? `<div class="mounts">${got.map(mount).join("")}</div>` : '<p class="sub">No photos here yet. Press Add photos, or drop them anywhere on the page.</p>'}
    ${seen.length ? `<h2 class="second">Seen, not photographed yet</h2><div class="mounts ref">${seen.map(mount).join("")}</div>` : ""}
    ${kept.length ? `<h2 class="second">Seen in a collection</h2><p class="sub">Captive birds, kept apart from your wild ones.</p><div class="mounts">${kept.map(mount).join("")}</div>` : ""}`;
  turn.cards = [...$("#list").querySelectorAll(".mount")].filter((e) => (mine.get(e.dataset.slug)?.rotation || []).length > 1);
  turn.cards.forEach((e) => { e._at = 0; e._due = performance.now() + 3000 + Math.random() * 6000; turn.io.observe(e); });
}
// A bird with several photos shows them in turn, only on screen and never under the mouse.
const turn = { cards: [], io: new IntersectionObserver((es) => es.forEach((e) => { e.target._on = e.isIntersecting; })) };
setInterval(() => {
  if (document.hidden || REDUCED.matches) return;
  for (const e of turn.cards) {
    if (!e.isConnected || !e._on || e._busy || performance.now() < e._due || e.matches(":hover")) continue;
    const L = mine.get(e.dataset.slug)?.rotation || []; e._busy = true; e._at = (e._at + 1) % L.length;
    const im = new Image(); im.alt = "";
    im.onload = () => { const old = e.querySelector("img"); im.className = "in"; e.querySelector(".mat").append(im); setTimeout(() => { old.remove(); im.className = ""; e._busy = false; }, 900); };
    im.onerror = () => { e._busy = false; };
    im.src = "media/" + L[e._at][0]; e._due = performance.now() + 6000 + Math.random() * 3000;
  }
}, 1000);

/* ---------- trips ---------- */
async function showTrips() {
  const box = $("#list"); box.innerHTML = "<h1>Trips</h1><p class=\"sub\">Loading…</p>";
  let d; try { const r = await fetch("/api/trips"); d = await r.json(); if (!r.ok) throw new Error(d.error); } catch (_) { box.innerHTML = "<h1>Trips</h1><p class=\"sub\">Couldn’t reach the Pi. Try again in a moment.</p>"; return; }
  if (location.hash !== "#/trips") return;
  box.innerHTML = `<h1>Trips</h1><p class="sub">${PUBLIC ? "Each trip, and the birds on it." : "Name a trip on any photo, or as you add it, and it turns up here."}</p><div class="trips">${d.trips.map((t) =>
    `<article>${t.thumb ? `<img src="${esc(t.thumb)}" loading="lazy" alt="">` : ""}<div><h2>${esc(t.name)}</h2><p class="sub">${t.start === t.end ? day(t.start) : `${day(t.start)} to ${day(t.end)}`}. ${count(t.photos, "photo")}, ${count(t.species.length, "bird")}${t.new_count ? `, ${t.new_count} new` : ""}.</p>
     <p class="names">${t.species.map((x) => `<a href="#/bird/${x.slug}">${esc(x.common_name)}</a>`).join("")}</p><div class="row"><button type="button" class="btn" data-see="${esc(t.name)}">See these birds</button>${PUBLIC ? "" : `<button type="button" class="link" data-name="${esc(t.name)}">Rename</button>`}</div></div></article>`).join("") || '<p class="sub">No trips yet.</p>'}</div>`;
  box.querySelectorAll("[data-see]").forEach((b) => { b.onclick = () => { tags = [{ t: "trip", v: b.dataset.see, l: b.dataset.see }]; toFind(); }; });
  box.querySelectorAll("[data-name]").forEach((b) => { b.onclick = async () => {
    const from = b.dataset.name, to = (prompt("Rename this trip to:", from) || "").trim(); if (!to || to === from) return;
    const there = (state.dex.trips || []).some((t) => t.toLowerCase() === to.toLowerCase() && t !== from);
    if (there && !confirm(`“${to}” already exists. Merge the two trips?`)) return;
    try { await post("/api/trip/rename", { from, to }); await loadDex(); toast(there ? `Merged into “${to}”` : `Renamed to “${to}”`); } catch (_) { toast("Could not rename that trip"); }
  }; });
}

/* ---------- every drawing, so you needn't wait a year ---------- */
function drawWeeks() {
  const now = roster()[Math.floor((localDay() + 3) / 7) % roster().length].slug;
  $("#list").innerHTML = `<h1>Bird of the week</h1><p class="sub">A new one every Monday, then round again. Pick one to see its opening.</p><div class="weeks">${WEEKS.filter((w) => w.in === state.region).map((w) =>
    `<button type="button" data-w="${w.slug}" class="${/forest/.test(w.art) ? "tall" : ""}${w.walk ? " foot" : ""}" style="background:${LAND[w.art].sky}"><img src="a/${w.art}-far.avif" loading="lazy" alt=""><span class="bird" style="--flap:url(a/${w.slug}.avif)"></span><b>${esc(birds.find((b) => b.slug === w.slug)?.common_name || w.slug)}</b>${w.slug === now ? "<small>This week</small>" : ""}</button>`).join("")}</div>`;
  $("#list").querySelectorAll("[data-w]").forEach((b) => { b.onclick = () => { if (b.dataset.w === now) sessionStorage.removeItem("tdx-peek"); else sessionStorage.setItem("tdx-peek", b.dataset.w); go("#/"); }; });
}

/* ---------- one bird ---------- */
const callBar = (d) => { const c = d.call; if (!c) return ""; const s = Number(c.seconds) || 0;
  return `<div class="call"><button type="button" class="callplay" data-src="${esc(c.url)}" aria-label="Play its call">${PLAY_BTN}</button><span><b>Hear it${s ? `, ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : ""}</b><small>${c.page_url ? `<a href="${esc(c.page_url)}" target="_blank" rel="noopener">XC${esc(c.xc_id)}</a>` : `XC${esc(c.xc_id)}`}, ${esc(c.recordist)}${c.licence ? `, <a href="${esc(c.licence)}" target="_blank" rel="noopener">${esc(c.licence_label)}</a>` : ""}</small></span></div>`; };
const credit = (c) => (c ? `Photo: ${c.page ? `<a href="${esc(c.page)}" target="_blank" rel="noopener">${esc(c.author || "Wikimedia Commons")}</a>` : esc(c.author || "Wikimedia Commons")}${c.license ? `, ${c.license_url ? `<a href="${esc(c.license_url)}" target="_blank" rel="noopener">${esc(c.license)}</a>` : esc(c.license)}` : ""}` : "");
const NAMES = { AU: "Australia", "GB-ENG": "England", JP: "Japan" };
function mapOf(d, code) {
  const g = GEO[code]; if (!g) return "";
  const [, , W, H] = g.box.split(" ").map(Number), X = (lon) => (lon - g.lon) * g.kx, Y = (lat) => (g.lat - lat) * g.ky;
  const inside = (p) => p.lat != null && p.lon != null && X(p.lon) > 0 && X(p.lon) < W - 8 && Y(p.lat) > 0 && Y(p.lat) < H - 8;
  const home = code === state.region, spots = home && code === "AU" ? d.hotspots || [] : [], sq = home && g.dx ? (d.local?.squares || "").split(" ").filter(Boolean) : [], shots = (d.captures || []).filter(inside), pins = (d.pins || []).filter(inside), can = !PUBLIC && !d.locked && home;
  if (!spots.length && !sq.length && !shots.length && !pins.length && !can) return "";
  // Squares come as "x.y", with a star where the bird is a regular.
  const at = (list) => list.map((s) => { const [x, y] = s.split(".").map(parseFloat); return `M${((x + .5) * g.dx * g.kx).toFixed(1)} ${((y + .5) * g.dy * g.ky).toFixed(1)}h0`; }).join("");
  const often = sq.filter((s) => s.endsWith("*")), odd = sq.filter((s) => !s.endsWith("*"));
  const dots = (path, width, o) => (path ? `<path clip-path="url(#clip-${code})" d="${path}" stroke="var(--ink)" stroke-width="${width}" stroke-linecap="round" opacity="${o}"/>` : "");
  const cov = spots.length && Object.entries(d.coverage || {}).filter(([, v]) => v > .05).sort((a, b) => b[1] - a[1]).map(([s]) => s);
  return `<div class="map"><h3>${spots.length || often.length ? "Where it lives" : odd.length ? "Where it’s turned up" : `In ${NAMES[code]}`}</h3><svg viewBox="${g.box}" class="${can ? "can" : ""}" data-code="${code}" role="img" aria-label="Map of ${NAMES[code]}${spots.length || sq.length ? " with dots where this bird is recorded" : ""}">
    <defs><clipPath id="clip-${code}"><path d="${g.d}"/></clipPath></defs>${g.rest ? `<path d="${g.rest}" fill="#f7f8f4" fill-opacity=".4" stroke="var(--ink)" stroke-opacity=".16" stroke-width=".9" stroke-linejoin="round"/>` : ""}<path d="${g.d}" fill="#f7f8f4" stroke="var(--ink)" stroke-opacity=".38" stroke-width="1.1" stroke-linejoin="round"/>
    ${spots.length ? `<path clip-path="url(#clip-${code})" d="${spots.map(([a, o]) => `M${X(o).toFixed(1)} ${Y(a).toFixed(1)}h0`).join("")}" stroke="var(--ink)" stroke-width="4.6" stroke-linecap="round" opacity=".7"/>` : ""}
    ${dots(at(odd), 2.2, .5)}${dots(at(often), 4.6, .7)}
    ${shots.map((c) => `<circle class="ph" cx="${X(c.lon).toFixed(1)}" cy="${Y(c.lat).toFixed(1)}" r="6.5"><title>${esc([day(c.taken_at), c.location].filter(Boolean).join(", "))}</title></circle>`).join("")}
    ${pins.map((p) => `<circle class="pin" data-pin="${p.id}" cx="${X(p.lon).toFixed(1)}" cy="${Y(p.lat).toFixed(1)}" r="6.5"><title>Your pin. Click to take it off.</title></circle>`).join("")}</svg>
    <p class="keys">${spots.length ? '<small class="key">Recorded here</small>' : ""}${often.length ? '<small class="key">Regular here</small>' : ""}${odd.length ? '<small class="key o">Now and then</small>' : ""}${shots.length ? '<small class="key y">Your photo</small>' : ""}<small class="key z"${pins.length ? "" : " hidden"}>Your pin</small></p>
    ${sq.length ? `<small>${esc(reach(d.local.spread, NAMES[code]))}. Records since 2015, from <a href="https://www.gbif.org" target="_blank" rel="noopener">GBIF</a>.${d.local.private ? " Few public records for this one, so it may be in more places." : ""}</small>` : ""}${cov?.length ? `<small>Found in ${cov.join(", ")}.</small>` : ""}${can ? `<small class="hint">Click the map to pin where you saw it.</small>` : ""}</div>`;
}
// Its year: how often it's reported each month, against its best month.
const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const yearOf = (d) => { const L = d.local; if (!L?.season) return ""; const now = new Date().getMonth();
  return `<div class="year"><h3>When it’s there</h3><p>${esc(L.season)}</p>${!L.months ? "" : `<ol>${L.months.map((v, i) => `<li${i === now ? ' class="now" aria-current="date"' : ""} title="${LONG[i]}"><span style="height:${Math.max(Math.round(v * .7), 2)}px"></span><small aria-hidden="true">${LONG[i][0]}</small></li>`).join("")}</ol>`}</div>`; };
const STAR = (on) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="${on ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/></svg>`;
const frame = (c, i) => `<figure class="shot">${c.thumb || c.display ? `<button type="button" class="open" data-i="${i}" aria-label="See it full screen">${whole(c, "", "Your photo").replace("<img", '<img loading="lazy"')}${c.kind === "video" ? `<span class="film">${PLAYMARK}${c.duration ? fmtDuration(c.duration) : "Film"}</span>` : ""}</button>` : '<div class="wait">The Pi hasn’t made a web copy of this one.</div>'}
  <figcaption><b>${day(c.taken_at) || "No date"}${c.location ? `, ${esc(c.location)}` : ""}</b>${c.note ? ` <em>${esc(c.note)}</em>` : ""}${c.exposure || c.camera ? `<small>${esc([c.exposure, c.camera].filter(Boolean).join(", "))}</small>` : ""}
  <div class="tools"><span class="tripbox"><input class="captrip" data-cap="${c.id}" maxlength="80" autocomplete="off" value="${esc(c.trip || "")}" placeholder="Add a trip" aria-label="Trip this photo belongs to"></span><button type="button" class="tool star${c.starred ? " on" : ""}" data-star="${c.id}" title="Lead with this photo" aria-label="Lead with this photo" aria-pressed="${!!c.starred}">${STAR(c.starred)}</button>${c.lat != null && c.lon != null ? `<a class="tool t" href="https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lon}#map=15/${c.lat}/${c.lon}" target="_blank" rel="noopener">Map</a>` : ""}<button type="button" class="tool t" data-drop="${c.id}">Remove</button></div></figcaption></figure>`;
async function drawBird(slug) {
  const el = $("#bird"), b0 = birds.find((b) => b.slug === slug);
  if (el.dataset.slug !== slug) { el.dataset.slug = slug; el.innerHTML = b0 ? `<div class="duo"><div class="mine"><img src="${esc(face(b0))}"${ours(slug) ? "" : ' width="480" height="672"'} alt=""></div><div class="facts">${stat(slug)}<h1>${esc(b0.common_name)}</h1><i>${esc(b0.scientific_name || "")}</i></div></div>` : ""; }
  const d = await bird(slug);
  if (location.hash !== "#/bird/" + slug) return;
  if (!d) { el.innerHTML = `<h1>${b0 ? esc(b0.common_name) : "That bird isn’t in the list"}</h1><p class="sub">${b0 ? "Couldn’t reach the Pi. Try again in a moment." : ""}</p>`; return; }
  d.slug = slug;
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const caps = d.captures || [], big = d.card_ref && d.ref_photo ? null : lead(d), [note, conf] = (d.id_note || "").split("Confusion:"), at = order.indexOf(slug), prev = order[at - 1], next = at >= 0 ? order[at + 1] : undefined;
  const name = (s) => esc(birds.find((b) => b.slug === s)?.common_name || "");
  const hero = big ? `<button type="button" class="open" data-i="${caps.indexOf(big)}" aria-label="See it full screen">${big.kind === "video" && big.video ? `<video src="${esc(big.video)}" poster="${esc(big.display || "")}"${big.width ? ` width="${big.width}" height="${big.height}"` : ""} muted autoplay loop playsinline></video>` : `<img src="${esc(big.display || heroSrc(big))}"${big.width ? ` width="${big.width}" height="${big.height}"` : ""} alt="Your photo of ${esc(d.common_name)}">`}</button><small>Your ${big.kind === "video" ? "film" : "photo"}${big.taken_at ? `, ${day(big.taken_at)}` : ""}${big.location ? `, ${esc(big.location)}` : ""}</small>`
    : `${d.ref_photo ? `<img src="${esc(d.ref_photo)}" width="480" height="672" alt="${esc(d.common_name)}">` : ""}<small>Reference photo. ${credit(d.ref_credit)}</small>`;
  const codes = [state.region, ...Object.keys(GEO).filter((c) => c !== state.region)];   // another country's map only shows for your own photos there
  const maps = codes.map((c) => mapOf(d, c)).filter(Boolean);
  const plates = platesRow(d) || (big && d.ref_photo ? `<div class="sexes"><figure><img src="${esc(d.ref_photo)}" loading="lazy" alt=""><figcaption>Reference photo</figcaption></figure><div class="sexes__credit">${credit(d.ref_credit)}</div></div>` : "");
  el.innerHTML = `<div class="crumbs"><a class="link" id="back" href="${listHash}">${{ "#/find": "Back to your search", "#/mine": "My birds", "#/trips": "Trips" }[listHash] || "All birds"}</a><span>${prev ? `<a class="link" href="#/bird/${prev}" title="Left arrow">‹ ${name(prev)}</a>` : ""}${next ? `<a class="link" href="#/bird/${next}" title="Right arrow">${name(next)} ›</a>` : ""}</span></div>
  <div class="duo"><div class="mine">${hero}</div><div class="facts">${stat(slug, d)}<h1>${esc(d.common_name)}</h1>${localName(d.common_name, d.local?.local_name)}<i>${esc(d.scientific_name)}</i><p class="blurb">${esc(d.blurb || "")}${d.blurb_source ? ` <a class="src" href="${esc(d.blurb_source)}" target="_blank" rel="noopener">Wikipedia</a>` : ""}</p>${callBar(d)}
    ${d.locked && !PUBLIC ? `<div class="row"><button type="button" class="btn" data-seen="1">I’ve seen this one</button><small>No photo needed.</small></div>` : d.seen_only ? `<div class="row seenrow"><label>Seen on <input type="date" id="seenday" value="${esc((d.seen_at || "").slice(0, 10))}" max="${todayISO()}"></label><button type="button" class="link" data-seen="0">Take it off my list</button></div>` : ""}
    ${yearOf(d)}${maps.length ? `<div class="maps">${maps.join("")}</div>` : ""}</div></div>
  ${note?.trim() || plates ? `<section class="tell">${note?.trim() ? `<div><h2>How to tell it</h2><p>${esc(note.trim())}</p></div>` : ""}${plates}</section>` : ""}
  ${d.confusions?.length ? `<section class="cmp"><h2>Easy to confuse with</h2>${conf ? `<p class="lede">${esc(cap(conf.trim()))}</p>` : ""}<div class="twins"><figure><img src="${esc(d.ref_photo || caps[0]?.thumb || "")}" width="480" height="672" loading="lazy" alt="" onerror="this.removeAttribute('src')"><figcaption><b>${esc(d.common_name)}</b><small>This one</small></figcaption></figure>${d.confusions.map((c) => `<figure><a href="#/bird/${c.slug}"><img src="${esc(c.ref_photo || "")}" width="480" height="672" loading="lazy" alt="" onerror="this.removeAttribute('src')"></a><figcaption><b><a href="#/bird/${c.slug}">${esc(c.common_name)}</a></b><button type="button" class="link" data-cmp="${c.slug}">Compare side by side</button></figcaption></figure>`).join("")}</div></section>` : conf ? `<section class="cmp"><h2>Easy to confuse with</h2><p class="lede">${esc(cap(conf.trim()))}</p></section>` : ""}
  ${caps.length ? `<section class="yours"><h2>${caps.length === 1 ? "Your photo" : `Your ${caps.length} photos`}</h2><p class="sub">${d.first_seen ? `First on ${day(d.first_seen)}` : ""}${d.last_seen && d.last_seen.slice(0, 10) !== (d.first_seen || "").slice(0, 10) ? `, most recently ${day(d.last_seen)}` : ""}</p><div class="shots">${caps.map(frame).join("")}</div></section>` : ""}
  <section class="small"><p>${[d.family_common || d.family, d.family_common && d.family, d.order_name, isAU() && RLABEL[d.rarity]].filter(Boolean).map(esc).join(", ")}${d.verified === false ? ", name not checked" : ""}</p>${caps.length ? `<details><summary>Change this bird</summary>${d.ref_photo ? `<p>Picture it leads with: <button type="button" class="pickb" data-ref="0" aria-pressed="${!d.card_ref}">Yours</button> <button type="button" class="pickb" data-ref="1" aria-pressed="${!!d.card_ref}">Reference photo</button></p>` : ""}<p><button type="button" class="link" id="dropbird">Take this bird off my list</button> <small>For one that turned out to be something else. Its photos move to the _removed folder, nothing is deleted.</small></p></details>` : ""}</section>`;
  bindBird(el, d, caps);
  [prev, next].forEach((s) => s && bird(s));
}
const redo = async (slug) => { info.delete(slug); await loadDex(); };
function bindBird(el, d, caps) {
  const on = (sel, fn) => el.querySelectorAll(sel).forEach((b) => { b.onclick = (e) => fn(b, e); });
  bindCallPlayer(el);
  $("#back").onclick = () => { route.keep = true; };
  on(".open", (b) => openViewer(caps, caps.filter((c) => c.display || c.video).indexOf(caps[+b.dataset.i]), d.slug));
  on("[data-cmp]", (b) => openCompare(d, b.dataset.cmp));
  on("[data-star]", async (b) => { try { const j = await post(`/api/capture/${b.dataset.star}/star`); await redo(d.slug); toast(j.starred ? "This photo leads now" : "Back to showing them in turn"); } catch (_) { toast("Could not star that one"); } });
  on("[data-drop]", async (b) => {
    if (!confirm("Remove this photo? It moves to the _removed folder, it isn’t deleted.")) return;
    b.disabled = true;
    try { const j = await post(`/api/capture/${b.dataset.drop}/remove`); if (j.species_removed) go(listHash); await redo(d.slug); toast(j.species_removed ? `Removed. ${d.common_name} is off your list.` : "Photo removed"); } catch (_) { toast("Could not remove it"); b.disabled = false; }
  });
  on("[data-seen]", async (b) => {
    const yes = b.dataset.seen === "1"; b.disabled = true;
    try { await post(`/api/species/${encodeURIComponent(d.slug)}/${yes ? "seen" : "unseen"}`, yes ? { date: todayISO() } : {}); await redo(d.slug); toast(yes ? `${d.common_name} is on your list` : `${d.common_name} is off your list`); } catch (_) { toast("Could not save that"); b.disabled = false; }
  });
  const sd = $("#seenday"); if (sd) sd.onchange = async () => { if (!sd.value) return; try { const j = await post(`/api/species/${encodeURIComponent(d.slug)}/seen`, { date: sd.value }); await redo(d.slug); toast(`Seen on ${day(j.seen_at || sd.value)}`); } catch (_) { toast("Could not save that day"); } };
  on("[data-ref]", async (b) => { const want = b.dataset.ref === "1"; if (want === !!d.card_ref) return; try { await post(`/api/species/${encodeURIComponent(d.slug)}/card-ref`, { on: want }); await redo(d.slug); toast(want ? "Leads with the reference photo now" : "Leads with your photo again"); } catch (_) { toast("Could not change it"); } });
  const db = $("#dropbird"); if (db) db.onclick = async () => {
    if (!confirm(`Take ${d.common_name} off your list? Its ${count(caps.length, "photo")} move to the _removed folder. Nothing is deleted.`)) return;
    try { const j = await post(`/api/species/${encodeURIComponent(d.slug)}/remove`); go(listHash); await redo(d.slug); toast(`${j.common_name} is off your list`); } catch (_) { toast("Could not remove that bird"); }
  };
  el.querySelectorAll(".captrip").forEach((inp) => {
    let was = inp.value.trim(); attachTripSuggest(inp);
    const save = async () => {
      const now = inp.value.trim(); if (now === was) return;
      try { const j = await post(`/api/capture/${inp.dataset.cap}/trip`, { trip: now }); was = now; const c = caps.find((x) => String(x.id) === inp.dataset.cap); if (c) c.trip = j.trip; applyTrips(d.slug, caps); toast(now ? `Filed under “${now}”` : "Trip cleared"); } catch (_) { inp.value = was; toast("Could not save that trip"); }
    };
    inp.addEventListener("change", save); inp.addEventListener("keydown", (e) => { if (e.key === "Enter") inp.blur(); });
  });
  el.querySelectorAll("svg.can").forEach((svg) => bindPins(svg, d));
}
function applyTrips(slug, caps) {                           // no need to fetch 280 KB to learn one word
  const m = mine.get(slug); if (m) m.trips = [...new Set(caps.map((c) => c.trip).filter(Boolean))];
  state.dex.trips = [...new Set(state.dex.collected.flatMap((x) => x.trips || []))].sort();
}
function bindPins(svg, d) {
  const g = GEO[svg.dataset.code], label = () => { svg.parentElement.querySelector(".key.z").hidden = !svg.querySelector(".pin"); };
  const off = (c) => c.addEventListener("click", async (e) => {
    e.stopPropagation(); const id = c.dataset.pin; if (!id) return; c.remove(); label(); d.pins = (d.pins || []).filter((p) => String(p.id) !== id);
    try { await post(`/api/pin/${id}/remove`); toast("Pin taken off"); } catch (_) { toast("Could not take that pin off"); redo(d.slug); }
  });
  svg.querySelectorAll(".pin").forEach(off);
  svg.addEventListener("click", async (e) => {
    const m = svg.getScreenCTM(); if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()), c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    c.setAttribute("class", "pin"); c.setAttribute("cx", p.x.toFixed(1)); c.setAttribute("cy", p.y.toFixed(1)); c.setAttribute("r", "6.5"); svg.append(c); label();
    try { const j = await post(`/api/species/${encodeURIComponent(d.slug)}/pin`, { lat: g.lat - p.y / g.ky, lon: g.lon + p.x / g.kx }); c.dataset.pin = j.pin.id; d.pins = [...(d.pins || []), j.pin]; off(c); toast("Pinned. Click the pin to take it off."); } catch (_) { c.remove(); label(); toast("Could not save that pin"); }
  });
}
// Phone: swipe sideways for the next bird along.
{ let x0 = null, y0 = 0;
  $("#bird").addEventListener("touchstart", (e) => { x0 = e.touches.length === 1 && !e.target.closest("input, svg.can") ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
  $("#bird").addEventListener("touchend", (e) => { if (x0 == null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null; if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2) along(dx < 0 ? 1 : -1); }, { passive: true }); }
function along(n) { const i = order.indexOf($("#bird").dataset.slug), s = i >= 0 && order[i + n]; if (s) go("#/bird/" + s); }

/* ---------- menu ---------- */
function paintMenu() {
  const d = state.dex, R = d.regions || [];
  $("#menu").innerHTML = `${R.length > 1 ? `<div class="regions" role="group" aria-label="Country">${R.map((r) => `<button type="button" data-region="${esc(r.code)}" aria-pressed="${r.code === state.region}">${esc(r.name)}</button>`).join("")}</div>` : ""}
    <a href="#/all">All birds</a><a href="#/mine">My birds</a><a href="#/trips">Trips</a><a href="#/weeks">Bird of the week</a>
    ${PUBLIC ? "" : `<button type="button" data-do="add">Add photos</button><button type="button" id="scan" data-do="scan">Scan now</button>
    ${d.plates_pending ? `<button type="button" data-do="plates">Review ${count(d.plates_pending, "photo")}</button>` : ""}<button type="button" data-do="help">How to add birds</button>`}
    ${window.top !== window.self ? `<a href="${esc(location.pathname)}" target="_top">Open full screen</a>` : ""}`;
  $("#menub").textContent = R.length > 1 && !isAU() && innerWidth > 760 ? NAMES[state.region] || "Menu" : "Menu";
  chips();
}
const menuOpen = (yes) => { $("#menu").hidden = !yes; $("#menub").setAttribute("aria-expanded", String(yes)); };
$("#menub").onclick = (e) => { e.stopPropagation(); menuOpen($("#menu").hidden); };
$("#menu").onclick = (e) => {
  const b = e.target.closest("button, a"); if (!b) return;
  if (b.dataset.region) { if (b.dataset.region !== state.region) { state.region = b.dataset.region; localStorage.setItem("tdx-region", state.region); sessionStorage.removeItem("tdx-peek"); tags = []; q.value = ""; if (location.hash === "#/find") go("#/all"); loadDex().catch(offline); } return menuOpen(false); }
  const what = b.dataset.do;
  if (what === "scan") return runScan();
  menuOpen(false);
  if (what === "add") $("#filepick").click();
  if (what === "plates") openPlateReview();
  if (what === "help") openPanel(`<h2>Adding birds</h2><ol><li><b>Add photos</b>, or drag them onto the page, and pick the bird for each one. The name finds itself as you type.</li><li><b>From Immich:</b> tag a photo with the bird’s name, like <code>Rainbow Lorikeet</code>. It comes in on the next scan.</li><li><b>The bird folder:</b> drop a photo named after the bird into <code>Y:\\inbox\\birds</code> (Mac: <code>/Volumes/storage/inbox/birds</code>). Optional: <code>@ Lane Cove</code> for a place, <code>(male)</code> for a note.</li></ol><p class="dim">Scans run every 15 minutes, or press Scan now. New birds also land in your Immich library.</p>`);
};
document.addEventListener("click", (e) => { if (!e.target.closest("#menu, #menub")) menuOpen(false); });
$("#addbtn").onclick = () => $("#filepick").click();
$("#filepick").onchange = (e) => { const f = [...e.target.files]; e.target.value = ""; if (f.length) openUpload(f); };
if (!PUBLIC) bindDropzone();
$("#panel").addEventListener("click", (e) => { if (e.target.id === "panel" || e.target.classList.contains("close")) closePanel(); });
const closeCompare = () => { $("#compare").classList.add("hidden"); $("#compare").innerHTML = ""; if (audio && !audio.paused) audio.pause(); };
$("#compare").addEventListener("click", (e) => { if (e.target.id === "compare" || e.target.classList.contains("close")) closeCompare(); });

/* ---------- keys ---------- */
const isOpen = (id) => !$(id).classList.contains("hidden");
addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "Escape") { if (isOpen("#viewer")) closeViewer(); else if (isOpen("#plates")) closePlateReview(); else if (isOpen("#compare")) closeCompare(); else if (isOpen("#panel")) closePanel(); else if (isOpen("#upload")) $("#upload .close")?.click(); else menuOpen(false); return; }
  const side = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
  if (isOpen("#viewer")) { if (side) step(side); return; }
  if (e.target.closest?.("input, textarea, select") || ["#plates", "#compare", "#panel", "#upload"].some(isOpen)) return;
  if (side && !$("#bird").hidden) { e.preventDefault(); along(side); }
  else if (e.key === "/") { e.preventDefault(); q.focus({ preventScroll: true }); }
  else if (/^[a-z]$/i.test(e.key)) q.focus({ preventScroll: true });   // just start typing
});

/* ---------- the poem ---------- */
function poem() {
  const P = window.POEMS || [], p = P[Math.floor(localDay() / 2) % P.length]; if (!p) return;
  const f = p.start || 0, part = p.excerpt ? p.stanzas.slice(f, f + p.excerpt) : p.stanzas, cut = part.length < p.stanzas.length;
  const v = (S) => S.map((s) => `<p>${s.map((l) => `<span style="--l:${(l.length - l.trimStart().length) / 2}">${esc(l.trim())}</span>`).join("")}</p>`).join("");
  $("#poem").innerHTML = `${p.title ? `<h2>${esc(p.title)}</h2>` : ""}${p.subtitle ? `<p class="by">${esc(p.subtitle)}</p>` : ""}<div>${v(part)}</div>${cut ? '<button type="button" class="link">Read the whole poem</button>' : ""}<p class="by">${esc(p.author)}, ${esc(p.work)}, ${p.year}</p>`;
  const b = $("#poem button"); if (b) b.onclick = () => { $("#poem div").innerHTML = v(p.stanzas); b.remove(); };
}

/* ---------- pages ---------- */
const places = new Map(); let here = null;
const go = (h) => { route.fresh = true; if (location.hash === h) route(); else location.hash = h; };
document.addEventListener("click", (e) => { if (e.target.closest('a[href^="#/"]')) route.fresh = true; }, true);
addEventListener("scroll", () => { if (here != null) places.set(here, scrollY); }, { passive: true });
history.scrollRestoration = "manual";
async function route() {
  const h = location.hash || "#/", [, r, s] = h.split("/"), back = !route.fresh || route.keep; route.fresh = route.keep = false;
  here = null; if (audio && !audio.paused) audio.pause(); menuOpen(false);
  if (isOpen("#viewer")) closeViewer(); if (isOpen("#compare")) closeCompare(); if (r === "bird") q.blur();
  $("#home").hidden = !!r; $("#list").hidden = !r || r === "bird"; $("#bird").hidden = r !== "bird";
  if (["all", "mine", "find", "trips"].includes(r)) { if (h !== listHash || !back) lim = 48; listHash = h; }
  if (r !== "find" && r !== "bird") { tags = []; q.value = ""; chips(); }
  if (r === "find") chips();
  document.querySelectorAll("nav a").forEach((a) => (a.getAttribute("href") === h ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  if (!back) scrollTo(0, 0);
  const was = places.get(h) || 0;
  const done = render(); if (back) { scrollTo(0, was); await done; if ((location.hash || "#/") === h) scrollTo(0, was); }
  here = h; onScroll();
}
function render() {
  const [, r, s] = (location.hash || "#/").split("/");
  if (!state.dex) return;
  if (!r) return renderHome();
  scene();
  if (r === "bird") return drawBird(decodeURIComponent(s || ""));
  if (r === "mine") return drawMine();
  if (r === "trips") return showTrips();
  if (r === "weeks") return drawWeeks();
  if (r === "find") return drawFind();
  return drawAll();
}
addEventListener("hashchange", route);
const offline = (e) => { console.error(e); toast("Couldn’t reach the Pi. Check the connection, then reload.", 9000); };
poem(); chips();
loadDex().then(() => { loadDex.ready = true; return route(); }).then(() => { window.ready = 1; howLong(); }).catch(offline);
// Tell the Pi how long this took (its log only): the slow part is the way here, which the Pi can't see for itself.
function howLong() {
  const n = performance.getEntriesByType("navigation")[0];
  if (PUBLIC || !n) return;
  const q = { ready: performance.now(), connect: n.connectEnd - n.connectStart, answer: n.responseStart - n.requestStart, redirect: n.redirectEnd - n.redirectStart };
  fetch("/api/speed?" + Object.entries(q).map(([k, v]) => `${k}=${Math.round(v)}`).join("&")).catch(() => {});
}
