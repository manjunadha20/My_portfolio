/**
 * Full-Stack Developer Portfolio — Vanilla JavaScript
 * Connects the glassmorphism frontend to the Python + Flask + SQLite REST API.
 */

document.addEventListener("DOMContentLoaded", () => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ------------------------------------------------------------------------
  // 1. DARK / LIGHT THEME TOGGLE (Persisted in localStorage)
  // ------------------------------------------------------------------------
  const root = document.documentElement;
  const themeToggleBtn = document.getElementById("theme-toggle");
  const THEME_STORAGE_KEY = "portfolio-theme";

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (!themeToggleBtn) return;
    const isLight = theme === "light";
    themeToggleBtn.setAttribute("aria-pressed", String(isLight));
    themeToggleBtn.setAttribute(
      "aria-label",
      isLight ? "Switch to dark theme" : "Switch to light theme"
    );
  }

  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  applyTheme(savedTheme === "light" ? "light" : "dark");

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const current = root.getAttribute("data-theme") === "light" ? "light" : "dark";
      const next = current === "light" ? "dark" : "light";
      applyTheme(next);
      localStorage.setItem(THEME_STORAGE_KEY, next);
    });
  }

  // ------------------------------------------------------------------------
  // 2. TYPING TEXT ANIMATION
  // ------------------------------------------------------------------------
  const typedRoleEl = document.getElementById("typed-role");
  const roles = [
    "Full-Stack Developer",
    "Python & Flask Engineer",
    "SQL Database Designer",
    "Frontend Developer",
  ];

  let roleIndex = 0;
  let charIndex = roles[0].length;
  let isDeleting = true;
  let typingTimerId = null;

  function runTypingEffect() {
    if (!typedRoleEl) return;

    if (prefersReducedMotion.matches) {
      typedRoleEl.textContent = roles[0];
      return;
    }

    const currentRole = roles[roleIndex];

    if (isDeleting) {
      charIndex -= 1;
      typedRoleEl.textContent = currentRole.slice(0, charIndex);
    } else {
      charIndex += 1;
      typedRoleEl.textContent = currentRole.slice(0, charIndex);
    }

    let delay = isDeleting ? 45 : 85;

    if (!isDeleting && charIndex === currentRole.length) {
      isDeleting = true;
      delay = 1600;
    } else if (isDeleting && charIndex === 0) {
      isDeleting = false;
      roleIndex = (roleIndex + 1) % roles.length;
      delay = 350;
    }

    typingTimerId = window.setTimeout(runTypingEffect, delay);
  }

  if (typedRoleEl && !prefersReducedMotion.matches) {
    typingTimerId = window.setTimeout(runTypingEffect, 1500);
  }

  prefersReducedMotion.addEventListener("change", (event) => {
    if (typingTimerId !== null) {
      window.clearTimeout(typingTimerId);
    }
    if (event.matches && typedRoleEl) {
      typedRoleEl.textContent = roles[0];
    } else if (typedRoleEl) {
      runTypingEffect();
    }
  });

  // ------------------------------------------------------------------------
  // 3. MOBILE NAVIGATION DRAWER TOGGLE
  // ------------------------------------------------------------------------
  const menuToggleBtn = document.getElementById("menu-toggle");
  const mobileDrawer = document.getElementById("mobile-drawer");

  function setMobileMenu(open) {
    if (!menuToggleBtn || !mobileDrawer) return;
    menuToggleBtn.setAttribute("aria-expanded", String(open));
    menuToggleBtn.setAttribute(
      "aria-label",
      open ? "Close navigation menu" : "Open navigation menu"
    );
    mobileDrawer.hidden = !open;
  }

  if (menuToggleBtn && mobileDrawer) {
    menuToggleBtn.addEventListener("click", () => {
      const isExpanded = menuToggleBtn.getAttribute("aria-expanded") === "true";
      setMobileMenu(!isExpanded);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !mobileDrawer.hidden) {
        setMobileMenu(false);
        menuToggleBtn.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 900 && !mobileDrawer.hidden) {
        setMobileMenu(false);
      }
    });
  }

  // ------------------------------------------------------------------------
  // 4. SMOOTH SCROLLING, ACTIVE NAV HIGHLIGHT, UNDERLINE & PROGRESS BAR
  // ------------------------------------------------------------------------
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const mobileNavLinks = Array.from(document.querySelectorAll(".mobile-nav-link"));
  const navUnderline = document.getElementById("nav-underline");
  const primaryNav = document.getElementById("primary-nav");
  const scrollProgressBar = document.getElementById("scroll-progress-bar");
  const sections = Array.from(document.querySelectorAll("main section[id]"));

  function moveNavUnderline(targetLink) {
    if (!navUnderline || !primaryNav || !targetLink) return;
    if (window.getComputedStyle(primaryNav).display === "none") {
      navUnderline.style.opacity = "0";
      return;
    }
    const navRect = primaryNav.getBoundingClientRect();
    const linkRect = targetLink.getBoundingClientRect();
    const offsetLeft = linkRect.left - navRect.left;
    navUnderline.style.width = `${linkRect.width}px`;
    navUnderline.style.transform = `translateX(${offsetLeft}px)`;
    navUnderline.style.opacity = "1";
  }

  function setActiveNav(sectionId) {
    let activeDesktopLink = null;
    navLinks.forEach((link) => {
      const matches = link.dataset.section === sectionId;
      link.classList.toggle("active", matches);
      if (matches) activeDesktopLink = link;
    });

    mobileNavLinks.forEach((link) => {
      link.classList.toggle("active", link.dataset.section === sectionId);
    });

    if (activeDesktopLink) {
      moveNavUnderline(activeDesktopLink);
    }
  }

  navLinks.forEach((link) => {
    link.addEventListener("mouseenter", () => moveNavUnderline(link));
    link.addEventListener("focus", () => moveNavUnderline(link));
  });

  if (primaryNav) {
    primaryNav.addEventListener("mouseleave", () => {
      const active = document.querySelector(".nav-link.active");
      if (active) moveNavUnderline(active);
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      const targetId = anchor.getAttribute("href");
      if (!targetId || targetId === "#") return;
      const targetSection = document.querySelector(targetId);
      if (!targetSection) return;

      event.preventDefault();
      if (mobileDrawer && !mobileDrawer.hidden) {
        setMobileMenu(false);
      }

      targetSection.scrollIntoView({
        behavior: prefersReducedMotion.matches ? "auto" : "smooth",
        block: "start",
      });
    });
  });

  function updateScrollUI() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight =
      document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const progress = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;

    if (scrollProgressBar) {
      scrollProgressBar.style.width = `${progress}%`;
    }

    const scrollPosition = scrollTop + 140;
    let currentSectionId = sections[0]?.id || "home";

    for (const section of sections) {
      if (scrollPosition >= section.offsetTop) {
        currentSectionId = section.id;
      }
    }

    if (window.innerHeight + scrollTop >= document.documentElement.scrollHeight - 24) {
      currentSectionId = sections[sections.length - 1]?.id || currentSectionId;
    }

    setActiveNav(currentSectionId);
  }

  window.addEventListener("scroll", updateScrollUI, { passive: true });
  window.addEventListener("resize", () => {
    const active = document.querySelector(".nav-link.active");
    if (active) moveNavUnderline(active);
  });

  updateScrollUI();
  window.addEventListener("load", () => {
    const active = document.querySelector(".nav-link.active");
    if (active) moveNavUnderline(active);
  });

  // ------------------------------------------------------------------------
  // 5. SCROLL REVEAL ANIMATIONS
  // ------------------------------------------------------------------------
  const revealElements = Array.from(document.querySelectorAll(".reveal"));

  if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) {
    revealElements.forEach((el) => el.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -36px 0px" }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
  }

  // ------------------------------------------------------------------------
  // 6. SQLITE-BACKED PROJECT FILTER, SEARCH, LIKES & DETAILS MODAL
  // ------------------------------------------------------------------------
  const projectsDataEl = document.getElementById("projects-data");
  const projectsMap = new Map();
  if (projectsDataEl) {
    try {
      const parsed = JSON.parse(projectsDataEl.textContent || "[]");
      parsed.forEach((proj) => projectsMap.set(String(proj.id), proj));
    } catch {
      // Ignore malformed JSON fallback
    }
  }

  const filterButtons = Array.from(document.querySelectorAll(".project-filters .filter-btn"));
  const projectCards = Array.from(document.querySelectorAll(".project-card"));
  const projectSearchInput = document.getElementById("project-search");
  const projectsEmptyState = document.getElementById("projects-empty-state");
  let activeCategory = "all";
  let searchTimer = null;

  function applyVisibleProjectIds(visibleIds) {
    let shownCount = 0;
    projectCards.forEach((card) => {
      const pid = String(card.dataset.projectId || "");
      const show = visibleIds.has(pid);
      card.classList.toggle("is-filtered-out", !show);
      if (show) {
        card.classList.add("is-visible");
        shownCount += 1;
      }
    });
    if (projectsEmptyState) {
      projectsEmptyState.hidden = shownCount > 0;
    }
  }

  async function filterProjectsFromApi() {
    const query = projectSearchInput ? projectSearchInput.value.trim() : "";
    const params = new URLSearchParams();
    if (activeCategory && activeCategory !== "all") {
      params.set("category", activeCategory);
    }
    if (query) {
      params.set("q", query);
    }

    try {
      const response = await fetch(`/api/projects?${params.toString()}`);
      if (!response.ok) throw new Error("API filter failed");
      const data = await response.json();
      const visibleIds = new Set((data.projects || []).map((p) => String(p.id)));
      applyVisibleProjectIds(visibleIds);
    } catch {
      // Local fallback if network request fails
      const lowerQ = query.toLowerCase();
      const visibleIds = new Set();
      projectCards.forEach((card) => {
        const pid = String(card.dataset.projectId || "");
        const proj = projectsMap.get(pid);
        const catMatch = activeCategory === "all" || card.dataset.category === activeCategory;
        const textMatch =
          !lowerQ ||
          (proj &&
            `${proj.title} ${proj.description} ${(proj.tech || []).join(" ")}`
              .toLowerCase()
              .includes(lowerQ));
        if (catMatch && textMatch) visibleIds.add(pid);
      });
      applyVisibleProjectIds(visibleIds);
    }
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.filter || "all";
      filterButtons.forEach((b) => b.classList.toggle("active", b === btn));
      filterProjectsFromApi();
    });
  });

  if (projectSearchInput) {
    projectSearchInput.addEventListener("input", () => {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(filterProjectsFromApi, 180);
    });
  }

  // Project Likes (persisted in SQLite + highlighted in localStorage)
  const LIKED_STORAGE_KEY = "portfolio-liked-projects";
  let likedList = [];
  try {
    const parsedLikes = JSON.parse(localStorage.getItem(LIKED_STORAGE_KEY) || "[]");
    if (Array.isArray(parsedLikes)) likedList = parsedLikes.map(String);
  } catch {
    likedList = [];
  }
  const likedSet = new Set(likedList);
  const totalLikesStatEl = document.getElementById("total-likes-stat");

  document.querySelectorAll(".project-like-btn").forEach((btn) => {
    const pid = String(btn.dataset.projectId || "");
    if (likedSet.has(pid)) {
      btn.classList.add("is-liked");
      btn.disabled = true;
      btn.setAttribute("aria-label", "Project already liked");
    }

    btn.addEventListener("click", async () => {
      if (likedSet.has(pid)) return;
      btn.disabled = true;
      try {
        const res = await fetch(`/api/projects/${encodeURIComponent(pid)}/like`, {
          method: "POST",
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          const countEl = btn.querySelector(".like-count");
          if (countEl) countEl.textContent = String(data.likes_count);
          btn.classList.add("is-liked");
          likedSet.add(pid);
          localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(Array.from(likedSet)));

          if (projectsMap.has(pid)) {
            projectsMap.get(pid).likes_count = data.likes_count;
          }
          if (totalLikesStatEl) {
            const currentTotal = parseInt(totalLikesStatEl.textContent || "0", 10);
            totalLikesStatEl.textContent = String(currentTotal + 1);
          }
        }
      } catch {
        // Ignore transient network errors
      } finally {
        btn.disabled = false;
      }
    });
  });

  // Project Details Modal
  const modal = document.getElementById("project-modal");
  const modalCloseBtn = document.getElementById("modal-close");
  const modalBadge = document.getElementById("modal-badge");
  const modalTitle = document.getElementById("modal-title");
  const modalDesc = document.getElementById("modal-description");
  const modalHighlights = document.getElementById("modal-highlights");
  const modalTech = document.getElementById("modal-tech");
  const modalActions = document.getElementById("modal-actions");
  let lastFocusedTrigger = null;

  function openProjectModal(projectId, triggerEl) {
    if (!modal) return;
    const data = projectsMap.get(String(projectId));
    if (!data) return;

    lastFocusedTrigger = triggerEl || document.activeElement;
    modalBadge.textContent = data.badge || "Project";
    modalTitle.textContent = data.title || "";
    modalDesc.textContent = data.description || "";

    modalHighlights.innerHTML = "";
    if (Array.isArray(data.highlights) && data.highlights.length > 0) {
      const list = document.createElement("ul");
      data.highlights.forEach((item) => {
        const li = document.createElement("li");
        li.textContent = item;
        list.appendChild(li);
      });
      modalHighlights.appendChild(list);
    }

    modalTech.innerHTML = "";
    (data.tech || []).forEach((t) => {
      const span = document.createElement("span");
      span.className = "tech-badge";
      span.textContent = t;
      modalTech.appendChild(span);
    });

    modalActions.innerHTML = "";
    if (data.github_url) {
      const ghLink = document.createElement("a");
      ghLink.href = data.github_url;
      ghLink.target = "_blank";
      ghLink.rel = "noopener noreferrer";
      ghLink.className = "btn btn-sm btn-outline";
      ghLink.textContent = "GitHub Repository";
      modalActions.appendChild(ghLink);
    }
    if (data.demo_url) {
      const demoLink = document.createElement("a");
      demoLink.href = data.demo_url;
      demoLink.target = "_blank";
      demoLink.rel = "noopener noreferrer";
      demoLink.className = "btn btn-sm btn-primary";
      demoLink.textContent = "Live Demo";
      modalActions.appendChild(demoLink);
    }

    modal.hidden = false;
    document.body.classList.add("modal-open");
    modalCloseBtn?.focus();
  }

  function closeProjectModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === "function") {
      lastFocusedTrigger.focus();
    }
  }

  document.querySelectorAll(".project-details-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      openProjectModal(btn.dataset.projectId, btn);
    });
  });

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener("click", closeProjectModal);
  }

  if (modal) {
    modal.addEventListener("click", (event) => {
      if (event.target === modal) {
        closeProjectModal();
      }
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal && !modal.hidden) {
      closeProjectModal();
    }
  });

  // ------------------------------------------------------------------------
  // 7. FULL-STACK CONTACT FORM (POST /api/contact -> SQLite)
  // ------------------------------------------------------------------------
  const contactForm = document.getElementById("contact-form");
  const nameInput = document.getElementById("sender-name");
  const emailInput = document.getElementById("sender-email");
  const subjectInput = document.getElementById("sender-subject");
  const messageInput = document.getElementById("sender-message");
  const nameError = document.getElementById("name-error");
  const emailError = document.getElementById("email-error");
  const subjectError = document.getElementById("subject-error");
  const messageError = document.getElementById("message-error");
  const formStatus = document.getElementById("form-status");
  const submitBtn = document.getElementById("contact-submit-btn");
  const copyEmailBtn = document.getElementById("copy-email-btn");

  const DESTINATION_EMAIL = "manjunadhaviswanadhuni@gmail.com";
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setFieldError(inputEl, errorEl, message) {
    if (!inputEl || !errorEl) return;
    errorEl.textContent = message;
    inputEl.classList.toggle("input-invalid", Boolean(message));
    inputEl.setAttribute("aria-invalid", String(Boolean(message)));
  }

  function validateForm() {
    let isValid = true;
    const nameVal = nameInput?.value.trim() || "";
    const emailVal = emailInput?.value.trim() || "";
    const subjectVal = subjectInput?.value.trim() || "";
    const messageVal = messageInput?.value.trim() || "";

    if (nameVal.length < 2) {
      setFieldError(nameInput, nameError, "Please enter your name (at least 2 characters).");
      isValid = false;
    } else {
      setFieldError(nameInput, nameError, "");
    }

    if (!EMAIL_REGEX.test(emailVal)) {
      setFieldError(emailInput, emailError, "Please enter a valid email address.");
      isValid = false;
    } else {
      setFieldError(emailInput, emailError, "");
    }

    if (subjectVal.length > 150) {
      setFieldError(subjectInput, subjectError, "Subject must be 150 characters or fewer.");
      isValid = false;
    } else {
      setFieldError(subjectInput, subjectError, "");
    }

    if (messageVal.length < 10) {
      setFieldError(
        messageInput,
        messageError,
        "Please enter a message of at least 10 characters."
      );
      isValid = false;
    } else {
      setFieldError(messageInput, messageError, "");
    }

    return isValid;
  }

  [nameInput, emailInput, subjectInput, messageInput].forEach((input) => {
    if (!input) return;
    input.addEventListener("input", () => {
      if (input.classList.contains("input-invalid")) {
        validateForm();
      }
    });
  });

  if (contactForm) {
    contactForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (!validateForm()) {
        if (formStatus) {
          formStatus.className = "form-status status-error";
          formStatus.textContent = "Please fix the highlighted fields above before submitting.";
        }
        return;
      }

      const payload = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        subject: subjectInput?.value.trim() || "Portfolio Inquiry",
        message: messageInput.value.trim(),
      };

      if (submitBtn) submitBtn.disabled = true;
      if (formStatus) {
        formStatus.className = "form-status status-info";
        formStatus.textContent = "Saving your message to the server...";
      }

      try {
        const response = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await response.json();

        if (!response.ok || !data.ok) {
          if (data.errors) {
            if (data.errors.name) setFieldError(nameInput, nameError, data.errors.name);
            if (data.errors.email) setFieldError(emailInput, emailError, data.errors.email);
            if (data.errors.subject) setFieldError(subjectInput, subjectError, data.errors.subject);
            if (data.errors.message) setFieldError(messageInput, messageError, data.errors.message);
          }
          throw new Error(data.error || "Unable to send message.");
        }

        if (formStatus) {
          formStatus.className = "form-status status-success";
          formStatus.textContent =
            data.message || "Thank you! Your message has been saved.";
        }
        contactForm.reset();
      } catch (err) {
        if (formStatus) {
          formStatus.className = "form-status status-error";
          formStatus.textContent = err.message || "Something went wrong. Please try again.";
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener("click", async () => {
      const email = copyEmailBtn.dataset.email || DESTINATION_EMAIL;
      try {
        await navigator.clipboard.writeText(email);
        copyEmailBtn.textContent = "Copied!";
        window.setTimeout(() => {
          copyEmailBtn.textContent = "Copy Email";
        }, 2000);
      } catch {
        copyEmailBtn.textContent = email;
      }
    });
  }

  // ------------------------------------------------------------------------
  // 8. BACK TO TOP & FOOTER YEAR
  // ------------------------------------------------------------------------
  const backToTopBtn = document.getElementById("back-to-top");
  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion.matches ? "auto" : "smooth",
      });
    });
  }

  const currentYearEl = document.getElementById("current-year");
  if (currentYearEl) {
    currentYearEl.textContent = String(new Date().getFullYear());
  }

  // ------------------------------------------------------------------------
  // 9. SUBTLE DESKTOP-ONLY CURSOR GLOW
  // ------------------------------------------------------------------------
  const cursorGlow = document.getElementById("cursor-glow");
  const isDesktopPointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (cursorGlow && isDesktopPointer && !prefersReducedMotion.matches) {
    document.addEventListener(
      "pointermove",
      (event) => {
        cursorGlow.style.opacity = "1";
        cursorGlow.style.transform = `translate3d(${event.clientX - 190}px, ${
          event.clientY - 190
        }px, 0)`;
      },
      { passive: true }
    );

    document.addEventListener("mouseleave", () => {
      cursorGlow.style.opacity = "0";
    });
  }
});
