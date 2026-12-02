/* Rendering and behavior. Reads everything from data.js; contains no content. */

document.documentElement.classList.add("js");   // lets CSS hide items only when JavaScript is running

function el(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html !== undefined) node.innerHTML = html;
  return node;
}
const byId = id => document.getElementById(id);
const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const LINKEDIN_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.41v1.56h.05c.47-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14zM7.12 20.45H3.56V9h3.56v11.45z"/></svg>';
function setLinkedInLink(node, url, label) {
  if (!node || !url) return;
  node.href = url;
  node.innerHTML = LINKEDIN_ICON + (label ? '<span>' + label + '</span>' : '');
}

/* ---------- Phone frame with screenshots ---------- */
function buildPhone(shots, name) {
  const phone = el("div", "phone");
  const screens = el("div", "screens");
  screens.tabIndex = 0;
  screens.setAttribute("role", "group");
  screens.setAttribute("aria-label", name + " screenshots");
  if (shots.length) {
    shots.forEach((src, i) => {
      const img = el("img", i === 0 ? "loading" : "");
      img.addEventListener("load", () => {
        img.classList.add("loaded");
        img.classList.remove("loading");
      });
      img.src = src; img.alt = name + " screenshot " + (i + 1);
      img.loading = i ? "lazy" : "eager"; img.draggable = false;
      img.decoding = "async";
      if (/\.webp$/i.test(src)) {
        const thumb = src.replace(/\.webp$/i, "-720.webp");
        img.srcset = thumb + " 720w, " + src + " 1200w";
        img.sizes = "(max-width: 760px) 220px, 260px";
      }
      screens.appendChild(img);
      if (img.complete && img.naturalWidth) {
        img.classList.add("loaded");
        img.classList.remove("loading");
      }
    });
  } else {
    screens.appendChild(el("div", "ph", name.charAt(0)));
  }
  phone.appendChild(screens);
  return { phone, screens };
}

function buildGalleryNav(screens, count) {
  const bar = el("div", "gallery-nav");
  const prev = el("button", "nav-btn", "‹");
  const next = el("button", "nav-btn", "›");
  prev.type = next.type = "button";
  prev.setAttribute("aria-label", "Previous screenshot");
  next.setAttribute("aria-label", "Next screenshot");
  const dots = el("div", "dots");
  const dotEls = Array.from({ length: count }, () => dots.appendChild(el("span", "dot")));
  const go = dir => screens.scrollBy({ left: dir * screens.clientWidth, behavior: reduceMotion() ? "auto" : "smooth" });
  prev.addEventListener("click", () => go(-1));
  next.addEventListener("click", () => go(1));
  const sync = () => {
    const i = Math.round(screens.scrollLeft / screens.clientWidth);
    dotEls.forEach((d, n) => d.classList.toggle("on", n === i));
    prev.disabled = i === 0; next.disabled = i === count - 1;
  };
  screens.addEventListener("scroll", sync, { passive: true });
  sync();
  bar.append(prev, dots, next);
  return bar;
}

/* ---------- Lightbox ---------- */
const lightbox = { shots: [], index: 0, name: "" };
function showLightbox() {
  const img = byId("lb-img");
  img.src = lightbox.shots[lightbox.index];
  img.alt = lightbox.name + " screenshot " + (lightbox.index + 1);
  const many = lightbox.shots.length > 1;
  byId("lb-prev").hidden = byId("lb-next").hidden = !many;
}
function openLightbox(project, index) {
  Object.assign(lightbox, { shots: project.shots, index, name: project.name });
  showLightbox();
  byId("lightbox").showModal();
}
function stepLightbox(dir) {
  const n = lightbox.shots.length;
  lightbox.index = (lightbox.index + dir + n) % n;
  showLightbox();
}
function initLightbox() {
  const dlg = byId("lightbox");
  byId("lb-prev").addEventListener("click", () => stepLightbox(-1));
  byId("lb-next").addEventListener("click", () => stepLightbox(1));
  byId("lb-close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", e => { if (e.target === dlg || e.target.classList.contains("lb")) dlg.close(); });
  dlg.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });
}

/* ---------- Sections ---------- */
function renderHero(profile, projects) {
  byId("h-title").textContent = profile.headline;
  byId("h-intro").textContent = profile.intro;
  byId("h-stack").textContent = profile.stack;
  const cta = byId("h-cta");
  const primary = el("a", "btn primary", "View my work"); primary.href = "#work";
  cta.appendChild(primary);
  if (profile.cv) { const a = el("a", "btn", "Download CV"); a.href = profile.cv; a.download = ""; cta.appendChild(a); }
  const mail = el("a", "btn", "Email me"); mail.href = "mailto:" + profile.email; cta.appendChild(mail);
  if (profile.linkedin) {
    const li = el("a", "btn icon-btn");
    setLinkedInLink(li, profile.linkedin, "LinkedIn");
    li.target = "_blank"; li.rel = "noopener me";
    cta.appendChild(li);
  }

  const host = byId("h-phone");
  if (profile.photo) {
    const frame = el("div", "photo-frame");
    const img = el("img", "photo");
    img.src = profile.photo; img.alt = profile.name;
    img.width = 280; img.height = 350;               // reserves space so the page doesn't jump while loading
    img.decoding = "async"; img.fetchPriority = "high";
    img.style.objectPosition = profile.photoPosition || "50% 25%";
    frame.appendChild(img);
    host.classList.add("has-photo");
    host.appendChild(frame);
  } else {
    const lead = projects.find(p => p.shots.length) || projects[0];
    host.appendChild(buildPhone(lead && lead.shots.length ? [lead.shots[0]] : [], lead ? lead.name : "U").phone);
  }
}

function renderProject(p) {
  const article = el("article", "project");
  const stage = el("div", "stage");
  stage.style.setProperty("--tint", p.color || "var(--accent)");
  const col = el("div");
  const { phone, screens } = buildPhone(p.shots, p.name);
  screens.addEventListener("click", e => {
    if (e.target.tagName === "IMG") openLightbox(p, [...screens.children].indexOf(e.target));
  });
  col.appendChild(phone);
  if (p.shots.length > 1) col.appendChild(buildGalleryNav(screens, p.shots.length));
  stage.appendChild(col);

  const info = el("div", "info");
  info.style.setProperty("--t", p.color || "var(--accent)");
  const title = el("div", "title");
  const badge = el("span", "badge");
  if (p.icon) { const i = el("img"); i.src = p.icon; i.alt = ""; badge.appendChild(i); } else { badge.textContent = p.name.charAt(0); }
  title.append(badge, el("h3", "", p.name));
  info.append(title, el("p", "role", p.role), el("p", "", p.summary));
  const pts = el("ul"); p.points.forEach(t => pts.appendChild(el("li", "", t))); info.appendChild(pts);
  const tags = el("ul", "tags"); p.tags.forEach(t => tags.appendChild(el("li", "", t))); info.appendChild(tags);

  const hasLinks = p.links && p.links.length;
  if (p.caseStudy || hasLinks || p.note) {
    const actions = el("div", "actions");
    if (p.caseStudy) {
      const b = el("button", "btn primary", "Read case study");
      b.type = "button";
      b.addEventListener("click", () => openCase(p));
      actions.appendChild(b);
    }
    (p.links || []).forEach(l => {
      const a = el("a", "btn", l.label);
      a.href = l.url; a.target = "_blank"; a.rel = "noopener"; actions.appendChild(a);
    });
    if (!hasLinks && p.note) actions.appendChild(el("span", "note", p.note));
    info.appendChild(actions);
  }
  article.append(stage, info);
  return article;
}

function renderCompany(c) {
  const card = el("div", "company");
  const head = el("div", "company-head");
  const left = el("div");
  const titleRow = el("div", "company-title");
  if (c.logo) {
    const img = el("img", "company-logo");
    img.src = c.logo; img.alt = c.name + " logo";
    img.width = 44; img.height = 44;
    img.loading = "lazy"; img.decoding = "async";
    titleRow.appendChild(img);
  }
  titleRow.appendChild(el("h3", "", c.name));
  left.append(titleRow, el("p", "meta", c.role + " · " + c.period));
  head.appendChild(left);
  if (c.link) {
    const a = el("a", "btn", "Visit"); a.href = c.link; a.target = "_blank"; a.rel = "noopener";
    head.appendChild(a);
  }
  card.appendChild(head);
  if (c.about) {
    const about = el("div", "company-about");
    about.append(el("p", "company-about-label", "About the company"), el("p", "", c.about));
    card.appendChild(about);
  }
  if (c.summary) card.appendChild(el("p", "company-summary", c.summary));
  if (c.stack && c.stack.length) {
    const tags = el("ul", "tags");
    c.stack.forEach(t => tags.appendChild(el("li", "", t)));
    card.appendChild(tags);
  }
  if (c.projects && c.projects.length) {
    const grid = el("div", "mini-projects");
    c.projects.forEach(p => {
      const item = el("article", "mini-project");
      const titleRow = el("div", "mini-project-title");
      if (p.logo) {
        const img = el("img", "mini-project-logo");
        img.src = p.logo; img.alt = p.name + " logo";
        img.width = 32; img.height = 32; img.loading = "lazy"; img.decoding = "async";
        titleRow.appendChild(img);
      }
      titleRow.appendChild(el("h4", "", p.name));
      item.appendChild(titleRow);
      if (p.summary) item.appendChild(el("p", "", p.summary));
      if (p.tags && p.tags.length) {
        const tags = el("ul", "tags");
        p.tags.forEach(t => tags.appendChild(el("li", "", t)));
        item.appendChild(tags);
      }
      if (p.links && p.links.length) {
        const actions = el("div", "actions");
        p.links.forEach(l => {
          const a = el("a", "btn", l.label); a.href = l.url; a.target = "_blank"; a.rel = "noopener";
          actions.appendChild(a);
        });
        item.appendChild(actions);
      }
      grid.appendChild(item);
    });
    card.appendChild(grid);
  }
  return card;
}

function renderCompanies(companies) {
  const host = byId("companies");
  companies.forEach(c => host.appendChild(renderCompany(c)));
}

function renderAbout(profile, experience) {
  byId("about-text").textContent = profile.about;
  const list = byId("timeline");
  experience.forEach(x => {
    const li = el("li");
    li.append(el("h3", "", x.role), el("p", "meta", x.org + " · " + x.period), el("p", "", x.text));
    list.appendChild(li);
  });
}

function renderSkills(groups) {
  const host = byId("skill-groups");
  Object.entries(groups).forEach(([name, items]) => {
    const box = el("div");
    box.appendChild(el("h3", "", name));
    const ul = el("ul", "tags"); items.forEach(t => ul.appendChild(el("li", "", t)));
    box.appendChild(ul); host.appendChild(box);
  });
}

function renderContact(profile) {
  const host = byId("links");
  const items = [["Email me", "mailto:" + profile.email, true], ["GitHub", profile.github], ["LinkedIn", profile.linkedin]];
  if (profile.cv) items.splice(1, 0, ["Download CV", profile.cv]);
  items.forEach(([label, href, primary]) => {
    const a = el("a", "btn" + (primary ? " primary" : ""));
    a.href = href;
    if (label === "LinkedIn") { setLinkedInLink(a, href, label); a.classList.add("icon-btn"); }
    else a.textContent = label;
    if (href.startsWith("http")) { a.target = "_blank"; a.rel = "noopener" + (label === "LinkedIn" ? " me" : ""); }
    host.appendChild(a);
  });
}

function renderSocial(profile) {
  setLinkedInLink(byId("nav-linkedin"), profile.linkedin);
  setLinkedInLink(byId("foot-linkedin"), profile.linkedin);
}

/* ---------- Case studies ---------- */
const slugify = name => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function openCase(project) {
  const c = project.caseStudy;
  const body = byId("case-body");
  body.innerHTML = "";
  body.append(el("p", "role", project.role), el("h2", "", project.name + ": case study"));
  const section = (title, ...nodes) => {
    const s = el("section", "case-section");
    s.append(el("h3", "", title), ...nodes);
    body.appendChild(s);
  };
  section("The problem", el("p", "", c.problem));
  section("My role", el("p", "", c.role));
  section("Key decisions", ...c.decisions.map(d => {
    const item = el("div", "decision");
    item.append(el("h4", "", d.title), el("p", "", d.text));
    return item;
  }));
  if (c.result) section("Result", el("p", "", c.result));
  const tags = el("ul", "tags");
  project.tags.forEach(t => tags.appendChild(el("li", "", t)));
  section("Built with", tags);
  byId("case").showModal();
  history.replaceState(null, "", "#case-" + slugify(project.name));
}

function initCase(projects) {
  const dlg = byId("case");
  byId("case-close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", () => {
    if (location.hash.startsWith("#case-")) history.replaceState(null, "", location.pathname + location.search);
  });
  const match = projects.find(p => p.caseStudy && "#case-" + slugify(p.name) === location.hash);
  if (match) openCase(match);
}

/* ---------- Contact form ---------- */
/* Sending options, in order: Web3Forms (web3formsKey), Formspree (formEndpoint), or the visitor's email app. */
async function sendMessage(profile, data) {
  if (profile.web3formsKey) {
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        access_key: profile.web3formsKey,
        subject: "Portfolio message from " + data.name,
        from_name: "Portfolio website",
        name: data.name, email: data.email, message: data.message
      })
    });
    const out = await res.json();
    if (!res.ok || !out.success) throw new Error(out.message || "Request failed");
    return true;
  }
  if (profile.formEndpoint) {
    const res = await fetch(profile.formEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error("Request failed");
    return true;
  }
  return false;                                      // nothing configured
}

function initForm(profile) {
  const form = byId("contact-form");
  const status = byId("form-status");
  const button = form.querySelector("button");
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form));
    if (data._gotcha) return;                        // spam trap: real visitors never fill this field
    button.disabled = true;
    status.textContent = "Sending…";
    try {
      const sent = await sendMessage(profile, data);
      if (sent) {
        form.reset();
        status.textContent = "Thanks, your message was sent. I’ll reply by email.";
      } else {                                       // fallback: open the visitor's email app
        const body = data.message + "\n\n" + data.name + " (" + data.email + ")";
        location.href = "mailto:" + profile.email + "?subject=" + encodeURIComponent("Portfolio message from " + data.name) + "&body=" + encodeURIComponent(body);
        status.textContent = "Opening your email app…";
      }
    } catch (err) {
      status.textContent = "The message could not be sent. Please email " + profile.email + " instead.";
    }
    button.disabled = false;
  });
}

/* ---------- Theme and nav ---------- */
function initTheme() {
  const btn = byId("theme");
  const root = document.documentElement;
  const apply = t => { root.dataset.theme = t; btn.textContent = t === "dark" ? "Light" : "Dark"; };
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  apply(saved || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  btn.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.classList.add("theme-anim");                // smooth color change, removed right after
    setTimeout(() => root.classList.remove("theme-anim"), 350);
    apply(next);
    try { localStorage.setItem("theme", next); } catch (e) {}
  });
}

function initNavHighlight() {
  const links = [...document.querySelectorAll("#nav a")];
  const sections = links.map(a => document.querySelector(a.getAttribute("href")));
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      links.forEach(a => a.removeAttribute("aria-current"));
      const i = sections.indexOf(en.target);
      if (i > -1) links[i].setAttribute("aria-current", "true");
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  sections.forEach(s => s && io.observe(s));
}

/* ---------- Scroll reveal: each item fades up once, then the observer lets go of it ---------- */
function initReveal() {
  if (!("IntersectionObserver" in window) || reduceMotion()) return;
  const targets = document.querySelectorAll("main h2, .project .stage, .project .info, .company, .about > *, .timeline li, .skills > div, .contact-grid > *");
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      io.unobserve(en.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  targets.forEach(t => {
    t.classList.add("reveal");
    t.style.setProperty("--i", Math.min([...t.parentElement.children].indexOf(t), 5));
    io.observe(t);
  });
}

/* ---------- Custom cursor (mouse devices only; phones and tablets never load it) ---------- */
function initCursor(profile) {
  if (profile.customCursor === false) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const root = document.documentElement;
  const dot = el("div", "cursor-dot");
  const ring = el("div", "cursor-ring", "<i></i>");
  document.body.append(ring, dot);

  const ease = reduceMotion() ? 1 : 0.18;
  let x = 0, y = 0, rx = 0, ry = 0, frame = 0, seen = false;
  const INTERACTIVE = "a, button, [role=button], summary";
  let lastMove = 0;

  function tick() {
    rx += (x - rx) * ease;
    ry += (y - ry) * ease;
    dot.style.transform = "translate3d(" + x + "px," + y + "px,0)";
    ring.style.transform = "translate3d(" + rx + "px," + ry + "px,0)";
    frame = (Math.abs(x - rx) > 0.1 || Math.abs(y - ry) > 0.1) ? requestAnimationFrame(tick) : 0;
  }

  document.addEventListener("pointermove", e => {
    const now = performance.now();
    if (now - lastMove < 16) return;
    lastMove = now;

    const mouse = e.pointerType === "mouse";
    root.classList.toggle("cursor-out", !mouse);
    if (!mouse) return;
    x = e.clientX; y = e.clientY;
    if (!seen) { seen = true; rx = x; ry = y; }
    const t = e.target;
    root.classList.toggle("cursor-on", !t.closest("dialog, input, textarea, select"));
    ring.classList.toggle("link", !!t.closest(INTERACTIVE));
    ring.classList.toggle("view", !!t.closest(".screens img"));
    if (!frame) frame = requestAnimationFrame(tick);
  }, { passive: true });

  document.addEventListener("pointerdown", () => ring.classList.add("down"));
  document.addEventListener("pointerup", () => ring.classList.remove("down"));
  root.addEventListener("mouseleave", () => root.classList.add("cursor-out"));
  root.addEventListener("mouseenter", () => root.classList.remove("cursor-out"));

  document.querySelectorAll("dialog").forEach(d => {
    d.addEventListener("open", () => root.classList.add("cursor-out"));
    d.addEventListener("close", () => root.classList.remove("cursor-out"));
  });
}

/* ---------- Ambient starfield: static stars everywhere, a few twinkle on capable devices ---------- */
function initBackground(profile) {
  const bg = document.querySelector(".bg");
  if (!bg) return;
  const n = navigator;
  const weak = (n.connection && n.connection.saveData) ||
    (n.hardwareConcurrency && n.hardwareConcurrency <= 4) ||
    (n.deviceMemory && n.deviceMemory <= 4);
  const animate = profile.twinkle !== false && !reduceMotion() && !weak;

  let seed = 0x9e3779b9;                             // seeded so the layout is stable between loads
  const rand = () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const w = window.innerWidth, h = window.innerHeight;
  const count = Math.max(18, Math.min(48, Math.round((w * h) / 26000)));
  const cols = Math.max(3, Math.round(Math.sqrt(count * (w / h))));
  const rows = Math.max(3, Math.ceil(count / cols));

  // Jittered grid: even spread with natural-looking randomness (no clustering).
  let made = 0;
  outer: for (let ry = 0; ry < rows; ry++) {
    for (let rx = 0; rx < cols; rx++) {
      if (made >= count) break outer;
      const star = el("i", "star");
      if (rand() < 0.28) star.classList.add("n");       // a few neutral stars for variety
      star.style.setProperty("--s", (2 + rand() * 4).toFixed(2) + "px");
      star.style.setProperty("--o", (0.6 + rand() * 0.4).toFixed(2));
      star.style.left = (((rx + 0.15 + rand() * 0.7) / cols) * 100).toFixed(2) + "%";
      star.style.top = (((ry + 0.15 + rand() * 0.7) / rows) * 100).toFixed(2) + "%";
      if (animate && rand() < 0.28) {
        star.classList.add("t");
        star.style.setProperty("--dur", (6 + rand() * 6).toFixed(1) + "s");
        star.style.setProperty("--delay", (-rand() * 10).toFixed(1) + "s");
      }
      bg.appendChild(star);
      made++;
    }
  }
}

/* ---------- Start ---------- */
renderHero(PROFILE, PROJECTS);
PROJECTS.forEach(p => byId("projects").appendChild(renderProject(p)));
renderCompanies(COMPANIES);
renderAbout(PROFILE, EXPERIENCE);
renderSkills(SKILLS);
renderContact(PROFILE);
renderSocial(PROFILE);
byId("yr").textContent = new Date().getFullYear();
initReveal(); initCursor(PROFILE); initBackground(PROFILE); initLightbox(); initCase(PROJECTS); initForm(PROFILE); initTheme(); initNavHighlight();
