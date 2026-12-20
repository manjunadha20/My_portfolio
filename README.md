<<<<<<< HEAD
# Full-Stack Developer Portfolio Website

A full-stack personal developer portfolio for **Viswanadhuni Manjunadha**, built with **Python (Flask), SQL (SQLite), HTML5 (Jinja2), CSS3, and Vanilla JavaScript**.

## Tech Stack

- **Backend:** Python 3, Flask
- **Database:** SQLite (`portfolio.db`) with parameterized SQL queries (`schema.sql`, `database.py`)
- **Frontend:** Jinja2 HTML5 templates, CSS3 (glassmorphism, dark/light theme, responsive grid), Vanilla JavaScript (Fetch API)
- **Security:** Werkzeug password hashing, HTTP-only session cookies, CSRF token validation, URL scheme sanitization

## Project Structure

```text
developer_portfolio/
├── app.py                   # Flask server, public pages, REST API & Admin routes
├── database.py              # SQLite connection helper, schema init & initial seeding
├── schema.sql               # Relational SQL schema (skills, projects, education, messages, stats, admin_users)
├── requirements.txt         # Python dependencies (Flask)
├── templates/
│   ├── index.html           # Main portfolio page (SSR + dynamic JS)
│   ├── admin_login.html     # Admin sign-in page
│   └── admin.html           # Admin dashboard (messages, projects, skills, education)
├── static/
│   ├── css/style.css        # Responsive glassmorphism styles & theme tokens
│   └── js/
│       ├── script.js        # Filters, search, project likes, modal & contact API integration
│       └── admin.js         # Admin CRUD & inbox actions
└── assets/                  # Images, SVG illustrations, favicon, and PDF resume
```

---

## Run Locally

1. **Create and activate a virtual environment (recommended):**
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```
2. **Install dependencies:**
   ```powershell
   pip install -r requirements.txt
   ```
3. **Start the Flask server:**
   ```powershell
   python app.py
   ```
4. Open **`http://127.0.0.1:5000`** in your browser.
   - `portfolio.db` is created and seeded automatically on first startup from `schema.sql`.

---

## Admin Dashboard

- Visit **`http://127.0.0.1:5000/admin`** (or click **Admin Panel** in the footer).
- **Default local credentials:** `admin` / `admin123`
- You can override initial credentials with environment variables before first startup, or change your password inside the **Security** tab of the dashboard:
  - `PORTFOLIO_ADMIN_USER`
  - `PORTFOLIO_ADMIN_PASSWORD`
  - `PORTFOLIO_SECRET_KEY`

---

## REST API Endpoints

### Public Endpoints
- `GET /api/portfolio` — Full portfolio snapshot (skills, projects, education, stats)
- `GET /api/projects?category=<all|fullstack|python|frontend>&q=<query>` — Filter/search projects from SQLite
- `POST /api/projects/<id>/like` — Increment and persist project likes in SQLite
- `POST /api/contact` — Validate and store a contact form submission in `messages`
- `GET /health` — Health check verifying SQLite connectivity

### Admin Endpoints (Session + `X-CSRF-Token` Required)
- `PATCH /api/admin/messages/<id>` — Mark message read/unread
- `DELETE /api/admin/messages/<id>` — Delete message
- `POST /api/admin/projects` — Create project
- `PUT /api/admin/projects/<id>` — Update project
- `DELETE /api/admin/projects/<id>` — Delete project
- `POST /api/admin/skills` — Add skill
- `DELETE /api/admin/skills/<id>` — Delete skill
- `POST /api/admin/education` — Add education milestone
- `DELETE /api/admin/education/<id>` — Delete education milestone
- `POST /api/admin/password` — Update admin password
=======
# My_portfolio
Personal portfolio website showcasing my skills, projects, education, and experience, built using HTML, CSS, JavaScript, Python, and SQL.
>>>>>>> 760df96d6ea9a5d5cd95bfc5a21ecfda4d5a2a05
