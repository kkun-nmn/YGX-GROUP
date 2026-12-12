(() => {
  const { headquarters, organizations, floors: originalFloors, translations } = window.YGX_DATA;
  const storageKey = "ygx-group-platform-v1";
  const adminCredentialKey = "ygx-admin-credential-v1";
  const adminSessionKey = "ygx-admin-session";
  const pagesBasePath = "/YGX-GROUP/";
  const labels = {
    artists: "artists", actors: "actors", producers: "producers", choreographers: "choreographers", creative: "creativePersonnel",
    songs: "songs", projects: "projects", employees: "employees", news: "news", subsidiaries: "subsidiaries"
  };
  const fields = {
    artists: ["name", "recordType", "group", "members", "agency", "debut", "discography", "awards", "activities", "social"],
    actors: ["name", "agency", "filmography", "drama", "movies", "awards", "projectsField", "social"],
    producers: ["name", "role", "organization", "credits", "projectsField"],
    choreographers: ["name", "role", "organization", "credits", "projectsField"],
    creative: ["name", "role", "organization", "credits", "projectsField"],
    songs: ["title", "artist", "group", "album", "releaseDate", "producer", "composer", "lyricist", "arranger", "choreographer", "label", "credits"],
    projects: ["name", "category", "organization", "description", "status"],
    employees: ["name", "role", "organization", "description"],
    news: ["title", "category", "releaseDate", "description"],
    subsidiaries: ["name", "category", "description"]
  };
  const state = loadState();
  let route = parseRoute();
  let searchTerm = "";
  let activeFloorFilter = "all";
  let activeRecordFilter = "";
  let floorEditMode = false;
  let editingRecordId = null;
  let selectedFloorId = "seoul:above-ground:250";
  let toastTimer;

  function cloneFloor(floor) {
    return { ...floor, facilities: [...(floor.facilities || [])], interiorImages: [...(floor.interiorImages || [])] };
  }

  function loadState() {
    const empty = { floors: originalFloors.map(cloneFloor), records: Object.fromEntries(Object.keys(labels).map(key => [key, []])) };
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return empty;
      const parsed = JSON.parse(saved);
      const changedFloors = Array.isArray(parsed.floors) ? parsed.floors : [];
      const floorMap = new Map(changedFloors.map(floor => [floorKey(floor), floor]));
      return {
        floors: originalFloors.map(base => cloneFloor({ ...base, ...(floorMap.get(floorKey(base)) || {}) })),
        records: Object.fromEntries(Object.keys(labels).map(key => [key, Array.isArray(parsed.records?.[key]) ? parsed.records[key] : []]))
      };
    } catch (error) {
      console.error("Could not read YGX local data:", error);
      window.addEventListener("DOMContentLoaded", () => notify("Stored data could not be read. The page is using its empty starting records.", true), { once: true });
      return empty;
    }
  }

  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ floors: state.floors, records: state.records }));
      return true;
    } catch (error) {
      console.error("Could not save YGX local data:", error);
      notify("Data could not be saved in this browser. Check available storage space.", true);
      return false;
    }
  }

  function language() {
    return localStorage.getItem("ygx-language") === "mn" ? "mn" : "en";
  }

  function t(key) {
    return translations[language()][key] || translations.en[key] || key;
  }

  function esc(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }

  function parseRoute() {
    const raw = location.hash.replace(/^#\/?/, "");
    const [path = "", query = ""] = raw.split("?");
    const parts = path.split("/").filter(Boolean);
    if (!raw) {
      const currentPath = location.pathname.replace(/^\/YGX-GROUP\/?/, "").replace(/\/+$/, "");
      if (["entertainment", "buildings", "subsidiaries"].includes(currentPath)) {
        return { path: currentPath, section: "", id: "", params: new URLSearchParams(location.search) };
      }
    }
    return { path: parts[0] || "home", section: parts[1] || "", id: parts[2] || "", params: new URLSearchParams(query) };
  }

  function pageHref(path) {
    return `${pagesBasePath}${path ? `${path}/` : ""}`;
  }

  function go(path) {
    location.hash = `/${path.replace(/^\/+/, "")}`;
  }

  function hasAdminSession() {
    return sessionStorage.getItem(adminSessionKey) === "active";
  }

  function floorKey(floor) {
    return `${floor.buildingId}:${floor.floorType}:${floor.floorNumber}`;
  }

  function buildingFloors(buildingId) {
    return state.floors.filter(floor => floor.buildingId === buildingId);
  }

  function buildingById(id) {
    return headquarters.find(building => building.id === id) || headquarters[0];
  }

  function isAssigned(floor) {
    return [floor.floorName, floor.department, floor.company, floor.description, floor.accessLevel]
      .some(value => String(value || "").trim()) ||
      (floor.facilities || []).some(value => String(value).trim()) ||
      (floor.interiorImages || []).some(value => String(value).trim());
  }

  function floorLabel(floor) {
    return floor.floorType === "basement" ? `B${floor.floorNumber}` : String(floor.floorNumber);
  }

  function notify(message, error = false) {
    let node = document.querySelector(".toast");
    if (!node) {
      node = document.createElement("div");
      node.className = "toast";
      document.body.appendChild(node);
    }
    node.textContent = message;
    node.classList.toggle("toast-error", error);
    node.classList.add("toast-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove("toast-visible"), 3200);
  }

  function header() {
    const links = [["home", "home", pageHref("")], ["entertainment", "entertainment", pageHref("entertainment")], ["buildings", "buildings", pageHref("buildings")], ["subsidiaries", "subsidiaries", pageHref("subsidiaries")], ["ecosystem", "ecosystem", "#/ecosystem"], ["news", "news", "#/news"]];
    return `<header class="site-header">
      <a class="brand" href="${pageHref("")}" aria-label="YGX Group home"><span class="brand-mark">YGX</span><span class="brand-name">GROUP</span></a>
      <button class="mobile-menu" data-action="menu" aria-label="${t("menu")}"><span></span><span></span><span></span></button>
      <nav class="main-nav">${links.map(([path, label, href]) => `<a href="${href}" class="${route.path === path ? "active" : ""}">${t(label)}</a>`).join("")}<a class="mobile-admin-nav" href="#/admin/login">${t("admin")} ↗</a></nav>
      <div class="header-actions">
        <button class="icon-button" data-action="search-toggle" aria-label="${t("search")}">⌕</button>
        <label class="language-switch" aria-label="${t("selectLanguage")}"><span>◎</span><select data-action="language" aria-label="${t("selectLanguage")}"><option value="en" ${language() === "en" ? "selected" : ""}>EN</option><option value="mn" ${language() === "mn" ? "selected" : ""}>MN</option></select></label>
        <a class="admin-link" href="#/admin/login">${t("admin")} <span>↗</span></a>
      </div>
    </header>
    <div class="global-search" hidden><input type="search" placeholder="${t("searchOrganizations")}" data-action="global-search" value="${esc(searchTerm)}"><button data-action="search-close" aria-label="${t("cancel")}">×</button></div>`;
  }

  function footer() {
    return `<footer class="site-footer"><div class="footer-top"><a class="brand brand-light" href="${pageHref("")}"><span class="brand-mark">YGX</span><span class="brand-name">GROUP</span></a><span>${t("vision")}</span><a href="#/admin/login">${t("admin")} ↗</a></div><div class="footer-bottom"><span>© YGX GROUP</span><span>${t("footerNote")}</span><span>${t("privacy")}</span></div></footer>`;
  }

  function buildingCard(building, index) {
    return `<article class="building-card building-card-${building.style}">
      <a href="#/buildings/${building.id}" class="building-art-link" aria-label="${t("viewBuilding")}: ${esc(building.name)}"><div class="card-skyline"><div class="tower-shape"></div><span class="card-number">0${index + 1}</span></div></a>
      <div class="building-card-info"><div><p class="eyebrow">${esc(building.country)} · ${esc(building.city)}</p><h3>${esc(building.name)}</h3></div><a class="arrow-link" href="#/buildings/${building.id}" aria-label="${t("viewBuilding")}">↗</a></div>
      <div class="building-card-meta"><span>${building.floors} ${t("floors")}</span><span>${building.basements} ${t("basements")}</span></div>
    </article>`;
  }

  function homepage() {
    return `<main>
      <section class="hero"><div class="hero-backdrop"></div><div class="hero-content"><p class="eyebrow">${t("heroTag")}</p><h1>${t("slogan")}</h1><p class="hero-sub">${t("heroSub")}</p><a class="button button-light" href="#/ecosystem">${t("explore")} <span>↗</span></a></div><div class="hero-side-note">SEOUL&nbsp; · &nbsp;ULAANBAATAR&nbsp; · &nbsp;NEW YORK</div><div class="hero-bottom"><span>01 — 03</span><span>${t("location")}</span><span>SCROLL TO EXPLORE ↓</span></div></section>
      <section class="intro-section section-wrap"><div class="intro-index">01 / <span>VISION</span></div><div class="intro-copy"><p class="eyebrow">${t("introEyebrow")}</p><h2>${t("intro")}</h2><p>${t("vision")}</p><a class="text-link" href="#/ecosystem">${t("ecosystemTitle")} <span>↗</span></a></div><div class="intro-side"><span class="monogram">X</span><span>BUILDING A MORE<br>CONNECTED WORLD</span></div></section>
      <section class="home-sections"><div class="section-wrap"><p class="eyebrow">${t("homeSections")}</p><div class="home-section-grid">
        <a class="home-section-card home-section-entertainment" href="${pageHref("entertainment")}"><span class="home-section-number">01</span><span class="home-section-mark">♫</span><h2>${t("entertainment")}</h2><p>${t("sectionEntertainment")}</p><span class="home-section-cta">${t("explore")} ↗</span></a>
        <a class="home-section-card home-section-buildings" href="${pageHref("buildings")}"><span class="home-section-number">02</span><span class="home-section-mark">▥</span><h2>${t("buildings")}</h2><p>${t("sectionBuildings")}</p><span class="home-section-cta">${t("explore")} ↗</span></a>
        <a class="home-section-card home-section-subsidiaries" href="${pageHref("subsidiaries")}"><span class="home-section-number">03</span><span class="home-section-mark">⌘</span><h2>${t("subsidiaries")}</h2><p>${t("sectionSubsidiaries")}</p><span class="home-section-cta">${t("explore")} ↗</span></a>
      </div></div></section>
      <section class="headquarters-section"><div class="section-wrap"><div class="section-heading"><div><p class="eyebrow">${t("headquartersLabel")}</p><h2>${t("headquartersTitle")}</h2></div><a class="text-link" href="#/buildings">${t("discover")} <span>↗</span></a></div><div class="building-grid">${headquarters.map(buildingCard).join("")}</div></div></section>
      <section class="ecosystem-band"><div class="section-wrap ecosystem-band-inner"><p class="eyebrow">02 / ECOSYSTEM</p><div><h2>${t("ecosystemTitle")}</h2><p>${t("ecosystemText")}</p><a class="button button-outline" href="#/ecosystem">${t("explore")} <span>↗</span></a></div></div></section>
      <section class="division-preview section-wrap"><div><p class="eyebrow">03 / YGX GROUP</p><h2>${t("divisionsTitle")}</h2><p>${t("divisionsText")}</p></div><div class="division-chips">${organizations.filter(org => org.category === "Division").map(org => `<a href="#/divisions/${encodeURIComponent(org.name)}">${esc(org.name)} <span>↗</span></a>`).join("")}</div></section>
      <section class="home-news"><div class="section-wrap"><div class="section-heading"><div><p class="eyebrow">04 / YGX GROUP</p><h2>${t("newsTitle")}</h2></div><a class="text-link" href="#/news">${t("news")} <span>↗</span></a></div>${state.records.news.length ? `<div class="news-grid">${state.records.news.slice(0, 3).map(item => `<a class="news-card" href="#/profile/news/${encodeURIComponent(item.id)}"><span class="eyebrow">${esc(item.category || t("news"))} ${item.releaseDate ? `· ${esc(item.releaseDate)}` : ""}</span><strong>${esc(item.title)}</strong><span>${esc(item.description || "")}</span></a>`).join("")}</div>` : `<p class="empty-state">${t("noRecords")}</p>`}</div></section>
      <section class="closing-banner"><div><p class="eyebrow">YGX GROUP · 2026</p><h2>${t("newsTitle")}</h2><p>${t("newsText")}</p></div><a class="button button-light" href="#/admin">${t("openAdmin")} <span>↗</span></a></section>
    </main>`;
  }

  function ecosystemPage() {
    const term = searchTerm.toLowerCase();
    const shown = organizations.filter(org => org.name.toLowerCase().includes(term) || org.category.toLowerCase().includes(term));
    const groups = ["Entertainment", "Corporate", "Division"];
    return `<main class="page-main"><section class="page-hero compact-hero"><p class="eyebrow">YGX GROUP / ECOSYSTEM</p><h1>${t("ecosystemTitle")}</h1><p>${t("ecosystemText")}</p></section><section class="content-section"><div class="directory-tools"><div><span class="eyebrow">${shown.length} ${t("organizations")}</span></div><input class="search-input" type="search" data-action="directory-search" placeholder="${t("searchOrganizations")}" value="${esc(searchTerm)}"></div>${groups.map(group => {
      const entries = shown.filter(org => org.category === group);
      return entries.length ? `<section class="directory-group"><div class="directory-group-head"><p class="eyebrow">${group === "Entertainment" ? t("entertainment") : group === "Corporate" ? t("corporateStructure") : t("divisions")} <span>${String(entries.length).padStart(2, "0")}</span></p><div class="hairline"></div></div><div class="organization-grid">${entries.map((org, index) => `<a class="organization-card" href="#/organization/${org.id}"><span class="org-index">${String(index + 1).padStart(2, "0")}</span><span><strong>${esc(org.name)}</strong><small>${org.category === "Division" ? t("divisions") : org.category === "Corporate" ? t("corporateStructure") : t("entertainment")}</small></span><span class="org-arrow">↗</span></a>`).join("")}</div></section>` : "";
    }).join("")}${shown.length ? "" : `<p class="empty-state">${t("noResults")}</p>`}</section></main>`;
  }

  function entertainmentPage() {
    const categories = [
      { title: "entertainmentCompanies", href: "#/ecosystem", mark: "◇", note: organizations.filter(item => item.category === "Entertainment").length, unit: "organizations" },
      { title: "artistsAndGroups", href: "#/artists", mark: "♫", note: state.records.artists.length, unit: "artists" },
      { title: "actorsAndActresses", href: "#/actors", mark: "◉", note: state.records.actors.length, unit: "actors" },
      { title: "producersComposers", href: "#/producers", mark: "✳", note: state.records.producers.length, unit: "producers" },
      { title: "choreography", href: "#/choreographers", mark: "⌁", note: state.records.choreographers.length, unit: "choreographers" },
      { title: "musicArchive", href: "#/songs", mark: "♪", note: state.records.songs.length, unit: "songs" }
    ];
    return `<main class="page-main"><section class="page-hero compact-hero"><p class="eyebrow">YGX GROUP / ${t("entertainment")}</p><h1>${t("entertainmentDirectory")}</h1><p>${t("entertainmentIntro")}</p></section><section class="content-section"><div class="entertainment-links">${categories.map((category, index) => `<a class="entertainment-link-card" href="${category.href}"><span class="entertainment-link-index">0${index + 1}</span><span class="entertainment-link-mark">${category.mark}</span><strong>${t(category.title)}</strong><small>${category.note} ${t(category.unit)}</small><span class="entertainment-link-arrow">↗</span></a>`).join("")}</div><section class="directory-group entertainment-organizations"><div class="directory-group-head"><p class="eyebrow">${t("entertainmentCompanies")} <span>${organizations.filter(item => item.category === "Entertainment").length}</span></p><div class="hairline"></div></div><div class="organization-grid">${organizations.filter(item => item.category === "Entertainment").map(org => `<a class="organization-card" href="#/organization/${org.id}"><span class="org-index">${esc(org.category)}</span><span><strong>${esc(org.name)}</strong><small>${t("profile")}</small></span><span class="org-arrow">↗</span></a>`).join("")}</div></section><p class="notice notice-neutral">${t("ownershipNotice")}</p></section></main>`;
  }

  function subsidiariesPage() {
    const categories = [
      { key: "ygxDivisions", category: "Division" },
      { key: "subsidiaryOrganizations", category: "Corporate" },
      { key: "entertainmentCompanies", category: "Entertainment" }
    ];
    return `<main class="page-main"><section class="page-hero compact-hero"><p class="eyebrow">YGX GROUP / ${t("subsidiaries")}</p><h1>${t("subsidiaryDirectory")}</h1><p>${t("subsidiariesIntro")}</p></section><section class="content-section"><p class="notice notice-neutral ownership-notice">${t("ownershipNotice")}</p>${categories.map(group => { const entries = organizations.filter(item => item.category === group.category); return `<section class="directory-group subsidiary-group"><div class="directory-group-head"><p class="eyebrow">${t(group.key)} <span>${String(entries.length).padStart(2, "0")}</span></p><div class="hairline"></div></div><div class="organization-grid">${entries.map((org, index) => `<a class="organization-card" href="#/organization/${org.id}"><span class="org-index">${String(index + 1).padStart(2, "0")}</span><span><strong>${esc(org.name)}</strong><small>${t("profile")}</small></span><span class="org-arrow">↗</span></a>`).join("")}</div></section>`; }).join("")}</section></main>`;
  }

  function organizationPage(id) {
    const org = organizations.find(item => item.id === id);
    if (!org) return notFound();
    return `<main class="page-main"><section class="page-hero profile-hero"><p class="eyebrow">${t("ecosystem")} / ${esc(org.category)}</p><h1>${esc(org.name)}</h1><p>${t("profile")}</p><span class="profile-stamp">${esc(org.name.slice(0, 2).toUpperCase())}</span></section><section class="content-section profile-content"><p class="notice notice-neutral">${t("ecosystemText")}</p><div class="profile-facts"><div><span class="eyebrow">${t("category")}</span><strong>${esc(org.category === "Division" ? t("divisions") : org.category === "Corporate" ? t("corporateStructure") : t("entertainment"))}</strong></div><div><span class="eyebrow">${t("status")}</span><strong>${t("editable")}</strong></div><div><span class="eyebrow">${t("details")}</span><strong>${t("noRecords")}</strong></div></div><a class="text-link" href="#/ecosystem">← ${t("ecosystem")}</a></section></main>`;
  }

  function buildingsPage() {
    return `<main class="page-main"><section class="page-hero compact-hero"><p class="eyebrow">${t("headquartersLabel")}</p><h1>${t("headquartersTitle")}</h1><p>${t("buildingExplorer")} · ${t("floorCount")}: 400 · ${t("basementCount")}: 19</p></section><section class="content-section"><div class="building-grid building-grid-large">${headquarters.map(buildingCard).join("")}</div><p class="small-note">${t("noFloorDetails")}</p></section></main>`;
  }

  function floorEmpty(floor) {
    return !isAssigned(floor);
  }

  function filteredBuildingFloors(buildingId) {
    const collection = buildingFloors(buildingId);
    if (activeFloorFilter === "empty") return collection.filter(floorEmpty);
    if (activeFloorFilter === "assigned") return collection.filter(floor => !floorEmpty(floor));
    return collection;
  }

  function floorControls(building, selected) {
    const collection = filteredBuildingFloors(building.id);
    const above = collection.filter(floor => floor.floorType === "above-ground").sort((a, b) => b.floorNumber - a.floorNumber);
    const basement = collection.filter(floor => floor.floorType === "basement").sort((a, b) => a.floorNumber - b.floorNumber);
    return `<div class="floor-directory-head"><div><p class="eyebrow">${t("floorDirectory")}</p><strong>${t("floorCount")}: ${building.floors} <span>·</span> ${t("basementCount")}: ${building.basements}</strong></div><select data-action="floor-filter" aria-label="${t("filter")}"><option value="all" ${activeFloorFilter === "all" ? "selected" : ""}>${t("allFloors")}</option><option value="empty" ${activeFloorFilter === "empty" ? "selected" : ""}>${t("emptyFilter")}</option><option value="assigned" ${activeFloorFilter === "assigned" ? "selected" : ""}>${t("assignedFilter")}</option></select></div><div class="floor-list"><div class="floor-list-label">${t("aboveGround")} <span>${above.length}</span></div><div class="floor-buttons">${above.map(floor => floorButton(floor, selected)).join("")}</div>${basement.length ? `<div class="floor-list-label basement-label">${t("basement")} <span>${basement.length}</span></div><div class="floor-buttons basement-buttons">${basement.map(floor => floorButton(floor, selected)).join("")}</div>` : ""}</div>`;
  }

  function floorButton(floor, selected) {
    const key = floorKey(floor);
    return `<button class="floor-button ${key === floorKey(selected) ? "selected" : ""} ${floorEmpty(floor) ? "floor-empty" : "floor-assigned"}" data-action="select-floor" data-floor="${key}" aria-label="${t("floor")} ${floorLabel(floor)}">${floorLabel(floor)}</button>`;
  }

  function floorDetails(floor, editing = false, admin = false) {
    const assigned = isAssigned(floor);
    if (editing) {
      return `<form class="floor-form" data-form="floor">
        <div class="form-heading"><div><p class="eyebrow">${floorLabel(floor)} · ${floor.floorType === "basement" ? t("basement") : t("aboveGround")}</p><h3>${t("editFloor")}</h3></div><span class="status-pill ${assigned ? "status-assigned" : ""}">${assigned ? t("assignedFilter") : t("unassigned")}</span></div>
        <div class="form-grid">
          ${floorInput("floorName", floor.floorName)}
          ${floorInput("department", floor.department)}
          ${floorInput("company", floor.company)}
          ${floorInput("accessLevel", floor.accessLevel)}
          ${floorInput("description", floor.description, true)}
          ${floorInput("facilities", (floor.facilities || []).join("\\n"), true, t("facilities") + " · one per line")}
          ${floorInput("interiorImages", (floor.interiorImages || []).join("\\n"), true, t("interiorImages") + " · one URL per line")}
        </div><div class="form-actions"><button class="button button-dark" type="submit">${t("saveFloor")}</button><button class="button button-outline-dark" type="button" data-action="floor-cancel">${t("cancelEdit")}</button>${assigned ? `<button class="button button-danger" type="button" data-action="floor-clear">${t("clearFloor")}</button>` : ""}</div>
        <p class="form-error" aria-live="polite"></p>
      </form>`;
    }
    const images = (floor.interiorImages || []).filter(isHttpUrl);
    return `<div class="floor-detail-card"><div class="floor-detail-heading"><p class="eyebrow">${t("floor")} ${floorLabel(floor)} · ${floor.floorType === "basement" ? t("basement") : t("aboveGround")}</p>${assigned ? `<span class="status-pill status-assigned">${t("assignedFilter")}</span>` : ""}</div><h2>${esc(floor.floorName || t("unassigned"))}</h2>${assigned ? `<div class="floor-detail-fields">${floor.department ? `<div><span class="eyebrow">${t("department")}</span><strong>${esc(floor.department)}</strong></div>` : ""}${floor.company ? `<div><span class="eyebrow">${t("company")}</span><strong>${esc(floor.company)}</strong></div>` : ""}${floor.accessLevel ? `<div><span class="eyebrow">${t("accessLevel")}</span><strong>${esc(floor.accessLevel)}</strong></div>` : ""}</div>${floor.description ? `<p class="floor-description">${esc(floor.description)}</p>` : ""}${floor.facilities?.length ? `<div class="floor-facilities"><span class="eyebrow">${t("facilities")}</span><div>${floor.facilities.map(item => `<span>${esc(item)}</span>`).join("")}</div></div>` : ""}${images.length ? `<div class="interior-images">${images.map(url => `<img src="${esc(url)}" alt="${esc(floor.floorName || t("floor"))}" loading="lazy">`).join("")}</div>` : ""}` : `<p class="muted-copy">${t("noDepartment")}</p><p class="muted-copy">${t("noFloorDetails")}</p>`}${admin ? `<button class="button button-outline-dark floor-edit-button" data-action="floor-edit">${t("editFloor")}</button>` : ""}</div>`;
  }

  function floorInput(key, value, wide = false, hint = "") {
    const area = wide;
    return `<label class="field ${wide ? "field-wide" : ""}"><span>${t(key)}</span>${area ? `<textarea name="${key}" rows="${key === "description" ? 3 : 2}" placeholder="${esc(hint)}">${esc(value || "")}</textarea>` : `<input name="${key}" value="${esc(value || "")}" autocomplete="off">`}</label>`;
  }

  function isHttpUrl(value) {
    try { return ["http:", "https:"].includes(new URL(value).protocol); } catch { return false; }
  }

  function buildingPage(buildingId) {
    const building = buildingById(buildingId);
    let floor = state.floors.find(item => floorKey(item) === selectedFloorId && item.buildingId === building.id);
    if (!floor) {
      floor = state.floors.find(item => item.buildingId === building.id && item.floorType === "above-ground" && item.floorNumber === building.floors);
      selectedFloorId = floorKey(floor);
    }
    return `<main class="page-main building-page"><section class="page-hero building-hero hero-${building.style}"><p class="eyebrow">${t("buildingExplorer")} / ${esc(building.city)}, ${esc(building.country)}</p><h1>${esc(building.name)}</h1><p>${esc(building.concept)}</p><a href="#/admin/floors?building=${building.id}" class="button button-outline">${t("manageBuildings")} <span>↗</span></a></section>
      <section class="content-section building-explorer"><div class="building-summary"><div><p class="eyebrow">${t("specifications")}</p><div class="spec-grid"><div><strong>${building.floors}</strong><span>${t("floorCount")}</span></div><div><strong>${building.basements}</strong><span>${t("basementCount")}</span></div><div><strong>${esc(building.city)}</strong><span>${t("city")}</span></div><div><strong>${esc(building.country)}</strong><span>${t("country")}</span></div></div><div class="concept-note"><span class="eyebrow">${t("architecturalConcept")}</span><p>${esc(building.concept)}</p></div></div><section class="model-panel"><div class="model-toolbar"><span class="eyebrow">${t("exterior")} / 3D VIEW</span><div><button data-action="section-toggle" class="model-tool ${route.params.get("sectionView") === "1" ? "active" : ""}" title="${t("sectionView")}">▤ <span>${t("sectionView")}</span></button><button data-action="camera-reset" class="model-tool" title="${t("cameraReset")}">⟳</button></div></div><canvas class="building-canvas" data-style="${building.style}" data-floor="${floor.floorType}:${floor.floorNumber}" aria-label="${esc(building.name)} interactive 3D building visualization"></canvas><div class="model-caption"><span>${t("modelNote")}</span><span>${t("rotateHint")}</span></div></section></div>
      <div class="explorer-layout"><section class="selected-floor-area" id="selected-floor">${floorDetails(floor)}</section><aside class="floor-directory">${floorControls(building, floor)}</aside></div>
      <div class="gallery-note"><span class="eyebrow">${t("exteriorGallery")} / ${t("interiorGallery")}</span><p>${t("galleryEmpty")}</p></div></section></main>`;
  }

  function divisionPage(name) {
    const division = organizations.find(item => item.category === "Division" && item.name === decodeURIComponent(name));
    if (!division) return notFound();
    const categories = ["Architecture", "Engineering", "Interior design", "Construction", "Urban planning", "Real estate", "Infrastructure", "Smart buildings"];
    return `<main class="page-main"><section class="page-hero compact-hero"><p class="eyebrow">${t("divisions")} / YGX GROUP</p><h1>${esc(division.name)}</h1><p>${t("overview")} · ${t("departments")} · ${t("projects")} · ${t("employees")} · ${t("news")} · ${t("contact")}</p></section><section class="content-section"><div class="division-detail"><div><p class="eyebrow">${t("overview")}</p><h2>${t("divisionsTitle")}</h2><p>${t("divisionsText")}</p></div><div class="service-grid">${categories.map((category, index) => `<div class="service-card"><span>0${index + 1}</span><strong>${t(category === "Interior design" ? "interiorDesign" : category === "Urban planning" ? "urbanPlanning" : category === "Real estate" ? "realEstate" : category === "Smart buildings" ? "smartBuildings" : category.toLowerCase().replace(" ", "")) || category}</strong></div>`).join("")}</div></div><div class="empty-record-panel"><span class="eyebrow">${t("projects")}</span><p>${t("noRecords")}</p><a class="text-link" href="#/admin/projects">${t("addItem")} ↗</a></div></section></main>`;
  }

  function recordCard(record, key) {
    const name = record.name || record.title || t("name");
    const description = record.description || record.details || "";
    const detailFields = (fields[key] || []).filter(field => !["name", "title", "description"].includes(field) && record[field]);
    return `<article class="record-card"><div class="record-card-top"><span class="eyebrow">${esc(record.category || record.role || t(key))}</span><span class="record-card-number">${String(state.records[key].indexOf(record) + 1).padStart(2, "0")}</span></div><h3><a href="#/profile/${key}/${encodeURIComponent(record.id)}">${esc(name)}</a></h3>${description ? `<p>${esc(description)}</p>` : `<p class="muted-copy">${t("noFloorDetails")}</p>`}<div class="record-tags">${detailFields.slice(0, 3).map(field => `<span>${esc(record[field])}</span>`).join("")}</div><div class="record-actions"><a class="text-button" href="#/profile/${key}/${encodeURIComponent(record.id)}">${t("profile")}</a><button class="text-button" data-action="record-edit" data-key="${key}" data-id="${record.id}">${t("edit")}</button><button class="text-button text-danger" data-action="record-delete" data-key="${key}" data-id="${record.id}">${t("delete")}</button></div></article>`;
  }

  function recordsPage(key, adminMode = false) {
    const titles = { artists: "artistManagement", actors: "actorManagement", producers: "creativePersonnel", choreographers: "creativePersonnel", creative: "creativePersonnel", songs: "songArchive", projects: "constructionTitle", employees: "employees", news: "news", subsidiaries: "subsidiaries" };
    const filterValues = [...new Set(state.records[key].map(record => record.category || record.agency || record.group || record.label).filter(Boolean))];
    const filtered = state.records[key].filter(record => JSON.stringify(record).toLowerCase().includes(searchTerm.toLowerCase()) && (!activeRecordFilter || [record.category, record.agency, record.group, record.label].includes(activeRecordFilter)));
    return `<main class="page-main"><section class="page-hero compact-hero"><p class="eyebrow">${adminMode ? "YGX GROUP / ADMIN" : "YGX GROUP / MANAGEMENT"}</p><h1>${t(titles[key] || key)}</h1><p>${t("editable")} · ${filtered.length} ${t(key)}</p></section><section class="content-section"><div class="directory-tools"><span class="eyebrow">${t(key)} / ${state.records[key].length}</span><input class="search-input" type="search" data-action="records-search" placeholder="${t("searchRecords")}" value="${esc(searchTerm)}">${filterValues.length ? `<select class="record-filter" data-action="record-filter" aria-label="${t("filter")}"><option value="">${t("all")}</option>${filterValues.map(value => `<option value="${esc(value)}" ${activeRecordFilter === value ? "selected" : ""}>${esc(value)}</option>`).join("")}</select>` : ""}${adminMode ? `<button class="button button-dark" data-action="record-add" data-key="${key}">＋ ${t("addItem")}</button>` : ""}</div>${filtered.length ? `<div class="record-grid">${filtered.map(record => recordCard(record, key)).join("")}</div>` : `<div class="empty-record-panel"><span class="eyebrow">${t(key)}</span><p>${t("noRecords")}</p>${adminMode ? `<button class="button button-outline-dark" data-action="record-add" data-key="${key}">${t("addItem")}</button>` : ""}</div>`}</section></main>`;
  }

  function recordProfile(key, id) {
    const record = state.records[key]?.find(item => item.id === decodeURIComponent(id));
    if (!record) return notFound();
    const title = record.name || record.title || t("profile");
    const entries = (fields[key] || []).filter(field => field !== "name" && field !== "title" && record[field]);
    return `<main class="page-main"><section class="page-hero profile-hero"><p class="eyebrow">YGX GROUP / ${t(key)}</p><h1>${esc(title)}</h1><p>${esc(record.role || record.category || t("profile"))}</p><span class="profile-stamp">${esc(title.slice(0, 2).toUpperCase())}</span></section><section class="content-section profile-content">${record.description ? `<p class="floor-description">${esc(record.description)}</p>` : ""}<div class="profile-facts">${entries.length ? entries.map(field => `<div><span class="eyebrow">${t(field)}</span><strong>${esc(record[field])}</strong></div>`).join("") : `<div><span class="eyebrow">${t("details")}</span><strong>${t("noRecords")}</strong></div>`}</div><a class="text-link" href="#/${key}">← ${t(key)}</a></section></main>`;
  }

  function adminMenu() {
    const entries = [
      ["dashboard", "dashboard", "dashboard"], ["structure", "corporateStructure", "corporateStructure"],
      ["subsidiaries", "subsidiaries", "subsidiaries"], ["artists", "artists", "artists"], ["actors", "actors", "actors"],
      ["producers", "producers", "producers"], ["choreographers", "choreographers", "choreographers"], ["creative", "creativePersonnel", "creativePersonnel"],
      ["songs", "musicArchive", "songs"], ["buildings", "buildings", "buildings"], ["floors", "floorsSection", "floors"],
      ["projects", "constructionProjects", "projects"], ["employees", "employees", "employees"], ["news", "news", "news"], ["settings", "settings", "settings"]
    ];
    return `<aside class="admin-sidebar"><a class="admin-brand" href="#/admin/dashboard"><span class="brand-mark">YGX</span><span>GROUP<br><small>ADMINISTRATION</small></span></a><p class="eyebrow">${t("management")}</p><nav>${entries.map(([path, key, icon]) => `<a href="#/admin/${path}" class="${route.section === path || (!route.section && path === "dashboard") ? "active" : ""}"><span class="admin-nav-icon">${adminIcon(icon)}</span>${t(key)}</a>`).join("")}</nav><div class="sidebar-bottom"><a href="${pageHref("")}">← ${t("home")}</a><button class="sidebar-logout" data-action="admin-logout">${t("signOut")} ↗</button><span>YGX GROUP · 1.0</span></div></aside>`;
  }

  function adminIcon(name) {
    const icons = { dashboard: "◫", corporateStructure: "⌘", subsidiaries: "◇", artists: "♫", actors: "◉", producers: "✳", choreographers: "⌁", songs: "♪", buildings: "▥", floors: "▤", projects: "⌂", employees: "♙", news: "▧", settings: "⚙" };
    return icons[name] || "·";
  }

  function statistics() {
    const totalFloors = state.floors.length;
    const assigned = state.floors.filter(isAssigned).length;
    return [
      [t("totalCompanies"), organizations.length + state.records.subsidiaries.length, "⌘"],
      [t("totalArtists"), state.records.artists.length, "♫"],
      [t("totalActors"), state.records.actors.length, "◉"],
      [t("totalSongs"), state.records.songs.length, "♪"],
      [t("totalBuildings"), headquarters.length, "▥"],
      [t("totalFloors"), totalFloors, "▤"],
      [t("assignedFloors"), assigned, "✓"],
      [t("emptyFloors"), totalFloors - assigned, "○"],
      [t("totalProjects"), state.records.projects.length, "⌂"]
    ];
  }

  function dashboard() {
    return `<div class="admin-page-heading"><div><p class="eyebrow">YGX GROUP / ADMINISTRATION</p><h1>${t("dashboard")}</h1><p>${t("dashboardWelcome")}</p></div><span class="admin-date">LOCAL WORKSPACE</span></div><div class="notice notice-warning"><span>!</span><p>${t("securityWarning")} <strong>${t("localStorageNote")}</strong></p></div><div class="stats-grid">${statistics().map(([name, value, icon]) => `<article class="stat-card"><div class="stat-icon">${icon}</div><span>${esc(name)}</span><strong>${value}</strong></article>`).join("")}</div><div class="admin-lower-grid"><section class="admin-panel"><div class="panel-heading"><div><p class="eyebrow">${t("headquartersLabel")}</p><h2>${t("buildings")}</h2></div><a href="#/admin/buildings">↗</a></div>${headquarters.map(building => { const count = buildingFloors(building.id).filter(isAssigned).length; return `<a class="admin-building-row" href="#/admin/floors?building=${building.id}"><span class="admin-building-icon">▥</span><span><strong>${esc(building.name)}</strong><small>${building.city}, ${building.country}</small></span><span class="admin-building-count">${count} / ${building.floors + building.basements}<small>${t("assignedFloors")}</small></span></a>`; }).join("")}<a class="text-link panel-link" href="#/admin/floors">${t("manageBuildings")} →</a></section><section class="admin-panel"><div class="panel-heading"><div><p class="eyebrow">${t("quickActions")}</p><h2>${t("management")}</h2></div></div><div class="quick-actions"><a href="#/admin/floors">${t("floorsSection")} <span>↗</span></a><a href="#/admin/artists">${t("artists")} <span>↗</span></a><a href="#/admin/songs">${t("songs")} <span>↗</span></a><a href="#/admin/projects">${t("constructionProjects")} <span>↗</span></a><a href="#/admin/structure">${t("corporateStructure")} <span>↗</span></a><a href="#/admin/settings">${t("settings")} <span>↗</span></a></div></section></div>`;
  }

  function adminBuildings() {
    return `<div class="admin-page-heading"><div><p class="eyebrow">YGX GROUP / ${t("management")}</p><h1>${t("buildings")}</h1><p>${t("buildingExplorer")}</p></div></div><div class="admin-building-grid">${headquarters.map(building => { const floorsInBuilding = buildingFloors(building.id); return `<article class="admin-building-card"><div class="admin-building-visual building-card-${building.style}"><div class="tower-shape"></div></div><p class="eyebrow">${esc(building.country)} · ${esc(building.city)}</p><h2>${esc(building.name)}</h2><p>${esc(building.concept)}</p><div class="admin-building-spec"><span>${building.floors} ${t("floors")}</span><span>${building.basements} ${t("basements")}</span><span>${floorsInBuilding.filter(isAssigned).length} ${t("assignedFilter")}</span></div><a class="button button-dark" href="#/admin/floors?building=${building.id}">${t("manageBuildings")} <span>↗</span></a><a class="text-link" href="#/buildings/${building.id}">${t("buildingExplorer")} →</a></article>`; }).join("")}</div>`;
  }

  function adminFloors() {
    const building = buildingById(route.params.get("building") || "seoul");
    const collection = filteredBuildingFloors(building.id);
    let floor = state.floors.find(item => floorKey(item) === selectedFloorId && item.buildingId === building.id);
    if (!floor) {
      floor = state.floors.find(item => item.buildingId === building.id && item.floorType === "above-ground" && item.floorNumber === building.floors);
      selectedFloorId = floorKey(floor);
      floorEditMode = false;
    }
    const countAssigned = buildingFloors(building.id).filter(isAssigned).length;
    return `<div class="admin-page-heading"><div><p class="eyebrow">YGX GROUP / ${t("buildings")} / ${t("floorsSection")}</p><h1>${t("floorsSection")}</h1><p>${t("localStorageNote")}</p></div><span class="admin-date">${countAssigned} / ${buildingFloors(building.id).length} ${t("assignedFloors")}</span></div><div class="notice notice-neutral floor-inventory-note"><span>i</span><p>${t("emptyFloorCount")}: <strong>${buildingFloors(building.id).length - countAssigned}</strong> · ${t("noFloorDetails")}</p></div><div class="floor-admin-select"><label><span>${t("buildingSelect")}</span><select data-action="building-select">${headquarters.map(item => `<option value="${item.id}" ${item.id === building.id ? "selected" : ""}>${esc(item.name)} — ${item.city}</option>`).join("")}</select></label><div class="building-admin-facts"><span>${building.floors} ${t("floors")}</span><span>${building.basements} ${t("basements")}</span><a href="#/buildings/${building.id}">${t("buildingExplorer")} ↗</a></div></div><div class="floor-admin-layout"><section class="floor-admin-directory">${floorControls(building, floor)}<p class="floor-results">${collection.length} ${t("floorsSection")}</p></section><section class="floor-admin-editor" id="selected-floor">${floorDetails(floor, floorEditMode, true)}</section></div>`;
  }

  function adminSection() {
    const section = route.section || "dashboard";
    if (section === "dashboard") return dashboard();
    if (section === "buildings") return adminBuildings();
    if (section === "floors") return adminFloors();
    if (section === "structure") return `<div class="admin-page-heading"><div><p class="eyebrow">YGX GROUP / ${t("management")}</p><h1>${t("corporateStructure")}</h1><p>${t("ecosystemText")}</p></div></div>${ecosystemAdminContent()}`;
    if (section === "settings") return `<div class="admin-page-heading"><div><p class="eyebrow">YGX GROUP / ADMINISTRATION</p><h1>${t("settings")}</h1><p>${t("localStorageNote")}</p></div></div><div class="settings-card"><p class="eyebrow">${t("localOnly")}</p><h2>${t("privacy")}</h2><p>${t("securityWarning")}</p><p>${t("localStorageNote")}</p><button class="button button-danger" data-action="clear-local-data">${t("clearLocalData")}</button></div>`;
    if (labels[section]) return recordsPage(section, true);
    return notFound();
  }

  function ecosystemAdminContent() {
    return `<div class="admin-section-intro"><div><p class="eyebrow">${organizations.length + state.records.subsidiaries.length} ${t("organizations")}</p><p>${t("ecosystemText")}</p></div><button class="button button-dark" data-action="record-add" data-key="subsidiaries">＋ ${t("addItem")}</button></div><div class="organization-grid admin-organization-grid">${organizations.map(org => `<a class="organization-card" href="#/organization/${org.id}"><span class="org-index">${esc(org.category)}</span><span><strong>${esc(org.name)}</strong><small>${t("profile")}</small></span><span class="org-arrow">↗</span></a>`).join("")}${state.records.subsidiaries.map(record => `<div class="organization-card"><span class="org-index">${esc(record.category || t("subsidiaries"))}</span><span><strong>${esc(record.name)}</strong><small>${esc(record.description || t("editable"))}</small></span><button class="text-button" data-action="record-edit" data-key="subsidiaries" data-id="${record.id}">${t("edit")}</button></div>`).join("")}</div>`;
  }

  function adminLoginPage() {
    if (hasAdminSession()) {
      return `<main class="auth-page"><section class="auth-card"><div class="auth-topbar"><a class="brand auth-brand" href="${pageHref("")}"><span class="brand-mark">YGX</span><span class="brand-name">GROUP</span></a>${authLanguageControl()}</div><p class="eyebrow">${t("management")}</p><h1>${t("adminTitle")}</h1><p>${t("adminSignedIn")}</p><div class="notice notice-warning auth-warning">${t("prototypeAuthWarning")}</div><div class="auth-actions"><a class="button button-dark" href="#/admin/dashboard">${t("dashboard")} ↗</a><button class="button button-outline-dark" data-action="admin-logout">${t("signOut")}</button></div></section></main>`;
    }
    let credentialExists = false;
    try { credentialExists = Boolean(localStorage.getItem(adminCredentialKey)); } catch (error) { console.error("Could not check administrator setup:", error); }
    const setup = !credentialExists;
    return `<main class="auth-page"><section class="auth-card"><div class="auth-topbar"><a class="brand auth-brand" href="${pageHref("")}" aria-label="YGX Group home"><span class="brand-mark">YGX</span><span class="brand-name">GROUP</span></a>${authLanguageControl()}</div><p class="eyebrow">YGX GROUP / ${t("management")}</p><h1>${setup ? t("setupTitle") : t("loginTitle")}</h1><p class="auth-intro">${setup ? t("setupIntro") : t("loginIntro")}</p><div class="notice notice-warning auth-warning">${t("prototypeAuthWarning")}</div><form class="auth-form" data-form="admin-auth" data-mode="${setup ? "setup" : "login"}"><label class="field"><span>${t("accessCode")}</span><input name="accessCode" type="password" minlength="12" autocomplete="${setup ? "new-password" : "current-password"}" required></label>${setup ? `<label class="field"><span>${t("confirmAccessCode")}</span><input name="confirmCode" type="password" minlength="12" autocomplete="new-password" required></label>` : ""}<p class="form-error" aria-live="polite"></p><button class="button button-dark" type="submit">${setup ? t("setAccessCode") : t("signIn")} <span>↗</span></button></form><div class="auth-footer"><a href="${pageHref("")}">← ${t("home")}</a>${setup ? "" : `<button class="text-button" data-action="admin-reset">${t("resetAccess")}</button>`}</div></section></main>`;
  }

  function authLanguageControl() {
    return `<label class="language-switch auth-language" aria-label="${t("selectLanguage")}"><span>◎</span><select data-action="language" aria-label="${t("selectLanguage")}"><option value="en" ${language() === "en" ? "selected" : ""}>EN</option><option value="mn" ${language() === "mn" ? "selected" : ""}>MN</option></select></label>`;
  }

  function encodeBase64(bytes) {
    return btoa(String.fromCharCode(...new Uint8Array(bytes)));
  }

  async function deriveAccessCode(code, salt) {
    if (!window.crypto?.subtle || !window.crypto?.getRandomValues) throw new Error(t("authUnavailable"));
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveBits"]);
    return crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 250000, hash: "SHA-256" }, key, 256);
  }

  function sameBytes(left, right) {
    if (left.byteLength !== right.byteLength) return false;
    const a = new Uint8Array(left), b = new Uint8Array(right);
    let difference = 0;
    for (let index = 0; index < a.length; index++) difference |= a[index] ^ b[index];
    return difference === 0;
  }

  function adminPage() {
    if (route.section === "login") return adminLoginPage();
    if (!hasAdminSession()) {
      go("admin/login");
      route = parseRoute();
      return adminLoginPage();
    }
    return `<main class="admin-shell">${adminMenu()}<section class="admin-content">${adminSection()}</section></main>`;
  }

  function recordsRoute() {
    const key = route.path === "entertainment" ? "artists" : route.path;
    return labels[key] ? recordsPage(key) : notFound();
  }

  function notFound() {
    return `<main class="not-found"><p class="eyebrow">404 / YGX GROUP</p><h1>${t("noResults")}</h1><a class="button button-dark" href="#/home">${t("home")} ↗</a></main>`;
  }

  function drawBuilding(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    canvas.width = rect.width * ratio;
    canvas.height = rect.height * ratio;
    ctx.scale(ratio, ratio);
    const width = rect.width, height = rect.height;
    const style = canvas.dataset.style || "seoul";
    const ratioFloor = (canvas.dataset.floor || "above-ground:1").split(":");
    const floorNum = Number(ratioFloor[1]) || 1;
    const sectionMode = route.params.get("sectionView") === "1";
    const palette = style === "seoul" ? ["#aca08b", "#d5c7af", "#877861"] : style === "mongolia" ? ["#b3a78e", "#d7cdb5", "#8d826a"] : ["#8f9697", "#c5c8c6", "#697375"];
    const model = { rot: -0.5, zoom: 1, dragging: false, lastX: 0 };
    const centerX = width * .53, baseY = height * .83;
    const buildingHeight = height * .68, buildingWidth = Math.min(width * .36, 210), depth = buildingWidth * .28;
    const floors = style === "seoul" ? 38 : style === "mongolia" ? 30 : 24;
    const project = (x, y, z) => {
      const cos = Math.cos(model.rot), sin = Math.sin(model.rot);
      const xr = x * cos - z * sin, zr = x * sin + z * cos;
      const perspective = 1 / (1 + zr / 1000);
      return { x: centerX + xr * model.zoom * perspective, y: baseY + (y - zr * .2) * model.zoom * perspective };
    };
    const line = (a, b, color, width = 1) => {
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
    };
    const polygon = (points, color, stroke = "rgba(255,255,255,.25)") => {
      ctx.beginPath(); points.forEach((point, index) => { const p = project(...point); index ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = stroke; ctx.stroke();
    };
    const gridY = baseY - buildingHeight;
    ctx.strokeStyle = "rgba(127,114,92,.13)"; ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(width * .08, gridY + i * 18); ctx.lineTo(width * .92, gridY + i * 18); ctx.stroke(); }
    const heightPerFloor = buildingHeight / floors;
    const highlightedIndex = ratioFloor[0] === "basement" ? floors - 1 : Math.max(0, Math.min(floors - 1, Math.round((floorNum - 1) / (style === "seoul" ? 250 : style === "mongolia" ? 100 : 50) * (floors - 1))));
    polygon([[0, 0, 0], [buildingWidth, 0, 0], [buildingWidth, buildingHeight, 0], [0, buildingHeight, 0]], palette[1]);
    polygon([[buildingWidth, 0, 0], [buildingWidth, 0, depth], [buildingWidth, buildingHeight, depth], [buildingWidth, buildingHeight, 0]], palette[0]);
    polygon([[0, buildingHeight, 0], [buildingWidth, buildingHeight, 0], [buildingWidth, buildingHeight, depth], [0, buildingHeight, depth]], "#ded7ca");
    for (let index = 0; index < floors; index++) {
      const y = index * heightPerFloor;
      const selected = index === highlightedIndex;
      const floorColor = selected ? "rgba(183,153,100,.88)" : "rgba(75,76,71,.52)";
      const p1 = project(0, y, 0), p2 = project(buildingWidth, y, 0);
      const q1 = project(buildingWidth, y, 0), q2 = project(buildingWidth, y, depth);
      line(p1, p2, floorColor, selected ? 2.2 : .8);
      line(q1, q2, selected ? "#aa8751" : "rgba(57,60,57,.35)", selected ? 2 : .8);
    }
    const windows = style === "seoul" ? 5 : 4;
    for (let i = 1; i < windows; i++) {
      const x = buildingWidth * i / windows;
      line(project(x, 0, 0), project(x, buildingHeight, 0), "rgba(70,74,71,.24)", .7);
    }
    if (style === "seoul") {
      polygon([[buildingWidth * .24, buildingHeight, 0], [buildingWidth * .77, buildingHeight, 0], [buildingWidth * .69, buildingHeight + 75, 0], [buildingWidth * .31, buildingHeight + 75, 0]], "#c7bca9");
      polygon([[buildingWidth * .31, buildingHeight + 75, 0], [buildingWidth * .69, buildingHeight + 75, 0], [buildingWidth * .59, buildingHeight + 155, 0], [buildingWidth * .41, buildingHeight + 155, 0]], "#d8cdbb");
      line(project(buildingWidth / 2, buildingHeight + 155, 0), project(buildingWidth / 2, buildingHeight + 210, 0), "#76694f", 2);
    } else if (style === "mongolia") {
      polygon([[buildingWidth * .18, buildingHeight, 0], [buildingWidth * .82, buildingHeight, 0], [buildingWidth * .7, buildingHeight + 35, 0], [buildingWidth * .3, buildingHeight + 35, 0]], "#b49a6d");
      line(project(buildingWidth * .22, 0, 0), project(buildingWidth * .22, buildingHeight, 0), "rgba(183,153,100,.72)", 2);
      line(project(buildingWidth * .78, 0, 0), project(buildingWidth * .78, buildingHeight, 0), "rgba(183,153,100,.72)", 2);
    } else {
      const setbacks = 4;
      for (let step = 0; step < setbacks; step++) {
        const yy = buildingHeight * step / setbacks, offset = step * buildingWidth * .035;
        line(project(offset, yy, 0), project(buildingWidth - offset, yy, 0), "rgba(255,255,255,.4)", 1.5);
      }
      polygon([[buildingWidth * .38, buildingHeight, 0], [buildingWidth * .62, buildingHeight, 0], [buildingWidth * .6, buildingHeight + 48, 0], [buildingWidth * .4, buildingHeight + 48, 0]], "#c4c6c3");
    }
    if (sectionMode) {
      const x = buildingWidth * .65;
      ctx.save(); ctx.setLineDash([5, 5]);
      line(project(x, 0, 0), project(x, buildingHeight, 0), "#9a7240", 2);
      ctx.restore();
      ctx.fillStyle = "rgba(255,255,255,.9)";
      for (let index = 1; index < floors; index += 2) {
        const y = index * heightPerFloor;
        const point = project(x, y, 0);
        ctx.fillRect(point.x - 3, point.y - 2, 9, 3);
      }
    }
    const base = project(-12, 0, 0);
    ctx.fillStyle = "#676a66"; ctx.font = "600 10px DM Sans, sans-serif";
    ctx.fillText(`${ratioFloor[0] === "basement" ? "B" : ""}${floorNum}`, base.x - 16, base.y + 16);
    canvas.onpointerdown = event => { model.dragging = true; model.lastX = event.clientX; canvas.setPointerCapture(event.pointerId); };
    canvas.onpointermove = event => {
      if (!model.dragging) return;
      model.rot += (event.clientX - model.lastX) * .009;
      model.lastX = event.clientX;
      drawBuildingFrame(canvas, model);
    };
    canvas.onpointerup = () => { model.dragging = false; };
    canvas.onwheel = event => { event.preventDefault(); model.zoom = Math.max(.65, Math.min(1.7, model.zoom + (event.deltaY < 0 ? .08 : -.08))); drawBuildingFrame(canvas, model); };
    canvas._ygxModel = model;
  }

  function drawBuildingFrame(canvas, model) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect(), ctx = canvas.getContext("2d");
    if (!rect.width || !rect.height) return;
    canvas.width = rect.width * ratio; canvas.height = rect.height * ratio; ctx.scale(ratio, ratio);
    const width = rect.width, height = rect.height, style = canvas.dataset.style || "seoul";
    const floorInfo = (canvas.dataset.floor || "above-ground:1").split(":");
    const floorNum = Number(floorInfo[1]) || 1, sectionMode = route.params.get("sectionView") === "1";
    const palette = style === "seoul" ? ["#aca08b", "#d5c7af"] : style === "mongolia" ? ["#b3a78e", "#d7cdb5"] : ["#8f9697", "#c5c8c6"];
    const centerX = width * .53, baseY = height * .83, heightOfBuilding = height * .68, buildingWidth = Math.min(width * .36, 210), depth = buildingWidth * .28;
    const floors = style === "seoul" ? 38 : style === "mongolia" ? 30 : 24, heightPerFloor = heightOfBuilding / floors;
    const highlightedIndex = floorInfo[0] === "basement" ? floors - 1 : Math.max(0, Math.min(floors - 1, Math.round((floorNum - 1) / (style === "seoul" ? 250 : style === "mongolia" ? 100 : 50) * (floors - 1))));
    const project = (x, y, z) => { const cos = Math.cos(model.rot), sin = Math.sin(model.rot), xr = x * cos - z * sin, zr = x * sin + z * cos, perspective = 1 / (1 + zr / 1000); return { x: centerX + xr * model.zoom * perspective, y: baseY + (y - zr * .2) * model.zoom * perspective }; };
    const line = (a, b, color, size = 1) => { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.strokeStyle = color; ctx.lineWidth = size; ctx.stroke(); };
    const polygon = (points, color) => { ctx.beginPath(); points.forEach((coords, i) => { const p = project(...coords); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.stroke(); };
    ctx.strokeStyle = "rgba(127,114,92,.13)";
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(width * .08, baseY - heightOfBuilding + i * 18); ctx.lineTo(width * .92, baseY - heightOfBuilding + i * 18); ctx.stroke(); }
    polygon([[0, 0, 0], [buildingWidth, 0, 0], [buildingWidth, heightOfBuilding, 0], [0, heightOfBuilding, 0]], palette[1]);
    polygon([[buildingWidth, 0, 0], [buildingWidth, 0, depth], [buildingWidth, heightOfBuilding, depth], [buildingWidth, heightOfBuilding, 0]], palette[0]);
    polygon([[0, heightOfBuilding, 0], [buildingWidth, heightOfBuilding, 0], [buildingWidth, heightOfBuilding, depth], [0, heightOfBuilding, depth]], "#ded7ca");
    for (let i = 0; i < floors; i++) { const y = i * heightPerFloor, selected = i === highlightedIndex; line(project(0, y, 0), project(buildingWidth, y, 0), selected ? "#b49360" : "rgba(75,76,71,.52)", selected ? 2.2 : .8); line(project(buildingWidth, y, 0), project(buildingWidth, y, depth), selected ? "#aa8751" : "rgba(57,60,57,.35)", selected ? 2 : .8); }
    for (let i = 1; i < (style === "seoul" ? 5 : 4); i++) { const x = buildingWidth * i / (style === "seoul" ? 5 : 4); line(project(x, 0, 0), project(x, heightOfBuilding, 0), "rgba(70,74,71,.24)", .7); }
    if (style === "seoul") { polygon([[buildingWidth*.24,heightOfBuilding,0],[buildingWidth*.77,heightOfBuilding,0],[buildingWidth*.69,heightOfBuilding+75,0],[buildingWidth*.31,heightOfBuilding+75,0]],"#c7bca9"); polygon([[buildingWidth*.31,heightOfBuilding+75,0],[buildingWidth*.69,heightOfBuilding+75,0],[buildingWidth*.59,heightOfBuilding+155,0],[buildingWidth*.41,heightOfBuilding+155,0]],"#d8cdbb"); line(project(buildingWidth/2,heightOfBuilding+155,0),project(buildingWidth/2,heightOfBuilding+210,0),"#76694f",2); }
    if (style === "mongolia") { polygon([[buildingWidth*.18,heightOfBuilding,0],[buildingWidth*.82,heightOfBuilding,0],[buildingWidth*.7,heightOfBuilding+35,0],[buildingWidth*.3,heightOfBuilding+35,0]],"#b49a6d"); line(project(buildingWidth*.22,0,0),project(buildingWidth*.22,heightOfBuilding,0),"rgba(183,153,100,.72)",2); line(project(buildingWidth*.78,0,0),project(buildingWidth*.78,heightOfBuilding,0),"rgba(183,153,100,.72)",2); }
    if (style === "usa") { for (let i = 0; i < 4; i++) { const y = heightOfBuilding * i / 4, offset = i * buildingWidth * .035; line(project(offset,y,0),project(buildingWidth-offset,y,0),"rgba(255,255,255,.4)",1.5); } polygon([[buildingWidth*.38,heightOfBuilding,0],[buildingWidth*.62,heightOfBuilding,0],[buildingWidth*.6,heightOfBuilding+48,0],[buildingWidth*.4,heightOfBuilding+48,0]],"#c4c6c3"); }
    if (sectionMode) { const x = buildingWidth * .65; ctx.save(); ctx.setLineDash([5,5]); line(project(x,0,0),project(x,heightOfBuilding,0),"#9a7240",2); ctx.restore(); ctx.fillStyle = "rgba(255,255,255,.9)"; for (let i=1;i<floors;i+=2) { const p=project(x,i*heightPerFloor,0); ctx.fillRect(p.x-3,p.y-2,9,3); } }
    ctx.fillStyle = "#676a66"; ctx.font = "600 10px DM Sans, sans-serif"; const base = project(-12,0,0); ctx.fillText(`${floorInfo[0] === "basement" ? "B" : ""}${floorNum}`,base.x-16,base.y+16);
  }

  function initBuildingCanvas() {
    const canvas = document.querySelector(".building-canvas");
    if (!canvas) return;
    const model = { rot: -.5, zoom: 1, dragging: false, lastX: 0 };
    const render = () => drawBuildingFrame(canvas, model);
    render();
    canvas.onpointerdown = event => { model.dragging = true; model.lastX = event.clientX; canvas.setPointerCapture(event.pointerId); };
    canvas.onpointermove = event => { if (!model.dragging) return; model.rot += (event.clientX - model.lastX) * .009; model.lastX = event.clientX; render(); };
    canvas.onpointerup = () => { model.dragging = false; };
    canvas.onpointercancel = () => { model.dragging = false; };
    canvas.onwheel = event => { event.preventDefault(); model.zoom = Math.max(.65, Math.min(1.7, model.zoom + (event.deltaY < 0 ? .08 : -.08))); render(); };
    canvas._ygxModel = model;
  }

  function render() {
    route = parseRoute();
    const app = document.getElementById("app");
    let page;
    if (route.path === "home") page = homepage();
    else if (route.path === "ecosystem") page = ecosystemPage();
    else if (route.path === "entertainment") page = entertainmentPage();
    else if (route.path === "subsidiaries") page = subsidiariesPage();
    else if (route.path === "organization") page = organizationPage(route.section);
    else if (route.path === "profile") page = recordProfile(route.section, route.id);
    else if (route.path === "buildings" && route.section) page = buildingPage(route.section);
    else if (route.path === "buildings") page = buildingsPage();
    else if (route.path === "divisions" && route.section) page = divisionPage(route.section);
    else if (route.path === "divisions") page = `<main class="page-main"><section class="page-hero compact-hero"><p class="eyebrow">YGX GROUP / ${t("divisions")}</p><h1>${t("divisionsTitle")}</h1><p>${t("divisionsText")}</p></section><section class="content-section division-grid">${organizations.filter(org => org.category === "Division").map(org => `<a class="division-tile" href="#/divisions/${encodeURIComponent(org.name)}"><span>YGX GROUP</span><strong>${esc(org.name)}</strong><span>↗</span></a>`).join("")}</section></main>`;
    else if (route.path === "construction") page = recordsPage("projects");
    else if (route.path === "news") page = recordsPage("news");
    else if (route.path === "admin") page = adminPage();
    else if (["entertainment", "artists", "actors", "producers", "choreographers", "songs"].includes(route.path)) page = recordsRoute();
    else page = notFound();
    app.innerHTML = `${route.path === "admin" ? "" : header()}${page}${route.path === "admin" ? "" : footer()}<div class="modal-root"></div>`;
    document.documentElement.lang = language();
    document.title = `YGX GROUP — ${t(route.path === "home" ? "slogan" : route.path === "admin" ? "adminTitle" : route.path).replace(/<br\s*\/?>/gi, " ")}`;
    initBuildingCanvas();
    window.scrollTo({ top: 0, behavior: "instant" });
    const search = document.querySelector(".global-search");
    if (searchTerm && (route.path === "ecosystem" || labels[route.path])) search?.classList.remove("hidden");
  }

  function openRecordModal(key, record = null) {
    editingRecordId = record?.id || null;
    const modal = document.querySelector(".modal-root");
    const inputs = (fields[key] || ["name", "description"]).map(field => {
      const area = ["description", "discography", "awards", "activities", "social", "filmography", "drama", "movies", "projectsField", "credits", "details"].includes(field);
      return `<label class="field ${area ? "field-wide" : ""}"><span>${t(field)}</span>${area ? `<textarea name="${field}" rows="3">${esc(record?.[field] || "")}</textarea>` : `<input name="${field}" value="${esc(record?.[field] || "")}" ${["releaseDate"].includes(field) ? 'type="date"' : ""}>`}</label>`;
    }).join("");
    modal.innerHTML = `<div class="modal-backdrop" data-action="modal-close"><section class="record-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-heading"><div><p class="eyebrow">${t("management")} / ${t(key)}</p><h2 id="modal-title">${record ? t("edit") : t("addItem")}</h2></div><button data-action="modal-close" class="modal-close" aria-label="${t("cancel")}">×</button></div><form data-form="record" data-key="${key}"><div class="form-grid">${inputs}</div><p class="form-error" aria-live="polite"></p><div class="form-actions"><button class="button button-dark" type="submit">${t("save")}</button><button class="button button-outline-dark" type="button" data-action="modal-close">${t("cancel")}</button></div></form></section></div>`;
    modal.querySelector(".modal-backdrop").addEventListener("click", event => { if (event.target === event.currentTarget) closeModal(); });
    modal.querySelector("input")?.focus();
  }

  function closeModal() {
    document.querySelector(".modal-root").innerHTML = "";
    editingRecordId = null;
  }

  function changeFloor(key) {
    const floor = state.floors.find(item => floorKey(item) === key);
    if (!floor) return;
    selectedFloorId = key;
    floorEditMode = false;
    render();
    document.querySelector("#selected-floor")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  document.addEventListener("click", event => {
    const control = event.target.closest("[data-action]");
    if (!control) return;
    const action = control.dataset.action;
    if (action === "menu") document.querySelector(".site-header")?.classList.toggle("menu-open");
    if (action === "search-toggle") { const input = document.querySelector(".global-search"); input.hidden = false; input.classList.add("search-open"); input.querySelector("input")?.focus(); }
    if (action === "search-close") { searchTerm = ""; render(); }
    if (action === "select-floor") changeFloor(control.dataset.floor);
    if (action === "floor-edit") { floorEditMode = true; render(); document.querySelector('[name="floorName"]')?.focus(); }
    if (action === "floor-cancel") { floorEditMode = false; render(); }
    if (action === "floor-clear") {
      if (!window.confirm(t("confirmClear"))) return;
      const index = state.floors.findIndex(item => floorKey(item) === selectedFloorId);
      if (index >= 0) state.floors[index] = cloneFloor(originalFloors.find(item => floorKey(item) === selectedFloorId));
      if (persist()) { floorEditMode = false; render(); notify(t("floorCleared")); }
    }
    if (action === "section-toggle") {
      const buildingId = route.path === "buildings" ? route.section : route.params.get("building") || "seoul";
      const enabled = route.params.get("sectionView") === "1";
      go(`buildings/${buildingId}${enabled ? "" : "?sectionView=1"}`);
    }
    if (action === "camera-reset") { const canvas = document.querySelector(".building-canvas"); if (canvas?._ygxModel) { canvas._ygxModel.rot = -.5; canvas._ygxModel.zoom = 1; initBuildingCanvas(); } }
    if (action === "record-add") openRecordModal(control.dataset.key);
    if (action === "record-edit") {
      const key = control.dataset.key, record = state.records[key].find(item => item.id === control.dataset.id);
      if (record) openRecordModal(key, record);
    }
    if (action === "record-delete") {
      const key = control.dataset.key, id = control.dataset.id;
      if (!window.confirm(`${t("delete")}: ${state.records[key].find(item => item.id === id)?.name || state.records[key].find(item => item.id === id)?.title || ""}?`)) return;
      state.records[key] = state.records[key].filter(item => item.id !== id);
      if (persist()) { render(); notify(t("recordDeleted")); }
    }
    if (action === "modal-close") closeModal();
    if (action === "admin-logout") {
      sessionStorage.removeItem(adminSessionKey);
      go("admin/login");
    }
    if (action === "admin-reset") {
      if (!window.confirm(t("resetAccessConfirm"))) return;
      localStorage.removeItem(adminCredentialKey);
      sessionStorage.removeItem(adminSessionKey);
      render();
    }
    if (action === "clear-local-data") {
      if (!window.confirm(t("confirmClearAll"))) return;
      state.floors = originalFloors.map(cloneFloor);
      state.records = Object.fromEntries(Object.keys(labels).map(key => [key, []]));
      if (persist()) { render(); notify(t("floorCleared")); }
    }
  });

  document.addEventListener("change", event => {
    const control = event.target;
    if (control.dataset.action === "language") {
      localStorage.setItem("ygx-language", control.value);
      render();
    }
    if (control.dataset.action === "floor-filter") { activeFloorFilter = control.value; render(); }
    if (control.dataset.action === "record-filter") { activeRecordFilter = control.value; render(); }
    if (control.dataset.action === "building-select") {
      const floor = state.floors.find(item => item.buildingId === control.value && item.floorType === "above-ground" && item.floorNumber === buildingById(control.value).floors);
      selectedFloorId = floorKey(floor);
      floorEditMode = false;
      go(`admin/floors?building=${control.value}`);
    }
  });

  document.addEventListener("input", event => {
    if (event.target.dataset.action === "directory-search" || event.target.dataset.action === "records-search" || event.target.dataset.action === "global-search") {
      searchTerm = event.target.value;
      const cursor = event.target.selectionStart;
      render();
      const replacement = document.querySelector(`[data-action="${event.target.dataset.action}"]`);
      replacement?.focus();
      replacement?.setSelectionRange(cursor, cursor);
    }
  });

  document.addEventListener("submit", async event => {
    const form = event.target;
    if (form.dataset.form === "admin-auth") {
      event.preventDefault();
      const error = form.querySelector(".form-error");
      const code = String(new FormData(form).get("accessCode") || "");
      try {
        if (code.length < 12) { error.textContent = t("codeTooShort"); return; }
        if (form.dataset.mode === "setup") {
          const confirmCode = String(new FormData(form).get("confirmCode") || "");
          if (code !== confirmCode) { error.textContent = t("codeMismatch"); return; }
          const salt = crypto.getRandomValues(new Uint8Array(16));
          const digest = await deriveAccessCode(code, salt);
          localStorage.setItem(adminCredentialKey, JSON.stringify({ salt: encodeBase64(salt), digest: encodeBase64(digest) }));
        } else {
          const saved = JSON.parse(localStorage.getItem(adminCredentialKey) || "null");
          if (!saved?.salt || !saved?.digest) { error.textContent = t("invalidAccessCode"); return; }
          const salt = Uint8Array.from(atob(saved.salt), character => character.charCodeAt(0));
          const expected = Uint8Array.from(atob(saved.digest), character => character.charCodeAt(0));
          const actual = await deriveAccessCode(code, salt);
          if (!sameBytes(actual, expected)) { error.textContent = t("invalidAccessCode"); return; }
        }
        sessionStorage.setItem(adminSessionKey, "active");
        go("admin/dashboard");
      } catch (authError) {
        console.error("Administrator authentication failed:", authError);
        error.textContent = authError.message || t("authUnavailable");
      }
      return;
    }
    if (form.dataset.form === "floor") {
      event.preventDefault();
      const data = new FormData(form);
      const values = {
        floorName: String(data.get("floorName") || "").trim(),
        department: String(data.get("department") || "").trim(),
        company: String(data.get("company") || "").trim(),
        description: String(data.get("description") || "").trim(),
        facilities: String(data.get("facilities") || "").split("\n").map(value => value.trim()).filter(Boolean),
        interiorImages: String(data.get("interiorImages") || "").split("\n").map(value => value.trim()).filter(Boolean),
        accessLevel: String(data.get("accessLevel") || "").trim()
      };
      const error = form.querySelector(".form-error");
      if (values.interiorImages.some(url => !isHttpUrl(url))) { error.textContent = t("invalidImageUrl"); return; }
      if (![values.floorName, values.department, values.company, values.description, values.accessLevel].some(Boolean) && !values.facilities.length && !values.interiorImages.length) { error.textContent = t("requiredFloorField"); return; }
      const index = state.floors.findIndex(item => floorKey(item) === selectedFloorId);
      if (index < 0) { error.textContent = t("noFloorDetails"); return; }
      state.floors[index] = { ...state.floors[index], ...values, assigned: true };
      if (persist()) { floorEditMode = false; render(); notify(t("floorSaved")); }
    }
    if (form.dataset.form === "record") {
      event.preventDefault();
      const key = form.dataset.key, data = new FormData(form), record = {};
      for (const [field, value] of data.entries()) record[field] = String(value).trim();
      const name = record.name || record.title;
      if (!name) { form.querySelector(".form-error").textContent = t("missingName"); return; }
      const index = state.records[key].findIndex(item => item.id === editingRecordId);
      record.id = editingRecordId || `record-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      if (index >= 0) state.records[key][index] = record;
      else state.records[key].unshift(record);
      if (persist()) { closeModal(); render(); notify(t("recordSaved")); }
    }
  });

  window.addEventListener("hashchange", () => { route = parseRoute(); searchTerm = ""; activeRecordFilter = ""; floorEditMode = false; render(); });
  window.addEventListener("popstate", () => { route = parseRoute(); searchTerm = ""; activeRecordFilter = ""; floorEditMode = false; render(); });
  window.addEventListener("resize", () => { if (document.querySelector(".building-canvas")) initBuildingCanvas(); });
  render();
})();
