/**
 * Developer Portfolio — Vanilla JavaScript
 * Implements theme switching, typing effect, scroll spy, animated nav underline,
 * mobile drawer, scroll reveal, project filtering/modal, form validation + mailto,
 * back-to-top, and desktop-only cursor spotlight with reduced-motion support.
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
  // 2. TYPING TEXT ANIMATION (Respects prefers-reduced-motion)
  // ------------------------------------------------------------------------
  const typedRoleEl = document.getElementById("typed-role");
  const roles = [
    "Aspiring Software Developer",
    "Frontend Developer",
    "Python Programmer",
    "Tech Enthusiast",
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

  // Close mobile menu and smooth-scroll on anchor link clicks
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

    // Determine active section based on viewport midpoint offset
    const scrollPosition = scrollTop + 140;
    let currentSectionId = sections[0]?.id || "home";

    for (const section of sections) {
      if (scrollPosition >= section.offsetTop) {
        currentSectionId = section.id;
      }
    }

    // Highlight Contact when scrolled to the bottom of the page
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

  // Initial position after fonts/layout settle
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
  // 6. INTERACTIVE PROJECT FILTERS & DETAILS MODAL
  // ------------------------------------------------------------------------
  const filterButtons = Array.from(document.querySelectorAll(".filter-btn"));
  const projectCards = Array.from(document.querySelectorAll(".project-card"));

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter || "all";
      filterButtons.forEach((b) => b.classList.toggle("active", b === btn));

      projectCards.forEach((card) => {
        const category = card.dataset.category;
        const show = filter === "all" || category === filter;
        card.classList.toggle("is-filtered-out", !show);
        if (show) {
          card.classList.add("is-visible");
        }
      });
    });
  });

  const PROJECT_DETAILS = {
    library: {
      badge: "Example Project (Placeholder)",
      title: "Transfer-Learning-Based-Classification-of-Poultry-Diseases-Enhanced-health-management",
      description:
        "",
      highlights: [
        "An AI-powered poultry disease classification project that uses deep learning and transfer learning techniques to identify diseases from poultry images. The system aims to support early disease detection, improve poultry health management, and help farmers make informed decisions",
      ],
      tech: ["Python", "OOP", "JSON", "CLI"],
      github: "https://github.com/manjunadha20/Transfer-Learning-Based-Classification-of-Poultry-Diseases-Enhanced-health-management",
      demo: "https://github.com/manjunadha20/Transfer-Learning-Based-Classification-of-Poultry-Diseases-Enhanced-health-management/tree/main/Video%20Demo",
    },
    portfolio: {
      badge: "Example Project (Placeholder)",
      title: "Personal Portfolio Website",
      description:
        "Example frontend showcase built without frameworks using semantic HTML5, CSS Grid/Flexbox, custom properties, and Vanilla JS.",
      highlights: [
        "Includes dark/light theme persistence, scroll spy, and responsive mobile drawer.",
        "Respects prefers-reduced-motion and keyboard focus accessibility.",
        "Replace the repository URL with your GitHub Pages deployment link.",
      ],
      tech: ["HTML5", "CSS3", "JavaScript"],
      github: "https://github.com/your-username/portfolio-website-placeholder",
      demo: "https://example.com/portfolio-demo-placeholder",
    },
    todo: {
      badge: "Example Project (Placeholder)",
      title: "Flood Forecasting Using Federated Learning",
      description:
        "",
      highlights: [
        "Developed an intelligent flood forecasting system using Federated Learning and Machine Learning to predict potential flood risks based on environmental data such as rainfall, river water levels, and weather conditions. The system enables collaborative model training across multiple locations without sharing raw data, improving data privacy and supporting early flood risk detection.",
      ],
      tech: ["HTML5", "CSS3", "JavaScript", "Python, Flask","Scikit-learn","TensorFlow, Keras"],
      github: "https://github.com/manjunadha20/FFM-FLOOD-FORECASTING-MODEL-USING-FEDERATED-LEARNING",
      demo: "https://github.com/manjunadha20/FFM-FLOOD-FORECASTING-MODEL-USING-FEDERATED-LEARNING",
    },
  };

  const modal = document.getElementById("project-modal");
  const modalCloseBtn = document.getElementById("modal-close");
  const modalBadge = document.getElementById("modal-badge");
  const modalTitle = document.getElementById("modal-title");
  const modalDesc = document.getElementById("modal-description");
  const modalHighlights = document.getElementById("modal-highlights");
  const modalTech = document.getElementById("modal-tech");
  const modalActions = document.getElementById("modal-actions");
  let lastFocusedTrigger = null;

  function openProjectModal(projectId, triggerEl, placeholderNotice = "") {
    if (!modal) return;
    const data = PROJECT_DETAILS[projectId];
    if (!data) return;

    lastFocusedTrigger = triggerEl || document.activeElement;
    modalBadge.textContent = placeholderNotice || data.badge;
    modalTitle.textContent = data.title;
    modalDesc.textContent = data.description;

    modalHighlights.innerHTML = "";
    const list = document.createElement("ul");
    data.highlights.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      list.appendChild(li);
    });
    modalHighlights.appendChild(list);

    modalTech.innerHTML = "";
    data.tech.forEach((t) => {
      const span = document.createElement("span");
      span.className = "tech-badge";
      span.textContent = t;
      modalTech.appendChild(span);
    });

    modalActions.innerHTML = `
      <a href="${data.github}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline">
        Open Placeholder GitHub URL
      </a>
      <a href="${data.demo}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary">
        Open Placeholder Demo URL
      </a>
    `;

    modal.hidden = false;
    modalCloseBtn?.focus();
  }

  function closeProjectModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === "function") {
      lastFocusedTrigger.focus();
    }
  }

  document.querySelectorAll(".project-details-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      openProjectModal(btn.dataset.projectId, btn);
    });
  });

  // Intercept placeholder external links so users testing locally see a clear notice
  // instead of landing on an unintended 404 page, while still offering the link in the modal.
  document.querySelectorAll(".placeholder-link").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const card = link.closest(".project-card");
      const detailsBtn = card?.querySelector(".project-details-btn");
      const projectId = detailsBtn?.dataset.projectId;
      const linkType = link.dataset.linkType || "Placeholder Link";
      if (projectId) {
        openProjectModal(projectId, link, `${linkType} — Replace URL in index.html`);
      }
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
  // 7. CONTACT FORM VALIDATION + MAILTO COMPOSITION & COPY EMAIL
  // ------------------------------------------------------------------------
  const contactForm = document.getElementById("contact-form");
  const nameInput = document.getElementById("sender-name");
  const emailInput = document.getElementById("sender-email");
  const messageInput = document.getElementById("sender-message");
  const nameError = document.getElementById("name-error");
  const emailError = document.getElementById("email-error");
  const messageError = document.getElementById("message-error");
  const formStatus = document.getElementById("form-status");
  const copyEmailBtn = document.getElementById("copy-email-btn");

  const DESTINATION_EMAIL = "your.email@example.com";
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

  [nameInput, emailInput, messageInput].forEach((input) => {
    if (!input) return;
    input.addEventListener("input", () => {
      if (input.classList.contains("input-invalid")) {
        validateForm();
      }
    });
  });

  if (contactForm) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();

      if (!validateForm()) {
        if (formStatus) {
          formStatus.className = "form-status status-error";
          formStatus.textContent = "Please fix the highlighted fields above before continuing.";
        }
        return;
      }

      const senderName = nameInput.value.trim();
      const senderEmail = emailInput.value.trim();
      const messageBody = messageInput.value.trim();

      const subject = encodeURIComponent(`Portfolio Inquiry from ${senderName}`);
      const body = encodeURIComponent(
        `Name: ${senderName}\nEmail: ${senderEmail}\n\nMessage:\n${messageBody}`
      );
      const mailtoUrl = `mailto:${DESTINATION_EMAIL}?subject=${subject}&body=${body}`;

      if (formStatus) {
        formStatus.className = "form-status status-info";
        formStatus.innerHTML = "";
        const text = document.createTextNode(
          `Opening your default email client to compose a message to ${DESTINATION_EMAIL}. If it does not open automatically, `
        );
        const directLink = document.createElement("a");
        directLink.href = mailtoUrl;
        directLink.textContent = "click here to launch your email app";
        directLink.style.textDecoration = "underline";
        directLink.style.color = "var(--accent-cyan)";
        formStatus.appendChild(text);
        formStatus.appendChild(directLink);
        formStatus.appendChild(document.createTextNode("."));
      }

      window.location.href = mailtoUrl;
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
