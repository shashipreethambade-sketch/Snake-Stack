# SnakeStack 🐍

A browser-based Snake game with a Python Flask backend for score tracking and a Bash admin tool for data management and analytics.

---

## System Architecture

```
Browser (index.html + index.js)
    │
    └── POST /save_score ──► Flask (app.py) ──► history.txt
                             GET  /get_scores ◄─┘
                             GET  /top_scores
                                    ▲
                             admin.sh (Bash CLI)
```

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | HTML5 Canvas + Vanilla JS | Game logic, UI, score submission |
| Backend | Python Flask | Score validation, storage, retrieval |
| Admin Tool | Bash | History analysis, user management |
| Storage | Flat text files | `history.txt`, `users.txt` |

---

## Directory Structure

```
snake-system/
├── app.py              # Flask server
├── admin.sh            # Bash admin & analytics tool
├── history.txt         # Game score records
├── users.txt           # Admin tool user accounts
├── MakeFile            # Builds LaTeX report (pdflatex)
├── report.tex          # LaTeX report source
└── static/
    ├── index.html      # Game page and rules
    ├── index.css       # Styles
    ├── index.js        # Snake game engine
    └── skull.png       # Game over graphic
```

---

## Getting Started

### Requirements

- Python 3.x
- Flask (`pip install flask`)
- A modern browser
- Bash (for the admin tool)
- `pdflatex`

### Running the Server

```
python3 app.py
```

Then open your browser at:

```
http://127.0.0.1:5000
```

The Flask server gives the frontend automatically from the `static/` folder.

### Running the Admin Tool

```
bash admin.sh
```

You will be prompted to log in or register. Admin accounts have access to the full dashboard.

---

## API Endpoints

### `GET /`
Serves the game frontend (`static/index.html`).

---

### `GET /get_scores`
Returns all game records as a JSON array.

**Response:**
```
[
  {
    "timestamp": "2026-04-30 02:18:25",
    "name": "fgd",
    "score": 5,
    "cause": "Self",
    "duration": 12
  }
]
```

---

### `GET /top_scores`
Returns the top 10 records sorted by score descending order.

**Response:** Same format as `/get_scores`, but only with top 10 entries.

---

### `POST /save_score`
Saves a game result to `history.txt`.

**Request body (JSON):**
```
{
  "name": "player1",
  "score": 12,
  "cause": "Wall",
  "duration": 45
}
```

**Validation rules:**
- `name` — alphanumeric, 2–16 characters
- `score` — integer ≥ 0
- `duration` — integer > 0
- `cause` — must be `"Wall"` or `"Self"`

**Success response:**
```
{ "status": "success" }
```

**Error response:**
```
{ "status": "error", "message": "Invalid data" }
```

---

## Score Storage Format

Records are stored in `history.txt`, one per line:

```
[YYYY-MM-DD HH:MM:SS] username | score | cause | duration
```

Example:
```
[2026-04-30 02:18:25] fgd | 5 | Self | 12
```

---

## Game Rules

- Control the snake with `W A S D` or arrow keys.
- Eating food grows the snake and increases your score.
- You cannot reverse direction instantly.
- The snake dies on wall collision or self-collision (unless immune).
- Speed increases every 5 points.

### Food Types

| Food | Colour | Effect |
|---|---|---|
| Common | 🔴 Red | +1 score |
| Rare | 🟠 Orange | +3 score |
| Slow | 🟢 Green | Reduces speed for 10 seconds, +1 score |
| Immunity | 🔵 Cyan | Pass through yourself for 5 seconds |
| Bonus | 🟡 Gold | Rare random spawn, +5 score, disappears quickly |

### Controls

| Key | Action |
|---|---|
| `W` / `↑` | Move up |
| `S` / `↓` | Move down |
| `A` / `←` | Move left |
| `D` / `→` | Move right |
| `P` | Pause / Resume |
| `R` | Restart (after game over) |

---

## Admin Tool (`admin.sh`)

The Bash script supports two roles: **user** and **admin**.

### User Menu
- View your own game history filtered by username.

### Admin Dashboard

| Option | Description |
|---|---|
| 1. View recent games | Shows the last 10 entries from `history.txt` |
| 2. Filter by user | Shows all records for a specific username |
| 3. Analytics | Mean/max/min score, mean duration, death cause breakdown; supports full file or timestamp-based filtering (before, after, or between two timestamps) |
| 4. Sort data | Sort records by username, score, or timestamp |
| 5. Log rotation | Backs up `history.txt` and keeps only the last 10 entries |
| 6. Delete entries | Delete by username, by timestamp, or remove deformed lines |
| 7. Add Admin | Register a new admin account |
| 8. Exit | Quit the tool |

### Default Admin Credentials

```
username: admin
password: sslsnake
```

> Change the admin password after first login by editing `users.txt` directly or using option 7 to create a new admin account.

### User Account Format (`users.txt`)

```
username:password:role
```

Roles are either `user` or `admin`. Users who submit scores through the game are auto-created with role `user` if they are not already registered.`Run admin.sh atleast once before opening users.txt`.

---

## Building the Report

The included LaTeX report (`report.tex`) can be compiled to PDF using the provided Makefile:

```bash
make
```

To clean generated files:

```bash
make clean
```

> Requires `pdflatex` to be installed (`sudo apt install texlive` on Ubuntu).

---

## Notes

- `history.txt` and `users.txt` are created automatically if they do not exist.
- The backend runs on `127.0.0.1:5000` by default and is not exposed to the public network.
- Score validation is done on server-side; client-side values are not used directly.
