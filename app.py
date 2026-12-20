"""
Full-Stack Developer Portfolio Web Application
Backend: Python + Flask + SQLite (SQL)
Frontend: Jinja2 HTML5 + CSS3 + Vanilla JavaScript
"""

from __future__ import annotations

import json
import os
import re
import secrets
from functools import wraps
from pathlib import Path
from typing import Any, Callable

from flask import (
    Flask,
    abort,
    jsonify,
    redirect,
    render_template,
    request,
    send_from_directory,
    session,
    url_for,
)
from werkzeug.security import check_password_hash, generate_password_hash

from database import (
    BASE_DIR,
    close_db,
    get_db,
    init_db,
    serialize_education,
    serialize_project,
    slugify,
)

ASSETS_DIR = BASE_DIR / "assets"
EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")
VALID_CATEGORIES = {"frontend", "python", "fullstack"}
VALID_ICON_KEYS = {
    "html",
    "css",
    "js",
    "python",
    "flask",
    "sql",
    "sqlplus",
    "git",
    "github",
    "vscode",
    "code",
}
VALID_COLOR_CLASSES = {
    "html-color",
    "css-color",
    "js-color",
    "python-color",
    "flask-color",
    "c-color",
    "git-color",
    "github-color",
    "vscode-color",
}

app = Flask(
    __name__,
    static_folder="static",
    template_folder="templates",
)
app.secret_key = os.environ.get(
    "PORTFOLIO_SECRET_KEY",
    "dev-portfolio-secret-change-in-production",
)
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"

# Ensure SQLite schema and initial seed data exist on startup
init_db()
app.teardown_appcontext(close_db)


# ---------------------------------------------------------------------------
# Security & Helper Utilities
# ---------------------------------------------------------------------------
def get_csrf_token() -> str:
    """Return or create a session-bound CSRF token."""
    token = session.get("_csrf_token")
    if not token:
        token = secrets.token_hex(24)
        session["_csrf_token"] = token
    return token


@app.context_processor
def inject_globals() -> dict[str, Any]:
    """Expose CSRF token and admin status to all Jinja templates."""
    return {
        "csrf_token": get_csrf_token(),
        "is_admin": bool(session.get("admin_id")),
    }


def verify_csrf() -> bool:
    """Validate CSRF token from request header or form/JSON payload."""
    expected = session.get("_csrf_token", "")
    provided = request.headers.get("X-CSRF-Token", "")
    if not provided and request.is_json:
        data = request.get_json(silent=True) or {}
        provided = str(data.get("csrf_token", ""))
    if not provided:
        provided = request.form.get("csrf_token", "")
    return bool(expected and provided and secrets.compare_digest(expected, provided))


def sanitize_url(url: str, fallback: str = "") -> str:
    """Allow only http(s) URLs or root-relative paths to prevent XSS schemes."""
    cleaned = (url or "").strip()
    if not cleaned:
        return fallback
    if cleaned.startswith("/") or cleaned.startswith("https://") or cleaned.startswith("http://"):
        return cleaned
    return fallback


def parse_list_field(value: Any) -> list[str]:
    """Normalize a comma/newline separated string or list into clean strings."""
    if isinstance(value, list):
        return [str(item).strip() for item in value if str(item).strip()]
    if isinstance(value, str):
        lines = [line.strip() for line in value.replace("\r", "").split("\n")]
        if len(lines) == 1 and "," in lines[0]:
            return [part.strip() for part in lines[0].split(",") if part.strip()]
        return [line for line in lines if line]
    return []


def login_required(is_api: bool = False) -> Callable:
    """Require an authenticated admin session."""

    def decorator(view_func: Callable) -> Callable:
        @wraps(view_func)
        def wrapped(*args: Any, **kwargs: Any) -> Any:
            if not session.get("admin_id"):
                if is_api:
                    return jsonify({"ok": False, "error": "Authentication required."}), 401
                return redirect(url_for("admin_login"))
            return view_func(*args, **kwargs)

        return wrapped

    return decorator


def require_csrf_api(view_func: Callable) -> Callable:
    """Validate CSRF token for state-changing admin API endpoints."""

    @wraps(view_func)
    def wrapped(*args: Any, **kwargs: Any) -> Any:
        if not verify_csrf():
            return jsonify({"ok": False, "error": "Invalid or missing CSRF token."}), 403
        return view_func(*args, **kwargs)

    return wrapped


def fetch_portfolio_snapshot() -> dict[str, Any]:
    """Query skills, projects, education, and stats from SQLite."""
    db = get_db()
    skill_rows = db.execute(
        "SELECT id, name, tagline, icon_key, color_class, display_order "
        "FROM skills ORDER BY display_order ASC, id ASC"
    ).fetchall()
    project_rows = db.execute(
        "SELECT id, slug, title, category, badge, description, highlights_json, "
        "tech_json, image_url, github_url, demo_url, likes_count, display_order, created_at "
        "FROM projects ORDER BY display_order ASC, id ASC"
    ).fetchall()
    edu_rows = db.execute(
        "SELECT id, period, degree, institution, specialization, achievements_json, display_order "
        "FROM education ORDER BY display_order ASC, id ASC"
    ).fetchall()
    stat_row = db.execute(
        "SELECT stat_value FROM site_stats WHERE stat_key = 'page_views'"
    ).fetchone()

    projects = [serialize_project(row) for row in project_rows]
    total_likes = sum(p["likes_count"] for p in projects)

    return {
        "skills": [dict(row) for row in skill_rows],
        "projects": projects,
        "education": [serialize_education(row) for row in edu_rows],
        "stats": {
            "page_views": stat_row["stat_value"] if stat_row else 0,
            "total_likes": total_likes,
            "project_count": len(projects),
            "skill_count": len(skill_rows),
        },
    }


# ---------------------------------------------------------------------------
# Public Website & Asset Routes
# ---------------------------------------------------------------------------
@app.route("/")
def index() -> str:
    """Render the main full-stack portfolio page with live SQLite data."""
    db = get_db()
    db.execute(
        "INSERT INTO site_stats (stat_key, stat_value) VALUES ('page_views', 1) "
        "ON CONFLICT(stat_key) DO UPDATE SET stat_value = stat_value + 1"
    )
    db.commit()

    snapshot = fetch_portfolio_snapshot()
    return render_template(
        "index.html",
        skills=snapshot["skills"],
        projects=snapshot["projects"],
        education=snapshot["education"],
        stats=snapshot["stats"],
    )


@app.route("/assets/<path:filename>")
def serve_assets(filename: str) -> Any:
    """Serve portfolio media, icons, and resume PDF from the assets directory."""
    if not ASSETS_DIR.exists():
        abort(404)
    return send_from_directory(ASSETS_DIR, filename)


@app.route("/health")
def health_check() -> Any:
    """Simple health-check endpoint verifying SQLite connectivity."""
    db = get_db()
    db.execute("SELECT 1").fetchone()
    return jsonify({"status": "ok", "database": "sqlite"})


# ---------------------------------------------------------------------------
# Public REST API Routes
# ---------------------------------------------------------------------------
@app.route("/api/portfolio", methods=["GET"])
def api_portfolio() -> Any:
    """Return full portfolio dataset as JSON."""
    return jsonify({"ok": True, **fetch_portfolio_snapshot()})


@app.route("/api/projects", methods=["GET"])
def api_projects() -> Any:
    """Filter and search projects from SQLite."""
    category = (request.args.get("category") or "all").strip().lower()
    query = (request.args.get("q") or "").strip()

    sql = (
        "SELECT id, slug, title, category, badge, description, highlights_json, "
        "tech_json, image_url, github_url, demo_url, likes_count, display_order, created_at "
        "FROM projects WHERE 1=1"
    )
    params: list[Any] = []

    if category != "all" and category in VALID_CATEGORIES:
        sql += " AND category = ?"
        params.append(category)

    if query:
        like_term = f"%{query}%"
        sql += " AND (title LIKE ? OR description LIKE ? OR tech_json LIKE ?)"
        params.extend([like_term, like_term, like_term])

    sql += " ORDER BY display_order ASC, id ASC"

    rows = get_db().execute(sql, params).fetchall()
    return jsonify({"ok": True, "projects": [serialize_project(r) for r in rows]})


@app.route("/api/projects/<int:project_id>/like", methods=["POST"])
def api_like_project(project_id: int) -> Any:
    """Increment and persist a project's like counter in SQLite."""
    db = get_db()
    cursor = db.execute(
        "UPDATE projects SET likes_count = likes_count + 1 WHERE id = ?",
        (project_id,),
    )
    if cursor.rowcount == 0:
        return jsonify({"ok": False, "error": "Project not found."}), 404
    db.commit()

    row = db.execute(
        "SELECT likes_count FROM projects WHERE id = ?", (project_id,)
    ).fetchone()
    return jsonify({"ok": True, "id": project_id, "likes_count": row["likes_count"]})


@app.route("/api/contact", methods=["POST"])
def api_contact() -> Any:
    """Validate and save a visitor contact message into SQLite."""
    data = request.get_json(silent=True) if request.is_json else request.form

    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip()
    subject = str(data.get("subject", "")).strip() or "Portfolio Inquiry"
    message = str(data.get("message", "")).strip()

    errors: dict[str, str] = {}
    if len(name) < 2 or len(name) > 100:
        errors["name"] = "Please enter your name (2 to 100 characters)."
    if not EMAIL_REGEX.match(email) or len(email) > 150:
        errors["email"] = "Please enter a valid email address."
    if len(subject) > 150:
        errors["subject"] = "Subject must be 150 characters or fewer."
    if len(message) < 10 or len(message) > 3000:
        errors["message"] = "Please enter a message between 10 and 3000 characters."

    if errors:
        return jsonify({"ok": False, "errors": errors, "error": "Validation failed."}), 400

    db = get_db()
    cursor = db.execute(
        "INSERT INTO messages (name, email, subject, message) VALUES (?, ?, ?, ?)",
        (name, email, subject, message),
    )
    db.commit()

    return (
        jsonify(
            {
                "ok": True,
                "id": cursor.lastrowid,
                "message": "Thank you! Your message has been saved to the database.",
            }
        ),
        201,
    )


# ---------------------------------------------------------------------------
# Admin Authentication & Dashboard Pages
# ---------------------------------------------------------------------------
@app.route("/admin/login", methods=["GET", "POST"])
def admin_login() -> Any:
    """Render and process the admin login form."""
    if session.get("admin_id"):
        return redirect(url_for("admin_dashboard"))

    error = ""
    if request.method == "POST":
        if not verify_csrf():
            error = "Session expired. Please try again."
        else:
            username = request.form.get("username", "").strip()
            password = request.form.get("password", "")
            user = get_db().execute(
                "SELECT id, username, password_hash FROM admin_users WHERE username = ?",
                (username,),
            ).fetchone()

            if user and check_password_hash(user["password_hash"], password):
                session.clear()
                session["admin_id"] = user["id"]
                session["admin_username"] = user["username"]
                get_csrf_token()
                return redirect(url_for("admin_dashboard"))
            error = "Invalid username or password."

    return render_template("admin_login.html", error=error)


@app.route("/admin/logout", methods=["POST"])
def admin_logout() -> Any:
    """Log out of the admin session."""
    if verify_csrf():
        session.clear()
    return redirect(url_for("admin_login"))


@app.route("/admin", methods=["GET"])
@login_required(is_api=False)
def admin_dashboard() -> str:
    """Render the Admin Dashboard with messages, projects, skills, and education."""
    db = get_db()
    snapshot = fetch_portfolio_snapshot()
    messages = [
        dict(row)
        for row in db.execute(
            "SELECT id, name, email, subject, message, is_read, created_at "
            "FROM messages ORDER BY id DESC"
        ).fetchall()
    ]
    unread_count = sum(1 for m in messages if not m["is_read"])

    return render_template(
        "admin.html",
        admin_username=session.get("admin_username", "admin"),
        messages=messages,
        unread_count=unread_count,
        skills=snapshot["skills"],
        projects=snapshot["projects"],
        education=snapshot["education"],
        stats=snapshot["stats"],
    )


# ---------------------------------------------------------------------------
# Admin Protected REST API Routes
# ---------------------------------------------------------------------------
@app.route("/api/admin/messages/<int:msg_id>", methods=["PATCH"])
@login_required(is_api=True)
@require_csrf_api
def api_admin_toggle_message(msg_id: int) -> Any:
    """Mark a contact message as read or unread."""
    data = request.get_json(silent=True) or {}
    is_read = 1 if data.get("is_read") else 0

    db = get_db()
    cursor = db.execute(
        "UPDATE messages SET is_read = ? WHERE id = ?",
        (is_read, msg_id),
    )
    if cursor.rowcount == 0:
        return jsonify({"ok": False, "error": "Message not found."}), 404
    db.commit()
    return jsonify({"ok": True, "id": msg_id, "is_read": is_read})


@app.route("/api/admin/messages/<int:msg_id>", methods=["DELETE"])
@login_required(is_api=True)
@require_csrf_api
def api_admin_delete_message(msg_id: int) -> Any:
    """Delete a contact message from SQLite."""
    db = get_db()
    cursor = db.execute("DELETE FROM messages WHERE id = ?", (msg_id,))
    if cursor.rowcount == 0:
        return jsonify({"ok": False, "error": "Message not found."}), 404
    db.commit()
    return jsonify({"ok": True, "id": msg_id})


@app.route("/api/admin/projects", methods=["POST"])
@login_required(is_api=True)
@require_csrf_api
def api_admin_create_project() -> Any:
    """Create a new project in SQLite."""
    data = request.get_json(silent=True) or {}
    title = str(data.get("title", "")).strip()
    category = str(data.get("category", "python")).strip().lower()
    badge = str(data.get("badge", "Featured Project")).strip() or "Featured Project"
    description = str(data.get("description", "")).strip()
    highlights = parse_list_field(data.get("highlights"))
    tech = parse_list_field(data.get("tech"))
    image_url = sanitize_url(str(data.get("image_url", "")), "/assets/project-portfolio.svg")
    github_url = sanitize_url(str(data.get("github_url", "")), "")
    demo_url = sanitize_url(str(data.get("demo_url", "")), "")

    if not title or not description:
        return jsonify({"ok": False, "error": "Title and description are required."}), 400
    if category not in VALID_CATEGORIES:
        return jsonify({"ok": False, "error": "Invalid project category."}), 400

    db = get_db()
    base_slug = slugify(title)
    slug = base_slug
    suffix = 1
    while db.execute("SELECT 1 FROM projects WHERE slug = ?", (slug,)).fetchone():
        suffix += 1
        slug = f"{base_slug}-{suffix}"

    max_order = db.execute("SELECT COALESCE(MAX(display_order), 0) FROM projects").fetchone()[0]
    cursor = db.execute(
        """
        INSERT INTO projects (
            slug, title, category, badge, description, highlights_json,
            tech_json, image_url, github_url, demo_url, display_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            slug,
            title,
            category,
            badge,
            description,
            json.dumps(highlights),
            json.dumps(tech),
            image_url,
            github_url,
            demo_url,
            max_order + 1,
        ),
    )
    db.commit()

    row = db.execute("SELECT * FROM projects WHERE id = ?", (cursor.lastrowid,)).fetchone()
    return jsonify({"ok": True, "project": serialize_project(row)}), 201


@app.route("/api/admin/projects/<int:project_id>", methods=["PUT"])
@login_required(is_api=True)
@require_csrf_api
def api_admin_update_project(project_id: int) -> Any:
    """Update an existing project in SQLite."""
    data = request.get_json(silent=True) or {}
    title = str(data.get("title", "")).strip()
    category = str(data.get("category", "python")).strip().lower()
    badge = str(data.get("badge", "Featured Project")).strip() or "Featured Project"
    description = str(data.get("description", "")).strip()
    highlights = parse_list_field(data.get("highlights"))
    tech = parse_list_field(data.get("tech"))
    image_url = sanitize_url(str(data.get("image_url", "")), "/assets/project-portfolio.svg")
    github_url = sanitize_url(str(data.get("github_url", "")), "")
    demo_url = sanitize_url(str(data.get("demo_url", "")), "")

    if not title or not description:
        return jsonify({"ok": False, "error": "Title and description are required."}), 400
    if category not in VALID_CATEGORIES:
        return jsonify({"ok": False, "error": "Invalid project category."}), 400

    db = get_db()
    cursor = db.execute(
        """
        UPDATE projects
        SET title = ?, category = ?, badge = ?, description = ?,
            highlights_json = ?, tech_json = ?, image_url = ?,
            github_url = ?, demo_url = ?
        WHERE id = ?
        """,
        (
            title,
            category,
            badge,
            description,
            json.dumps(highlights),
            json.dumps(tech),
            image_url,
            github_url,
            demo_url,
            project_id,
        ),
    )
    if cursor.rowcount == 0:
        return jsonify({"ok": False, "error": "Project not found."}), 404
    db.commit()

    row = db.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    return jsonify({"ok": True, "project": serialize_project(row)})


@app.route("/api/admin/projects/<int:project_id>", methods=["DELETE"])
@login_required(is_api=True)
@require_csrf_api
def api_admin_delete_project(project_id: int) -> Any:
    """Delete a project from SQLite."""
    db = get_db()
    cursor = db.execute("DELETE FROM projects WHERE id = ?", (project_id,))
    if cursor.rowcount == 0:
        return jsonify({"ok": False, "error": "Project not found."}), 404
    db.commit()
    return jsonify({"ok": True, "id": project_id})


@app.route("/api/admin/skills", methods=["POST"])
@login_required(is_api=True)
@require_csrf_api
def api_admin_create_skill() -> Any:
    """Add a new technical skill to SQLite."""
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    tagline = str(data.get("tagline", "")).strip()
    icon_key = str(data.get("icon_key", "code")).strip().lower()
    color_class = str(data.get("color_class", "python-color")).strip()

    if not name or not tagline:
        return jsonify({"ok": False, "error": "Skill name and description are required."}), 400
    if icon_key not in VALID_ICON_KEYS:
        icon_key = "code"
    if color_class not in VALID_COLOR_CLASSES:
        color_class = "python-color"

    db = get_db()
    max_order = db.execute("SELECT COALESCE(MAX(display_order), 0) FROM skills").fetchone()[0]
    cursor = db.execute(
        "INSERT INTO skills (name, tagline, icon_key, color_class, display_order) VALUES (?, ?, ?, ?, ?)",
        (name, tagline, icon_key, color_class, max_order + 1),
    )
    db.commit()

    row = db.execute("SELECT * FROM skills WHERE id = ?", (cursor.lastrowid,)).fetchone()
    return jsonify({"ok": True, "skill": dict(row)}), 201


@app.route("/api/admin/skills/<int:skill_id>", methods=["DELETE"])
@login_required(is_api=True)
@require_csrf_api
def api_admin_delete_skill(skill_id: int) -> Any:
    """Delete a technical skill from SQLite."""
    db = get_db()
    cursor = db.execute("DELETE FROM skills WHERE id = ?", (skill_id,))
    if cursor.rowcount == 0:
        return jsonify({"ok": False, "error": "Skill not found."}), 404
    db.commit()
    return jsonify({"ok": True, "id": skill_id})


@app.route("/api/admin/education", methods=["POST"])
@login_required(is_api=True)
@require_csrf_api
def api_admin_create_education() -> Any:
    """Add an education milestone to SQLite."""
    data = request.get_json(silent=True) or {}
    period = str(data.get("period", "")).strip()
    degree = str(data.get("degree", "")).strip()
    institution = str(data.get("institution", "")).strip()
    specialization = str(data.get("specialization", "")).strip()
    achievements = parse_list_field(data.get("achievements"))

    if not period or not degree or not institution:
        return jsonify({"ok": False, "error": "Period, degree, and institution are required."}), 400

    db = get_db()
    max_order = db.execute("SELECT COALESCE(MAX(display_order), 0) FROM education").fetchone()[0]
    cursor = db.execute(
        """
        INSERT INTO education (period, degree, institution, specialization, achievements_json, display_order)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (period, degree, institution, specialization, json.dumps(achievements), max_order + 1),
    )
    db.commit()

    row = db.execute("SELECT * FROM education WHERE id = ?", (cursor.lastrowid,)).fetchone()
    return jsonify({"ok": True, "education": serialize_education(row)}), 201


@app.route("/api/admin/education/<int:edu_id>", methods=["DELETE"])
@login_required(is_api=True)
@require_csrf_api
def api_admin_delete_education(edu_id: int) -> Any:
    """Delete an education milestone from SQLite."""
    db = get_db()
    cursor = db.execute("DELETE FROM education WHERE id = ?", (edu_id,))
    if cursor.rowcount == 0:
        return jsonify({"ok": False, "error": "Education entry not found."}), 404
    db.commit()
    return jsonify({"ok": True, "id": edu_id})


@app.route("/api/admin/password", methods=["POST"])
@login_required(is_api=True)
@require_csrf_api
def api_admin_change_password() -> Any:
    """Change the currently signed-in admin password."""
    data = request.get_json(silent=True) or {}
    current_password = str(data.get("current_password", ""))
    new_password = str(data.get("new_password", ""))

    if len(new_password) < 6:
        return jsonify({"ok": False, "error": "New password must be at least 6 characters."}), 400

    db = get_db()
    user = db.execute(
        "SELECT id, password_hash FROM admin_users WHERE id = ?",
        (session["admin_id"],),
    ).fetchone()
    if not user or not check_password_hash(user["password_hash"], current_password):
        return jsonify({"ok": False, "error": "Current password is incorrect."}), 400

    db.execute(
        "UPDATE admin_users SET password_hash = ? WHERE id = ?",
        (generate_password_hash(new_password), user["id"]),
    )
    db.commit()
    return jsonify({"ok": True, "message": "Password updated successfully."})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    debug = os.environ.get("FLASK_DEBUG", "1") == "1"
    app.run(host="127.0.0.1", port=port, debug=debug)
