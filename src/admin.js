(() => {
  const PREVIEW_KEY = "oxp_portfolio_preview";
  const PREVIEW_ENABLED_KEY = "oxp_portfolio_preview_enabled";
  const GITHUB_CFG_KEY = "oxp_github_sync_cfg";
  const GITHUB_TOKEN_SESSION_KEY = "oxp_github_sync_token";

  const KNOWN_FALLBACK_ASSETS = [
    { path: "/assets/icons/instagram.svg", folder: "icons", name: "instagram.svg" },
    { path: "/assets/icons/linkedin.svg", folder: "icons", name: "linkedin.svg" },
    { path: "/assets/icons/tiktok.svg", folder: "icons", name: "tiktok.svg" },
    { path: "/assets/icons/twitter.svg", folder: "icons", name: "twitter.svg" },
    { path: "/assets/logos/AOU.png", folder: "logos", name: "AOU.png" },
    { path: "/assets/logos/may.png", folder: "logos", name: "may.png" },
    { path: "/assets/logos/oxpam.jpeg", folder: "logos", name: "oxpam.jpeg" },
    { path: "/assets/logos/ui.jpeg", folder: "logos", name: "ui.jpeg" },
    { path: "/assets/projects/aura.jpg", folder: "projects", name: "aura.jpg" },
    { path: "/assets/projects/cnn2.png", folder: "projects", name: "cnn2.png" },
    { path: "/assets/projects/food.jpg", folder: "projects", name: "food.jpg" },
    { path: "/assets/projects/guess-thumbnail.jpg", folder: "projects", name: "guess-thumbnail.jpg" },
    { path: "/assets/projects/preview.jpg", folder: "projects", name: "preview.jpg" },
  ];

  const SECTIONS = [
    {
      group: "Identity & Shell",
      items: [
        { id: "profile", label: "Profile & Hero" },
        { id: "splash", label: "Splash Intro (/)" },
        { id: "chrome", label: "Navigation, Titles & SEO" },
      ],
    },
    {
      group: "Sidebar",
      items: [
        { id: "personal", label: "Personal Details" },
        { id: "socials", label: "Social Links", count: (d) => d.socials?.length || 0 },
        { id: "languages", label: "Languages & Hobbies", count: (d) => (d.languages?.length || 0) + (d.hobbies?.length || 0) },
      ],
    },
    {
      group: "Portfolio Content",
      items: [
        { id: "experience", label: "Experience", count: (d) => d.experience?.length || 0 },
        { id: "education", label: "Education", count: (d) => d.education?.length || 0 },
        { id: "projects", label: "Projects", count: (d) => d.projects?.length || 0 },
        { id: "skills", label: "Skills & Expertise", count: (d) => d.skills?.length || 0 },
        { id: "courses", label: "Courses & Certs", count: (d) => d.courses?.length || 0 },
      ],
    },
    {
      group: "System & Publishing",
      items: [
        { id: "settings", label: "Theme & Settings" },
        { id: "assets", label: "Assets Library" },
        { id: "json", label: "Raw JSON / Import" },
        { id: "publish", label: "Publish & GitHub Sync" },
      ],
    },
  ];

  const state = {
    data: null,
    originalSnapshot: "",
    activeSection: "profile",
    localApiAvailable: false,
    assets: [...KNOWN_FALLBACK_ASSETS],
    assetCallback: null,
    filterQuery: "",
  };

  // ──────────────────────────────────────────────────────────
  //  UTILITIES
  // ──────────────────────────────────────────────────────────

  function esc(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function normalizeProfile(raw) {
    const d = clone(raw || {});
    d.meta = d.meta || { schemaVersion: "1.0.0", generatedAt: new Date().toISOString().slice(0, 10) };
    d.seo = d.seo || { title: "", description: "", keywords: "" };
    d.splash = d.splash || {
      greeting: "> Hello, World. I build interfaces.",
      displayName: d.profile?.handle || "0xpamilerin",
      title: d.profile?.role || "",
      skills: [],
      ctaLabel: "Enter Portfolio",
      ctaHref: "/portfolio/",
      ctaHint: "View my projects",
      statusText: "Available for hire",
      locationText: d.personalDetails?.address || "",
      version: "v1.0.0",
      codeTopLeft: { name: "0xpamilerin", role: "Frontend Engineer", passion: "Pixel Perfect UI" },
      codeBottomRight: { fromKey: "vision", fromVal: "idea", toKey: "reality", toVal: "shipped" },
    };
    d.navigation = d.navigation || {
      brand: "0xPamilerin",
      links: [
        { label: "Experience", href: "#experience" },
        { label: "Education", href: "#education" },
        { label: "Projects", href: "#projects" },
        { label: "Skills", href: "#skills" },
        { label: "Courses", href: "#courses" },
      ],
      blogButton: {
        label: "Blog (Coming Soon)",
        href: "/blog/",
        disabled: true,
        title: "Blog is currently under construction",
      },
    };
    d.sectionTitles = Object.assign(
      {
        personal: "Personal Details",
        socials: "Socials",
        languages: "Languages",
        hobbies: "Hobbies",
        experience: "Experience",
        education: "Education",
        projects: "Projects",
        skills: "Skills & Expertise",
        courses: "Courses & Certifications",
      },
      d.sectionTitles || {}
    );
    d.profile = d.profile || {};
    d.profile.photo = Object.assign({ src: "", alt: "", objectPosition: "center 92%", scale: 1.7 }, d.profile.photo || {});
    d.heroCta = d.heroCta || {
      primary: { label: "View Projects ↓", href: "#projects" },
      secondary: {
        label: "Blog (Coming Soon)",
        href: "/blog/",
        disabled: true,
        title: "Blog is currently under construction",
      },
    };
    d.personalDetails = Object.assign({ email: "", website: "", phone: "", address: "" }, d.personalDetails || {});
    d.socials = Array.isArray(d.socials) ? d.socials : [];
    d.languages = Array.isArray(d.languages) ? d.languages : [];
    d.hobbies = Array.isArray(d.hobbies) ? d.hobbies : [];
    d.experience = Array.isArray(d.experience) ? d.experience : [];
    d.education = Array.isArray(d.education) ? d.education : [];
    d.projects = Array.isArray(d.projects) ? d.projects : [];
    d.skills = Array.isArray(d.skills) ? d.skills : [];
    d.courses = Array.isArray(d.courses) ? d.courses : [];
    d.footer = Object.assign({ text: "" }, d.footer || {});
    d.settings = Object.assign(
      { primaryColor: "#5B6DFF", accentColor: "#E9ECF8", enableDarkMode: true, dateFormat: "MMM yyyy" },
      d.settings || {}
    );
    return d;
  }

  function getPath(obj, path) {
    return path.split(".").reduce((acc, part) => (acc == null ? undefined : acc[part]), obj);
  }

  function setPath(obj, path, value) {
    const parts = path.split(".");
    let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const k = parts[i];
      if (cur[k] == null || typeof cur[k] !== "object") {
        cur[k] = /^\d+$/.test(parts[i + 1]) ? [] : {};
      }
      cur = cur[k];
    }
    cur[parts[parts.length - 1]] = value;
  }

  function moveArrayItem(arr, index, delta) {
    const target = index + delta;
    if (target < 0 || target >= arr.length) return;
    const [item] = arr.splice(index, 1);
    arr.splice(target, 0, item);
  }

  function isDirty() {
    return JSON.stringify(state.data) !== state.originalSnapshot;
  }

  function syncPreviewStorage() {
    if (localStorage.getItem(PREVIEW_ENABLED_KEY) === "true" && state.data) {
      localStorage.setItem(PREVIEW_KEY, JSON.stringify(state.data));
    }
  }

  function updateStatusBadges() {
    const dirtyBadge = document.getElementById("admin-dirty-badge");
    if (dirtyBadge) {
      dirtyBadge.classList.toggle("hidden", !isDirty());
      dirtyBadge.classList.toggle("inline-flex", isDirty());
    }
    syncPreviewStorage();
  }

  function showToast(message, type = "success") {
    const el = document.getElementById("admin-status-toast");
    if (!el) return;
    const styles = {
      success: "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-500/30",
      error: "bg-rose-50 dark:bg-rose-500/15 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-500/30",
      info: "bg-sky-50 dark:bg-sky-500/15 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-500/30",
    };
    el.className = `rounded-xl px-4 py-3 text-sm font-medium ${styles[type] || styles.info}`;
    el.textContent = message;
    el.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.add("hidden"), 4500);
  }

  // ──────────────────────────────────────────────────────────
  //  FIELD COMPONENT HELPERS
  // ──────────────────────────────────────────────────────────

  function fieldId(path) {
    return "field-" + String(path).replace(/[^a-zA-Z0-9_-]/g, "-");
  }

  function fieldText(label, path, value, { type = "text", placeholder = "", help = "", mono = false } = {}) {
    const id = fieldId(path);
    return `
      <div>
        <label for="${esc(id)}" class="admin-label">${esc(label)}</label>
        <input id="${esc(id)}" type="${esc(type)}" data-bind="${esc(path)}" value="${esc(value ?? "")}" placeholder="${esc(placeholder)}"
          class="admin-input ${mono ? "font-mono text-xs" : ""}" />
        ${help ? `<p class="mt-1 text-[0.6875rem] text-gray-500 dark:text-zinc-400">${esc(help)}</p>` : ""}
      </div>
    `;
  }

  function fieldTextarea(label, path, value, { rows = 3, placeholder = "" } = {}) {
    const id = fieldId(path);
    return `
      <div>
        <label for="${esc(id)}" class="admin-label">${esc(label)}</label>
        <textarea id="${esc(id)}" data-bind="${esc(path)}" rows="${rows}" placeholder="${esc(placeholder)}"
          class="admin-textarea">${esc(value ?? "")}</textarea>
      </div>
    `;
  }

  function fieldAsset(label, path, value, folder = "projects") {
    const id = fieldId(path);
    return `
      <div>
        <label for="${esc(id)}" class="admin-label">${esc(label)}</label>
        <div class="flex items-center gap-2">
          <div class="w-10 h-10 rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-zinc-900 overflow-hidden shrink-0 flex items-center justify-center">
            ${value ? `<img src="${esc(value)}" alt="" class="w-full h-full object-contain" />` : `<span class="text-[0.625rem] text-gray-400">None</span>`}
          </div>
          <input id="${esc(id)}" type="text" data-bind="${esc(path)}" value="${esc(value ?? "")}" placeholder="/assets/..."
            class="admin-input font-mono text-xs" />
          <button type="button" data-pick-asset="${esc(path)}" data-asset-folder="${esc(folder)}"
            class="px-3 py-2 rounded-lg border border-gray-200 dark:border-white/10 text-xs font-semibold whitespace-nowrap hover:bg-gray-100 dark:hover:bg-white/10">
            Browse
          </button>
        </div>
      </div>
    `;
  }

  function itemToolbar(arrayPath, index, length, allowDuplicate = true) {
    return `
      <div class="flex items-center gap-1">
        <button type="button" data-action="move-up" data-array="${esc(arrayPath)}" data-index="${index}" ${index === 0 ? "disabled" : ""}
          class="p-1.5 rounded-lg border border-gray-200 dark:border-white/10 text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-30"
          title="Move up" aria-label="Move item up">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7" /></svg>
        </button>
        <button type="button" data-action="move-down" data-array="${esc(arrayPath)}" data-index="${index}" ${index >= length - 1 ? "disabled" : ""}
          class="p-1.5 rounded-lg border border-gray-200 dark:border-white/10 text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-30"
          title="Move down" aria-label="Move item down">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" /></svg>
        </button>
        ${allowDuplicate ? `
        <button type="button" data-action="duplicate" data-array="${esc(arrayPath)}" data-index="${index}"
          class="p-1.5 rounded-lg border border-gray-200 dark:border-white/10 text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-white/10"
          title="Duplicate" aria-label="Duplicate item">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
        </button>` : ""}
        <button type="button" data-action="remove" data-array="${esc(arrayPath)}" data-index="${index}"
          class="p-1.5 rounded-lg border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15"
          title="Delete" aria-label="Delete item">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3M4 7h16" /></svg>
        </button>
      </div>
    `;
  }

  function stringListEditor(title, arrayPath, items, placeholder = "New item") {
    return `
      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <span class="admin-label mb-0">${esc(title)}</span>
          <button type="button" data-action="add-string" data-array="${esc(arrayPath)}"
            class="text-xs font-semibold px-2.5 py-1 rounded-lg border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/10">
            + Add
          </button>
        </div>
        <div class="space-y-2">
          ${(items || []).map((val, idx) => `
            <div class="flex items-center gap-2">
              <input type="text" data-bind="${esc(arrayPath)}.${idx}" value="${esc(val)}" placeholder="${esc(placeholder)}" class="admin-input text-xs py-1.5" />
              ${itemToolbar(arrayPath, idx, items.length, false)}
            </div>
          `).join("")}
          ${(!items || items.length === 0) ? `<p class="text-xs text-gray-400 dark:text-zinc-500 italic">No entries yet. Click "+ Add" to create one.</p>` : ""}
        </div>
      </div>
    `;
  }

  function sectionHeader(title, subtitle, addAction = null) {
    return `
      <div class="flex flex-wrap items-start justify-between gap-4 pb-5 mb-6 border-b border-gray-200 dark:border-white/10">
        <div>
          <h1 class="text-xl font-bold text-gray-900 dark:text-white">${esc(title)}</h1>
          <p class="text-sm text-gray-500 dark:text-zinc-400 mt-0.5">${esc(subtitle)}</p>
        </div>
        ${addAction ? `
          <button type="button" data-action="${esc(addAction.action)}"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white">
            <span>+ ${esc(addAction.label)}</span>
          </button>
        ` : ""}
      </div>
    `;
  }

  // ──────────────────────────────────────────────────────────
  //  SECTION RENDERERS
  // ──────────────────────────────────────────────────────────

  function renderProfileSection() {
    const p = state.data.profile;
    const cta = state.data.heroCta;
    const posParts = String(p.photo.objectPosition || "center 92%").split(/\s+/);
    const yPct = parseInt(posParts[1], 10);
    const yVal = Number.isFinite(yPct) ? yPct : 92;

    return `
      ${sectionHeader("Profile & Hero", "Edit your name, bio, circular portrait crop, and hero call-to-action buttons.")}
      <div class="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div class="xl:col-span-2 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${fieldText("Full Name", "profile.name", p.name)}
            ${fieldText("Handle", "profile.handle", p.handle)}
          </div>
          ${fieldText("Role / Headline", "profile.role", p.role)}
          ${fieldTextarea("Hero Summary", "profile.summary", p.summary, { rows: 4 })}

          <div class="admin-subcard rounded-xl p-4 space-y-4">
            <h2 class="text-sm font-bold text-gray-900 dark:text-white">Hero Call-to-Action Buttons</h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              ${fieldText("Primary Button Label", "heroCta.primary.label", cta.primary.label)}
              ${fieldText("Primary Button Link", "heroCta.primary.href", cta.primary.href, { mono: true })}
              ${fieldText("Secondary Button Label", "heroCta.secondary.label", cta.secondary.label)}
              ${fieldText("Secondary Button Link", "heroCta.secondary.href", cta.secondary.href, { mono: true })}
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              ${fieldText("Secondary Tooltip", "heroCta.secondary.title", cta.secondary.title)}
              <label class="flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-zinc-300 pt-4 cursor-pointer">
                <input type="checkbox" data-bind-bool="heroCta.secondary.disabled" ${cta.secondary.disabled ? "checked" : ""} class="rounded" />
                <span>Disable Secondary Button (Coming Soon state)</span>
              </label>
            </div>
          </div>
        </div>

        <div class="admin-subcard rounded-xl p-5 space-y-4">
          <h2 class="text-sm font-bold text-gray-900 dark:text-white">Portrait & Crop Preview</h2>
          <div class="flex justify-center py-2">
            <div class="profile-ring mb-0">
              <div class="w-36 h-36 rounded-full overflow-hidden relative bg-zinc-200 dark:bg-zinc-800">
                <img id="admin-photo-preview" src="${esc(p.photo.src)}" alt="${esc(p.photo.alt)}"
                  class="w-full h-full object-cover"
                  style="object-position: ${esc(p.photo.objectPosition || "center 92%")}; transform: scale(${esc(p.photo.scale ?? 1.7)});" />
              </div>
            </div>
          </div>
          ${fieldAsset("Photo Source", "profile.photo.src", p.photo.src, "logos")}
          ${fieldText("Photo Alt Text", "profile.photo.alt", p.photo.alt)}
          ${fieldText("Object Position", "profile.photo.objectPosition", p.photo.objectPosition, { mono: true, help: "CSS object-position, e.g. center 92%" })}
          <div>
            <div class="flex justify-between text-xs font-semibold text-gray-600 dark:text-zinc-400 mb-1">
              <span>Vertical Focus</span>
              <span class="font-mono">${yVal}%</span>
            </div>
            <input id="photo-y-slider" type="range" min="0" max="100" value="${yVal}" class="w-full accent-zinc-900 dark:accent-white" />
          </div>
          <div>
            <div class="flex justify-between text-xs font-semibold text-gray-600 dark:text-zinc-400 mb-1">
              <span>Zoom Scale</span>
              <span class="font-mono">${Number(p.photo.scale ?? 1.7).toFixed(2)}x</span>
            </div>
            <input type="range" min="1" max="2.5" step="0.05" data-bind-num="profile.photo.scale" value="${esc(p.photo.scale ?? 1.7)}"
              class="w-full accent-zinc-900 dark:accent-white" />
          </div>
        </div>
      </div>
    `;
  }

  function renderSplashSection() {
    const s = state.data.splash;
    return `
      ${sectionHeader("Splash Intro (/)", "Customize every text, skill pill, status bar field, and code snippet on your landing page.")}
      <div class="space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${fieldText("Typed Greeting Line", "splash.greeting", s.greeting, { mono: true })}
          ${fieldText("Display Name", "splash.displayName", s.displayName)}
          ${fieldText("Subtitle / Title", "splash.title", s.title)}
          ${fieldText("CTA Button Label", "splash.ctaLabel", s.ctaLabel)}
          ${fieldText("CTA Target URL", "splash.ctaHref", s.ctaHref, { mono: true })}
          ${fieldText("CTA Hint", "splash.ctaHint", s.ctaHint)}
        </div>

        <div class="admin-subcard rounded-xl p-4 space-y-4">
          <h2 class="text-sm font-bold">Status Bar</h2>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            ${fieldText("Status Text", "splash.statusText", s.statusText)}
            ${fieldText("Location", "splash.locationText", s.locationText)}
            ${fieldText("Version Tag", "splash.version", s.version, { mono: true })}
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="admin-subcard rounded-xl p-4 space-y-3">
            <h2 class="text-sm font-bold">Top-Left Code Block</h2>
            ${fieldText("developer.name", "splash.codeTopLeft.name", s.codeTopLeft?.name, { mono: true })}
            ${fieldText("developer.role", "splash.codeTopLeft.role", s.codeTopLeft?.role, { mono: true })}
            ${fieldText("developer.passion", "splash.codeTopLeft.passion", s.codeTopLeft?.passion, { mono: true })}
          </div>
          <div class="admin-subcard rounded-xl p-4 space-y-3">
            <h2 class="text-sm font-bold">Bottom-Right Keyframes Block</h2>
            <div class="grid grid-cols-2 gap-3">
              ${fieldText("from key", "splash.codeBottomRight.fromKey", s.codeBottomRight?.fromKey, { mono: true })}
              ${fieldText("from value", "splash.codeBottomRight.fromVal", s.codeBottomRight?.fromVal, { mono: true })}
              ${fieldText("to key", "splash.codeBottomRight.toKey", s.codeBottomRight?.toKey, { mono: true })}
              ${fieldText("to value", "splash.codeBottomRight.toVal", s.codeBottomRight?.toVal, { mono: true })}
            </div>
          </div>
        </div>

        <div class="admin-subcard rounded-xl p-4">
          ${stringListEditor("Splash Skill Pills", "splash.skills", s.skills, "e.g. React")}
        </div>
      </div>
    `;
  }

  function renderChromeSection() {
    const nav = state.data.navigation;
    const titles = state.data.sectionTitles;
    const seo = state.data.seo;
    const meta = state.data.meta;

    return `
      ${sectionHeader("Navigation, Section Titles & SEO", "Alter navbar branding, nav links, section headings, footer text, and SEO metadata.")}
      <div class="space-y-6">
        <div class="admin-subcard rounded-xl p-4 space-y-4">
          <h2 class="text-sm font-bold">Top Navigation Bar</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${fieldText("Navbar Brand", "navigation.brand", nav.brand)}
            ${fieldText("Blog Button Label", "navigation.blogButton.label", nav.blogButton?.label)}
            ${fieldText("Blog Button Link", "navigation.blogButton.href", nav.blogButton?.href, { mono: true })}
            ${fieldText("Blog Button Tooltip", "navigation.blogButton.title", nav.blogButton?.title)}
          </div>
          <label class="flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-zinc-300 cursor-pointer">
            <input type="checkbox" data-bind-bool="navigation.blogButton.disabled" ${nav.blogButton?.disabled ? "checked" : ""} class="rounded" />
            <span>Disable Blog Nav Button (Coming Soon state)</span>
          </label>

          <div class="pt-2 space-y-2">
            <div class="flex items-center justify-between">
              <span class="admin-label mb-0">Navigation Links</span>
              <button type="button" data-action="add-nav-link"
                class="text-xs font-semibold px-2.5 py-1 rounded-lg border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/10">
                + Add Link
              </button>
            </div>
            <div class="space-y-2">
              ${nav.links.map((link, idx) => `
                <div class="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <input type="text" data-bind="navigation.links.${idx}.label" value="${esc(link.label)}" placeholder="Label" class="admin-input text-xs py-1.5" />
                  <input type="text" data-bind="navigation.links.${idx}.href" value="${esc(link.href)}" placeholder="#section" class="admin-input font-mono text-xs py-1.5" />
                  ${itemToolbar("navigation.links", idx, nav.links.length, false)}
                </div>
              `).join("")}
            </div>
          </div>
        </div>

        <div class="admin-subcard rounded-xl p-4 space-y-4">
          <h2 class="text-sm font-bold">Section Headings</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            ${fieldText("Personal Details", "sectionTitles.personal", titles.personal)}
            ${fieldText("Socials", "sectionTitles.socials", titles.socials)}
            ${fieldText("Languages", "sectionTitles.languages", titles.languages)}
            ${fieldText("Hobbies", "sectionTitles.hobbies", titles.hobbies)}
            ${fieldText("Experience", "sectionTitles.experience", titles.experience)}
            ${fieldText("Education", "sectionTitles.education", titles.education)}
            ${fieldText("Projects", "sectionTitles.projects", titles.projects)}
            ${fieldText("Skills", "sectionTitles.skills", titles.skills)}
            ${fieldText("Courses", "sectionTitles.courses", titles.courses)}
          </div>
        </div>

        <div class="admin-subcard rounded-xl p-4 space-y-4">
          <h2 class="text-sm font-bold">Footer & SEO Metadata</h2>
          ${fieldText("Custom Footer Text", "footer.text", state.data.footer?.text, { help: "Leave empty to use automatic: © Year Name — All rights reserved." })}
          ${fieldText("SEO Page Title", "seo.title", seo.title)}
          ${fieldTextarea("SEO Meta Description", "seo.description", seo.description, { rows: 2 })}
          ${fieldText("SEO Keywords", "seo.keywords", seo.keywords)}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${fieldText("Schema Version", "meta.schemaVersion", meta.schemaVersion, { mono: true })}
            ${fieldText("Last Updated Date", "meta.generatedAt", meta.generatedAt, { mono: true })}
          </div>
        </div>
      </div>
    `;
  }

  function renderPersonalSection() {
    const pd = state.data.personalDetails;
    return `
      ${sectionHeader("Personal Details", "Contact details displayed in the portfolio sidebar.")}
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${fieldText("Email Address", "personalDetails.email", pd.email, { type: "email" })}
        ${fieldText("Website URL", "personalDetails.website", pd.website, { type: "url", mono: true })}
        ${fieldText("Phone Number", "personalDetails.phone", pd.phone)}
        ${fieldText("Location / Address", "personalDetails.address", pd.address)}
      </div>
    `;
  }

  function renderSocialsSection() {
    const list = state.data.socials;
    return `
      ${sectionHeader("Social Links", "Manage social profiles shown in your sidebar.", { action: "add-social", label: "Add Social" })}
      <div class="space-y-4">
        ${list.map((s, idx) => `
          <div class="admin-subcard rounded-xl p-4 space-y-4">
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-2.5 min-w-0">
                ${s.icon ? `<img src="${esc(s.icon)}" alt="" class="w-5 h-5 object-contain rounded" />` : ""}
                <span class="text-sm font-bold truncate">${esc(s.platform || "New Social")}</span>
              </div>
              ${itemToolbar("socials", idx, list.length)}
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              ${fieldText("Platform", `socials.${idx}.platform`, s.platform)}
              ${fieldText("Handle", `socials.${idx}.handle`, s.handle)}
              ${fieldText("Profile URL", `socials.${idx}.url`, s.url, { mono: true })}
              ${fieldAsset("Icon Path", `socials.${idx}.icon`, s.icon, "icons")}
            </div>
          </div>
        `).join("")}
        ${list.length === 0 ? `<p class="text-sm text-gray-500 dark:text-zinc-400">No social links yet. Click "+ Add Social" to add one.</p>` : ""}
      </div>
    `;
  }

  function renderLanguagesSection() {
    const langs = state.data.languages;
    return `
      ${sectionHeader("Languages & Hobbies", "Edit your spoken languages and personal hobbies.")}
      <div class="space-y-6">
        <div class="admin-subcard rounded-xl p-4 space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-bold">Languages</h2>
            <button type="button" data-action="add-language"
              class="text-xs font-semibold px-2.5 py-1 rounded-lg border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/10">
              + Add Language
            </button>
          </div>
          <div class="space-y-2.5">
            ${langs.map((l, idx) => `
              <div class="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <input type="text" data-bind="languages.${idx}.name" value="${esc(l.name)}" placeholder="Language" class="admin-input text-xs py-1.5" />
                <input type="text" data-bind="languages.${idx}.proficiency" value="${esc(l.proficiency)}" placeholder="Proficiency" class="admin-input text-xs py-1.5" />
                ${itemToolbar("languages", idx, langs.length, false)}
              </div>
            `).join("")}
          </div>
        </div>

        <div class="admin-subcard rounded-xl p-4">
          ${stringListEditor("Hobbies", "hobbies", state.data.hobbies, "e.g. Photography")}
        </div>
      </div>
    `;
  }

  function renderExperienceSection() {
    const list = state.data.experience;
    return `
      ${sectionHeader("Work Experience", "Add, edit, reorder, or remove roles and bullet highlights.", { action: "add-experience", label: "Add Role" })}
      <div class="space-y-5">
        ${list.map((exp, idx) => `
          <div class="admin-subcard rounded-xl p-5 space-y-4">
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                ${exp.logo ? `<img src="${esc(exp.logo)}" alt="" class="w-9 h-9 rounded-lg object-contain bg-white dark:bg-zinc-900 p-1 shrink-0" />` : ""}
                <div class="min-w-0">
                  <h2 class="text-sm font-bold truncate">${esc(exp.role || "New Role")}</h2>
                  <p class="text-xs text-gray-500 dark:text-zinc-400 truncate">${esc(exp.company || "Company")}</p>
                </div>
              </div>
              ${itemToolbar("experience", idx, list.length)}
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              ${fieldText("Job Title / Role", `experience.${idx}.role`, exp.role)}
              ${fieldText("Company", `experience.${idx}.company`, exp.company)}
              ${fieldText("Location", `experience.${idx}.location`, exp.location)}
              ${fieldAsset("Company Logo", `experience.${idx}.logo`, exp.logo, "logos")}
              ${fieldText("Start Date", `experience.${idx}.startDate`, exp.startDate, { mono: true, help: "YYYY-MM, Month Year, or YYYY" })}
              ${fieldText("End Date", `experience.${idx}.endDate`, exp.endDate, { mono: true, help: "YYYY-MM or Present" })}
            </div>
            ${fieldTextarea("Role Summary", `experience.${idx}.summary`, exp.summary, { rows: 3 })}
            ${stringListEditor("Key Highlights", `experience.${idx}.highlights`, exp.highlights || [], "Achievement or responsibility")}
          </div>
        `).join("")}
        ${list.length === 0 ? `<p class="text-sm text-gray-500 dark:text-zinc-400">No experience entries yet.</p>` : ""}
      </div>
    `;
  }

  function renderEducationSection() {
    const list = state.data.education;
    return `
      ${sectionHeader("Education", "Manage academic degrees, bootcamps, and institutional logos.", { action: "add-education", label: "Add Education" })}
      <div class="space-y-4">
        ${list.map((edu, idx) => `
          <div class="admin-subcard rounded-xl p-5 space-y-4">
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                ${edu.logo ? `<img src="${esc(edu.logo)}" alt="" class="w-9 h-9 rounded-lg object-contain bg-white dark:bg-zinc-900 p-1 shrink-0" />` : ""}
                <div class="min-w-0">
                  <h2 class="text-sm font-bold truncate">${esc(edu.institution || "New Institution")}</h2>
                  <p class="text-xs text-gray-500 dark:text-zinc-400 truncate">${esc(edu.degree || "Degree / Certificate")}</p>
                </div>
              </div>
              ${itemToolbar("education", idx, list.length)}
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              ${fieldText("Institution", `education.${idx}.institution`, edu.institution)}
              ${fieldText("Degree / Program", `education.${idx}.degree`, edu.degree)}
              ${fieldText("Location", `education.${idx}.location`, edu.location)}
              ${fieldAsset("Institution Logo", `education.${idx}.logo`, edu.logo, "logos")}
              ${fieldText("Start Date", `education.${idx}.startDate`, edu.startDate, { mono: true })}
              ${fieldText("End Date", `education.${idx}.endDate`, edu.endDate, { mono: true })}
            </div>
          </div>
        `).join("")}
      </div>
    `;
  }

  function renderProjectsSection() {
    const list = state.data.projects;
    return `
      ${sectionHeader("Projects", "Edit project cards, cover images, tags, and live/GitHub links.", { action: "add-project", label: "Add Project" })}
      <div class="space-y-5">
        ${list.map((proj, idx) => `
          <div class="admin-subcard rounded-xl p-5 space-y-4">
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                ${proj.coverImage?.src ? `<img src="${esc(proj.coverImage.src)}" alt="" class="w-14 h-9 rounded-lg object-cover shrink-0" />` : ""}
                <h2 class="text-sm font-bold truncate">${esc(proj.title || "New Project")}</h2>
              </div>
              ${itemToolbar("projects", idx, list.length)}
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              ${fieldText("Project Title", `projects.${idx}.title`, proj.title)}
              ${fieldAsset("Cover Image", `projects.${idx}.coverImage.src`, proj.coverImage?.src, "projects")}
              ${fieldText("Cover Image Alt Text", `projects.${idx}.coverImage.alt`, proj.coverImage?.alt)}
            </div>
            ${fieldTextarea("Project Summary", `projects.${idx}.summary`, proj.summary, { rows: 3 })}
            ${stringListEditor("Tags", `projects.${idx}.tags`, proj.tags || [], "e.g. JavaScript")}

            <div class="space-y-2 pt-1">
              <div class="flex items-center justify-between">
                <span class="admin-label mb-0">Project Links</span>
                <button type="button" data-action="add-project-link" data-index="${idx}"
                  class="text-xs font-semibold px-2.5 py-1 rounded-lg border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/10">
                  + Add Link
                </button>
              </div>
              <div class="space-y-2">
                ${(proj.links || []).map((lnk, lIdx) => `
                  <div class="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <input type="text" data-bind="projects.${idx}.links.${lIdx}.label" value="${esc(lnk.label)}" placeholder="Label (e.g. Live Demo)" class="admin-input text-xs py-1.5" />
                    <input type="url" data-bind="projects.${idx}.links.${lIdx}.url" value="${esc(lnk.url)}" placeholder="https://..." class="admin-input font-mono text-xs py-1.5" />
                    ${itemToolbar(`projects.${idx}.links`, lIdx, proj.links.length, false)}
                  </div>
                `).join("")}
              </div>
            </div>
          </div>
        `).join("")}
      </div>
    `;
  }

  function renderSkillsSection() {
    const list = state.data.skills;
    return `
      ${sectionHeader("Skills & Expertise", "Organize skill categories and individual skill pills.", { action: "add-skill-group", label: "Add Category" })}
      <div class="space-y-4">
        ${list.map((group, idx) => `
          <div class="admin-subcard rounded-xl p-5 space-y-4">
            <div class="flex items-center justify-between gap-3">
              <h2 class="text-sm font-bold">${esc(group.icon || "")} ${esc(group.category || "Skill Category")}</h2>
              ${itemToolbar("skills", idx, list.length)}
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div class="sm:col-span-2">
                ${fieldText("Category Name", `skills.${idx}.category`, group.category)}
              </div>
              ${fieldText("Category Icon / Emoji", `skills.${idx}.icon`, group.icon)}
            </div>
            ${stringListEditor("Skill Items", `skills.${idx}.items`, group.items || [], "e.g. TypeScript")}
          </div>
        `).join("")}
      </div>
    `;
  }

  function renderCoursesSection() {
    const list = state.data.courses;
    return `
      ${sectionHeader("Courses & Certifications", "Add or update courses and training credentials.", { action: "add-course", label: "Add Course" })}
      <div class="space-y-4">
        ${list.map((c, idx) => `
          <div class="admin-subcard rounded-xl p-5 space-y-4">
            <div class="flex items-center justify-between gap-3">
              <h2 class="text-sm font-bold truncate">${esc(c.title || "New Course")}</h2>
              ${itemToolbar("courses", idx, list.length)}
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              ${fieldText("Course Title", `courses.${idx}.title`, c.title)}
              ${fieldText("Provider", `courses.${idx}.provider`, c.provider)}
              ${fieldText("Start Date", `courses.${idx}.startDate`, c.startDate, { mono: true })}
              ${fieldText("End Date", `courses.${idx}.endDate`, c.endDate, { mono: true })}
            </div>
          </div>
        `).join("")}
      </div>
    `;
  }

  function renderSettingsSection() {
    const st = state.data.settings;
    const formats = ["MMM yyyy", "MMMM yyyy", "yyyy-MM", "yyyy"];
    return `
      ${sectionHeader("Theme & Settings", "Configure global colors, date formatting, and dark mode availability.")}
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div class="admin-subcard rounded-xl p-4 space-y-3">
          <label class="admin-label">Primary Color</label>
          <div class="flex items-center gap-3">
            <input type="color" data-bind="settings.primaryColor" value="${esc(st.primaryColor || "#5B6DFF")}" class="h-10 w-14 rounded-lg border border-gray-200 dark:border-white/10 bg-transparent cursor-pointer" />
            <input type="text" data-bind="settings.primaryColor" value="${esc(st.primaryColor || "#5B6DFF")}" class="admin-input font-mono text-xs" />
          </div>
        </div>

        <div class="admin-subcard rounded-xl p-4 space-y-3">
          <label class="admin-label">Accent Color</label>
          <div class="flex items-center gap-3">
            <input type="color" data-bind="settings.accentColor" value="${esc(st.accentColor || "#E9ECF8")}" class="h-10 w-14 rounded-lg border border-gray-200 dark:border-white/10 bg-transparent cursor-pointer" />
            <input type="text" data-bind="settings.accentColor" value="${esc(st.accentColor || "#E9ECF8")}" class="admin-input font-mono text-xs" />
          </div>
        </div>

        <div class="admin-subcard rounded-xl p-4 space-y-2">
          <label class="admin-label">Date Display Format</label>
          <select data-bind="settings.dateFormat" class="admin-select">
            ${formats.map((f) => `<option value="${esc(f)}" ${st.dateFormat === f ? "selected" : ""}>${esc(f)}</option>`).join("")}
          </select>
          <p class="text-[0.6875rem] text-gray-500 dark:text-zinc-400">Controls how ISO dates like <code>2025-07</code> render on the portfolio.</p>
        </div>

        <div class="admin-subcard rounded-xl p-4 flex items-center justify-between gap-4">
          <div>
            <p class="text-sm font-bold">Enable Dark Mode Toggle</p>
            <p class="text-xs text-gray-500 dark:text-zinc-400">Allow visitors to toggle between light and dark themes.</p>
          </div>
          <input type="checkbox" data-bind-bool="settings.enableDarkMode" ${st.enableDarkMode !== false ? "checked" : ""} class="w-4 h-4 rounded" />
        </div>
      </div>
    `;
  }

  function renderAssetsSection() {
    return `
      ${sectionHeader("Assets Library", "Inspect available images under /assets/ or upload new media when running locally.")}
      <div class="space-y-5">
        <div class="admin-subcard rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-3">
            <select id="lib-upload-folder" class="admin-select w-auto text-xs py-1.5">
              <option value="projects">assets/projects</option>
              <option value="logos">assets/logos</option>
              <option value="icons">assets/icons</option>
            </select>
            <input id="lib-upload-input" type="file" accept="image/*" class="text-xs text-gray-600 dark:text-zinc-300" />
          </div>
          <button id="lib-upload-btn" type="button"
            class="px-3.5 py-2 rounded-lg text-xs font-bold bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950">
            Upload to src/assets
          </button>
        </div>
        ${!state.localApiAvailable ? `
          <p class="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl px-4 py-3">
            Direct file uploads require running the local Eleventy dev server (<code>npm run dev</code>). On static hosting, commit images to <code>src/assets/</code> or paste external HTTPS image URLs.
          </p>
        ` : ""}
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
          ${state.assets.map((a) => `
            <div class="admin-subcard rounded-xl p-2.5 flex flex-col gap-2">
              <div class="h-24 rounded-lg bg-white dark:bg-zinc-900 overflow-hidden flex items-center justify-center border border-gray-200 dark:border-white/5">
                <img src="${esc(a.path)}" alt="${esc(a.name)}" class="w-full h-full object-contain" />
              </div>
              <div class="min-w-0">
                <p class="text-xs font-semibold truncate">${esc(a.name)}</p>
                <p class="text-[0.6875rem] font-mono text-gray-500 dark:text-zinc-400 truncate">${esc(a.path)}</p>
              </div>
              <button type="button" data-copy-path="${esc(a.path)}"
                class="w-full py-1 rounded-lg border border-gray-200 dark:border-white/10 text-[0.6875rem] font-semibold hover:bg-gray-100 dark:hover:bg-white/10">
                Copy Path
              </button>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  function renderJsonSection() {
    const jsonString = JSON.stringify(state.data, null, 2);
    return `
      ${sectionHeader("Raw JSON & Import / Export", "Inspect, edit, copy, import, or download the complete profile.json payload.")}
      <div class="space-y-4">
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="json-apply-btn"
            class="px-3.5 py-2 rounded-lg text-xs font-bold bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950">
            Apply JSON to Form
          </button>
          <button type="button" id="json-copy-btn"
            class="px-3 py-2 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/10">
            Copy JSON
          </button>
          <label class="px-3 py-2 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/10 cursor-pointer">
            <span>Import .json File</span>
            <input id="json-import-input" type="file" accept=".json,application/json" class="hidden" />
          </label>
          <button type="button" id="json-reset-btn"
            class="px-3 py-2 rounded-lg text-xs font-semibold border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10">
            Discard Unsaved Changes
          </button>
        </div>
        <textarea id="raw-json-editor" rows="24" spellcheck="false"
          class="admin-textarea font-mono text-xs leading-relaxed">${esc(jsonString)}</textarea>
      </div>
    `;
  }

  function renderPublishSection() {
    let gh = { owner: "0xpamilerin", repo: "Portfolio", branch: "main", path: "src/profile.json", token: "" };
    try {
      const saved = localStorage.getItem(GITHUB_CFG_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        gh = Object.assign(gh, {
          owner: parsed.owner || gh.owner,
          repo: parsed.repo || gh.repo,
          branch: parsed.branch || gh.branch,
          path: parsed.path || gh.path,
        });
      }
      const sessionToken = sessionStorage.getItem(GITHUB_TOKEN_SESSION_KEY);
      if (sessionToken) gh.token = sessionToken;
    } catch {}

    return `
      ${sectionHeader("Publish & GitHub Sync", "Save directly to disk in local dev, preview changes in browser, or commit straight to GitHub for Netlify auto-deploy.")}
      <div class="space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="admin-subcard rounded-xl p-5 space-y-2">
            <h2 class="text-sm font-bold">1. Local Dev Disk Save</h2>
            <p class="text-xs text-gray-600 dark:text-zinc-400 leading-relaxed">
              Status: <strong>${state.localApiAvailable ? "Connected to local Eleventy server" : "Static mode (local API not running)"}</strong>.
              When running <code>npm run dev</code>, clicking <strong>Save Changes</strong> writes directly to <code>src/profile.json</code>.
            </p>
          </div>
          <div class="admin-subcard rounded-xl p-5 space-y-2">
            <h2 class="text-sm font-bold">2. Browser Live Preview</h2>
            <p class="text-xs text-gray-600 dark:text-zinc-400 leading-relaxed">
              Enable <strong>Browser Preview</strong> in the top bar to immediately see your unsaved edits on <code>/</code> and <code>/portfolio/</code> in this browser without modifying repository files yet.
            </p>
          </div>
        </div>

        <div class="admin-subcard rounded-xl p-5 space-y-4">
          <div>
            <h2 class="text-sm font-bold">3. Publish Directly to GitHub (Netlify Auto-Deploy)</h2>
            <p class="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
              Your GitHub Personal Access Token stays only in <code>sessionStorage</code> for this tab session and is sent only to <code>api.github.com</code>.
            </p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="gh-owner" class="admin-label">GitHub Owner</label>
              <input id="gh-owner" type="text" value="${esc(gh.owner)}" class="admin-input font-mono text-xs" />
            </div>
            <div>
              <label for="gh-repo" class="admin-label">Repository</label>
              <input id="gh-repo" type="text" value="${esc(gh.repo)}" class="admin-input font-mono text-xs" />
            </div>
            <div>
              <label for="gh-branch" class="admin-label">Branch</label>
              <input id="gh-branch" type="text" value="${esc(gh.branch)}" class="admin-input font-mono text-xs" />
            </div>
            <div>
              <label for="gh-path" class="admin-label">Target File Path</label>
              <input id="gh-path" type="text" value="${esc(gh.path)}" class="admin-input font-mono text-xs" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="gh-token" class="admin-label">GitHub Personal Access Token (repo contents write)</label>
              <input id="gh-token" type="password" autocomplete="off" value="${esc(gh.token)}" placeholder="github_pat_..." class="admin-input font-mono text-xs" />
            </div>
            <div>
              <label for="gh-message" class="admin-label">Commit Message</label>
              <input id="gh-message" type="text" value="chore: update portfolio profile.json via admin panel" class="admin-input text-xs" />
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <button id="gh-publish-btn" type="button"
              class="px-4 py-2 rounded-xl text-xs font-bold bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white">
              Commit &amp; Push profile.json to GitHub
            </button>
            <button id="gh-clear-token-btn" type="button"
              class="px-3 py-2 rounded-xl text-xs font-semibold border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/10">
              Clear Saved Config
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // ──────────────────────────────────────────────────────────
  //  NAV & RENDER LOOP
  // ──────────────────────────────────────────────────────────

  function renderNav() {
    const nav = document.getElementById("admin-nav");
    if (!nav || !state.data) return;
    const q = state.filterQuery.trim().toLowerCase();

    nav.innerHTML = SECTIONS.map((group) => {
      const visible = group.items.filter((item) => !q || item.label.toLowerCase().includes(q));
      if (!visible.length) return "";
      return `
        <div class="space-y-1">
          <p class="px-2.5 text-[0.6875rem] font-bold uppercase tracking-wider text-gray-400 dark:text-zinc-500">${esc(group.group)}</p>
          ${visible.map((item) => {
            const active = item.id === state.activeSection;
            const count = typeof item.count === "function" ? item.count(state.data) : null;
            return `
              <button type="button" data-section="${esc(item.id)}" class="admin-nav-item ${active ? "active" : ""}">
                <span class="truncate">${esc(item.label)}</span>
                ${count !== null ? `<span class="text-[0.6875rem] opacity-75 font-mono">${count}</span>` : ""}
              </button>
            `;
          }).join("")}
        </div>
      `;
    }).join("");
  }

  function renderEditor() {
    const editor = document.getElementById("admin-editor");
    if (!editor || !state.data) return;

    const map = {
      profile: renderProfileSection,
      splash: renderSplashSection,
      chrome: renderChromeSection,
      personal: renderPersonalSection,
      socials: renderSocialsSection,
      languages: renderLanguagesSection,
      experience: renderExperienceSection,
      education: renderEducationSection,
      projects: renderProjectsSection,
      skills: renderSkillsSection,
      courses: renderCoursesSection,
      settings: renderSettingsSection,
      assets: renderAssetsSection,
      json: renderJsonSection,
      publish: renderPublishSection,
    };

    const fn = map[state.activeSection] || renderProfileSection;
    editor.innerHTML = fn();
    renderNav();
    updateStatusBadges();
  }

  // ──────────────────────────────────────────────────────────
  //  SAVE, EXPORT & ASSET PICKER
  // ──────────────────────────────────────────────────────────

  async function saveChanges() {
    if (!state.data) return;
    state.data.meta = state.data.meta || {};
    state.data.meta.generatedAt = new Date().toISOString().slice(0, 10);

    if (state.localApiAvailable) {
      try {
        const res = await fetch("/api/profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(state.data, null, 2),
        });
        const payload = await res.json();
        if (!res.ok || !payload.ok) throw new Error(payload.error || "Save failed");
        state.originalSnapshot = JSON.stringify(state.data);
        localStorage.setItem(PREVIEW_KEY, JSON.stringify(state.data));
        renderEditor();
        showToast("Saved directly to src/profile.json.", "success");
      } catch (err) {
        showToast(`Failed to save to local server: ${err.message}`, "error");
      }
      return;
    }

    // Static fallback: enable browser preview & download JSON prompt
    localStorage.setItem(PREVIEW_KEY, JSON.stringify(state.data));
    localStorage.setItem(PREVIEW_ENABLED_KEY, "true");
    const previewToggle = document.getElementById("admin-preview-toggle");
    if (previewToggle) previewToggle.checked = true;
    showToast("Saved to Browser Preview. Use Export JSON or Publish & GitHub Sync to persist to your repo.", "info");
  }

  function downloadJson() {
    if (!state.data) return;
    const blob = new Blob([JSON.stringify(state.data, null, 2) + "\n"], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "profile.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function uploadAssetFile(file, folder) {
    if (!state.localApiAvailable) {
      throw new Error("Local server required for uploading files to src/assets/.");
    }
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(file);
    });
    const res = await fetch("/api/upload-asset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folder, filename: file.name, dataUrl }),
    });
    const payload = await res.json();
    if (!res.ok || !payload.ok) throw new Error(payload.error || "Upload failed");
    await refreshAssets();
    return payload.path;
  }

  async function refreshAssets() {
    if (!state.localApiAvailable) return;
    try {
      const res = await fetch("/api/assets", { cache: "no-store" });
      const payload = await res.json();
      if (payload.ok && Array.isArray(payload.assets)) {
        state.assets = payload.assets;
      }
    } catch {}
  }

  function openAssetPicker(bindPath, preferredFolder = "projects") {
    const dialog = document.getElementById("asset-picker-dialog");
    const grid = document.getElementById("asset-picker-grid");
    const folderSel = document.getElementById("asset-upload-folder");
    const uploadBox = document.getElementById("asset-upload-box");
    if (!dialog || !grid) return;

    state.assetCallback = (chosenPath) => {
      setPath(state.data, bindPath, chosenPath);
      renderEditor();
    };
    if (folderSel && ["projects", "logos", "icons"].includes(preferredFolder)) {
      folderSel.value = preferredFolder;
    }
    if (uploadBox) {
      uploadBox.classList.toggle("hidden", !state.localApiAvailable);
    }

    grid.innerHTML = state.assets.map((a) => `
      <button type="button" data-choose-asset="${esc(a.path)}"
        class="admin-subcard rounded-xl p-2 text-left hover:border-zinc-900 dark:hover:border-white transition-colors">
        <div class="h-20 rounded-lg bg-white dark:bg-zinc-900 overflow-hidden flex items-center justify-center mb-1.5">
          <img src="${esc(a.path)}" alt="${esc(a.name)}" class="w-full h-full object-contain" />
        </div>
        <p class="text-[0.6875rem] font-semibold truncate">${esc(a.name)}</p>
        <p class="text-[0.625rem] font-mono text-gray-500 dark:text-zinc-400 truncate">${esc(a.folder)}</p>
      </button>
    `).join("");

    dialog.showModal();
  }

  async function publishToGitHub() {
    const owner = document.getElementById("gh-owner")?.value.trim();
    const repo = document.getElementById("gh-repo")?.value.trim();
    const branch = document.getElementById("gh-branch")?.value.trim() || "main";
    const filePath = document.getElementById("gh-path")?.value.trim() || "src/profile.json";
    const token = document.getElementById("gh-token")?.value.trim();
    const message = document.getElementById("gh-message")?.value.trim() || "Update profile.json";

    if (!owner || !repo || !token) {
      showToast("Please provide GitHub owner, repository, and Personal Access Token.", "error");
      return;
    }

    localStorage.setItem(GITHUB_CFG_KEY, JSON.stringify({ owner, repo, branch, path: filePath }));
    sessionStorage.setItem(GITHUB_TOKEN_SESSION_KEY, token);

    try {
      showToast("Syncing with GitHub…", "info");
      const apiBase = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${filePath.split("/").map(encodeURIComponent).join("/")}`;
      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      };

      let sha = undefined;
      const getRes = await fetch(`${apiBase}?ref=${encodeURIComponent(branch)}`, { headers });
      if (getRes.ok) {
        const existing = await getRes.json();
        sha = existing.sha;
      } else if (getRes.status !== 404) {
        const errBody = await getRes.json().catch(() => ({}));
        throw new Error(errBody.message || `GitHub GET failed (${getRes.status})`);
      }

      state.data.meta = state.data.meta || {};
      state.data.meta.generatedAt = new Date().toISOString().slice(0, 10);
      const contentStr = JSON.stringify(state.data, null, 2) + "\n";
      const contentB64 = btoa(unescape(encodeURIComponent(contentStr)));

      const putRes = await fetch(apiBase, {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ message, content: contentB64, branch, ...(sha ? { sha } : {}) }),
      });
      const putData = await putRes.json();
      if (!putRes.ok) {
        throw new Error(putData.message || `GitHub PUT failed (${putRes.status})`);
      }
      state.originalSnapshot = JSON.stringify(state.data);
      updateStatusBadges();
      showToast(`Committed ${filePath} to ${owner}/${repo}@${branch}. Netlify will rebuild shortly.`, "success");
    } catch (err) {
      showToast(`GitHub publish error: ${err.message}`, "error");
    }
  }

  // ──────────────────────────────────────────────────────────
  //  EVENT DELEGATION
  // ──────────────────────────────────────────────────────────

  document.getElementById("admin-nav")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-section]");
    if (!btn) return;
    state.activeSection = btn.dataset.section;
    const sidebar = document.getElementById("admin-sidebar");
    if (window.innerWidth < 1024 && sidebar) {
      sidebar.classList.add("hidden");
    }
    renderEditor();
  });

  document.getElementById("admin-section-filter")?.addEventListener("input", (e) => {
    state.filterQuery = e.target.value || "";
    renderNav();
  });

  document.getElementById("admin-mobile-nav-btn")?.addEventListener("click", () => {
    document.getElementById("admin-sidebar")?.classList.toggle("hidden");
  });

  document.getElementById("admin-save-btn")?.addEventListener("click", saveChanges);
  document.getElementById("admin-download-btn")?.addEventListener("click", downloadJson);

  const previewToggle = document.getElementById("admin-preview-toggle");
  if (previewToggle) {
    previewToggle.checked = localStorage.getItem(PREVIEW_ENABLED_KEY) === "true";
    previewToggle.addEventListener("change", () => {
      localStorage.setItem(PREVIEW_ENABLED_KEY, String(previewToggle.checked));
      if (previewToggle.checked && state.data) {
        localStorage.setItem(PREVIEW_KEY, JSON.stringify(state.data));
        showToast("Browser Live Preview enabled. Open Portfolio or Splash to view your draft.", "info");
      } else {
        showToast("Browser Live Preview disabled. Portfolio will read live profile.json.", "info");
      }
    });
  }

  const editor = document.getElementById("admin-editor");
  if (editor) {
    editor.addEventListener("input", (e) => {
      const target = e.target;
      if (target.id === "photo-y-slider") {
        const y = target.value;
        const pos = `center ${y}%`;
        setPath(state.data, "profile.photo.objectPosition", pos);
        const textInput = editor.querySelector('[data-bind="profile.photo.objectPosition"]');
        if (textInput) textInput.value = pos;
        const img = document.getElementById("admin-photo-preview");
        if (img) img.style.objectPosition = pos;
        const label = target.previousElementSibling?.querySelector(".font-mono");
        if (label) label.textContent = `${y}%`;
        updateStatusBadges();
        return;
      }

      if (target.dataset.bind) {
        setPath(state.data, target.dataset.bind, target.value);
        // Live update matching color/text inputs & photo preview
        if (target.dataset.bind === "profile.photo.src" || target.dataset.bind === "profile.photo.objectPosition") {
          const img = document.getElementById("admin-photo-preview");
          if (img) {
            if (target.dataset.bind === "profile.photo.src") img.src = target.value;
            if (target.dataset.bind === "profile.photo.objectPosition") img.style.objectPosition = target.value;
          }
        }
        if (target.dataset.bind === "settings.primaryColor" || target.dataset.bind === "settings.accentColor") {
          editor.querySelectorAll(`[data-bind="${target.dataset.bind}"]`).forEach((el) => {
            if (el !== target) el.value = target.value;
          });
        }
        updateStatusBadges();
      } else if (target.dataset.bindNum) {
        const num = parseFloat(target.value);
        setPath(state.data, target.dataset.bindNum, Number.isFinite(num) ? num : 1);
        if (target.dataset.bindNum === "profile.photo.scale") {
          const img = document.getElementById("admin-photo-preview");
          if (img) img.style.transform = `scale(${num})`;
          const label = target.previousElementSibling?.querySelector(".font-mono");
          if (label) label.textContent = `${num.toFixed(2)}x`;
        }
        updateStatusBadges();
      }
    });

    editor.addEventListener("change", (e) => {
      const target = e.target;
      if (target.dataset.bindBool) {
        setPath(state.data, target.dataset.bindBool, Boolean(target.checked));
        updateStatusBadges();
      } else if (target.id === "json-import-input" && target.files?.[0]) {
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const imported = JSON.parse(String(reader.result));
            state.data = normalizeProfile(imported);
            renderEditor();
            showToast("Imported JSON into form. Click Save Changes to persist.", "success");
          } catch (err) {
            showToast(`Invalid JSON file: ${err.message}`, "error");
          }
        };
        reader.readAsText(target.files[0]);
      }
    });

    editor.addEventListener("click", async (e) => {
      const pickBtn = e.target.closest("[data-pick-asset]");
      if (pickBtn) {
        openAssetPicker(pickBtn.dataset.pickAsset, pickBtn.dataset.assetFolder);
        return;
      }

      const copyBtn = e.target.closest("[data-copy-path]");
      if (copyBtn) {
        await navigator.clipboard.writeText(copyBtn.dataset.copyPath);
        showToast(`Copied ${copyBtn.dataset.copyPath}`, "info");
        return;
      }

      if (e.target.closest("#lib-upload-btn")) {
        const input = document.getElementById("lib-upload-input");
        const folder = document.getElementById("lib-upload-folder")?.value || "projects";
        if (!input?.files?.[0]) {
          showToast("Choose an image file first.", "error");
          return;
        }
        try {
          const newPath = await uploadAssetFile(input.files[0], folder);
          renderEditor();
          showToast(`Uploaded ${newPath}`, "success");
        } catch (err) {
          showToast(err.message, "error");
        }
        return;
      }

      if (e.target.closest("#json-apply-btn")) {
        const txt = document.getElementById("raw-json-editor")?.value || "";
        try {
          const parsed = JSON.parse(txt);
          state.data = normalizeProfile(parsed);
          renderEditor();
          showToast("Applied JSON changes to form.", "success");
        } catch (err) {
          showToast(`JSON parse error: ${err.message}`, "error");
        }
        return;
      }

      if (e.target.closest("#json-copy-btn")) {
        const txt = document.getElementById("raw-json-editor")?.value || "";
        await navigator.clipboard.writeText(txt);
        showToast("Copied JSON to clipboard.", "info");
        return;
      }

      if (e.target.closest("#json-reset-btn")) {
        state.data = normalizeProfile(JSON.parse(state.originalSnapshot));
        renderEditor();
        showToast("Reverted unsaved changes.", "info");
        return;
      }

      if (e.target.closest("#gh-publish-btn")) {
        await publishToGitHub();
        return;
      }

      if (e.target.closest("#gh-clear-token-btn")) {
        localStorage.removeItem(GITHUB_CFG_KEY);
        sessionStorage.removeItem(GITHUB_TOKEN_SESSION_KEY);
        renderEditor();
        showToast("Cleared saved GitHub configuration.", "info");
        return;
      }

      const actionBtn = e.target.closest("[data-action]");
      if (!actionBtn) return;

      const action = actionBtn.dataset.action;
      const arrPath = actionBtn.dataset.array;
      const idx = parseInt(actionBtn.dataset.index, 10);

      if (action === "move-up" && arrPath) {
        moveArrayItem(getPath(state.data, arrPath), idx, -1);
      } else if (action === "move-down" && arrPath) {
        moveArrayItem(getPath(state.data, arrPath), idx, 1);
      } else if (action === "duplicate" && arrPath) {
        const arr = getPath(state.data, arrPath);
        arr.splice(idx + 1, 0, clone(arr[idx]));
      } else if (action === "remove" && arrPath) {
        getPath(state.data, arrPath).splice(idx, 1);
      } else if (action === "add-string" && arrPath) {
        let arr = getPath(state.data, arrPath);
        if (!Array.isArray(arr)) {
          arr = [];
          setPath(state.data, arrPath, arr);
        }
        arr.push("");
      } else if (action === "add-nav-link") {
        state.data.navigation.links.push({ label: "New Section", href: "#section" });
      } else if (action === "add-social") {
        state.data.socials.push({ platform: "GitHub", handle: "@0xpamilerin", url: "https://github.com/0xpamilerin", icon: "" });
      } else if (action === "add-language") {
        state.data.languages.push({ name: "French", proficiency: "Conversational" });
      } else if (action === "add-experience") {
        state.data.experience.unshift({
          company: "New Company",
          role: "Role Title",
          location: "Location",
          startDate: "2026-01",
          endDate: "Present",
          logo: "",
          summary: "",
          highlights: [""],
        });
      } else if (action === "add-education") {
        state.data.education.unshift({
          institution: "Institution Name",
          location: "City, Country",
          degree: "Degree / Certificate",
          startDate: "2025",
          endDate: "2026",
          logo: "",
        });
      } else if (action === "add-project") {
        state.data.projects.unshift({
          title: "New Project",
          coverImage: { src: "/assets/projects/preview.jpg", alt: "Project cover" },
          summary: "",
          tags: ["JavaScript"],
          links: [{ label: "Live Demo", url: "https://" }, { label: "GitHub", url: "https://" }],
        });
      } else if (action === "add-project-link") {
        const proj = state.data.projects[idx];
        proj.links = proj.links || [];
        proj.links.push({ label: "Demo", url: "https://" });
      } else if (action === "add-skill-group") {
        state.data.skills.push({ category: "New Category", icon: "✨", items: ["Skill 1"] });
      } else if (action === "add-course") {
        state.data.courses.unshift({
          title: "New Course",
          provider: "Provider",
          startDate: "2026-01",
          endDate: "Present",
        });
      }

      renderEditor();
    });
  }

  // Asset Picker modal bindings
  const assetDialog = document.getElementById("asset-picker-dialog");
  document.getElementById("asset-picker-close")?.addEventListener("click", () => assetDialog?.close());
  document.getElementById("asset-picker-grid")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-choose-asset]");
    if (!btn) return;
    if (typeof state.assetCallback === "function") {
      state.assetCallback(btn.dataset.chooseAsset);
    }
    assetDialog?.close();
  });
  document.getElementById("asset-upload-btn")?.addEventListener("click", async () => {
    const input = document.getElementById("asset-upload-input");
    const folder = document.getElementById("asset-upload-folder")?.value || "projects";
    if (!input?.files?.[0]) {
      showToast("Choose an image file first.", "error");
      return;
    }
    try {
      const newPath = await uploadAssetFile(input.files[0], folder);
      if (typeof state.assetCallback === "function") {
        state.assetCallback(newPath);
      }
      assetDialog?.close();
      showToast(`Uploaded and selected ${newPath}`, "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  // Ctrl/Cmd+S shortcut
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      saveChanges();
    }
  });

  window.addEventListener("beforeunload", (e) => {
    if (isDirty()) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  // ──────────────────────────────────────────────────────────
  //  INITIALIZATION
  // ──────────────────────────────────────────────────────────

  async function init() {
    const badge = document.getElementById("admin-connection-badge");
    try {
      const healthRes = await fetch("/api/health", { cache: "no-store" });
      if (healthRes.ok) {
        const h = await healthRes.json();
        state.localApiAvailable = Boolean(h.ok);
      }
    } catch {
      state.localApiAvailable = false;
    }

    if (badge) {
      badge.innerHTML = state.localApiAvailable
        ? `<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span><span>Local API Connected</span>`
        : `<span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span><span>Static Mode (Preview / GitHub)</span>`;
    }

    await refreshAssets();

    try {
      const endpoint = state.localApiAvailable ? "/api/profile" : `/profile.json?t=${Date.now()}`;
      const res = await fetch(endpoint, { cache: "no-store" });
      const raw = await res.json();
      state.data = normalizeProfile(raw);
      state.originalSnapshot = JSON.stringify(state.data);

      if (!state.localApiAvailable && localStorage.getItem(PREVIEW_ENABLED_KEY) === "true") {
        try {
          const draftRaw = localStorage.getItem(PREVIEW_KEY);
          if (draftRaw) {
            const draft = normalizeProfile(JSON.parse(draftRaw));
            if (JSON.stringify(draft) !== state.originalSnapshot) {
              state.data = draft;
              showToast("Restored your unsaved Browser Preview draft.", "info");
            }
          }
        } catch {}
      }

      renderEditor();
    } catch (err) {
      showToast(`Failed to load profile.json: ${err.message}`, "error");
    }
  }

  init();
})();
