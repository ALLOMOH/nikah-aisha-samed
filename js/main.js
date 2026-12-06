/* Aisha & Samed · Islamic Wedding Invitation */
(() => {
  "use strict";

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;

  const intro = $("#intro");
  const envelope = $("#envelope");
  const invite = $("#invite");
  const music = $("#music");
  const musicBtn = $("#musicBtn");
  const toastEl = $("#toast");

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* =========================================================
     Pointer (mouse or finger), with its velocity
     ========================================================= */
  const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false, t: 0, lastEmit: 0, lx: 0, ly: 0 };

  /* =========================================================
     The sky: hearts, crescents and stars drifting from right to left.
     Hearts are drawn to the pointer; crescents and stars shy away.
     Bursts obey gravity, like real confetti.
     ========================================================= */
  const canvas = $("#sky");
  const ctx = canvas.getContext("2d");
  const HEART = new Path2D("M12 21.2s-7.6-4.6-9.7-9.3C.8 8.5 3 4.4 6.7 4.4c2.1 0 3.6 1.2 4.4 2.7.2.3.5.3.7 0 .8-1.5 2.3-2.7 4.4-2.7 3.7 0 5.9 4.1 4.4 7.5-2.1 4.7-8.6 9.3-8.6 9.3z");
  const MOON = new Path2D("M15.5 3.2a8.8 8.8 0 1 0 5.3 13.6 7.2 7.2 0 0 1-5.3-13.6z");
  const STAR8 = new Path2D("M0-11.5l3.4 3.2h4.7v4.7L11.5 0 8.1 3.4v4.7H3.4L0 11.5-3.4 8.1h-4.7V3.4L-11.5 0l3.4-3.4v-4.7h4.7z");
  const COLORS = {
    heart: ["#7a1f30", "#a8324a", "#d6788a", "#c8922f", "#e2b257", "#5b1626"],
    moon: ["#c8922f", "#e2b257", "#fff4d6", "#a8721f"],
    star: ["#e2b257", "#f3d27f", "#fffaf0", "#a8324a", "#c8922f"],
    sparkle: ["#fffaf0", "#f3d27f", "#ffe9b8"],
  };
  let W = 0, H = 0, DPR = 1;
  const parts = [];

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
  }

  function makeParticle(p, fromStart) {
    const r = Math.random();
    p.type = r < 0.5 ? "heart" : r < 0.68 ? "moon" : r < 0.86 ? "star" : "sparkle";
    p.size = p.type === "heart" ? rand(9, 22) : p.type === "sparkle" ? rand(6, 11) : rand(10, 20);
    p.depth = p.size / 22;
    p.color = pick(COLORS[p.type]);
    p.alpha = rand(0.5, 0.92);
    p.vx = -rand(0.3, 0.95) * (0.6 + p.depth); // right to left
    p.vy = -rand(0.12, 0.5) * (0.6 + p.depth); // and gently upwards
    p.fx = 0; p.fy = 0;
    p.g = 0;
    p.rot = rand(-0.5, 0.5);
    p.vr = rand(-0.012, 0.012);
    p.ph = rand(0, Math.PI * 2);
    p.w = rand(0.01, 0.025);
    p.amp = rand(0.25, 0.8);
    p.life = Infinity;
    p.age = 0;
    if (fromStart) {
      p.x = rand(0, W * 1.1);
      p.y = rand(0, H);
    } else if (Math.random() < 0.65) {
      p.x = W + rand(20, 70); // enters from the right edge
      p.y = rand(H * 0.1, H * 1.05);
    } else {
      p.x = rand(W * 0.2, W * 1.2); // or rises from below
      p.y = H + rand(20, 60);
    }
    return p;
  }

  // Confetti-like burst: shoots out, then falls with gravity and air drag
  function burst(x, y, n, power) {
    for (let i = 0; i < n; i++) {
      const p = makeParticle({}, false);
      const a = rand(-Math.PI * 0.95, -Math.PI * 0.05) + rand(-0.4, 0.4);
      const s = rand(2, power);
      p.x = x; p.y = y;
      p.vx = 0; p.vy = 0;
      p.fx = Math.cos(a) * s; p.fy = Math.sin(a) * s;
      p.g = rand(0.05, 0.11);
      p.vr = rand(-0.15, 0.15);
      p.amp = rand(0.1, 0.4);
      p.size *= rand(1, 1.25);
      p.life = rand(120, 200);
      p.alpha = rand(0.8, 1);
      parts.push(p);
    }
  }
  function emitTrail(x, y) {
    const p = makeParticle({}, false);
    p.type = Math.random() < 0.7 ? "heart" : "sparkle";
    p.color = pick(COLORS[p.type]);
    p.size = rand(7, 13);
    p.x = x + rand(-6, 6); p.y = y + rand(-6, 6);
    p.vx = -rand(0.3, 0.9); p.vy = -rand(0.6, 1.3);
    p.fx = -pointer.vx * 0.08; p.fy = -pointer.vy * 0.08;
    p.life = rand(50, 90);
    p.alpha = rand(0.75, 1);
    parts.push(p);
  }

  function drawShape(p) {
    if (p.type === "heart") {
      const s = p.size / 24;
      ctx.scale(s, s);
      ctx.translate(-12, -12.5);
      ctx.fillStyle = p.color;
      ctx.fill(HEART);
      ctx.fillStyle = "rgba(255,255,255,.35)";
      ctx.beginPath();
      ctx.ellipse(7.5, 8.5, 2.2, 1.3, -0.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === "moon") {
      const s = p.size / 22;
      ctx.scale(s, s);
      ctx.translate(-12, -12);
      ctx.fillStyle = p.color;
      ctx.fill(MOON);
    } else if (p.type === "star") {
      const s = p.size / 24;
      ctx.scale(s, s);
      ctx.fillStyle = p.color;
      ctx.fill(STAR8);
      ctx.fillStyle = "rgba(255,255,255,.4)";
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const r = p.size / 2;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.quadraticCurveTo(0, 0, 0, r);
      ctx.quadraticCurveTo(0, 0, -r, 0);
      ctx.quadraticCurveTo(0, 0, 0, -r);
      ctx.fill();
    }
  }

  let ambientTarget = 0;
  function setAmbient(n) {
    ambientTarget = n;
    let ambient = parts.filter((p) => p.life === Infinity).length;
    while (ambient < n) { parts.push(makeParticle({}, true)); ambient++; }
  }

  function stepSky(dt, t) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    let ambientCount = 0;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.age += dt;

      if (pointer.active) {
        const dx = p.x - pointer.x, dy = p.y - pointer.y;
        const d = Math.hypot(dx, dy) || 1;
        if (p.type === "heart") {
          const R = 220;
          if (d < R && d > 44) { // drawn in, they orbit the pointer
            const k = (1 - d / R) * 0.085;
            p.fx += ((-dx / d) * k + (dy / d) * k * 0.9) * dt;
            p.fy += ((-dy / d) * k + (-dx / d) * k * 0.9) * dt;
          } else if (d <= 44) {
            p.fx += (dx / d) * 0.25 * dt;
            p.fy += (dy / d) * 0.25 * dt;
          }
        } else {
          const R = 150;
          if (d < R) { // crescents and stars shy away
            const k = Math.pow(1 - d / R, 2) * 2.3;
            p.fx += (dx / d) * k * dt;
            p.fy += (dy / d) * k * dt;
            p.vr += (Math.random() - 0.5) * 0.03;
          }
        }
      }
      p.fy += p.g * dt; // gravity (bursts only)
      const damp = Math.pow(p.g ? 0.975 : 0.95, dt);
      p.fx *= damp; p.fy *= p.g ? Math.pow(0.985, dt) : damp;
      p.vr *= Math.pow(0.99, dt);

      p.x += (p.vx + p.fx) * dt;
      p.y += (p.vy + Math.sin(t * 60 * p.w + p.ph) * p.amp + p.fy) * dt;
      p.rot += (p.vr + Math.sin(t + p.ph) * 0.004) * dt;

      let a = p.alpha;
      if (p.life !== Infinity) {
        const k = p.age / p.life;
        if (k >= 1 || p.y > H + 40) { parts.splice(i, 1); continue; }
        a *= k < 0.08 ? k / 0.08 : 1 - Math.max(0, (k - 0.65) / 0.35);
      } else {
        ambientCount++;
        if (p.x < -50 || p.y < -50 || p.x > W + 120 || p.y > H + 90) {
          if (ambientCount > ambientTarget) { parts.splice(i, 1); ambientCount--; continue; }
          makeParticle(p, false);
        }
        a *= Math.min(1, (W + 70 - p.x) / 120) * Math.min(1, (p.x + 50) / 120) * Math.min(1, (p.y + 50) / 120);
      }
      if (a <= 0.01) continue;

      ctx.save();
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      drawShape(p);
      ctx.restore();
    }
  }

  /* =========================================================
     Hanging lanterns: real pendulums.
     The pointer's speed blows on them, scrolling shakes them.
     ========================================================= */
  const lanterns = $$(".lantern").map((el) => ({
    el,
    len: 60 + parseFloat(getComputedStyle(el).getPropertyValue("--len")) || 80,
    a: rand(-0.12, 0.12),
    w: 0,
    ph: rand(0, 6.28),
  }));
  let scrollKick = 0;
  function stepLanterns(dt, t) {
    for (const L of lanterns) {
      if (!L.el.offsetParent) continue;
      const r = L.el.getBoundingClientRect();
      if (r.bottom < -20 || r.top > H + 20) continue;
      let force = Math.sin(t * 0.7 + L.ph) * 0.00035; // a light breeze
      if (pointer.active) {
        const cx = r.left + r.width / 2, cy = r.top + r.height * 0.7;
        const d = Math.hypot(pointer.x - cx, pointer.y - cy);
        if (d < 170) force += pointer.vx * (1 - d / 170) * 0.0016;
      }
      force += scrollKick * 0.0009 * (L.ph > 3 ? 1 : -1);
      const g = 9.81 / L.len * 0.16;
      L.w += (-g * Math.sin(L.a) + force) * dt;
      L.w *= Math.pow(0.985, dt);
      L.a = clamp(L.a + L.w * dt, -0.9, 0.9);
      L.el.style.transform = `rotate(${L.a}rad)`;
    }
    scrollKick *= Math.pow(0.85, dt);
  }

  /* =========================================================
     The envelope floats and tilts towards the pointer on a spring
     ========================================================= */
  const env = { rx: 0, ry: 0, vrx: 0, vry: 0, tx: 0, ty: 0, y: 0, vy: 0, live: true };
  function stepEnvelope(dt, t) {
    if (!env.live) return;
    const k = 0.045, damp = 0.86;
    env.vrx = (env.vrx + (env.tx - env.rx) * k * dt) * Math.pow(damp, dt);
    env.vry = (env.vry + (env.ty - env.ry) * k * dt) * Math.pow(damp, dt);
    env.rx += env.vrx * dt;
    env.ry += env.vry * dt;
    const bob = Math.sin(t * 1.1) * 6;
    env.vy = (env.vy + (bob - env.y) * 0.05 * dt) * Math.pow(0.88, dt);
    env.y += env.vy * dt;
    envelope.style.transform = `translateY(${env.y.toFixed(2)}px) perspective(900px) rotateX(${env.rx.toFixed(2)}deg) rotateY(${env.ry.toFixed(2)}deg)`;
  }
  const envWrap = $("#envWrap");
  function aimEnvelope(x, y) {
    const r = envWrap.getBoundingClientRect();
    const nx = clamp((x - (r.left + r.width / 2)) / (r.width * 0.9), -1, 1);
    const ny = clamp((y - (r.top + r.height / 2)) / (r.height * 1.4), -1, 1);
    env.ty = nx * 14;
    env.tx = -ny * 12;
  }

  /* =========================================================
     One animation loop for everything
     ========================================================= */
  let last = performance.now(), running = false;
  function frame(now) {
    const dt = Math.min((now - last) / 16.67, 3);
    last = now;
    const t = now * 0.001;
    pointer.vx *= Math.pow(0.85, dt);
    pointer.vy *= Math.pow(0.85, dt);
    stepSky(dt, t);
    stepLanterns(dt, t);
    stepEnvelope(dt, t);
    if (running) requestAnimationFrame(frame);
  }
  function start() {
    if (running || reduceMotion) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) running = false; else start();
  });

  resize();
  window.addEventListener("resize", () => {
    resize();
    setAmbient(document.body.classList.contains("is-reading") ? (W < 600 ? 16 : 30) : (W < 600 ? 26 : 46));
  });
  if (!reduceMotion) {
    setAmbient(W < 600 ? 26 : 46);
    start();
  }

  const glow = $("#glow");
  let gx = -500, gy = -500;
  function onMove(e) {
    const now = performance.now();
    if (pointer.active && now - pointer.t < 100) {
      const k = 16.67 / Math.max(8, now - pointer.t);
      pointer.vx = (e.clientX - pointer.x) * k;
      pointer.vy = (e.clientY - pointer.y) * k;
    }
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.t = now;
    pointer.active = true;
    const moved = Math.hypot(pointer.x - pointer.lx, pointer.y - pointer.ly);
    if (!reduceMotion && moved > 16 && now - pointer.lastEmit > 45) {
      emitTrail(pointer.x, pointer.y);
      pointer.lastEmit = now;
      pointer.lx = pointer.x; pointer.ly = pointer.y;
    }
    if (env.live) aimEnvelope(e.clientX, e.clientY);
    if (finePointer) glow.classList.add("is-on");
  }
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", (e) => {
    onMove(e);
    if (reduceMotion) return;
    if (e.target.closest("a, button, .envelope")) return;
    burst(e.clientX, e.clientY, 14, 7);
  }, { passive: true });
  const leave = () => { pointer.active = false; env.tx = env.ty = 0; glow.classList.remove("is-on"); };
  document.addEventListener("pointerleave", leave);
  window.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") setTimeout(leave, 600); }, { passive: true });
  window.addEventListener("blur", leave);
  if (finePointer && !reduceMotion) {
    (function follow() {
      gx += (pointer.x - gx) * 0.12;
      gy += (pointer.y - gy) * 0.12;
      glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
      requestAnimationFrame(follow);
    })();
  }
  // Phone tilt also moves the envelope
  window.addEventListener("deviceorientation", (e) => {
    if (!env.live || e.gamma == null || pointer.active) return;
    env.ty = clamp(e.gamma / 3, -12, 12);
    env.tx = clamp((e.beta - 45) / -4, -10, 10);
  });

  /* ---------- Scroll reveals ---------- */
  function startReveal() {
    const groups = new Map();
    $$(".r").forEach((el) => {
      const parent = el.closest("section") || document.body;
      const list = groups.get(parent) || [];
      el.style.setProperty("--d", `${Math.min(list.length * 0.09, 0.5)}s`);
      list.push(el);
      groups.set(parent, list);
    });
    // programme cards and contacts follow each other from the right
    $$(".event").forEach((el, i) => el.style.setProperty("--d", `${(W >= 900 ? i : 0) * 0.15}s`));
    $$(".contact").forEach((el, i) => el.style.setProperty("--d", `${(W >= 700 ? i : 0) * 0.15}s`));
    if (!("IntersectionObserver" in window)) { $$(".r").forEach((el) => el.classList.add("is-in")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    $$(".r").forEach((el) => io.observe(el));
  }

  /* ---------- Scroll: progress bar and lantern shake ---------- */
  const progress = $("#progress");
  let ticking = false, lastY = window.scrollY;
  function onScroll() {
    const y = window.scrollY;
    scrollKick = clamp(scrollKick + (y - lastY) * 0.05, -6, 6);
    lastY = y;
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Opening the envelope ---------- */
  function showInvite(targetId) {
    invite.hidden = false;
    document.body.classList.remove("is-locked");
    document.body.classList.add("is-reading");
    setAmbient(W < 600 ? 16 : 30);
    startReveal();
    const target = targetId && document.getElementById(targetId);
    window.scrollTo(0, target ? target.offsetTop - 20 : 0);
    lastY = window.scrollY;
    onScroll();
  }
  let opened = false;
  envelope.addEventListener("click", () => {
    if (opened) return;
    opened = true;
    env.live = false;
    envelope.style.transition = "transform .6s cubic-bezier(.22,.8,.24,1)";
    envelope.style.transform = "none";
    envelope.classList.add("is-open");
    intro.classList.add("is-opening");
    playMusic();
    if (!reduceMotion) {
      const s = $(".envelope__seal").getBoundingClientRect();
      const cx = s.left + s.width / 2, cy = s.top + s.height / 2;
      burst(cx, cy, 46, 11);
      setTimeout(() => burst(cx, cy - 60, 30, 9), 650);
      lanterns.forEach((L) => (L.w += rand(-0.05, 0.05)));
    }
    setTimeout(() => {
      intro.classList.add("is-leaving");
      showInvite(null);
      setTimeout(() => (intro.hidden = true), 1000);
    }, reduceMotion ? 300 : 2300);
  });

  // Direct link (#programme, #rsvp…): skip the envelope
  const hashEl = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (hashEl && invite.contains(hashEl)) {
    opened = true;
    env.live = false;
    intro.hidden = true;
    showInvite(hashEl.id);
  }

  /* ---------- Hover effects ---------- */
  const mihrab = $("#tilt");
  if (finePointer && !reduceMotion) {
    mihrab.addEventListener("pointermove", (e) => {
      const r = mihrab.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      mihrab.style.transform = `perspective(900px) rotateY(${x * 14}deg) rotateX(${-y * 10}deg)`;
    });
    mihrab.addEventListener("pointerleave", () => (mihrab.style.transform = ""));
    $$(".event").forEach((card) => card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    }));
  }
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn");
    if (!btn || reduceMotion) return;
    const r = btn.getBoundingClientRect();
    const size = Math.max(r.width, r.height);
    const span = document.createElement("span");
    span.className = "ripple";
    span.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
    btn.appendChild(span);
    setTimeout(() => span.remove(), 700);
  });

  /* ---------- Programme status and countdown ---------- */
  const events = $$(".event").map((el) => ({
    el,
    start: new Date(el.dataset.start).getTime(),
    hours: parseFloat(el.dataset.hours) || 3,
    place: el.dataset.place,
    title: $(".event__title", el).textContent.trim(),
    label: `${$(".event__date b", el).textContent} December 2025 · ${$(".event__time", el).textContent.trim()}`,
  }));
  const cd = { d: $('[data-cd="d"]'), h: $('[data-cd="h"]'), m: $('[data-cd="m"]'), s: $('[data-cd="s"]') };
  const pad = (n) => String(n).padStart(2, "0");
  let cdTimer = 0;
  function updateProgramme() {
    const now = Date.now();
    const next = events.find((ev) => ev.start + ev.hours * 3600e3 > now);
    events.forEach((ev) => {
      const status = $(".event__status", ev.el);
      const live = now >= ev.start && now < ev.start + ev.hours * 3600e3;
      ev.el.classList.remove("is-past", "is-next", "is-today");
      if (live) { ev.el.classList.add("is-today", "is-next"); status.textContent = "Happening now"; }
      else if (ev === next) { ev.el.classList.add("is-next"); status.textContent = "Up next"; }
      else if (ev.start < now) { ev.el.classList.add("is-past"); status.textContent = "Celebrated"; }
      else status.textContent = "";
    });
    if (!next) {
      $("#countdown").hidden = true;
      $("#cdTitle").textContent = "Alhamdulillah";
      $("#cdEvent").hidden = true;
      const done = $("#cdDone");
      done.textContent = "The wedding has been celebrated. May Allah bless this home and fill it with love, mercy and peace.";
      done.hidden = false;
      clearInterval(cdTimer);
      return;
    }
    $("#cdEvent").textContent = `${next.title} · ${next.label}`;
    const s = Math.max(0, Math.floor((next.start - now) / 1000));
    const vals = { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
    for (const k in vals) {
      const txt = k === "d" ? String(vals[k]) : pad(vals[k]);
      if (cd[k].textContent !== txt) {
        cd[k].textContent = txt;
        if (!reduceMotion) { cd[k].classList.remove("tick"); void cd[k].offsetWidth; cd[k].classList.add("tick"); }
      }
    }
  }
  updateProgramme();
  cdTimer = setInterval(updateProgramme, 1000);

  /* ---------- Add to calendar (.ics) ---------- */
  const icsDate = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  $$("[data-ics]").forEach((btn) => btn.addEventListener("click", () => {
    const ev = events.find((x) => x.el.contains(btn));
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Aisha & Samed//Wedding//EN", "BEGIN:VEVENT",
      `UID:${ev.start}-aisha-samed@invitation`,
      `DTSTAMP:${icsDate(Date.now())}`,
      `DTSTART:${icsDate(ev.start)}`,
      `DTEND:${icsDate(ev.start + ev.hours * 3600e3)}`,
      `SUMMARY:${ev.title} · Aisha & Samed`,
      `LOCATION:${ev.place}`,
      "DESCRIPTION:Islamic wedding of Aisha Mohammed & Samed Alhassan",
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = `${ev.title.toLowerCase().replace(/\s+/g, "-")}-aisha-samed.ics`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast("Added: open the file to save it in your calendar");
  }));

  /* ---------- Share, back to top ---------- */
  let toastTimer = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-on"), 2800);
  }
  async function share() {
    const data = {
      title: "Aisha & Samed · Islamic Wedding Invitation",
      text: "You are invited to the Islamic wedding of Aisha Mohammed & Samed Alhassan, 18 – 20 December 2025, Wenchi.",
      url: location.href.split("#")[0],
    };
    if (navigator.share) {
      try { await navigator.share(data); } catch (_) { /* cancelled */ }
      return;
    }
    try { await navigator.clipboard.writeText(data.url); toast("Invitation link copied"); }
    catch (_) { toast(data.url); }
  }
  $("#shareBtn").addEventListener("click", share);
  $("#shareBtn2").addEventListener("click", share);
  $("#toTop").addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));

  /* ---------- Background music ---------- */
  const MUSIC_VOL = 0.55;
  let musicReady = false;
  let fadeRaf = 0;
  if (music.dataset.src) {
    music.src = music.dataset.src;
    musicReady = true;
    musicBtn.hidden = false;
    music.addEventListener("error", () => { musicReady = false; musicBtn.hidden = true; });
  }
  function fadeTo(to, ms, done) {
    cancelAnimationFrame(fadeRaf);
    const from = music.volume, t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / ms);
      music.volume = from + (to - from) * k;
      if (k < 1) fadeRaf = requestAnimationFrame(step);
      else if (done) done();
    };
    fadeRaf = requestAnimationFrame(step);
  }
  function setMusicState(on) {
    musicBtn.classList.toggle("is-on", on);
    musicBtn.setAttribute("aria-pressed", on ? "true" : "false");
    const label = on ? "Mute the music" : "Play music";
    musicBtn.setAttribute("aria-label", label);
    musicBtn.title = label;
  }
  setMusicState(false);
  function playMusic() {
    if (!musicReady || !music.paused) return;
    music.volume = 0;
    music.play().then(() => { setMusicState(true); fadeTo(MUSIC_VOL, 2000); }).catch(() => {});
  }
  function stopMusic() {
    setMusicState(false);
    fadeTo(0, 500, () => music.pause());
  }
  musicBtn.addEventListener("click", () => {
    musicBtn.dataset.touched = "1";
    if (musicBtn.classList.contains("is-on")) stopMusic(); else playMusic();
  });
  if (intro.hidden && musicReady) {
    const first = (e) => {
      if (e.target.closest && e.target.closest("#musicBtn")) return;
      if (!musicBtn.dataset.touched) playMusic();
    };
    ["pointerdown", "keydown"].forEach((ev) => document.addEventListener(ev, first, { once: true, capture: true }));
  }
})();
