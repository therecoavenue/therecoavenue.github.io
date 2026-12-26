(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const nav = $("#navigation");
  const menu = $(".menu-toggle");
  const links = [...nav.querySelectorAll("a")];
  const sections = links.map(link => $(link.hash));

  function setMenu(open) {
    nav.classList.toggle("is-open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (open) links[0].focus({ preventScroll: true });
  }

  menu.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  nav.addEventListener("click", event => {
    if (event.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setMenu(false);
      menu.focus();
    }
  });
  function closeOutside({ target }) {
    if (!nav.contains(target) && !menu.contains(target)) setMenu(false);
  }
  document.addEventListener("focusin", closeOutside);
  document.addEventListener("click", closeOutside);
  window.matchMedia("(min-width: 741px)").addEventListener("change", () => setMenu(false));

  function markLocation() {
    const bottom = Math.ceil(window.innerHeight + window.scrollY) >= document.documentElement.scrollHeight;
    const current = bottom ? sections.length - 1 :
      sections.reduce((last, section, i) => section.getBoundingClientRect().top <= 80 ? i : last, 0);
    links.forEach((link, i) => {
      if (i === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", markLocation, { passive: true });
  window.addEventListener("resize", markLocation);

  const cards = [...document.querySelectorAll(".look")];
  const names = cards.map(card => card.querySelector("h3").textContent.trim());
  const storageKey = "the-reco-avenue.saved.v1";
  const filter = $(".saved-toggle");
  const empty = $("#empty");
  const status = $("#update");
  const modal = $(".viewer");
  const saveButton = $(".save-fit");
  let saved = new Set();
  let savedOnly = false;
  let current = 0;
  let startCard;

  // File URLs and private browsing can restrict storage. Bookmarks then last for this visit.
  try {
    const values = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(values)) {
      saved = new Set(values.filter(id => cards.some(card => card.id === id)));
    }
  } catch { /* Keep the in-memory set. */ }

  function renderBookmarks() {
    $("#count").textContent = saved.size;
    filter.setAttribute("aria-pressed", String(savedOnly));
    empty.hidden = !savedOnly || saved.size > 0;
    cards.forEach((card, i) => {
      const active = saved.has(card.id);
      const button = card.querySelector(".bookmark");
      card.hidden = savedOnly && !active;
      button.setAttribute("aria-pressed", String(active));
      button.title = active ? "Remove " + names[i] + " from saved fits" : "Save " + names[i];
    });
    const active = saved.has(cards[current].id);
    saveButton.setAttribute("aria-pressed", String(active));
    saveButton.querySelector("span").textContent = active ? "Saved" : "Save fit";
  }

  function toggleSaved(i) {
    const id = cards[i].id;
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    renderBookmarks();
    let message = names[i] + (saved.has(id) ? " saved." : " removed from saved fits.");
    try {
      localStorage.setItem(storageKey, JSON.stringify([...saved]));
    } catch {
      message += " Saved fits are available for this visit only.";
    }
    status.textContent = message;
    if (!modal.open && cards[i].hidden) filter.focus({ preventScroll: true });
  }

  function toggleFilter() {
    savedOnly = !savedOnly;
    renderBookmarks();
    status.textContent = savedOnly ? "Showing saved fits. " + saved.size + " saved." : "Showing all five fits.";
  }
  filter.addEventListener("click", toggleFilter);
  $("#empty button").addEventListener("click", () => {
    toggleFilter();
    filter.focus({ preventScroll: true });
  });

  // Alternate frames show the full trouser and shoe pairing in these two looks.
  const fullLooks = {
    loafers: ["tiktok-loafers-02", "Loafer outfit from The Reco Avenue on TikTok."],
    sweater: ["tiktok-sweater-01", "Sweater outfit from The Reco Avenue on TikTok."]
  };
  const crop = { loafers: "50% 84%", denim: "50% 37%", polo: "50% 34%", "boxy-shirt": "50% 3%", sweater: "50% 49%" };

  function displayFit(i) {
    current = (i + cards.length) % cards.length;
    const card = cards[current];
    const photo = card.querySelector("img").cloneNode();
    const alternate = fullLooks[card.id];
    if (alternate) {
      photo.src = "images/" + alternate[0] + ".jpg";
      photo.alt = alternate[1];
    }
    photo.style.objectPosition = crop[card.id];
    $(".viewer-photo").replaceChildren(photo);
    if (alternate) {
      const detail = card.querySelector("img").cloneNode();
      detail.classList.add("viewer-detail");
      $(".viewer-photo").append(detail);
    }
    $("#position").textContent = "Fit 0" + (current + 1) + " / 0" + cards.length;
    $("#viewer-title").textContent = names[current];
    const content = card.querySelector(".breakdown").cloneNode(true);
    content.removeAttribute("id");
    $("#guide").replaceChildren(content);
    renderBookmarks();
    modal.scrollTop = 0;
  }

  cards.forEach((card, i) => {
    const open = card.querySelector(".open-look");
    open.setAttribute("aria-haspopup", "dialog");
    open.setAttribute("aria-label", "View " + names[i] + " outfit");
    open.addEventListener("click", event => {
      event.preventDefault();
      startCard = card;
      displayFit(i);
      modal.showModal();
    });
    const bookmark = document.createElement("button");
    bookmark.type = "button";
    bookmark.className = "bookmark";
    bookmark.setAttribute("aria-label", "Save " + names[i] + " outfit");
    bookmark.append(filter.querySelector("svg").cloneNode(true));
    bookmark.addEventListener("click", () => toggleSaved(i));
    card.append(bookmark);
  });

  $(".prev").addEventListener("click", () => displayFit(current - 1));
  $(".next").addEventListener("click", () => displayFit(current + 1));
  saveButton.addEventListener("click", () => toggleSaved(current));
  $(".close").addEventListener("click", () => modal.close());
  modal.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") displayFit(current - 1);
    if (event.key === "ArrowRight") displayFit(current + 1);
  });
  modal.addEventListener("click", event => {
    if (event.target === modal) modal.close();
  });
  modal.addEventListener("close", () => {
    const target = startCard.hidden ? filter : startCard.querySelector(".open-look");
    target.focus({ preventScroll: true });
  });

  document.documentElement.classList.add("js");
  renderBookmarks();
  markLocation();
})();

(() => {
  const tiktok = "https://www.tiktok.com/@therecoavenue";
  const photoLink = img => { const a = document.createElement("a"); a.href = tiktok; a.setAttribute("aria-label", (img.alt || "Photo") + " — view The Reco Avenue on TikTok"); a.style.display = "block"; return a; };
  document.querySelectorAll(".open-look .crop").forEach(crop => { const original = crop.closest(".open-look"); const a = photoLink(crop.querySelector("img")); original.before(a); a.append(crop); });
  document.querySelectorAll("main img").forEach(img => { const existing = img.closest("a"); if (existing) { existing.href = tiktok; return; } const a = photoLink(img); if (img.parentElement.matches(".print, .detail")) a.style.height = "100%"; img.before(a); a.append(img); });
  const viewer = document.querySelector(".viewer-photo");
  if (viewer) { viewer.setAttribute("role", "link"); viewer.setAttribute("aria-label", "View The Reco Avenue on TikTok"); viewer.tabIndex = 0; viewer.style.cursor = "pointer"; viewer.addEventListener("click", () => { window.location.href = tiktok; }); viewer.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); window.location.href = tiktok; } }); }
})();
