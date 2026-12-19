"""
Database connection, schema initialization, and seed helpers for the
Full-Stack Developer Portfolio (Python + SQLite).
"""

from __future__ import annotations

import json
import os
import re
import sqlite3
from pathlib import Path
from typing import Any

from flask import g
from werkzeug.security import generate_password_hash

BASE_DIR = Path(__file__).resolve().parent
SCHEMA_PATH = BASE_DIR / "schema.sql"
DEFAULT_DB_PATH = BASE_DIR / "portfolio.db"


def get_db_path() -> Path:
    """Return configured SQLite database file path."""
    env_path = os.environ.get("PORTFOLIO_DB_PATH")
    return Path(env_path) if env_path else DEFAULT_DB_PATH


def get_db() -> sqlite3.Connection:
    """Get a request-scoped SQLite connection with Row factory enabled."""
    if "db" not in g:
        conn = sqlite3.connect(get_db_path(), detect_types=sqlite3.PARSE_DECLTYPES)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON;")
        g.db = conn
    return g.db


def close_db(_exc: BaseException | None = None) -> None:
    """Close the request-scoped database connection if open."""
    db = g.pop("db", None)
    if db is not None:
        db.close()


def slugify(text: str) -> str:
    """Convert a project title into a URL-friendly slug."""
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "-", text.strip().lower()).strip("-")
    return cleaned[:64] or "project"


def safe_json_loads(raw: str | None, fallback: list[str] | None = None) -> list[str]:
    """Parse a JSON list safely from a TEXT column."""
    if not raw:
        return fallback if fallback is not None else []
    try:
        parsed = json.loads(raw)
        return [str(item) for item in parsed] if isinstance(parsed, list) else []
    except (ValueError, TypeError):
        return fallback if fallback is not None else []


def serialize_project(row: sqlite3.Row) -> dict[str, Any]:
    """Convert a projects SQLite Row into a JSON-ready dictionary."""
    return {
        "id": row["id"],
        "slug": row["slug"],
        "title": row["title"],
        "category": row["category"],
        "badge": row["badge"],
        "description": row["description"],
        "highlights": safe_json_loads(row["highlights_json"]),
        "tech": safe_json_loads(row["tech_json"]),
        "image_url": row["image_url"],
        "github_url": row["github_url"],
        "demo_url": row["demo_url"],
        "likes_count": row["likes_count"],
        "display_order": row["display_order"],
        "created_at": row["created_at"],
    }


def serialize_education(row: sqlite3.Row) -> dict[str, Any]:
    """Convert an education SQLite Row into a JSON-ready dictionary."""
    return {
        "id": row["id"],
        "period": row["period"],
        "degree": row["degree"],
        "institution": row["institution"],
        "specialization": row["specialization"],
        "achievements": safe_json_loads(row["achievements_json"]),
        "display_order": row["display_order"],
    }


def init_db() -> None:
    """Initialize database schema from schema.sql and seed default portfolio data."""
    db_path = get_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)

    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    try:
        schema_sql = SCHEMA_PATH.read_text(encoding="utf-8")
        conn.executescript(schema_sql)
        _seed_initial_data(conn)
        conn.commit()
    finally:
        conn.close()


def _seed_initial_data(conn: sqlite3.Connection) -> None:
    """Populate initial portfolio content if tables are empty."""
    # 1. Seed Skills
    skills_count = conn.execute("SELECT COUNT(*) FROM skills").fetchone()[0]
    if skills_count == 0:
        default_skills = [
            ("HTML5", "Semantic HTML, Forms & Web Accessibility", "html", "html-color", 1),
            ("CSS3", "Flexbox, CSS Grid, Responsive Design & Animations", "css", "css-color", 2),
            ("JavaScript", "DOM Manipulation, Fetch API & Modern ES6+", "js", "js-color", 3),
            ("Python", "Object-Oriented Programming, Scripting & Problem-Solving", "python", "python-color", 4),
            ("Flask", "REST APIs, Jinja2 Templates & Backend Architecture", "flask", "flask-color", 5),
            ("SQL", "Database Design, CRUD Operations, Joins & Queries", "sql", "c-color", 6),
            ("SQL*Plus", "Oracle command-line tool for executing SQL queries and managing databases", "sqlplus", "c-color", 7),
            ("Git", "Version Control, Branching & Code Management", "git", "git-color", 8),
            ("GitHub", "Repository Management, Code Hosting & Collaboration", "github", "github-color", 9),
            ("Visual Studio Code", "Code Editing, Debugging & Development Workflow", "vscode", "vscode-color", 10),
        ]
        conn.executemany(
            """
            INSERT INTO skills (name, tagline, icon_key, color_class, display_order)
            VALUES (?, ?, ?, ?, ?)
            """,
            default_skills,
        )

    # 2. Seed Projects
    projects_count = conn.execute("SELECT COUNT(*) FROM projects").fetchone()[0]
    if projects_count == 0:
        default_projects = [
            (
                "poultry-disease-classification",
                "Transfer Learning Based Classification of Poultry Diseases",
                "python",
                "AI / Deep Learning",
                (
                    "An AI-powered poultry disease classification project that uses deep learning "
                    "and transfer learning techniques to identify diseases from poultry images, "
                    "supporting early detection and informed farm health management."
                ),
                json.dumps([
                    "Applies transfer learning with MobileNetV2 in TensorFlow/Keras for accurate image classification.",
                    "Supports early poultry disease detection to improve flock health and farm decisions.",
                    "Includes evaluation metrics and demonstration videos in the repository.",
                ]),
                json.dumps(["Python", "TensorFlow / Keras", "MobileNetV2", "Deep Learning", "Computer Vision"]),
                "/assets/project-library.svg",
                "https://github.com/manjunadha20/Transfer-Learning-Based-Classification-of-Poultry-Diseases-Enhanced-health-management",
                "https://github.com/manjunadha20/Transfer-Learning-Based-Classification-of-Poultry-Diseases-Enhanced-health-management/tree/main/Video%20Demo",
                0,
                1,
            ),
            (
                "fullstack-developer-portfolio",
                "Full-Stack Developer Portfolio Website",
                "fullstack",
                "Full-Stack",
                (
                    "A responsive dark/light themed full-stack developer portfolio powered by "
                    "Python (Flask), SQLite (SQL), semantic HTML5, modern CSS3 glassmorphism, "
                    "and Vanilla JavaScript with an Admin Dashboard and SQL-backed contact system."
                ),
                json.dumps([
                    "Powered by a Python Flask backend with RESTful JSON APIs and parameterized SQLite queries.",
                    "Includes a session-authenticated Admin Panel to manage projects, skills, education, and inbox messages.",
                    "Features dark/light theme persistence, animated scroll spy, live project likes, and accessible UI.",
                ]),
                json.dumps(["Python", "Flask", "SQLite / SQL", "HTML5", "CSS3", "JavaScript"]),
                "/assets/project-portfolio.svg",
                "https://github.com/manjunadha20",
                "/",
                0,
                2,
            ),
            (
                "federated-flood-forecasting",
                "Flood Forecasting Using Federated Learning",
                "fullstack",
                "ML / Flask App",
                (
                    "An intelligent flood forecasting system using Federated Learning and Machine Learning "
                    "to predict flood risks from rainfall, river water levels, and weather conditions "
                    "across distributed locations without sharing raw data."
                ),
                json.dumps([
                    "Trains collaborative models across decentralized nodes while preserving raw data privacy.",
                    "Analyzes rainfall, river water levels, and environmental parameters for early flood risk alerts.",
                    "Integrates a Python/Flask web interface with Scikit-learn and TensorFlow/Keras models.",
                ]),
                json.dumps(["Python", "Flask", "Scikit-learn", "TensorFlow / Keras", "HTML5", "CSS3", "JavaScript"]),
                "/assets/project-todo.svg",
                "https://github.com/manjunadha20/FFM-FLOOD-FORECASTING-MODEL-USING-FEDERATED-LEARNING",
                "https://github.com/manjunadha20/FFM-FLOOD-FORECASTING-MODEL-USING-FEDERATED-LEARNING",
                0,
                3,
            ),
        ]
        conn.executemany(
            """
            INSERT INTO projects (
                slug, title, category, badge, description, highlights_json,
                tech_json, image_url, github_url, demo_url, likes_count, display_order
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            default_projects,
        )

    # 3. Seed Education
    edu_count = conn.execute("SELECT COUNT(*) FROM education").fetchone()[0]
    if edu_count == 0:
        default_education = [
            (
                "2022 – 2026",
                "B.Tech in Computer Science and Engineering",
                "Chebrolu Engineering College",
                "Computer Science and Engineering",
                json.dumps([
                    "Relevant coursework: Data Structures and Algorithms, Object-Oriented Programming, Database Management Systems, Operating Systems, Python Programming, and Web Technologies.",
                    "Academic Projects: Worked on software development projects involving Python, Flask, HTML, CSS, JavaScript, and SQL database management.",
                ]),
                1,
            ),
            (
                "2020 – 2022",
                "Intermediate (Class XII)",
                "PBN College",
                "MPC (Mathematics, Physics, Chemistry)",
                json.dumps([
                    "Academic Highlight: Developed a strong foundation in mathematics, physics, chemistry, analytical thinking, and problem-solving skills.",
                ]),
                2,
            ),
        ]
        conn.executemany(
            """
            INSERT INTO education (
                period, degree, institution, specialization, achievements_json, display_order
            ) VALUES (?, ?, ?, ?, ?, ?)
            """,
            default_education,
        )

    # 4. Seed Site Stats
    conn.execute(
        "INSERT OR IGNORE INTO site_stats (stat_key, stat_value) VALUES ('page_views', 0)"
    )

    # 5. Seed Default Admin User
    admin_count = conn.execute("SELECT COUNT(*) FROM admin_users").fetchone()[0]
    if admin_count == 0:
        admin_user = os.environ.get("PORTFOLIO_ADMIN_USER", "admin")
        admin_pass = os.environ.get("PORTFOLIO_ADMIN_PASSWORD", "admin123")
        conn.execute(
            "INSERT INTO admin_users (username, password_hash) VALUES (?, ?)",
            (admin_user, generate_password_hash(admin_pass)),
        )
