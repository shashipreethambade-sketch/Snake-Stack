const canva = document.getElementById("c");
const ctx = canva.getContext("2d");
const tilecount = 20;

function resizeGame() {
    canva.width = window.innerWidth;
    canva.height = window.innerHeight
    const gameAreaSize = Math.min(canva.width, canva.height);
    gridsize = Math.floor(gameAreaSize / tilecount);
    const actualGameSize = gridsize * tilecount;
    offsetX = Math.floor((canva.width - actualGameSize) / 2);
    offsetY = Math.floor((canva.height - actualGameSize) / 2);
}
window.gameStarted = false;

let accumulator = 0;
let immunityGrace = false;
let gridsize;
let offsetX;
let offsetY;
let totalWeight = 0;
let snake = [{ x: 5, y: 5 }];
let prevSnake = snake.map(p => ({ x: p.x, y: p.y }));
let dx = 1, dy = 0;
let nextDx = 1, nextDy = 0;
let rareFood = null;
let rareFoodTimer = 0;
let foodTypes = [
    { color: "#f83535", value: 1, weight: 28 },
    { color: "#ffaa00", value: 3, weight: 4 },
    { color: "#00ffff", value: 0, weight: 2, special: "immunity" },
    { color: "#62ff62", value: 1, weight: 1, special: "slow" }
];
for (let i = 0; i < foodTypes.length; i++) totalWeight += foodTypes[i].weight;

let currentFoodType = foodTypes[0];
let food = spawnFood();
let score = 0;
let sessionHighScore = 0;
let gameOver = false;
window.startTime = 0;
let endTime = 0;
let changedDirection = false;
let paused = false;
let lastTime = performance.now();
let gameSpeed = 150;
let slowActive = false;
let slowTimer = 0;
let normalSpeed = 150;
let deathreason = "";
let immunityActive = false;
let immunityTimer = 0;
const IMMUNITY_DURATION = 5000;

let skull = new Image();
skull.src = "skull.png";

function getFood() {
    let rand = Math.random() * totalWeight;
    let sum = 0;
    for (let f of foodTypes) {
        sum += f.weight;
        if (rand < sum) return f;
    }
    return foodTypes[0];
}

function spawnFood() {
    let newFood;
    while (true) {
        newFood = {
            x: Math.floor(Math.random() * tilecount),
            y: Math.floor(Math.random() * tilecount)
        };
        let overlap = false;
        for (let i = 0; i < snake.length; i++) {
            if (snake[i].x === newFood.x && snake[i].y === newFood.y) { overlap = true; break; }
        }
        if (!overlap) break;
    }
    currentFoodType = getFood();
    if (Math.random() < 1 / 50 && rareFood === null) {
        let newRare;
        while (true) {
            newRare = {
                x: Math.floor(Math.random() * tilecount),
                y: Math.floor(Math.random() * tilecount)
            };
            let overlap = false;
            for (let i = 0; i < snake.length; i++) {
                if (snake[i].x === newRare.x && snake[i].y === newRare.y) { overlap = true; break; }
            }
            if (newRare.x === newFood.x && newRare.y === newFood.y) overlap = true;
            if (!overlap) break;
        }
        rareFood = newRare;
        rareFoodTimer = 10000;
    }
    return newFood;
}

function resetGame() {
    snake = [{ x: 5, y: 5 }];
    dx = 1; dy = 0;
    nextDx = 1; nextDy = 0;
    food = spawnFood();
    score = 0;
    gameOver = false;
    deathreason = "";
    rareFood = null;
    window.startTime = Date.now();
    window.gameStarted = true;
    endTime = 0;
    prevSnake = snake.map(p => ({ x: p.x, y: p.y }));
    accumulator = 0;
    lastTime = performance.now();
    immunityActive = false;
    immunityTimer = 0;
    slowActive = false;
    slowTimer = 0;
    gameSpeed = normalSpeed;
}

function endGame(reason) {
    gameOver = true;
    deathreason = reason;
    endTime = Date.now();
    sessionHighScore = Math.max(sessionHighScore, score);
    let duration = Math.floor((endTime - window.startTime) / 1000);
    accumulator = 0;
    window.gameOverTimestamp = new Date();
    try { sendScoreToServer(score, reason, duration); } catch (e) { }
}

function update(deltaTime) {
    prevSnake = snake.map(p => ({ x: p.x, y: p.y }));
    if (!gameStarted || gameOver || paused) return;

    if (rareFood) {
        rareFoodTimer -= deltaTime;
        if (rareFoodTimer <= 0) rareFood = null;
    }
    if (slowActive) {
        slowTimer -= deltaTime;
        if (slowTimer <= 0) {
            slowActive = false;
            gameSpeed = normalSpeed;
        }
    }
    if (immunityActive) {
        immunityTimer -= deltaTime;
        if (immunityTimer <= 0) {
            immunityActive = false;
            let head = snake[0];
            for (let i = 1; i < snake.length; i++) {
                if (snake[i].x === head.x && snake[i].y === head.y) {
                    immunityGrace = true;
                    break;
                }
            }
        }
    }

    changedDirection = false;
    dx = nextDx;
    dy = nextDy;

    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    if (head.x < 0) {
        if (immunityActive) head.x = tilecount - 1;
        else if (!immunityGrace) {
            endGame("Wall");
            return;
        }
    }

    if (head.x >= tilecount) {
        if (immunityActive) head.x = 0;
        else if (!immunityGrace) {
            endGame("Wall");
            return;
        }
    }

    if (head.y < 0) {
        if (immunityActive) head.y = tilecount - 1;
        else if (!immunityGrace) {
            endGame("Wall");
            return;
        }
    }

    if (head.y >= tilecount) {
        if (immunityActive) head.y = 0;
        else if (!immunityGrace) {
            endGame("Wall");
            return;
        }
    }
    if (!immunityActive) {
        let collision = false;

        for (let i = 0; i < snake.length; i++) {
            if (snake[i].x === head.x && snake[i].y === head.y) {
                collision = true;
                break;
            }
        }

        if (collision) {
            if (!immunityGrace) {
                endGame("Self");
                return;
            }
        }
    }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
        if (currentFoodType.special === "slow") {
            slowActive = true;
            slowTimer = 10000;
            gameSpeed = 250;
            score += currentFoodType.value;
        } else if (currentFoodType.special === "immunity") {
            immunityActive = true;
            immunityTimer = IMMUNITY_DURATION;
        } else {
            score += currentFoodType.value;
        }
        food = spawnFood();
        if (score % 5 === 0 && gameSpeed > 20 && !slowActive) {
            gameSpeed -= 15;
            normalSpeed = gameSpeed;
        }
    } else {
        snake.pop();
    }

    if (rareFood && head.x === rareFood.x && head.y === rareFood.y) {
        score += 5;
        rareFood = null;
    }
    if (immunityGrace) {
        let head = snake[0];
        let overlap = false;

        for (let i = 1; i < snake.length; i++) {
            if (snake[i].x === head.x && snake[i].y === head.y) {
                overlap = true;
                break;
            }
        }

        // if no longer overlapping → disable grace
        if (!overlap) {
            immunityGrace = false;
        }
    }
}

function draw(currentTime = 0) {
    let elapsedTime = gameOver
        ? Math.floor((endTime - startTime) / 1000)
        : Math.floor((Date.now() - startTime) / 1000);


    if (gameOver) {
        ctx.clearRect(0, 0, canva.width, canva.height);
        ctx.fillStyle = "rgba(0, 0, 0, 0.97)";
        ctx.fillRect(0, 0, canva.width, canva.height);

        ctx.filter = "blur(1px)";
        ctx.globalAlpha = 0.55;
        ctx.drawImage(skull, canva.width / 2 - 250, canva.height / 2 - 250, 500, 500);
        ctx.globalAlpha = 1;
        ctx.filter = "none";

        ctx.textAlign = "center";
        ctx.font = "Bold 150px Impact";
        ctx.fillStyle = "#660000";
        ctx.shadowBlur = 25;
        ctx.shadowColor = "#ff0000";
        ctx.fillText("GAME OVER", canva.width / 2 + 5, canva.height / 2 + 3);
        ctx.shadowBlur = 0;

        ctx.fillStyle = "#ff1a1a";
        ctx.fillText("GAME OVER", canva.width / 2, canva.height / 2);

        ctx.font = "bold 28px Arial";
        ctx.fillStyle = "#ff9191";
        ctx.fillText("Press R to Restart", canva.width / 2, canva.height / 2 + 40);
        ctx.fillStyle = "#ff9b9b";
        ctx.fillText("Final Score: " + score, canva.width / 2, canva.height / 2 + 80);
        ctx.fillStyle = "#ff9090";
        ctx.fillText("Cause: " + deathreason, canva.width / 2, canva.height / 2 + 120);
        ctx.fillStyle = "#ff9b9b";
        ctx.fillText("Time Survived: " + elapsedTime + " sec", canva.width / 2, canva.height / 2 + 160);

        requestAnimationFrame(draw);
        return;
    }

    if (paused) {
        ctx.clearRect(0, 0, canva.width, canva.height);
        ctx.fillStyle = "rgba(0,0,0,0.75)";
        ctx.fillRect(0, 0, canva.width, canva.height);
        ctx.fillStyle = "#ff3333";
        ctx.textAlign = "center";
        ctx.font = "bold 60px Arial";
        ctx.shadowColor = "#ff0000";
        ctx.shadowBlur = 20;
        ctx.fillText("PAUSED", canva.width / 2, canva.height / 2);
        ctx.shadowBlur = 0;
        ctx.font = "24px Arial";
        ctx.fillStyle = "#ffaaaa";
        ctx.fillText("Press P to resume", canva.width / 2, canva.height / 2 + 50);
        requestAnimationFrame(draw);
        return;
    }

    ctx.clearRect(0, 0, canva.width, canva.height);
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(offsetX, offsetY, gridsize * tilecount, gridsize * tilecount);

    ctx.shadowColor = "#ff0000";
    ctx.shadowBlur = 15;
    ctx.strokeStyle = "#ff1a1a";
    ctx.lineWidth = 3;
    ctx.strokeRect(offsetX, offsetY, gridsize * tilecount, gridsize * tilecount);
    ctx.shadowBlur = 0;

    ctx.strokeStyle = "rgba(255,0,0,0.08)";
    for (let i = 0; i <= tilecount; i++) {
        ctx.beginPath();
        ctx.moveTo(offsetX + gridsize * i, offsetY);
        ctx.lineTo(offsetX + gridsize * i, offsetY + gridsize * tilecount);
        ctx.moveTo(offsetX, offsetY + gridsize * i);
        ctx.lineTo(offsetX + gridsize * tilecount, offsetY + gridsize * i);
        ctx.stroke();
    }

    let deltaTime = currentTime - lastTime;
    lastTime = currentTime;

    accumulator += deltaTime;
    while (accumulator >= gameSpeed) {
        update(gameSpeed);
        accumulator -= gameSpeed;
        if (gameOver) break;
    }

    if (gameOver) {
        requestAnimationFrame(draw);
        return;
    }

    let alpha = accumulator / gameSpeed;

    snake.forEach((part, index) => {
        const prev = prevSnake[index] || part;
        const x = prev.x + (part.x - prev.x) * alpha;
        const y = prev.y + (part.y - prev.y) * alpha;

        if (immunityActive) {
            ctx.fillStyle = index === 0 ? "#00ffff" : "#009999";
            ctx.shadowColor = "#00ffff";
            ctx.shadowBlur = 18;
        } else {
            ctx.fillStyle = index === 0 ? "#ff2a2a" : "#990000";
            if (index === 0) {
                ctx.shadowColor = "#ff0000";
                ctx.shadowBlur = 15;
            }
        }
        ctx.fillRect(offsetX + x * gridsize, offsetY + y * gridsize, gridsize, gridsize);
        ctx.shadowBlur = 0;
    });

    let pulse = Math.abs(Math.sin(currentTime * 0.005)) * 12;
    if (currentFoodType.special === "slow") pulse *= 1.8;
    ctx.shadowColor = currentFoodType.color;
    ctx.shadowBlur = pulse;
    ctx.fillStyle = currentFoodType.color;
    ctx.beginPath();
    ctx.arc(
        offsetX + food.x * gridsize + gridsize / 2,
        offsetY + food.y * gridsize + gridsize / 2,
        gridsize / 3, 0, Math.PI * 2
    );
    ctx.fill();
    ctx.shadowBlur = 0;

    if (rareFood) {
        let pulse2 = Math.abs(Math.sin(currentTime * 0.01)) * 20;
        ctx.shadowColor = "#ffd700";
        ctx.shadowBlur = pulse2;
        ctx.fillStyle = "#ffd700";
        ctx.beginPath();
        ctx.arc(
            offsetX + rareFood.x * gridsize + gridsize / 2,
            offsetY + rareFood.y * gridsize + gridsize / 2,
            gridsize / 2, 0, Math.PI * 2
        );
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    ctx.fillStyle = "#ffaaaa";
    ctx.textAlign = "left";
    ctx.font = "30px Arial";
    ctx.fillText("Score: " + score, 20, 100);
    let elapsedTime;

    if (gameOver) {
        elapsedTime = Math.floor((endTime - window.startTime) / 1000);
    }
    else {
        elapsedTime = Math.floor((Date.now() - window.startTime) / 1000);
    }
    ctx.fillStyle = "#10e855";
    ctx.fillText("Time: " + elapsedTime + " sec", 20, 140);

    if (immunityActive) {
        let remaining = Math.ceil(immunityTimer / 1000);
        ctx.fillStyle = "#00ffff";
        ctx.shadowColor = "#00ffff";
        ctx.shadowBlur = 10;
        ctx.fillText("🛡 IMMUNITY: " + remaining + "s", 20, 180);
        ctx.fillText("Time Survived: " + elapsedTime + " sec", 20, 160);
        ctx.font = "20px cursive";
        ctx.fillStyle = "#d5f40c";
        ctx.fillText("Click p to pause the game", 20, 200)
        if (gameOver) {
            ctx.fillStyle = "rgba(0, 0, 0, 0.97)";
            ctx.fillRect(0, 0, canva.width, canva.height);

            ctx.filter = "blur(1px)";
            ctx.globalAlpha = 0.55;
            ctx.drawImage(skull, canva.width / 2 - 250, canva.height / 2 - 250, 500, 500);
            ctx.globalAlpha = 1;
            ctx.filter = "none";

            ctx.textAlign = "center";
            ctx.font = "Bold 150px Impact";

            ctx.fillStyle = "#660000";
            ctx.shadowBlur = 25;
            ctx.shadowColor = "#ff0000";
            ctx.fillText("GAME OVER", canva.width / 2 + 5, canva.height / 2 + 3);
            ctx.shadowBlur = 0;
        }

        if (slowActive) {
            let remaining = Math.ceil(slowTimer / 1000);
            ctx.fillStyle = "#62ff62";
            ctx.shadowColor = "#62ff62";
            ctx.shadowBlur = 10;
            ctx.fillText("🐢 SLOW: " + remaining + "s", 20, immunityActive ? 220 : 180);
            ctx.shadowBlur = 0;

            ctx.fillStyle = "#ff1a1a";
            ctx.fillText("GAME OVER", canva.width / 2, canva.height / 2);

            ctx.fillStyle = "#ff9191";
            ctx.font = "bold 28px Arial";
            ctx.fillText("Press R to Restart", canva.width / 2, canva.height / 2 + 40);

            ctx.fillStyle = "#ff9b9b";
            ctx.fillText("Final Score: " + score, canva.width / 2, canva.height / 2 + 80);

            ctx.fillStyle = "#ff9090";
            ctx.fillText("Cause: " + deathreason, canva.width / 2, canva.height / 2 + 160);

            ctx.fillStyle = "#ff9b9b";
            ctx.fillText("Time Survived: " + elapsedTime + " sec", canva.width / 2, canva.height / 2 + 200);

            if (window.gameOverTimestamp) {
                let timeString = window.gameOverTimestamp.toLocaleString();

                ctx.fillStyle = "#ff9b9b";
                ctx.fillText("Timestamp: " + timeString, canva.width / 2, canva.height / 2 + 240);
            }
            ctx.fillStyle = "#ffb3b3";
            ctx.fillText("Session High Score: " + sessionHighScore, canva.width / 2, canva.height / 2 + 120);
        }
        else if (paused) {
            ctx.fillStyle = "rgba(0,0,0,0.6)";
            ctx.fillRect(0, 0, canva.width, canva.height);
            ctx.fillStyle = "#ff3333";
            ctx.textAlign = "center";
            ctx.font = "40px Arial";
            ctx.fillText("PAUSED", canva.width / 2, canva.height / 2);
            ctx.fillText("Click p to resume the game", canva.width / 2, canva.height / 2 + 40)
        }
        let deltaTime = currentTime - lastTime;
        lastTime = currentTime;

        accumulator += deltaTime;

        while (accumulator >= gameSpeed) {
            update(gameSpeed);
            accumulator -= gameSpeed;
        }

        requestAnimationFrame(draw);
    }

    function sendScoreToServer(score, cause, duration) {
        fetch("/save_score", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: window.username,
                score: score,
                cause: cause,
                duration: duration
            })
        })
            .then(res => res.json())
            .then(data => console.log("Saved:", data))
            .catch(err => console.error("Error:", err));
    }

    function sendScoreToServer(score, cause, duration) {
        fetch("/save_score", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: window.username,
                score: score,
                cause: cause,
                duration: duration
            })
        })
            .then(res => res.json())
            .then(data => console.log("Saved:", data))
            .catch(err => console.error("Error:", err));
    }

    resizeGame();
    window.addEventListener("resize", resizeGame);

    document.addEventListener("keydown", (e) => {
        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();

        if (gameOver) {
            if (e.key === "r" || e.key === "R") resetGame();
            return;
        }
        if (paused) {
            if (e.key === "p" || e.key === "P") paused = false;
            return;
        }
        if (changedDirection) return;

        if ((e.key === "ArrowUp" || e.key === "w" || e.key === "W") && dy !== 1) {
            nextDx = 0;
            nextDy = -1;
            changedDirection = true;
        }
        if ((e.key === "ArrowDown" || e.key === "s" || e.key === "S") && dy !== -1) {
            nextDx = 0;
            nextDy = 1;
            changedDirection = true;
        }
        if ((e.key === "ArrowLeft" || e.key === "a" || e.key === "A") && dx !== 1) {
            nextDx = -1;
            nextDy = 0;
            changedDirection = true;
        }
        if ((e.key === "ArrowRight" || e.key === "d" || e.key === "D") && dx !== -1) {
            nextDx = 1;
            nextDy = 0;
            changedDirection = true;
        }
        if (e.key === "p" || e.key === "P") paused = !paused;
    });
}
    draw();
