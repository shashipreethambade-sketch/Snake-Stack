import utils.session
from flask import Flask, request, jsonify, send_from_directory
from datetime import datetime
import os
import re

app = Flask(__name__)

FILE = "history.txt"

if not os.path.exists(FILE):
    open(FILE, "w").close()

def valid_name(name):
    return isinstance(name, str) and re.match(r'^[a-zA-Z0-9]{2,16}$', name) # only alphanumeric, 2 to 16 characters

def valid_score(score):
    return isinstance(score, int) and score >= 0

def valid_duration(duration):
    return isinstance(duration, int) and duration > 0

def valid_cause(cause):
    return cause in ["Wall", "Self"]

def line_format(name, score, cause, duration):
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    return f"[{timestamp}] {name} | {score} | {cause} | {duration}\n"

def parse_line(line):
    try:
        # matches the exact format written by line_format: [timestamp] name | score | cause | duration
        match = re.match(r"\[(.*?)\]\s(.*?)\s\|\s(\d+)\s\|\s(.*?)\s\|\s(\d+)", line)
        if not match:
            return None
        return {
            "timestamp": match.group(1),
            "name": match.group(2),
            "score": int(match.group(3)),
            "cause": match.group(4),
            "duration": int(match.group(5))
        }
    except Exception:
        return None
    
@app.route("/")
def home():
    return send_from_directory("static", "index.html")

@app.route("/get_scores", methods=["GET"])
def get_scores():
    records = []

    with open(FILE, "r") as f:
        for line in f:
            parsed = parse_line(line.strip())
            if parsed:
                records.append(parsed)

    return jsonify(records)

@app.route("/top_scores", methods=["GET"])
def top_scores():
    records = []

    with open(FILE, "r") as f:
        for line in f:
            parsed = parse_line(line.strip())
            if parsed:
                records.append(parsed)
    records_sorted = sorted(records, key=lambda x: x["score"], reverse=True)
    return jsonify(records_sorted[:10]) # return only the top 10

@app.route("/save_score", methods=["POST"])
def save_score():
    data = request.get_json()

    name = data.get("name")
    score = data.get("score")
    cause = data.get("cause")
    duration = data.get("duration")

    if not (valid_name(name) and valid_score(score) and valid_duration(duration) and valid_cause(cause)):
        return jsonify({"status": "error", "message": "Invalid data"}), 400

    line = line_format(name, score, cause, duration)

    with open(FILE, "a") as f: # append mode so existing records are not overwritten
        f.write(line)

    return jsonify({"status": "success"})

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)