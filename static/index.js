const canva = document.getElementById("c");
const ctx = canva.getContext("2d");

const gridsize = 30;
const tilecount = 20;

let snake = [{ x: 5, y: 5 }];
let dx = 1;
let dy = 0;
let food = { x: 10, y: 10 };
let nextDx = 1;
let nextDy = 0;
function update() {
    const head = {

        x: snake[0].x + dx,
        y: snake[0].y + dy
    };
    if (head.x < 0 || head.x >= tilecount || head.y < 0 || head.y >= tilecount) {
        //to add game over
    }
    dx = nextDx;
    dy = nextDy;
    if (head.x === food.x && head.y === food.y) {
        food.x = Math.floor(Math.random() * tilecount);
        food.y = Math.floor(Math.random() * tilecount);
    }
    else {
        snake.pop();
    }
    for (let i = 0; i < snake.length; i++) {
        if (snake[i].x === head.x && snake[i].y === head.y) {
            //to add game over
        }
    }
    snake.unshift(head);
}

function draw() {
    ctx.clearRect(0, 0, canva.width, canva.height);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "red";
    ctx.strokeRect(374, 2, 602, 602);
    ctx.strokeRect(373, 1, 604, 604);
    for (let i = 0; i <= 20; i++) {
        ctx.beginPath();
        ctx.moveTo(375 + (gridsize * i), 3);
        ctx.lineTo(375 + (gridsize * i), 603);
        ctx.moveTo(375, 3 + (gridsize * i));
        ctx.lineTo(975, 3 + (gridsize * i));
        ctx.stroke();
        ctx.closePath();
    }

    ctx.fillStyle = "lime";
    snake.forEach(part => {
        ctx.fillRect(375 + part.x * gridsize, 3 + part.y * gridsize, gridsize, gridsize);
    });

    ctx.fillStyle = "red";
    ctx.fillRect(375 + food.x * gridsize, 3 + food.y * gridsize, gridsize, gridsize);
    ctx.strokeRect(0, 0, canva.width, canva.height)
    requestAnimationFrame(draw);
}
setInterval(update, 150);
document.addEventListener("keydown", (e) => {
    if ((e.key === "ArrowUp" || e.key === "w" || e.key === "W") && dy != 1) {
        nextDx = 0;
        nextDy = -1;
    }
    if ((e.key === "ArrowDown" || e.key === "S" || e.key === "s") && dy != -1) {
        nextDx = 0;
        nextDy = 1;
    }
    if ((e.key === "ArrowLeft" || e.key === "a" || e.key === "A") && dx != 1) {
        nextDx = -1;
        nextDy = 0;
    }
    if ((e.key === "ArrowRight" || e.key === "D" || e.key === "d") && dx != -1) {
        nextDx = 1;
        nextDy = 0;
    }
});
draw();
