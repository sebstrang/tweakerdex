// The view-only copy of Tweakerdex. Loaded before engine.js and app.js, it
// answers the page's questions to the Pi from the files build.py saved
// (data/*.json), deals the quiz rounds here instead of on the Pi, keeps quiz
// best streaks in this browser, and turns away anything that would change the dex.
window.TDX_PUBLIC = true;
(() => {
  const realFetch = window.fetch.bind(window);
  const cache = new Map();
  const file = (name) => {
    if (!cache.has(name)) cache.set(name, realFetch("data/" + name).then((r) => {
      if (!r.ok) throw new Error(name + " " + r.status);
      return r.json();
    }).catch((e) => { cache.delete(name); throw e; }));
    return cache.get(name);
  };
  const reply = (body, status = 200) => new Response(JSON.stringify(body),
    { status, headers: { "Content-Type": "application/json" } });
  const firstRegion = () => document.documentElement.dataset.region || "AU";

  // ---- the quizzes, as app/main.py deals them ----
  const tierFor = (s) => (s < 3 ? [0, 3] : s < 7 ? [1, 7] : s < 12 ? [2, 12] : [3, null]);
  const pick = (list, n) => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.slice(0, n);
  };
  const genus = (b) => ((b.scientific_name || "").split(" ")[0] || "").toLowerCase();
  function rounds(pool, tier, n = 10) {
    const ranked = pool.slice().sort((a, b) => b.fam - a.fam);
    const targets = tier <= 0 ? ranked.slice(0, Math.max(30, Math.floor(ranked.length / 6)))
      : tier === 1 ? ranked.slice(0, Math.max(60, Math.floor(ranked.length / 3))) : ranked;
    return pick(targets, Math.min(n, targets.length)).map((t) => {
      const others = pool.filter((b) => b.slug !== t.slug);
      const same = others.filter((b) => b.family === t.family), diff = others.filter((b) => b.family !== t.family);
      let picks;
      if (tier <= 0) picks = diff.length >= 3 ? pick(diff, 3) : pick(others, 3);
      else if (tier === 1) {
        picks = pick(same, Math.min(1, same.length));
        picks = picks.concat(pick(diff.filter((b) => !picks.includes(b)), 3 - picks.length));
        while (picks.length < 3) picks.push(pick(others.filter((b) => !picks.includes(b)), 1)[0]);
      } else if (tier === 2) picks = same.length >= 3 ? pick(same, 3) : pick(others, 3);
      else {
        const g = genus(t);
        picks = pick(same.filter((b) => genus(b) === g), 3);
        picks = picks.concat(pick(same.filter((b) => !picks.includes(b)), 3 - picks.length));
        if (picks.length < 3) picks = picks.concat(pick(others.filter((b) => !picks.includes(b)), 3 - picks.length));
      }
      return [t, picks];
    });
  }
  async function quiz(kind, params) {
    const streak = Math.max(0, Math.min(100000, parseInt(params.get("streak"), 10) || 0));
    const [tier, next] = tierFor(streak);
    const pool = await file(`quiz-${kind}-${params.get("region") || firstRegion()}.json`);
    if (pool.length < 8) return reply({ error: "Not enough birds for this quiz here yet" }, 503);
    const out = rounds(pool, tier).map(([t, decoys]) => {
      const options = pick([t, ...decoys], 4).map((b) => (kind === "plate"
        ? { slug: b.slug, img: b.img } : { slug: b.slug, common_name: b.common_name }));
      const answer = options.findIndex((o) => o.slug === t.slug);
      return kind === "plate"
        ? { common_name: t.common_name, scientific_name: t.scientific_name, options, answer }
        : { audio: t.call.url, credit: t.call, options, answer };
    });
    return reply({ rounds: out, tier, next_tier_at: next });
  }

  // ---- best streaks: this browser's own ----
  const BEST = "tdx-public-best";
  const best = () => { try { return JSON.parse(localStorage.getItem(BEST)) || {}; } catch (_) { return {}; } };

  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith("/api/")) return realFetch(input, init);
    const path = url.pathname, method = (init.method || "GET").toUpperCase(), q = url.searchParams;
    try {
      if (method === "POST" && path === "/api/quiz/best") {
        const b = JSON.parse(init.body || "{}"), all = best();
        all[b.quiz] = Math.max(all[b.quiz] || 0, +b.streak || 0);
        localStorage.setItem(BEST, JSON.stringify(all));
        return reply({ ok: true, best: all[b.quiz] });
      }
      if (method !== "GET") return reply({ ok: false, error: "This is a view-only copy." }, 403);
      if (path === "/api/dex") {
        const d = await file(`dex-${q.get("region") || firstRegion()}.json`);
        document.documentElement.dataset.region = d.region_code || firstRegion();
        return reply(d);
      }
      if (path.startsWith("/api/species/")) {
        const slug = decodeURIComponent(path.slice("/api/species/".length));
        if (!/^[a-z0-9-]+$/.test(slug)) return reply({ error: "not found" }, 404);
        const region = q.get("region") || firstRegion();
        const own = region === "AU" ? [] : await file(`own-${region}.json`).catch(() => []);
        return reply(await file(`${own.includes(slug) ? "species-" + region : "species"}/${slug}.json`));
      }
      if (path === "/api/trips") return reply(await file("trips.json"));
      if (path === "/api/quiz") return quiz("call", q);
      if (path === "/api/quiz/plates") return quiz("plate", q);
      if (path === "/api/quiz/best") return reply(best());
      if (path === "/api/review/plates") return reply({ items: [] });
      return reply({ error: "not here" }, 404);
    } catch (e) {
      return reply({ error: String(e.message || e) }, 404);
    }
  };
})();
