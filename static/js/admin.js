/**
 * Admin Dashboard Client Logic
 * Handles tabbed navigation and authenticated CSRF-protected REST API calls.
 */

document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  const themeToggleBtn = document.getElementById("theme-toggle");
  const savedTheme = localStorage.getItem("portfolio-theme");
  root.setAttribute("data-theme", savedTheme === "light" ? "light" : "dark");

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      localStorage.setItem("portfolio-theme", next);
    });
  }

  const csrfToken =
    document.querySelector('meta[name="csrf-token"]')?.getAttribute("content") || "";
  const toastEl = document.getElementById("admin-toast");

  function showToast(message, isError = false) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.toggle("is-error", isError);
    toastEl.hidden = false;
    window.setTimeout(() => {
      toastEl.hidden = true;
    }, 3200);
  }

  async function apiFetch(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken,
        ...(options.headers || {}),
      },
    });
    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.error || "Request failed");
    }
    return data;
  }

  // Tabs
  const tabButtons = Array.from(document.querySelectorAll(".admin-tabs .filter-btn"));
  const panels = Array.from(document.querySelectorAll(".admin-panel"));

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      tabButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      panels.forEach((panel) => {
        panel.hidden = panel.dataset.panel !== target;
      });
    });
  });

  // Messages: Mark Read / Unread & Delete
  document.querySelectorAll(".toggle-read-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const nextRead = Number(btn.dataset.nextRead) === 1;
      try {
        await apiFetch(`/api/admin/messages/${id}`, {
          method: "PATCH",
          body: JSON.stringify({ is_read: nextRead }),
        });
        window.location.reload();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  document.querySelectorAll(".delete-msg-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      try {
        await apiFetch(`/api/admin/messages/${id}`, { method: "DELETE" });
        btn.closest(".admin-item-card")?.remove();
        showToast("Message deleted.");
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  // Projects: Create / Edit / Delete
  const projectForm = document.getElementById("project-form");
  const projectEditId = document.getElementById("project-edit-id");
  const projectHeading = document.getElementById("project-form-heading");
  const projectCancelBtn = document.getElementById("project-cancel-btn");

  function resetProjectForm() {
    if (!projectForm) return;
    projectForm.reset();
    projectEditId.value = "";
    projectHeading.textContent = "Add New Project";
    projectCancelBtn.hidden = true;
  }

  document.querySelectorAll(".edit-project-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const proj = JSON.parse(btn.dataset.project || "{}");
      projectEditId.value = String(proj.id || "");
      projectHeading.textContent = "Edit Project";
      document.getElementById("proj-title").value = proj.title || "";
      document.getElementById("proj-category").value = proj.category || "fullstack";
      document.getElementById("proj-badge").value = proj.badge || "";
      document.getElementById("proj-description").value = proj.description || "";
      document.getElementById("proj-tech").value = (proj.tech || []).join(", ");
      document.getElementById("proj-highlights").value = (proj.highlights || []).join("\n");
      document.getElementById("proj-github").value = proj.github_url || "";
      document.getElementById("proj-demo").value = proj.demo_url || "";
      document.getElementById("proj-image").value = proj.image_url || "/assets/project-portfolio.svg";
      projectCancelBtn.hidden = false;
      projectForm.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  if (projectCancelBtn) {
    projectCancelBtn.addEventListener("click", resetProjectForm);
  }

  if (projectForm) {
    projectForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const editId = projectEditId.value.trim();
      const payload = {
        title: document.getElementById("proj-title").value.trim(),
        category: document.getElementById("proj-category").value,
        badge: document.getElementById("proj-badge").value.trim(),
        description: document.getElementById("proj-description").value.trim(),
        tech: document.getElementById("proj-tech").value,
        highlights: document.getElementById("proj-highlights").value,
        github_url: document.getElementById("proj-github").value.trim(),
        demo_url: document.getElementById("proj-demo").value.trim(),
        image_url: document.getElementById("proj-image").value.trim(),
      };

      try {
        if (editId) {
          await apiFetch(`/api/admin/projects/${editId}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          });
          showToast("Project updated.");
        } else {
          await apiFetch("/api/admin/projects", {
            method: "POST",
            body: JSON.stringify(payload),
          });
          showToast("Project created.");
        }
        window.location.reload();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  document.querySelectorAll(".delete-project-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      try {
        await apiFetch(`/api/admin/projects/${id}`, { method: "DELETE" });
        btn.closest(".admin-item-card")?.remove();
        showToast("Project deleted.");
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  // Skills: Add & Delete
  const skillForm = document.getElementById("skill-form");
  if (skillForm) {
    skillForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        name: document.getElementById("skill-name").value.trim(),
        tagline: document.getElementById("skill-tagline").value.trim(),
        icon_key: document.getElementById("skill-icon").value,
        color_class: document.getElementById("skill-color").value,
      };
      try {
        await apiFetch("/api/admin/skills", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        window.location.reload();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  document.querySelectorAll(".delete-skill-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      try {
        await apiFetch(`/api/admin/skills/${id}`, { method: "DELETE" });
        btn.closest(".admin-item-card")?.remove();
        showToast("Skill deleted.");
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  // Education: Add & Delete
  const eduForm = document.getElementById("education-form");
  if (eduForm) {
    eduForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        period: document.getElementById("edu-period").value.trim(),
        degree: document.getElementById("edu-degree").value.trim(),
        institution: document.getElementById("edu-institution").value.trim(),
        specialization: document.getElementById("edu-spec").value.trim(),
        achievements: document.getElementById("edu-achievements").value,
      };
      try {
        await apiFetch("/api/admin/education", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        window.location.reload();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  document.querySelectorAll(".delete-edu-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      try {
        await apiFetch(`/api/admin/education/${id}`, { method: "DELETE" });
        btn.closest(".admin-item-card")?.remove();
        showToast("Education entry deleted.");
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  // Password Update
  const passwordForm = document.getElementById("password-form");
  if (passwordForm) {
    passwordForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        current_password: document.getElementById("current-password").value,
        new_password: document.getElementById("new-password").value,
      };
      try {
        const res = await apiFetch("/api/admin/password", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        passwordForm.reset();
        showToast(res.message || "Password updated.");
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }
});
