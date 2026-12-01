document.addEventListener("DOMContentLoaded", () => {

  // ──────────────────────────────────────────────────────────
  //  HELPERS
  // ──────────────────────────────────────────────────────────

  function esc(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeUrl(raw) {
    const val = String(raw ?? "").trim();
    if (!val) return "#";
    if (val.startsWith("/") || val.startsWith("#")) return val;
    try {
      const u = new URL(val, window.location.origin);
      if (u.protocol === "http:" || u.protocol === "https:" || u.protocol === "mailto:") {
        return val;
      }
    } catch {}
    return "#";
  }

  /** Converts "2025-07" -> formatted string according to settings.dateFormat */
  function formatDate(raw, dateFormat = "MMM yyyy") {
    if (!raw) return "";
    const s = String(raw).trim();
    if (s === "Present") return "Present";
    if (/^[A-Za-z]/.test(s)) return s;
    if (/^\d{4}-\d{2}$/.test(s)) {
      if (dateFormat === "yyyy-MM") return s;
      const [y, m] = s.split("-").map(Number);
      if (dateFormat === "yyyy") return String(y);
      const monthStyle = dateFormat === "MMMM yyyy" ? "long" : "short";
      return new Date(y, m - 1).toLocaleDateString("en-US", { month: monthStyle, year: "numeric" });
    }
    return s;
  }

  // ──────────────────────────────────────────────────────────
  //  MOBILE HAMBURGER
  // ──────────────────────────────────────────────────────────
  const hamburger = document.getElementById("nav-hamburger");
  const mobileMenu = document.getElementById("mobile-menu");

  if (hamburger && mobileMenu) {
    hamburger.addEventListener("click", () => {
      const isOpen = !mobileMenu.classList.contains("hidden");
      mobileMenu.classList.toggle("hidden", isOpen);
      hamburger.setAttribute("aria-expanded", String(!isOpen));
    });
    mobileMenu.addEventListener("click", (e) => {
      if (e.target.closest("a")) {
        mobileMenu.classList.add("hidden");
        hamburger.setAttribute("aria-expanded", "false");
      }
    });
  }

  // ──────────────────────────────────────────────────────────
  //  SCROLL SPY — active nav link
  // ──────────────────────────────────────────────────────────
  function initScrollSpy() {
    const navLinks = document.querySelectorAll('#main-nav .nav-link[href^="#"]');
    if (navLinks.length && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              navLinks.forEach((l) =>
                l.classList.toggle("active", l.getAttribute("href") === `#${e.target.id}`)
              );
            }
          });
        },
        { rootMargin: "-64px 0px -60% 0px", threshold: 0 }
      );
      document.querySelectorAll("main section[id], header#hero").forEach((s) => io.observe(s));
    }
  }

  initScrollSpy();

  // ──────────────────────────────────────────────────────────
  //  LIVE DRAFT PREVIEW OVERRIDE (only when Admin Preview is enabled)
  // ──────────────────────────────────────────────────────────
  function getPreviewOverride() {
    if (localStorage.getItem("oxp_portfolio_preview_enabled") !== "true") return null;
    try {
      const raw = localStorage.getItem("oxp_portfolio_preview");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function showPreviewBanner() {
    if (document.getElementById("preview-override-banner")) return;
    const banner = document.createElement("div");
    banner.id = "preview-override-banner";
    banner.className = "fixed bottom-4 right-4 z-50 flex items-center gap-3 px-4 py-2.5 rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold shadow-xl border border-white/10 dark:border-black/10";
    banner.innerHTML = `
      <span class="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
      <span>Live Draft Preview</span>
      <a href="/admin/" class="underline underline-offset-2 opacity-90 hover:opacity-100">Admin</a>
      <button type="button" id="exit-preview-btn" class="px-2 py-0.5 rounded-full bg-white/15 dark:bg-black/10 hover:bg-white/25 dark:hover:bg-black/20">Exit</button>
    `;
    document.body.appendChild(banner);
    document.getElementById("exit-preview-btn")?.addEventListener("click", () => {
      localStorage.setItem("oxp_portfolio_preview_enabled", "false");
      location.reload();
    });
  }

  function renderPortfolio(data) {
    const settings = data.settings || {};
    const dateFmt = settings.dateFormat || "MMM yyyy";
    const titles = data.sectionTitles || {};

    if (settings.primaryColor) {
      document.documentElement.style.setProperty("--portfolio-primary", settings.primaryColor);
    }
    if (settings.accentColor) {
      document.documentElement.style.setProperty("--portfolio-accent", settings.accentColor);
    }
    if (settings.enableDarkMode === false) {
      document.querySelectorAll(".theme-toggle-btn").forEach((btn) => btn.classList.add("hidden"));
      if (window.__portfolioTheme) {
        window.__portfolioTheme.setTheme(false, { instant: true, persist: false });
      }
    }

    if (data.seo) {
      if (data.seo.title) document.title = data.seo.title;
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc && data.seo.description) metaDesc.setAttribute("content", data.seo.description);
      const metaKeywords = document.querySelector('meta[name="keywords"]');
      if (metaKeywords && data.seo.keywords) metaKeywords.setAttribute("content", data.seo.keywords);
    }

    const navConfig = data.navigation || {};
    const navBrand = document.getElementById("nav-brand");
    if (navBrand && navConfig.brand) {
      navBrand.textContent = navConfig.brand;
    }

    const navItems = Array.isArray(navConfig.links) ? navConfig.links : [];
    const blogBtn = navConfig.blogButton || {
      label: "Blog (Coming Soon)",
      disabled: true,
      title: "Blog is currently under construction",
    };

    const desktopNav = document.getElementById("desktop-nav-links");
    if (desktopNav) {
      const blogEl = blogBtn.disabled
        ? `<span class="nav-blog-btn opacity-55 cursor-not-allowed" aria-disabled="true" title="${esc(blogBtn.title || "")}">${esc(blogBtn.label)}</span>`
        : `<a href="${esc(safeUrl(blogBtn.href || "/blog/"))}" class="nav-blog-btn">${esc(blogBtn.label)}</a>`;
      desktopNav.innerHTML = `
        ${navItems.map((item) => `<li><a href="${esc(safeUrl(item.href))}" class="nav-link">${esc(item.label)}</a></li>`).join("")}
        <li>${blogEl}</li>
      `;
    }

    const mobileNav = document.getElementById("mobile-nav-links");
    if (mobileNav) {
      const mobileBlogEl = blogBtn.disabled
        ? `<span class="nav-link mobile-nav-link opacity-55 cursor-not-allowed" aria-disabled="true" title="${esc(blogBtn.title || "")}">${esc(blogBtn.label)}</span>`
        : `<a href="${esc(safeUrl(blogBtn.href || "/blog/"))}" class="nav-link mobile-nav-link">${esc(blogBtn.label)}</a>`;
      mobileNav.innerHTML = `
        ${navItems.map((item) => `<li><a href="${esc(safeUrl(item.href))}" class="nav-link mobile-nav-link">${esc(item.label)}</a></li>`).join("")}
        <li>${mobileBlogEl}</li>
      `;
    }

    initScrollSpy();

    // HERO
    const hero = document.getElementById("hero");
    const profile = data.profile || {};
    const photo = profile.photo || {};
    const heroCta = data.heroCta || {};
    const primaryCta = heroCta.primary || { label: "View Projects ↓", href: "#projects" };
    const secondaryCta = heroCta.secondary || {
      label: "Blog (Coming Soon)",
      disabled: true,
      title: "Blog is currently under construction",
    };

    if (hero) {
      const objPos = photo.objectPosition || "center 92%";
      const scale = photo.scale ?? 1.7;
      const secondaryEl = secondaryCta.disabled
        ? `<span class="hero-btn-secondary opacity-55 cursor-not-allowed" aria-disabled="true" title="${esc(secondaryCta.title || "")}">${esc(secondaryCta.label)}</span>`
        : `<a href="${esc(safeUrl(secondaryCta.href || "/blog/"))}" class="hero-btn-secondary">${esc(secondaryCta.label)}</a>`;
      hero.innerHTML = `
        <div class="hero-content">
          <div class="profile-ring">
            <div class="w-36 h-36 rounded-full overflow-hidden relative bg-zinc-200 dark:bg-zinc-800">
              <img
                src="${esc(photo.src)}"
                alt="${esc(photo.alt || profile.name)}"
                width="144"
                height="144"
                class="w-full h-full object-cover"
                style="object-position: ${esc(objPos)}; transform: scale(${esc(scale)});"
              />
            </div>
          </div>
          <h1 class="hero-name">${esc(profile.name)}</h1>
          <p class="hero-role">${esc(profile.role)}</p>
          <p class="hero-summary">${esc(profile.summary)}</p>
          <div class="hero-cta">
            <a href="${esc(safeUrl(primaryCta.href))}" class="hero-btn-primary">${esc(primaryCta.label)}</a>
            ${secondaryEl}
          </div>
        </div>
      `;
    }

    // PERSONAL DETAILS
    const personal = document.getElementById("personal");
    const pd = data.personalDetails || {};
    if (personal) {
      personal.innerHTML = `
        <h2 class="sidebar-heading">${esc(titles.personal || "Personal Details")}</h2>
        <ul class="space-y-2">
          ${pd.email ? `<li class="sidebar-item">
            <span class="sidebar-icon" aria-hidden="true">✉️</span>
            <a href="mailto:${esc(pd.email)}" class="sidebar-link break-all">${esc(pd.email)}</a>
          </li>` : ""}
          ${pd.website ? `<li class="sidebar-item">
            <span class="sidebar-icon" aria-hidden="true">🌐</span>
            <a href="${esc(safeUrl(pd.website))}" target="_blank" rel="noopener noreferrer" class="sidebar-link break-all">${esc(pd.website)}</a>
          </li>` : ""}
          ${pd.phone ? `<li class="sidebar-item">
            <span class="sidebar-icon" aria-hidden="true">📞</span>
            <span>${esc(pd.phone)}</span>
          </li>` : ""}
          ${pd.address ? `<li class="sidebar-item">
            <span class="sidebar-icon" aria-hidden="true">📍</span>
            <span>${esc(pd.address)}</span>
          </li>` : ""}
        </ul>
      `;
    }

    // SOCIALS
    const socials = document.getElementById("socials");
    if (socials) {
      socials.innerHTML = `
        <h2 class="sidebar-heading">${esc(titles.socials || "Socials")}</h2>
        <ul class="flex flex-col gap-3">
          ${(data.socials || []).map((s) => `
            <li class="flex items-center gap-3">
              ${s.icon ? `<img src="${esc(s.icon)}" alt="" width="20" height="20" loading="lazy" class="w-5 h-5 object-contain rounded shrink-0"/>` : ""}
              <a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer" class="sidebar-link text-sm font-medium">
                ${esc(s.platform)} <span class="text-gray-600 dark:text-zinc-400 font-normal">— ${esc(s.handle)}</span>
              </a>
            </li>
          `).join("")}
        </ul>
      `;
    }

    // LANGUAGES
    const languages = document.getElementById("languages");
    if (languages) {
      languages.innerHTML = `
        <h2 class="sidebar-heading">${esc(titles.languages || "Languages")}</h2>
        <ul class="flex flex-wrap gap-2">
          ${(data.languages || []).map((l) => `
            <li class="tag-indigo text-xs">${esc(l.name)} <span class="opacity-80">· ${esc(l.proficiency)}</span></li>
          `).join("")}
        </ul>
      `;
    }

    // HOBBIES
    const hobbies = document.getElementById("hobbies");
    if (hobbies) {
      hobbies.innerHTML = `
        <h2 class="sidebar-heading">${esc(titles.hobbies || "Hobbies")}</h2>
        <ul class="flex flex-wrap gap-2">
          ${(data.hobbies || []).map((h) => `<li class="tag-blue text-xs">${esc(h)}</li>`).join("")}
        </ul>
      `;
    }

    // EXPERIENCE
    const experience = document.getElementById("experience");
    if (experience) {
      experience.innerHTML = `
        <h2 class="section-title">${esc(titles.experience || "Experience")}</h2>
        <div class="space-y-5">
          ${(data.experience || []).map((exp) => `
            <div class="premium-card">
              <div class="flex items-start gap-4 mb-4">
                ${exp.logo
                  ? `<img src="${esc(exp.logo)}" alt="${esc(exp.company)} logo" width="44" height="44" loading="lazy" class="w-11 h-11 rounded-xl object-contain bg-white dark:bg-zinc-800 p-1 shadow-sm shrink-0"/>`
                  : `<div class="w-11 h-11 rounded-xl bg-gray-100 dark:bg-zinc-800 p-1 flex items-center justify-center shrink-0 shadow-sm border border-gray-200 dark:border-zinc-700"><span class="text-xl" aria-hidden="true">💼</span></div>`
                }
                <div>
                  <h3 class="text-lg font-bold text-gray-900 dark:text-white leading-tight">${esc(exp.role)}</h3>
                  <p class="text-slate-700 dark:text-zinc-300 text-sm font-semibold">${esc(exp.company)}</p>
                </div>
              </div>
              <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-zinc-400 mb-3 font-medium">
                <span><span aria-hidden="true">📍</span> ${esc(exp.location)}</span>
                <span><span aria-hidden="true">🗓</span> ${esc(formatDate(exp.startDate, dateFmt))} – ${esc(formatDate(exp.endDate, dateFmt))}</span>
              </div>
              <p class="text-gray-800 dark:text-zinc-300 text-base leading-relaxed mb-3">${esc(exp.summary)}</p>
              <ul class="space-y-1.5">
                ${(exp.highlights || []).map((h) => `
                  <li class="flex items-start gap-2 text-base text-gray-800 dark:text-zinc-300">
                    <span class="text-slate-600 dark:text-zinc-400 shrink-0 mt-0.5" aria-hidden="true">▸</span>
                    <span>${esc(h)}</span>
                  </li>
                `).join("")}
              </ul>
            </div>
          `).join("")}
        </div>
      `;
    }

    // EDUCATION
    const education = document.getElementById("education");
    if (education) {
      education.innerHTML = `
        <h2 class="section-title">${esc(titles.education || "Education")}</h2>
        <div class="space-y-4">
          ${(data.education || []).map((edu) => `
            <div class="premium-card flex items-start gap-4">
              ${edu.logo
                ? `<img src="${esc(edu.logo)}" alt="${esc(edu.institution)} logo" width="48" height="48" loading="lazy" class="w-12 h-12 rounded-xl object-contain bg-white dark:bg-zinc-800 p-1.5 shadow-sm shrink-0"/>`
                : `<div class="w-12 h-12 rounded-xl bg-gray-100 dark:bg-zinc-800 p-1.5 flex items-center justify-center shrink-0 shadow-sm"><span class="text-xl" aria-hidden="true">🏛️</span></div>`
              }
              <div>
                <h3 class="text-base font-bold text-gray-900 dark:text-white">${esc(edu.institution)}</h3>
                <p class="text-slate-700 dark:text-zinc-300 text-sm font-medium mt-0.5">${esc(edu.degree)}</p>
                <p class="text-xs text-gray-600 dark:text-zinc-400 mt-1.5">
                  <span aria-hidden="true">🗓</span> ${esc(formatDate(edu.startDate, dateFmt))} – ${esc(formatDate(edu.endDate, dateFmt))}
                  &nbsp;·&nbsp;
                  <span aria-hidden="true">📍</span> ${esc(edu.location)}
                </p>
              </div>
            </div>
          `).join("")}
        </div>
      `;
    }

    // PROJECTS
    const projects = document.getElementById("projects");
    if (projects) {
      projects.innerHTML = `
        <h2 class="section-title">${esc(titles.projects || "Projects")}</h2>
        <div class="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          ${(data.projects || []).map((proj) => `
            <article class="project-card flex flex-col">
              <div class="project-img-wrap overflow-hidden aspect-[16/10] bg-zinc-100 dark:bg-zinc-800">
                <img src="${esc(proj.coverImage?.src)}" alt="${esc(proj.coverImage?.alt || proj.title)}" width="600" height="375" loading="lazy"
                  class="w-full h-full object-cover project-img"/>
              </div>
              <div class="p-5 flex flex-col gap-3 flex-grow">
                <h3 class="text-base font-bold text-gray-900 dark:text-white">${esc(proj.title)}</h3>
                <p class="text-gray-700 dark:text-zinc-300 text-sm leading-relaxed flex-grow">${esc(proj.summary)}</p>
                <ul class="flex flex-wrap gap-1.5">
                  ${(proj.tags || []).map((t) => `<li class="tag-indigo text-xs">${esc(t)}</li>`).join("")}
                </ul>
                <div class="flex gap-2 pt-1 flex-wrap">
                  ${(proj.links || []).map((l) => `
                    <a href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener noreferrer" class="project-link">
                      ${esc(l.label)} <span aria-hidden="true" class="ml-1">↗</span>
                    </a>
                  `).join("")}
                </div>
              </div>
            </article>
          `).join("")}
        </div>
      `;
    }

    // SKILLS
    const skills = document.getElementById("skills");
    if (skills) {
      skills.innerHTML = `
        <h2 class="section-title">${esc(titles.skills || "Skills & Expertise")}</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          ${(data.skills || []).map((group) => `
            <div class="space-y-3">
              <h3 class="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <span aria-hidden="true">${esc(group.icon)}</span> ${esc(group.category)}
              </h3>
              <ul class="flex flex-wrap gap-2">
                ${(group.items || []).map((s) => `<li class="skill-pill">${esc(s)}</li>`).join("")}
              </ul>
            </div>
          `).join("")}
        </div>
      `;
    }

    // COURSES
    const courses = document.getElementById("courses");
    if (courses) {
      courses.innerHTML = `
        <h2 class="section-title">${esc(titles.courses || "Courses & Certifications")}</h2>
        <div class="space-y-4">
          ${(data.courses || []).map((c) => `
            <div class="premium-card flex items-start gap-4">
              <div class="course-icon shrink-0" aria-hidden="true">🎓</div>
              <div class="flex-1 min-w-0">
                <h3 class="text-base font-bold text-gray-900 dark:text-white">${esc(c.title)}</h3>
                <p class="text-slate-700 dark:text-zinc-300 text-sm font-medium mt-0.5">${esc(c.provider)}</p>
                <p class="text-xs text-gray-600 dark:text-zinc-400 mt-1">
                  <span aria-hidden="true">🗓</span> ${esc(formatDate(c.startDate, dateFmt))} – ${esc(formatDate(c.endDate, dateFmt))}
                </p>
              </div>
            </div>
          `).join("")}
        </div>
      `;
    }

    // FOOTER
    const footer = document.getElementById("site-footer");
    if (footer) {
      const customText = data.footer?.text?.trim();
      footer.innerHTML = customText
        ? `<p>${esc(customText)}</p>`
        : `<p>© ${new Date().getFullYear()} ${esc(profile.name)} — All rights reserved.</p>`;
    }
  }

  const previewData = getPreviewOverride();
  if (previewData) {
    showPreviewBanner();
    renderPortfolio(previewData);
  }
});
