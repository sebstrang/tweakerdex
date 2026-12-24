"use strict";
// Carried over from the original Tweakerdex app.js, word for word where possible:
// photo viewer, uploads, quizzes, trips, call player, compare, plate review.
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const LOCK_SVG = '<svg viewBox="0 0 24 24" width="42" height="42" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

const RLABEL = { Common: "Common", Uncommon: "Uncommon", Rare: "Scarce", Legendary: "Rare" };

const byOrder = (...names) => (sp) => names.includes(sp.order_name);
const byFamily = (...names) => (sp) => names.includes(sp.family);
const GROUPS = [
  ["albatrosses", "Albatrosses & petrels", byOrder("Procellariiformes"), "albatross petrel shearwater prion seabird muttonbird"],
  ["babblers", "Babblers, whipbirds & quail-thrushes", byFamily("Pomatostomidae", "Psophodidae", "Cinclosomatidae", "Orthonychidae"), "babbler whipbird wedgebill logrunner chowchilla"],
  ["bowerbirds", "Bowerbirds & catbirds", byFamily("Ptilonorhynchidae"), "bowerbird catbird"],
  ["cockatoos", "Cockatoos & corellas", byFamily("Cacatuidae"), "cockatoo corella galah cockatiel"],
  ["cormorants", "Cormorants, gannets & boobies", byOrder("Suliformes"), "cormorant shag darter gannet booby frigatebird"],
  ["crows", "Crows, ravens & choughs", byFamily("Corvidae", "Corcoracidae"), "crow raven chough apostlebird"],
  ["cuckoos", "Cuckoos & koels", byOrder("Cuculiformes"), "cuckoo koel coucal"],
  ["cuckooshrikes", "Cuckooshrikes & trillers", byFamily("Campephagidae"), "cuckooshrike triller cicadabird"],
  ["waterfowl", "Ducks, geese & swans", byOrder("Anseriformes"), "duck goose swan teal waterfowl shoveler"],
  ["ratites", "Emu & cassowary", byOrder("Casuariiformes", "Struthioniformes"), "emu cassowary ostrich"],
  ["wrens", "Fairywrens & grasswrens", byFamily("Maluridae"), "wren fairywren emuwren grasswren"],
  ["finches", "Finches & sparrows", byFamily("Estrildidae", "Fringillidae", "Passeridae", "Ploceidae"), "finch firetail mannikin munia sparrow goldfinch greenfinch"],
  ["nightbirds", "Frogmouths & nightjars", byOrder("Caprimulgiformes", "Podargiformes"), "frogmouth nightjar owlet"],
  ["grebes", "Grebes", byOrder("Podicipediformes"), "grebe dabchick"],
  ["gulls", "Gulls, terns & skuas", byFamily("Laridae", "Stercorariidae"), "gull seagull tern noddy skua jaeger"],
  ["raptors", "Hawks, eagles & falcons", byOrder("Accipitriformes", "Falconiformes"), "raptor prey hawk eagle falcon kite harrier goshawk sparrowhawk osprey kestrel hobby baza"],
  ["herons", "Herons, ibises & pelicans", byOrder("Pelecaniformes", "Ciconiiformes"), "heron egret bittern ibis spoonbill pelican stork jabiru"],
  ["honeyeaters", "Honeyeaters", byFamily("Meliphagidae"), "honeyeater wattlebird friarbird miner spinebill myzomela chat"],
  ["kingfishers", "Kingfishers & bee-eaters", byOrder("Coraciiformes"), "kingfisher kookaburra dollarbird"],
  ["larks", "Larks, pipits & wagtails", byFamily("Alaudidae", "Motacillidae"), "lark skylark bushlark pipit wagtail"],
  ["lyrebirds", "Lyrebirds & scrub-birds", byFamily("Menuridae", "Atrichornithidae"), "lyrebird scrubbird"],
  ["magpies", "Magpies, currawongs & woodswallows", byFamily("Artamidae"), "magpie butcherbird currawong woodswallow"],
  ["monarchs", "Monarchs & fantails", byFamily("Monarchidae", "Rhipiduridae", "Machaerirhynchidae"), "monarch flycatcher fantail willie wagtail peewee boatbill"],
  ["orioles", "Orioles & figbirds", byFamily("Oriolidae"), "oriole figbird"],
  ["owls", "Owls", byOrder("Strigiformes"), "owl boobook"],
  ["pardalotes", "Pardalotes", byFamily("Pardalotidae"), "pardalote"],
  ["parrots", "Parrots & cockatoos", byOrder("Psittaciformes"), "parrot cockatoo lorikeet rosella corella galah budgerigar budgie cockatiel"],
  ["penguins", "Penguins", byOrder("Sphenisciformes"), "penguin"],
  ["pigeons", "Pigeons & doves", byOrder("Columbiformes"), "pigeon dove bronzewing"],
  ["pittas", "Pittas", byFamily("Pittidae"), "pitta"],
  ["fowl", "Quails & megapodes", (sp) => sp.order_name === "Galliformes" || sp.family === "Turnicidae", "quail buttonquail brush turkey malleefowl scrubfowl megapode pheasant peafowl"],
  ["rails", "Rails, crakes & cranes", byOrder("Gruiformes"), "rail crake swamphen moorhen coot crane brolga native hen"],
  ["riflebirds", "Riflebirds & manucodes", byFamily("Paradisaeidae"), "riflebird manucode paradise"],
  ["robins", "Robins", byFamily("Petroicidae"), "robin flyrobin jacky winter"],
  ["silvereyes", "Silvereyes & white-eyes", byFamily("Zosteropidae"), "silvereye"],
  ["starlings", "Starlings & mynas", byFamily("Sturnidae"), "starling myna mynah"],
  ["swallows", "Swallows & martins", byFamily("Hirundinidae"), "swallow martin"],
  ["swifts", "Swifts", byOrder("Apodiformes"), "swift swiftlet needletail"],
  ["thornbills", "Thornbills, gerygones & scrubwrens", byFamily("Acanthizidae", "Dasyornithidae"), "thornbill gerygone scrubwren weebill heathwren bristlebird fieldwren redthroat whiteface"],
  ["thrushes", "Thrushes & blackbirds", byFamily("Turdidae"), "thrush blackbird"],
  ["treecreepers", "Treecreepers & sittellas", byFamily("Climacteridae", "Neosittidae"), "treecreeper sittella"],
  ["waders", "Waders & shorebirds", (sp) => sp.order_name === "Charadriiformes" && !["Laridae", "Stercorariidae", "Turnicidae"].includes(sp.family), "wader shorebird sandpiper plover lapwing curlew godwit stint dotterel oystercatcher stilt avocet snipe pratincole jacana"],
  ["warblers", "Warblers, grassbirds & cisticolas", byFamily("Acrocephalidae", "Locustellidae", "Cisticolidae", "Phylloscopidae"), "warbler grassbird songlark cisticola"],
  ["whistlers", "Whistlers & shrike-thrushes", byFamily("Pachycephalidae", "Falcunculidae", "Oreoicidae"), "whistler shrike thrush tit bellbird"],
].map(([id, label, test, words]) => ({ id, label, test, words }));
const GROUP_BY_ID = Object.fromEntries(GROUPS.map((g) => [g.id, g]));

const norm = (s) => (s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const wordsStart = (typed, words) => typed.every((t) => words.some((w) => w.startsWith(t)));

const thumbFor = (sp) => sp.hero_ref || (sp.hero_thumb ? `media/${sp.hero_thumb}` : sp.ref_thumb || "");

function birdIndex() {
  const d = state.dex;
  if (!d) return [];
  if (birdIndex.for !== d) {
    const mine = new Map(d.collected.map((s) => [s.slug, s]));
    const list = d.region_species.map((s) => (mine.has(s.slug)
      ? { ...s, ...mine.get(s.slug), in_dex: true } : { ...s, in_dex: false }));
    const listed = new Set(list.map((s) => s.slug));
    const kept = new Set((d.captive_species || []).map((s) => s.slug));
    d.collected.forEach((s) => { if (!listed.has(s.slug)) { listed.add(s.slug); list.push({ ...s, in_dex: true, collection: kept.has(s.slug) }); } });
    // Collection birds (London Wetland Centre's Hawaiian Geese…) can be picked when adding photos.
    const aka = new Map((d.captive_species || []).map((s) => [s.slug, s.aka]));
    // …and a bird answers to what it’s called there: "guillemot" finds the Common Murre.
    list.forEach((s) => { const also = [...(aka.get(s.slug) || []), ...(s.local_name ? [s.local_name] : [])]; if (also.length) s.aka = also; });
    (d.captive_species || []).forEach((s) => { if (!listed.has(s.slug)) list.push({ ...s, in_dex: false, collection: true }); });
    list.forEach((s) => {
      s.thumb = thumbFor(s);
      s._n = norm(s.common_name);
      s._w = (s._n + (s.aka?.length ? " " + norm(s.aka.join(" ")) : "")).split(" ");
      s._s = norm(s.scientific_name);
    });
    birdIndex.for = d;
    birdIndex.list = list;
  }
  return birdIndex.list;
}

function birdHits(list, text, limit) {
  const q = norm(text);
  if (!q) return [];
  const typed = q.split(" ");
  const hits = [];
  for (const b of list) {
    const score = b._n.startsWith(q) ? 0
      : wordsStart(typed, b._w) ? 1
      : q.length > 2 && b._n.includes(q) ? 2
      : q.length > 2 && b._s.startsWith(q) ? 3 : -1;
    if (score >= 0) hits.push([score, b]);
  }
  hits.sort((a, b) => a[0] - b[0] || b[1].in_dex - a[1].in_dex
    || a[1].common_name.localeCompare(b[1].common_name));
  return hits.slice(0, limit).map((h) => h[1]);
}

const viewer = { caps: [], i: 0, slug: null };

function fmtDuration(sec) {
  if (!sec && sec !== 0) return "";
  const m = Math.floor(sec / 60), s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function openViewer(caps, i, slug) {
  viewer.caps = caps.filter((c) => c.display || c.video);
  viewer.i = Math.max(0, Math.min(viewer.i = i, viewer.caps.length - 1));
  viewer.slug = slug;
  if (!viewer.caps.length) return;
  $("#viewer").classList.remove("hidden");
  document.body.classList.add("noscroll");
  renderViewer();
}

function renderViewer() {
  const c = viewer.caps[viewer.i];
  if (!c) return;
  const many = viewer.caps.length > 1;
  const stage = c.kind === "video" && c.video
    ? `<video class="viewer__media" src="${c.video}" controls autoplay muted loop playsinline
              poster="${c.display || ""}"></video>`
    : `<img class="viewer__media" src="${c.display}" alt="">`;
  const bits = [fmtDate(c.taken_at), c.location, c.note].filter(Boolean).join(" · ");
  const el = $("#viewer");
  el.innerHTML = `
    <button class="viewer__close" aria-label="Close">&times;</button>
    ${many ? `<button class="viewer__nav viewer__nav--prev" aria-label="Previous">&#8249;</button>
              <button class="viewer__nav viewer__nav--next" aria-label="Next">&#8250;</button>` : ""}
    <div class="viewer__stage">${stage}</div>
    <div class="viewer__bar">
      <div class="viewer__meta">${esc(bits)}${c.exposure ? `<span>${esc(c.exposure)}</span>` : ""}</div>
      <div class="viewer__actions">
        <button class="viewer__btn star${c.starred ? " is-on" : ""}" data-cap="${c.id}"
          title="Keep the card on this photo" aria-label="Keep the card on this photo">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="${c.starred ? "currentColor" : "none"}"
               stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">
            <path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/></svg>
        </button>
        <a class="viewer__btn" href="${c.original}" title="Download the original file"
           aria-label="Download the original file">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor"
               stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"/></svg>
        </a>
        ${many ? `<span class="viewer__count">${viewer.i + 1} / ${viewer.caps.length}</span>` : ""}
      </div>
    </div>`;

  el.querySelector(".viewer__close").onclick = closeViewer;
  const prev = el.querySelector(".viewer__nav--prev");
  const next = el.querySelector(".viewer__nav--next");
  if (prev) prev.onclick = () => step(-1);
  if (next) next.onclick = () => step(1);
  // Tapping the backdrop closes; tapping the media itself must not.
  el.onclick = (e) => { if (e.target === el || e.target.classList.contains("viewer__stage")) closeViewer(); };
  el.querySelector(".star").onclick = (e) => { e.stopPropagation(); toggleStar(c); };
  bindViewerSwipe(el);
}

function step(d) {
  if (viewer.caps.length < 2) return;
  viewer.i = (viewer.i + d + viewer.caps.length) % viewer.caps.length;
  renderViewer();
}

function closeViewer() {
  $("#viewer").classList.add("hidden");
  $("#viewer").innerHTML = "";          // stops any playing video
  document.body.classList.remove("noscroll");
}

async function toggleStar(c) {
  try {
    const r = await fetch(`/api/capture/${c.id}/star`, { method: "POST" });
    const j = await r.json();
    if (!j.ok) return toast("Could not star that one");
    viewer.caps.forEach((x) => { x.starred = false; });
    c.starred = j.starred;
    renderViewer();
    toast(j.starred ? "Pinned: the card stays on this photo"
      : viewer.caps.length > 1 ? "Unpinned: the card shows each photo in turn again" : "Unpinned");
    await loadDex();
  } catch (_) { toast("Could not star that one"); }
}

function bindViewerSwipe(el) {
  let x0 = null, y0 = null, dx = 0, dy = 0;
  el.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) { x0 = null; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = dy = 0;
  }, { passive: true });
  el.addEventListener("touchmove", (e) => {
    if (x0 == null) return;
    dx = e.touches[0].clientX - x0;
    dy = e.touches[0].clientY - y0;
  }, { passive: true });
  el.addEventListener("touchend", () => {
    if (x0 == null) return;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) closeViewer();
    x0 = null;
  });
}

function attachTripSuggest(input) {
  let box = null;
  const close = () => { box?.remove(); box = null; };

  const open = () => {
    const all = state.dex?.trips || [];
    if (!all.length) return close();
    const q = input.value.trim().toLowerCase();
    const hits = all.filter((t) => t.toLowerCase().includes(q))
                    .filter((t) => t.toLowerCase() !== q)      // nothing to complete
                    .slice(0, 6);
    if (!hits.length) return close();

    if (!box) {
      box = document.createElement("div");
      box.className = "tripsuggest";
      input.parentElement.style.position ||= "relative";
      input.parentElement.appendChild(box);
    }
    box.innerHTML = hits.map((t) => `<button type="button">${esc(t)}</button>`).join("");
    // pointerdown, not click: blur fires first on a click and would close the
    // list before the choice registered.
    box.querySelectorAll("button").forEach((b, i) => {
      b.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        input.value = hits[i];
        close();
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });
    });
  };

  input.addEventListener("focus", open);
  input.addEventListener("input", open);
  input.addEventListener("blur", () => setTimeout(close, 120));
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { close(); return; }
    // Enter with exactly one suggestion left is the common case: take it.
    if (e.key === "Enter" && box) {
      const only = box.querySelectorAll("button");
      if (only.length === 1) { input.value = only[0].textContent; close(); }
    }
  });
}

const lastUpload = { location: "", trip: "" };

function guessSpecies(filename, list) {
  const stem = norm(filename.replace(/\.[^.]+$/, "").replace(/\s*\(\d+\)$|[\s_-]+\d+$/, ""));
  if (!stem) return null;
  return list.find((s) => s._n === stem)
      || list.filter((s) => ` ${stem} `.includes(` ${s._n} `))
        .sort((a, b) => b._n.length - a._n.length)[0]
      || null;
}

function attachBirdPicker(input, onPick) {
  const list = birdIndex();
  let box = null, hits = [], hi = -1;
  const close = () => { box?.remove(); box = null; hits = []; hi = -1; };
  const choose = (b) => {
    if (!b) return;
    input.value = b.common_name;
    close();
    onPick(b);
  };
  const paint = () => box?.querySelectorAll(".birdpick__opt").forEach((el, i) => {
    el.classList.toggle("is-hi", i === hi);
    if (i === hi) el.scrollIntoView({ block: "nearest" });
  });
  const open = () => {
    hits = birdHits(list, input.value, 8);
    hi = -1;
    if (!hits.length || (hits.length === 1 && hits[0].common_name === input.value.trim())) return close();
    if (!box) {
      box = document.createElement("div");
      box.className = "birdpick__list";
      box.setAttribute("role", "listbox");
      input.after(box);
      box.addEventListener("mousedown", (e) => e.preventDefault());   // keep the typing focus
      box.addEventListener("click", (e) => {
        const opt = e.target.closest(".birdpick__opt");
        if (opt) choose(hits[+opt.dataset.i]);
      });
    }
    box.innerHTML = hits.map((b, i) => `<button type="button" class="birdpick__opt" role="option" data-i="${i}">
        <span class="birdpick__img"${b.thumb ? ` style="--img:url('${esc(b.thumb)}')"` : ""}></span>
        <span class="birdpick__name"><b>${esc(b.common_name)}</b><i>${esc(b.scientific_name || "")}</i></span>
        ${b.in_dex ? '<span class="birdpick__seen">Seen</span>' : ""}
      </button>`).join("");
  };
  input.addEventListener("input", () => { onPick(null); open(); });
  input.addEventListener("focus", () => { if (input.value.trim()) open(); });
  input.addEventListener("blur", () => setTimeout(() => {
    if (document.activeElement !== input) close();
  }, 150));
  input.addEventListener("keydown", (e) => {
    if (!box) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      hi = e.key === "ArrowDown" ? (hi + 1) % hits.length : (hi <= 0 ? hits.length - 1 : hi - 1);
      paint();
    } else if (e.key === "Enter") {
      e.preventDefault();                    // the highlighted bird, else the top one
      choose(hits[Math.max(0, hi)]);
    } else if (e.key === "Escape") {
      e.stopPropagation();
      close();
    }
  });
}

function birdNote(row, picked) {
  const note = row.querySelector(".uprow__bird");
  const input = row.querySelector(".upspecies");
  const typed = norm(input.value);
  const b = picked || (typed && birdIndex().find((x) => x._n === typed));
  // No telling-off mid-word: an unknown name is flagged once you leave the field.
  const unknown = !!typed && !b && document.activeElement !== input;
  note.classList.toggle("is-unknown", unknown);
  const cap = row.querySelector(".upcaptive input");
  if (picked && b?.collection && cap && !cap.checked) cap.checked = true;   // only kept in a collection here
  note.innerHTML = b ? `${b.scientific_name ? `<i>${esc(b.scientific_name)}</i> · ` : ""}${b.collection && !b.in_dex
      ? "a collection bird: it’s marked captive" : b.in_dex ? "already in your register" : "<b>new to your list</b>"}`
    : unknown ? "Not a name on the list. Pick one so it files under the right bird." : "";
}

async function openUpload(files) {
  if (!state.dex) await loadDex();
  const list = birdIndex();
  const box = $("#upload");
  const items = [...files];
  const many = items.length > 1;

  box.innerHTML = `<div class="panelcard panelcard--wide">
    <button class="close" aria-label="Close">&times;</button>
    <h2>Add photos</h2>
    <p class="dim">${items.length} file${many ? "s" : ""}. Pick the bird: type any part of its
      name. Where and which trip are optional, and remembered for next time.</p>
    ${many ? `<div class="upall">
      <label for="upall">Same bird in all ${items.length}?</label>
      <input id="upall" placeholder="Pick it once here" autocomplete="off" autocorrect="off" spellcheck="false">
    </div>
    <label class="upcaptive"><input type="checkbox" id="upallcap"> All ${items.length} are captive</label>` : ""}
    <div class="uprows">${items.map((f, i) => `
      <div class="uprow" data-i="${i}">
        <div class="uprow__thumb" id="upthumb${i}"></div>
        <div class="uprow__fields">
          <div class="uprow__file">${esc(f.name)}</div>
          <input class="upspecies" placeholder="Which bird?" autocomplete="off" autocorrect="off"
                 spellcheck="false" aria-label="Which bird is in ${esc(f.name)}?"
                 value="${esc(guessSpecies(f.name, list)?.common_name || "")}">
          <div class="uprow__bird"></div>
          <div class="uprow__pair">
            <input class="uploc" placeholder="Where (optional)" value="${esc(lastUpload.location)}">
            <input class="uptrip" placeholder="Trip (optional)" autocomplete="off" value="${esc(lastUpload.trip)}">
          </div>
          <label class="upcaptive"><input type="checkbox"> Captive: in an enclosure or a collection. It shows, but isn’t counted.</label>
          <div class="uprow__status"></div>
        </div>
      </div>`).join("")}</div>
    <div class="quizfoot">
      <span class="dim upsummary"></span>
      <button class="btn btn--ghostwide" data-act="cancel">Cancel</button>
      <button class="btn" id="upgo">Add ${many ? "all" : ""}</button>
    </div>
  </div>`;
  box.classList.remove("hidden");

  box.querySelectorAll(".uptrip").forEach(attachTripSuggest);
  box.querySelectorAll(".uprow").forEach((row) => {
    const input = row.querySelector(".upspecies");
    attachBirdPicker(input, (b) => birdNote(row, b));
    input.addEventListener("blur", () => setTimeout(() => birdNote(row, null), 160));
    birdNote(row, null);
  });
  const allcap = $("#upallcap");
  if (allcap) allcap.onchange = () => box.querySelectorAll(".uprow:not([data-done]) .upcaptive input").forEach((c) => { c.checked = allcap.checked; });
  const all = $("#upall");
  if (all) {
    attachBirdPicker(all, (b) => {
      if (!b) return;
      box.querySelectorAll(".uprow:not([data-done])").forEach((row) => {
        row.querySelector(".upspecies").value = b.common_name;
        birdNote(row, b);
      });
    });
  }

  // Local previews, so you can see which photo each row is about.
  items.forEach((f, i) => {
    if (!f.type.startsWith("image/")) return;
    const url = URL.createObjectURL(f);
    const el = $("#upthumb" + i);
    el.style.backgroundImage = `url("${url}")`;
    el.addEventListener("load", () => URL.revokeObjectURL(url), { once: true });
  });

  const close = () => { box.classList.add("hidden"); box.innerHTML = ""; };
  box.querySelector('[data-act="cancel"]').onclick = close;
  box.querySelector(".close").onclick = close;
  box.onclick = (e) => { if (e.target === box) close(); };

  $("#upgo").onclick = async () => {
    const rows = [...box.querySelectorAll(".uprow")];
    const btn = $("#upgo");
    btn.disabled = true;
    let ok = 0, failed = 0;
    for (const row of rows) {
      const i = +row.dataset.i;
      const status = row.querySelector(".uprow__status");
      if (row.dataset.done) continue;
      const species = row.querySelector(".upspecies").value.trim();
      if (!species) { status.textContent = "Pick a bird first."; failed += 1; continue; }
      const location = row.querySelector(".uploc").value.trim();
      const trip = row.querySelector(".uptrip").value.trim();
      const captive = row.querySelector(".upcaptive input").checked;
      lastUpload.location = location; lastUpload.trip = trip;

      status.textContent = "Uploading…";
      const fd = new FormData();
      fd.append("file", items[i]);
      fd.append("species", species);
      if (location) fd.append("location", location);
      if (trip) fd.append("trip", trip);
      if (captive) fd.append("captive", "1");
      try {
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const j = await res.json();
        if (!res.ok || !j.ok) throw new Error(j.error || "rejected");
        status.innerHTML = `<b class="ok">Added: ${esc(j.common_name)}</b>`;
        row.dataset.done = "1";
        ok += 1;
      } catch (err) {
        status.innerHTML = `<b class="bad">${esc(err.message)}</b>`;
        failed += 1;
      }
    }
    box.querySelector(".upsummary").textContent =
      `${ok} added${failed ? `, ${failed} not` : ""}.`;
    btn.disabled = false;
    btn.textContent = failed ? "Retry the rest" : "Done";
    if (ok) {
      await loadDex();
      render();
      if (!failed) { close(); toast(`${ok} photo${ok > 1 ? "s" : ""} added`); }
    }
  };
}

function bindDropzone() {
  const zone = $("#dropzone");
  let depth = 0;
  const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes("Files");

  window.addEventListener("dragenter", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth += 1;
    zone.classList.remove("hidden");
  });
  window.addEventListener("dragover", (e) => { if (hasFiles(e)) e.preventDefault(); });
  window.addEventListener("dragleave", (e) => {
    if (!hasFiles(e)) return;
    depth = Math.max(0, depth - 1);
    if (!depth) zone.classList.add("hidden");
  });
  window.addEventListener("drop", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth = 0;
    zone.classList.add("hidden");
    const files = [...(e.dataTransfer.files || [])];
    if (files.length) openUpload(files);
  });
}

function openPanel(html, wide) {
  const p = $("#panel");
  const cls = wide === "plates" ? " panelcard--wide panelcard--plates"
            : wide ? " panelcard--wide" : "";
  p.innerHTML = `<div class="panelcard${cls}">
    <button class="close" aria-label="Close">&times;</button>${html}</div>`;
  p.classList.remove("hidden");
}

function closePanel() {
  const p = $("#panel");
  p.classList.add("hidden");
  p.innerHTML = "";
  if (audio && !audio.paused) audio.pause();
}

const PLAY_BTN = `<svg class="ic-play" viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M8 5v14l11-7z"/></svg><svg class="ic-pause" viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>`;

// A round should sit on one phone screen. If part of it is off the edge, bring it back; otherwise leave the page alone.
function keepInView(box) {
  const r = box.getBoundingClientRect(), bar = $("#top .bar")?.offsetHeight || 0;
  if (r.top >= bar && r.bottom <= innerHeight) return;
  if (innerWidth > 760) return;
  box.style.scrollMarginTop = `${bar + 6}px`;
  box.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
}

// The quiz has its own photos, cut to show the whole bird (tools/quizphotos). A bird without one falls back to its plate.
const quizPhoto = (o) => o.img.replace("media/ref/", "media/quiz/");

async function runEndlessQuiz(cfg) {
  // In a panel (as before) or, with cfg.mount, open on the home page.
  const mount = cfg.mount || null;
  const paint = (html) => { if (mount) mount.innerHTML = html; else openPanel(html, cfg.wide); };
  paint(`<h2>${cfg.title}</h2><p class="dim">Loading…</p>`);
  let best = 0;
  try { best = (await (await fetch("/api/quiz/best")).json())[cfg.key] || 0; } catch (_) {}

  let queue = [], refilling = null;
  const recent = [];
  let streak = 0, round = 0;
  // Difficulty climbs with the streak, so the prefetched queue can go stale
  // in both directions: a tier-up makes it too easy, a miss makes it too
  // hard. Tier boundaries flush the queue; the epoch makes any batch still
  // in flight land in the bin instead of on top of the fresh one.
  let nextTierAt = null, epoch = 0;

  const flush = () => { queue = []; nextTierAt = null; epoch += 1; };
  const refill = () => {
    if (refilling) return refilling;
    const myEpoch = epoch;
    refilling = fetch(`${cfg.url}?streak=${streak}${regionQuery("&")}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Unavailable");
        if (myEpoch !== epoch) return;               // stale tier — discard
        nextTierAt = d.next_tier_at;
        const batch = d.rounds.filter((rd) => !recent.includes(cfg.answerSlug(rd)));
        (batch.length ? batch : d.rounds).forEach((rd) => { rd._tier = d.tier; queue.push(rd); });
      })
      .finally(() => { refilling = null; });
    return refilling;
  };
  const postBest = () => {
    fetch("/api/quiz/best", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quiz: cfg.key, streak }),
    }).catch(() => {});
  };

  const show = async () => {
    if (!queue.length) {
      try { await refill(); } catch (err) {
        return paint(`<h2>${cfg.title}</h2><p class="dim">${esc(err.message)}</p>`);
      }
    }
    if (queue.length < 3) refill().catch(() => {});
    const rd = queue.shift();
    recent.push(cfg.answerSlug(rd));
    if (recent.length > 30) recent.shift();
    round += 1;

    // Round number and streak are the same thing now that a miss sends you
    // back to the start, so only one of them is worth screen space.
    paint(`<h2>${cfg.title}</h2>
      <p class="dim quizstat">Round ${round} · best <b>${Math.max(best, streak)}</b>
        · grade ${["I", "II", "III", "IV"][rd._tier || 0]}</p>
      ${cfg.renderRound(rd)}
      <div class="quizfoot"></div>`);
    const panel = mount || $("#panel");
    cfg.bindRound(panel, rd, (correct) => {
      const wasBest = correct && streak + 1 > best;
      if (correct) {
        streak += 1;
        if (streak > best) { best = streak; postBest(); }
        // Crossed into the next grade: the queued rounds are now beneath you.
        if (nextTierAt != null && streak >= nextTierAt) flush();
      }
      const ended = streak;              // the run that just finished, if wrong
      panel.querySelector(".quizfoot").innerHTML = `
        <span class="dim">${correct
          ? `Right, ${streak} in a row${wasBest ? ", a new best" : ""}.`
          : `${cfg.revealText(rd)} Back to round one${ended ? ` after ${ended} in a row` : ""}.`}</span>
        <button class="btn btn--ghostwide qOpen">Open card</button>
        <button class="btn qNext">Next bird</button>`;
      if (!correct) {
        streak = 0;
        round = 0;                       // next show() makes it Round 1 again
        if (rd._tier > 0) flush();       // back to grade I rounds, not leftovers
      }
      panel.querySelector(".qOpen").onclick = () => { if (!mount) closePanel(); openDetail(cfg.answerSlug(rd)); };
      panel.querySelector(".qNext").onclick = () => {
        if (audio && !audio.paused) audio.pause();
        show();
        if (mount) keepInView(mount);
      };
      if (mount) keepInView(mount);
    }, !mount);
    if (cfg.preload && queue[0]) cfg.preload(queue[0]);
  };
  show();
}

function startQuiz(mount) {
  runEndlessQuiz({
    key: "call",
    title: "Call quiz",
    url: "/api/quiz",
    wide: false,
    mount,
    answerSlug: (rd) => rd.options[rd.answer].slug,
    revealText: (rd) => `It was the ${esc(rd.options[rd.answer].common_name)}.`,
    renderRound: (rd) => `
      <div class="quizplay">
        <button class="callplay" data-src="${rd.audio}" aria-label="Play the call">${PLAY_BTN}</button>
        <span class="dim">Play the call, then name the bird.
          ${rd.credit ? `<br>XC${esc(rd.credit.xc_id || "")} · ${esc(rd.credit.recordist || "")} · ${esc(rd.credit.licence_label || "")}` : ""}</span>
      </div>
      <div class="quizopts">${rd.options.map((o, j) =>
        `<button class="quizopt" data-j="${j}">${esc(o.common_name)}</button>`).join("")}</div>`,
    bindRound: (panel, rd, done, auto = true) => {
      bindCallPlayer(panel);
      // A panel you opened plays at once; a quiz sitting open on the home
      // page waits for the tap (a browser would refuse to play anyway).
      if (auto) panel.querySelector(".callplay").click();
      panel.querySelectorAll(".quizopt").forEach((b) => {
        b.onclick = () => {
          const j = +b.dataset.j;
          panel.querySelectorAll(".quizopt").forEach((x, k) => {
            x.disabled = true;
            if (k === rd.answer) x.classList.add("is-right");
            else if (k === j) x.classList.add("is-wrong");
          });
          done(j === rd.answer);
        };
      });
    },
  });
}

function startPlateQuiz(mount) {
  runEndlessQuiz({
    key: "plate",
    title: "Photo quiz",
    url: "/api/quiz/plates",
    wide: "plates",
    mount,
    answerSlug: (rd) => rd.options[rd.answer].slug,
    revealText: () => "Not that one, it’s the green one.",
    preload: (rd) => rd.options.forEach((o) => { new Image().src = quizPhoto(o); }),
    renderRound: (rd) => `
      <p class="platequiz__ask"><span>Which of these is the <b>${esc(rd.common_name)}</b>?</span></p>
      <div class="plateopts">${rd.options.map((o, j) =>
        `<button class="plateopt" data-j="${j}" aria-label="Photo ${j + 1}"><img src="${esc(quizPhoto(o))}" alt="" onerror="this.onerror=null;this.src='${esc(o.img)}'"></button>`).join("")}</div>`,
    bindRound: (panel, rd, done) => {
      panel.querySelectorAll(".plateopt").forEach((b) => {
        b.onclick = () => {
          const j = +b.dataset.j;
          panel.querySelectorAll(".plateopt").forEach((x, k) => {
            x.disabled = true;
            if (k === rd.answer) x.classList.add("is-right");
            else if (k === j) x.classList.add("is-wrong");
          });
          done(j === rd.answer);
        };
      });
    },
  });
}

function dayPick(list, salt) {
  if (!list.length) return null;
  const t = new Date();
  const day = t.getFullYear() * 372 + t.getMonth() * 31 + t.getDate();
  return list[(day * salt) % list.length];
}

async function openCompare(sp, otherSlug) {
  const box = $("#compare");
  box.innerHTML = '<div class="panelcard panelcard--wide"><p class="dim">Loading…</p></div>';
  box.classList.remove("hidden");
  let other;
  try {
    const r = await fetch("/api/species/" + encodeURIComponent(otherSlug) + regionQuery());
    other = await r.json();
    if (!r.ok) throw new Error();
  } catch (_) {
    box.classList.add("hidden"); box.innerHTML = "";
    toast("Could not load that species");
    return;
  }
  const col = (x) => {
    const cap = (x.captures || [])[0];
    const img = (cap && heroSrc(cap)) || x.ref_photo || "";
    return `<div class="cmp__col">
      ${img ? `<img class="cmp__img" src="${img}" alt="">` : `<div class="cmp__img cmp__img--empty">${LOCK_SVG}</div>`}
      <div class="cmp__body">
        <b>${esc(x.common_name)}${x.locked ? '<span class="dim"> · not seen yet</span>' : ""}</b>
        <i>${esc(x.scientific_name || "")}</i>
        ${x.call ? `<span class="cmp__call"><button class="callplay" data-src="${esc(x.call.url)}" aria-label="Play call">${PLAY_BTN}</button>
          <span class="dim">XC${esc(x.call.xc_id)} · ${esc(x.call.recordist)}</span></span>` : '<span class="dim">No recording</span>'}
        ${x.id_note ? `<p class="cmp__note">${esc(x.id_note)}</p>` : ""}
      </div></div>`;
  };
  box.innerHTML = `<div class="panelcard panelcard--wide">
    <button class="close" aria-label="Close">&times;</button>
    <h2>Side by side</h2>
    <div class="cmp__cols">${col(sp)}${col(other)}</div></div>`;
  bindCallPlayer(box);
}

let audio = null;

function syncPlayButtons() {
  document.querySelectorAll(".callplay").forEach((b) => b.classList.toggle(
    "is-playing", !!audio && !audio.paused && audio.dataset.src === b.dataset.src));
}

function bindCallPlayer(root) {
  const btns = root.querySelectorAll(".callplay");
  if (!btns.length) return;
  if (!audio) audio = new Audio();
  // Assignment, not addEventListener — every opened sheet used to stack one
  // more listener on the shared element. And it stays ONE shared element on
  // purpose: two birds singing over each other helps nobody compare them.
  audio.onplay = audio.onpause = audio.onended = syncPlayButtons;
  btns.forEach((btn) => {
    btn.onclick = async (e) => {
      e.stopPropagation();
      if (!audio.paused && audio.dataset.src === btn.dataset.src) { audio.pause(); return; }
      if (audio.dataset.src !== btn.dataset.src) {
        audio.src = btn.dataset.src;
        audio.dataset.src = btn.dataset.src;
      }
      try { await audio.play(); } catch (_) { toast("Could not play that recording"); }
      syncPlayButtons();
    };
  });
  syncPlayButtons();
}

const PLATE_WORDS = {
  main: { label: "Main photo", ask: "a better photo of the" },
  female: { label: "♀ Female", ask: "a female", credit: "Female photo" },
  young:  { label: "Young", ask: "an immature", credit: "Immature photo" },
};

function platesRow(sp) {
  const extras = ["female", "young"].filter((v) => sp["ref_" + v]);
  if (!extras.length || !sp.ref_photo) return "";
  const creditLine = (v) => {
    const c = sp["ref_" + v].credit;
    if (!c) return "";
    const lic = c.license
      ? (c.license_url ? `<a href="${c.license_url}" target="_blank" rel="noopener">${esc(c.license)}</a>` : esc(c.license))
      : "";
    return `<div class="sexes__credit">${PLATE_WORDS[v].credit}: ${esc(c.author || "unknown")}${lic ? ` · ${lic}` : ""}${c.page ? ` · <a href="${c.page}" target="_blank" rel="noopener">Commons</a>` : ""}</div>`;
  };
  return `<div class="sexes sexes--${extras.length + 1}" role="group" aria-label="Plates">
    <figure><img src="${sp.ref_photo}" alt="${esc(sp.common_name)}" loading="lazy"><figcaption>${sp.ref_female ? "♂ Male" : "Adult"}</figcaption></figure>
    ${extras.map((v) => `<figure><img src="${sp["ref_" + v].url}" alt="${esc(PLATE_WORDS[v].label)} ${esc(sp.common_name)}" loading="lazy"><figcaption>${PLATE_WORDS[v].label}</figcaption></figure>`).join("")}
    ${extras.map(creditLine).join("")}
  </div>`;
}

function closePlateReview() {
  const box = $("#plates");
  if (box.classList.contains("hidden")) return;
  box.classList.add("hidden");
  box.innerHTML = "";
  if (closePlateReview._keys) document.removeEventListener("keydown", closePlateReview._keys);
  closePlateReview._keys = null;
  loadDex();                          // the button's count, and any newly approved plate
}

async function openPlateReview() {
  const box = $("#plates");
  box.innerHTML = '<div class="panelcard"><p class="dim">Loading…</p></div>';
  box.classList.remove("hidden");
  let queue = [];
  try {
    const r = await fetch("/api/review/plates");
    queue = (await r.json()).pending || [];
  } catch (_) {
    closePlateReview();
    return toast("Could not load the review pile");
  }
  let i = 0;
  const decide = async (d) => {
    const c = queue[i];
    if (!c) return;
    if (d !== "skip") {
      try {
        const res = await fetch(`/api/review/plates/${encodeURIComponent(c.slug)}/${c.variant}`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision: d }),
        });
        if (!(await res.json()).ok) throw new Error();
      } catch (_) { return toast("Could not save that"); }
    }
    i++;
    render();
  };
  const render = () => {
    const c = queue[i];
    if (!c) {
      box.innerHTML = `<div class="panelcard">
        <button class="close" aria-label="Close">&times;</button>
        <h2>${queue.length ? "All looked at" : "Nothing waiting"}</h2>
        <p class="dim">A yes went straight on to the bird’s page. A no keeps it out.</p>
      </div>`;
    } else {
      const w = PLATE_WORDS[c.variant] || PLATE_WORDS.female;
      box.innerHTML = `<div class="panelcard femrev">
        <button class="close" aria-label="Close">&times;</button>
        <h2>${c.variant === "main" && !c.current ? `Use this for the ${esc(c.common_name)}?` : `Is this ${w.ask} ${esc(c.common_name)}?`}</h2>
        <div class="femrev__pair">
          <figure>${c.current ? `<img src="${c.current}" alt="">` : '<div class="femrev__none"></div>'}<figcaption>${c.variant === "main" ? "The photo now" : "The plate now"}</figcaption></figure>
          <figure><img src="${c.url}" alt=""><figcaption>${c.variant === "main" ? "New one" : "Candidate"}</figcaption></figure>
        </div>
        <p class="dim femrev__meta">${esc(c.title || "")}${c.page ? ` — <a href="${c.page}" target="_blank" rel="noopener">see the original</a>` : ""}${c.credit && c.credit.author ? ` · ${esc(c.credit.author)}` : ""}${c.credit && c.credit.license ? ` · ${esc(c.credit.license)}` : ""}</p>
        <p class="femrev__what">${c.variant === "main" ? "A yes swaps it in on the page, the card and the quiz. The old one is kept on the Pi." : `A yes puts this picture on the ${esc(c.common_name)}'s page as the field guide's ${c.variant === "young" ? "young bird" : "female"}. It doesn't add the bird to your dex.`}${c.in_dex ? " <b>In your dex.</b>" : ""}</p>
        <div class="femrev__btns">
          <button class="btn" data-d="approve">Yes, ${c.variant === "main" ? "use it" : esc(w.ask)}</button>
          <button class="btn btn--ghost" data-d="reject">No</button>
          <button class="btn btn--ghost" data-d="skip">Later</button>
        </div>
        <p class="dim femrev__count">${i + 1} of ${queue.length}</p>
      </div>`;
      if (queue[i + 1]) new Image().src = queue[i + 1].url;      // the next one loads while you look
    }
    box.querySelector(".close").onclick = closePlateReview;
    box.querySelectorAll("[data-d]").forEach((b) => { b.onclick = () => decide(b.dataset.d); });
  };
  box.onclick = (e) => { if (e.target === box) closePlateReview(); };
  closePlateReview._keys = (e) => {
    if (e.target.closest?.("input, textarea, select")) return;
    if (e.key === "y" || e.key === "Y") decide("approve");
    else if (e.key === "n" || e.key === "N") decide("reject");
    else if (e.code === "Space") { e.preventDefault(); decide("skip"); }
  };
  document.addEventListener("keydown", closePlateReview._keys);
  render();
}

function todayISO() {
  return new Date().toLocaleDateString("en-CA");   // YYYY-MM-DD
}

function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d)) return iso.slice(0, 10);
  return d.toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

function toast(msg, ms = 4500) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.add("hidden"), ms);
}

async function runScan() {
  const btn = $("#scan");
  btn.disabled = true;
  btn.textContent = "Checking…";
  try {
    const r = await fetch("/api/scan", { method: "POST" });
    const s = await r.json();
    if (!r.ok) { toast(s.error || "Scan failed"); return; }
    state.fresh = new Set();
    const rm = s.removed ? `, removed ${s.removed}` : "";
    const tagged = s.immich?.tagged?.imported;
    const via = tagged ? ` (${tagged} from Immich tags)` : "";
    if (s.warnings && s.warnings.length) {
      toast(s.warnings[0], 6000);
    } else if (s.new_species && s.new_species.length) {
      toast(`Added ${s.added}${via}${rm} · new: ${s.new_species.join(", ")}`, 6000);
    } else if (s.added || s.removed) {
      toast(`Added ${s.added}${via}${rm} photo(s).`);
    } else {
      toast(s.errors && s.errors.length ? s.errors[0] : "No changes found.");
    }
    await loadDex();
    if (s.new_species) {
      const byName = new Map((state.dex.collected || []).map((x) => [x.common_name, x.slug]));
      s.new_species.forEach((n) => byName.get(n) && state.fresh.add(byName.get(n)));
      render();
    }
  } catch (e) {
    toast("Scan error: " + e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Scan now";
  }
}
