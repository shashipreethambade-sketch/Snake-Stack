const canva = document.getElementById("c");
const ctx = canva.getContext("2d");
const tilecount = 20;

function resizeGame() {
    canva.width = window.innerWidth;
    canva.height = window.innerHeight
    const safeMargin = 45;
    const gameAreaSize = Math.min(canva.width, canva.height) - safeMargin;
    gridsize = Math.max(10, Math.floor(gameAreaSize / tilecount)); // minimum 10px per tile so it doesn't collapse on tiny screens
    const actualGameSize = gridsize * tilecount;
    offsetX = Math.floor((canva.width - actualGameSize) / 2); // centers the grid horizontally
    offsetY = Math.floor((canva.height - actualGameSize + 30) / 2); // slight upward shift for visual balance
    fontSmall = `${Math.floor(gridsize * 0.7)}px Arial`;
    fontMedium = `${Math.floor(gridsize * 0.9)}px Arial`;
    fontLarge = `${Math.floor(gridsize * 1.8)}px Arial`;
    fontHuge = `bold ${Math.floor(gridsize * 3)}px Impact`;
}
window.gameStarted = false;
let fontSmall, fontMedium, fontLarge, fontHuge;
let accumulator = 0; // tracks leftover time between frames for the fixed-timestep loop
let immunityGrace = false; // true when immunity just expired but the snake is still physically overlapping itself — stops instant death on expiry
let gridsize;
let offsetX;
let offsetY;
let totalWeight = 0; // sum of all food weights, used for weighted random selection
let snake = [{ x: 5, y: 5 }];
let prevSnake = snake.map(p => ({ x: p.x, y: p.y })); // snapshot of positions from the previous tick, used for smooth interpolation between frames
let dx = 1, dy = 0; // current direction being applied this tick
let nextDx = 1, nextDy = 0; // direction from the last keypress, applied next tick
let rareFood = null;
let rareFoodTimer = 0;
let foodTypes = [
    { color: "#f83535", value: 1, weight: 28 },
    { color: "#ff7700", value: 3, weight: 4 },
    { color: "#00ffff", value: 0, weight: 2, special: "immunity" },
    { color: "#62ff62", value: 1, weight: 1, special: "slow" }
];
for (let i = 0; i < foodTypes.length; i++) totalWeight += foodTypes[i].weight; // sum so getFood() doesn't recalculate everytime

let currentFoodType = foodTypes[0];
let food = spawnFood();
let score = 0;
let sessionHighScore = 0;
let gameOver = false;
window.startTime = 0;
let endTime = 0;
let changedDirection = false; // blocks a second direction change in the same tick so the snake can't reverse into itself with two fast keypresses
let paused = false;
let pauseStartTime = 0;
let totalPausedMs = 0; // running total of time spent paused, subtracted from elapsed time calculations
let lastTime = performance.now();
let gameSpeed = 150; // milliseconds per game tick
let slowActive = false;
let slowTimer = 0;
let normalSpeed = 150; // stored separately so slow food can restore the correct speed after it wears off
let deathreason = "";
let immunityActive = false;
let immunityTimer = 0;
let elapsedAtPause = 0;
const IMMUNITY_DURATION = 5000;

let skull = new Image();
skull.src = "static/skull.png";

function startGame(e) {
    e.preventDefault();
    const username = document.getElementById("UNinput").value;
    window.username = username;
    document.querySelector(".usr").style.display = "none";
    window.startTime = Date.now();
    window.scrollTo({
        top: document.body.scrollHeight,
        behavior: "smooth"
    });
    startCountdown();
}

function startCountdown() {
    const countdown = document.getElementById("countdown");

    countdown.style.display = "flex";

    let count = 3;

    function timer() {
        if (count > 0) {
            countdown.textContent = count;
        } else if (count === 0) {
            countdown.textContent = "GO!";
        } else {
            countdown.style.display = "none";
            window.gameStarted = true;
            window.startTime = Date.now(); // reset startTime here so the countdown doesn't count toward game time
            window.gameStarted = true;
            return;
        }

        count--;
        setTimeout(timer, 1000);
    }

    timer();
}

// weighted random foood —> higher weight = more likely to be chosen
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
    if (Math.random() < 1 / 50 && rareFood === null) { // 2% chance to also spawn rare food, only one at a time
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
            if (newRare.x === newFood.x && newRare.y === newFood.y) overlap = true; // also can't spawn on the regular food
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
    totalPausedMs = 0;
}

function endGame(reason) {
    gameOver = true;
    deathreason = reason;
    endTime = Date.now();
    sessionHighScore = Math.max(sessionHighScore, score);
    let duration = Math.floor((endTime - window.startTime - totalPausedMs) / 1000);
    accumulator = 0;
    window.gameOverTimestamp = new Date();
    try { sendScoreToServer(score, reason, duration); } catch (e) { } // wrapped in try so a missing/broken server doesn't crash the game loop
}

function update(deltaTime) {
    prevSnake = snake.map(p => ({ x: p.x, y: p.y })); // save positions before moving so draw() can interpolate smoothly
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
            // check if the snake is sitting on top of itself the moment immunity ends
            let head = snake[0];
            for (let i = 1; i < snake.length; i++) {
                if (snake[i].x === head.x && snake[i].y === head.y) {
                    immunityGrace = true; // give it a grace period so it doesn't instantly die just for being overlapped
                    break;
                }
            }
        }
    }

    changedDirection = false;
    dx = nextDx; // apply the buffered direction now
    dy = nextDy;

    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // wall checks — immunity warps the snake to the other side instead of killing it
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

    snake.unshift(head); // add new head to the front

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
        // snake grows automatically because we don't pop the tail when food is eaten
        if (score > 0 && score % 5 === 0 && !slowActive) {
            normalSpeed = Math.max(50, normalSpeed - 5); // speed up every 5 points, floor at 50ms
            gameSpeed = normalSpeed;
        }
    } else {
        snake.pop(); // remove tail so only the head moved — snake stays same length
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

        // if no longer overlapping -> disable grace
        if (!overlap) {
            immunityGrace = false;
        }
    }
}

function draw(currentTime = 0) {
    let elapsedTime = gameOver
        ? Math.floor((endTime - startTime - totalPausedMs) / 1000)
        : paused
            ? elapsedAtPause
            : Math.floor((Date.now() - startTime - totalPausedMs) / 1000);


    if (gameOver) {
        ctx.clearRect(0, 0, canva.width, canva.height);
        ctx.fillStyle = "rgba(0, 0, 0, 0.97)";
        ctx.fillRect(0, 0, canva.width, canva.height);

        ctx.filter = "blur(1px)";
        ctx.globalAlpha = 0.55;

        let skullSize = gridsize * 14;
        let centerX = canva.width / 2;
        let centerY = canva.height / 2 - gridsize * 2;
        ctx.drawImage(
            skull,
            centerX - skullSize / 2,
            centerY - skullSize / 2 + gridsize * 2,
            skullSize,
            skullSize
        );
        ctx.globalAlpha = 1;
        ctx.filter = "none";
        ctx.textAlign = "center";
        ctx.font = fontHuge;
        ctx.fillStyle = "#ff1a1a";
        ctx.fillText("GAME OVER", centerX, centerY);
        let lineGap = gridsize * 1.5;

        ctx.font = fontMedium;

        ctx.fillStyle = "#ff9191";
        ctx.fillText("Press R to Restart", centerX, centerY + lineGap);

        ctx.fillStyle = "#ff9b9b";
        ctx.fillText("Final Score: " + score, centerX, centerY + lineGap * 2);

        ctx.fillStyle = "#ff9090";
        ctx.fillText("Cause: " + deathreason, centerX, centerY + lineGap * 3);

        ctx.fillStyle = "#ff9b9b";
        ctx.fillText("Time Survived: " + elapsedTime + " sec", centerX, centerY + lineGap * 4);

        if (window.gameOverTimestamp) {
            let timeString = window.gameOverTimestamp.toLocaleString();

            ctx.fillStyle = "#ff9b9b";
            ctx.font = fontMedium;
            ctx.fillText(
                "Timestamp: " + timeString, centerX, centerY + lineGap * 5);
        }

        ctx.fillStyle = "#ff0000";
        ctx.shadowColor = "#ff0000";
        ctx.shadowBlur = 20;
        ctx.fillText("Session High Score: " + sessionHighScore, centerX, centerY + lineGap * 6);
        ctx.shadowBlur = 0;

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

    let deltaTime = 0;

    if (!paused) {
        deltaTime = currentTime - lastTime;
        lastTime = currentTime;
        if (deltaTime > 100) {
            deltaTime = 16; // clamp huge spikes (e.g. tab was in the background) so the snake doesn't teleport
        }
    }

    if (!paused) {
        accumulator += deltaTime;

        // fixed timestep loop — runs as many game ticks as the elapsed time allows
        // this keeps game logic speed independent of frame rate
        while (accumulator >= gameSpeed) {
            update(gameSpeed);
            accumulator -= gameSpeed;
            if (gameOver) break;
        }
    }

    if (gameOver) {
        requestAnimationFrame(draw);
        return;
    }

    // how far between the previous tick and the next tick (0.0 to 1.0)
    // used to interpolate snake position so movement looks smooth even at low tick rates
    let alpha = accumulator / gameSpeed;

    snake.forEach((part, index) => {
        const prev = prevSnake[index] || part; // fallback to current position if prevSnake doesn't have this segment yet (e.g. snake just grew)
        const x = prev.x + (part.x - prev.x) * alpha; // lerp between last and current position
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

    // pulsing glow on food — sin wave gives a smooth oscillation between 0 and 12
    let pulse = Math.abs(Math.sin(currentTime * 0.005)) * 12;
    if (currentFoodType.special === "slow") pulse *= 1.8; // slow food pulses more aggressively to stand out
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
        let pulse2 = Math.abs(Math.sin(currentTime * 0.01)) * 20; // faster pulse to show urgency
        ctx.shadowColor = "#ffd700";
        ctx.shadowBlur = pulse2;
        ctx.fillStyle = "#d4ff00";
        ctx.beginPath();
        ctx.arc(
            offsetX + rareFood.x * gridsize + gridsize / 2,
            offsetY + rareFood.y * gridsize + gridsize / 2,
            gridsize / 2, 0, Math.PI * 2
        );
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    let uiX = gridsize;
    let uiY = gridsize * 3;

    ctx.fillStyle = "#ffaaaa";
    ctx.font = fontMedium;
    ctx.textAlign = "left";
    ctx.fillText("Score: " + score, uiX, uiY);

    uiY += gridsize * 1.5;
    ctx.fillStyle = "#10e855";
    ctx.fillText("Time: " + elapsedTime + " sec", uiX, uiY);

    if (immunityActive) {
        uiY += gridsize * 1.5;
        ctx.fillStyle = "#00ffff";
        ctx.fillText("🛡 IMMUNITY: " + Math.ceil(immunityTimer / 1000) + "s", uiX, uiY);
    }

    if (slowActive) {
        uiY += gridsize * 1.5;
        ctx.fillStyle = "#62ff62";
        ctx.fillText("🐢 SLOW: " + Math.ceil(slowTimer / 1000) + "s", uiX, uiY);
    }

    if (paused) {
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.fillRect(0, 0, canva.width, canva.height);
        ctx.fillStyle = "#ff3333";
        ctx.textAlign = "center";
        ctx.font = fontLarge;
        ctx.shadowColor = "#ff0000";
        ctx.shadowBlur = 20;
        ctx.fillText("PAUSED", canva.width / 2, canva.height / 2);
        ctx.shadowBlur = 0;
        ctx.font = fontMedium;
        ctx.fillStyle = "#ffaaaa";
        ctx.fillText("Press P to resume", canva.width / 2, canva.height / 2 + gridsize * 2);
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

resizeGame();
window.addEventListener("resize", resizeGame);

document.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault(); // stop arrow keys from scrolling the page

    if (gameOver) {
        if (e.key === "r" || e.key === "R") resetGame();
        return;
    }
    if (paused) {
        if (e.key === "p" || e.key === "P") {
            paused = false;
            totalPausedMs += Date.now() - pauseStartTime;
        }
        return;
    }
    if (changedDirection) return; // only one direction change allowed per tick

    if ((e.key === "ArrowUp" || e.key === "w" || e.key === "W") && dy !== 1) { // dy !== 1 prevents reversing directly into the snake's body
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
    if (e.key === "p" || e.key === "P") {
        paused = true;
        pauseStartTime = Date.now();
        elapsedAtPause = Math.floor((Date.now() - window.startTime - totalPausedMs) / 1000);
        return;
    }
});

draw();
