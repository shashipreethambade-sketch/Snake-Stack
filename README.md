SNAKE STACK

Overview:
Snake Stack is a browser-based Snake game built using a three-layer architecture.
The project separates gameplay, data handling, and analysis into independent components using JavaScript (frontend), Python Flask (backend), and Bash scripting (administration).



System Architecture:

Browser (Frontend)
→ POST /save_score
→ Flask Server (Backend)
→ history.txt (Storage)
← Bash Script (Admin Tool)

Responsibilities:

• Frontend → Handles the game, UI, and sends score data
• Backend → Validates and stores scores
• Bash Script → Reads and analyzes stored data


Proposed Features:

Frontend
• Grid-based Snake game using HTML5 Canvas
• Multiple food types (Carrot,Orange,Green apple,etc..)
• Game over screen with score, cause, and duration
• Username and details-input before starting

Backend
• API endpoint: POST /save_score
• JSON validation
• Score storage in a text file(history.txt)

Bash Tool
• View and filter game history
• Basic analytics (mean score, duration,etc..)
• Sort and delete entries


Directory Structure:

snake-system/
├── app.py
├── admin.sh
├── history.txt
└── static/
├── index.html
├── style.css
└── game.js

Implementation Plan:

Week 1
Design system, decide data format, set up project structure

Week 2
Build Snake game and UI

Week 3
Develop Bash script

Week 4
Connect frontend with backend and store scores, add analytics, testing and refinement

Running the Project (Planned):

Backend
python3 app.py

Open browser
http://127.0.0.1:5000

Admin tool
bash admin.sh

Credentials for admin.sh:
username : admin
password : sslsnake
