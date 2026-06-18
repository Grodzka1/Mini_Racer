// game.js
// Orchestrates the main game loop, state management, particle systems, HUD rendering, and keyboard inputs.

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Game States
const STATE = {
    GRAPHICS_SELECT: "GRAPHICS_SELECT",
    COMING_SOON_3D: "COMING_SOON_3D",
    MENU: "MENU",
    AI_SELECT: "AI_SELECT",
    CAR_SELECT: "CAR_SELECT",
    TRACK_SELECT: "TRACK_SELECT",
    COUNTDOWN: "COUNTDOWN",
    PLAYING: "PLAYING",
    FINISHED: "FINISHED"
};

let currentState = STATE.GRAPHICS_SELECT;
let graphicsMode = "2d"; // "2d" or "3d"
let gameMode = null; // 'single' or '1v1'
let p1CarType = 'balanced';
let p2CarType = 'balanced';
let selectedTrackType = 'oval';
let selectedAIDifficulty = 'normal';
let selectionPhase = 1; // 1 for P1, 2 for P2
let track = new Track();
let cars = [];
let keys = {};
let particles = [];

// Race state trackers
let startTime = 0;
let raceDuration = 0;
let countdownNumber = 3;
let countdownTimer = null;

// Controls configuration
const p1Controls = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const p2Controls = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' };

// Initialize input listeners
window.addEventListener("keydown", (e) => {
    keys[e.code] = true;

    // Dismiss victory overlay on any key press
    if (victoryOverlay && !victoryOverlay.classList.contains("hidden")) {
        hideVictoryMessage();
    }

    // Prevent default scrolling for arrow keys & space
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
    }
});

function hideVictoryMessage() {
    if (victoryOverlay) {
        victoryOverlay.classList.add("hidden");
    }
}

function showVictoryMessage() {
    if (victoryOverlay) {
        victoryOverlay.classList.remove("hidden");
        // Automatically hide after 4 seconds
        setTimeout(hideVictoryMessage, 4000);
    }
}

window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
});

// UI elements
const graphicsSelectScreen = document.getElementById("graphics-select");
const comingSoon3dScreen = document.getElementById("coming-soon-3d");
const menuScreen = document.getElementById("main-menu");
const aiSelectScreen = document.getElementById("ai-difficulty");
const carSelectScreen = document.getElementById("car-selection");
const trackSelectScreen = document.getElementById("track-selection");
const gameContainer = document.getElementById("game-container");
const gameOverScreen = document.getElementById("game-over");
const countdownEl = document.getElementById("countdown");
const startRaceBtn = document.getElementById("btn-start-race");
const backToCarBtn = document.getElementById("btn-back-car");
const difficultyNextBtn = document.getElementById("btn-difficulty-next");
const difficultyBackBtn = document.getElementById("btn-difficulty-back");
const startBtn = document.getElementById("btn-start");
const nextBtn = document.getElementById("btn-next");
const backBtn = document.getElementById("btn-back");
const menuBackBtn = document.getElementById("btn-menu-back");
const singleModeBtn = document.getElementById("mode-single");
const splitModeBtn = document.getElementById("mode-1v1");
const p2Instr = document.getElementById("p2-instr");
const carCards = document.querySelectorAll(".car-card");
const trackCards = document.querySelectorAll(".track-card");
const difficultyCards = document.querySelectorAll(".difficulty-card");
const difficultyDesc = document.getElementById("difficulty-desc");
const victoryOverlay = document.getElementById("victory-overlay");

// Graphics Selection Listeners
const btnGraphics2d = document.getElementById("btn-graphics-2d");
const btnGraphics3d = document.getElementById("btn-graphics-3d");
const btn3dBack = document.getElementById("btn-3d-back");

btnGraphics2d.addEventListener("click", () => {
    graphicsMode = "2d";
    showScreen(menuScreen);
    currentState = STATE.MENU;
});

btnGraphics3d.addEventListener("click", () => {
    graphicsMode = "3d";
    showScreen(menuScreen);
    currentState = STATE.MENU;
});

btn3dBack.addEventListener("click", () => {
    showScreen(graphicsSelectScreen);
    currentState = STATE.GRAPHICS_SELECT;
});

menuBackBtn.addEventListener("click", () => {
    showScreen(graphicsSelectScreen);
    currentState = STATE.GRAPHICS_SELECT;
});

const DIFFICULTY_DESCS = {
    easy: "SLOWER REACTION, MORE MISTAKES, LOWER SPEED",
    normal: "BALANCED BEHAVIOR & MODERATE SPEED",
    hard: "FAST REACTION, PRECISE STEERING, HIGHER SPEED"
};

// Menu Selection Listeners
singleModeBtn.addEventListener("click", () => {
    gameMode = 'single';
    singleModeBtn.classList.add("selected");
    splitModeBtn.classList.remove("selected");
    p2Instr.classList.add("hidden");
    nextBtn.disabled = false;
    nextBtn.innerText = "CONTINUE TO AI DIFFICULTY";
});

splitModeBtn.addEventListener("click", () => {
    gameMode = '1v1';
    splitModeBtn.classList.add("selected");
    singleModeBtn.classList.remove("selected");
    p2Instr.classList.remove("hidden");
    nextBtn.disabled = false;
    nextBtn.innerText = "CONTINUE TO CAR SELECT";
});

nextBtn.addEventListener("click", () => {
    if (gameMode === 'single') {
        showScreen(aiSelectScreen);
        currentState = STATE.AI_SELECT;
    } else {
        showScreen(carSelectScreen);
        currentState = STATE.CAR_SELECT;
        selectionPhase = 1;
        document.getElementById("car-select-title").innerText = "PLAYER 1: SELECT YOUR CAR";
        startBtn.innerText = "NEXT PLAYER";
        // Reset selection highlight to balanced by default
        carCards.forEach(c => c.classList.remove("selected"));
        document.querySelector('.car-card[data-type="balanced"]').classList.add("selected");
        p1CarType = 'balanced';
        p2CarType = 'balanced';
    }
});

difficultyCards.forEach(card => {
    card.addEventListener("click", () => {
        difficultyCards.forEach(c => c.classList.remove("selected"));
        card.classList.add("selected");
        selectedAIDifficulty = card.dataset.difficulty;
        difficultyDesc.innerText = DIFFICULTY_DESCS[selectedAIDifficulty];
    });
});

difficultyNextBtn.addEventListener("click", () => {
    showScreen(carSelectScreen);
    currentState = STATE.CAR_SELECT;
    selectionPhase = 1;
    document.getElementById("car-select-title").innerText = "SELECT YOUR CAR";
    startBtn.innerText = "CONTINUE TO TRACK SELECT";
    // Reset selection highlight to balanced by default
    carCards.forEach(c => c.classList.remove("selected"));
    document.querySelector('.car-card[data-type="balanced"]').classList.add("selected");
    p1CarType = 'balanced';
});

difficultyBackBtn.addEventListener("click", () => {
    showScreen(menuScreen);
    currentState = STATE.MENU;
});

backBtn.addEventListener("click", () => {
    if (gameMode === 'single') {
        showScreen(aiSelectScreen);
        currentState = STATE.AI_SELECT;
    } else {
        showScreen(menuScreen);
        currentState = STATE.MENU;
    }
});

carCards.forEach(card => {
    card.addEventListener("click", () => {
        carCards.forEach(c => c.classList.remove("selected"));
        card.classList.add("selected");
        if (selectionPhase === 1) {
            p1CarType = card.dataset.type;
        } else {
            p2CarType = card.dataset.type;
        }
    });
});

startBtn.addEventListener("click", () => {
    if (gameMode === '1v1' && selectionPhase === 1) {
        selectionPhase = 2;
        document.getElementById("car-select-title").innerText = "PLAYER 2: SELECT YOUR CAR";
        startBtn.innerText = "CONTINUE TO TRACK SELECT";
        // Reset highlight for P2
        carCards.forEach(c => c.classList.remove("selected"));
        document.querySelector('.car-card[data-type="balanced"]').classList.add("selected");
    } else {
        showScreen(trackSelectScreen);
        currentState = STATE.TRACK_SELECT;
    }
});

trackCards.forEach(card => {
    card.addEventListener("click", () => {
        trackCards.forEach(c => c.classList.remove("selected"));
        card.classList.add("selected");
        selectedTrackType = card.dataset.track;
    });
});

startRaceBtn.addEventListener("click", initRace);
backToCarBtn.addEventListener("click", () => {
    showScreen(carSelectScreen);
    currentState = STATE.CAR_SELECT;
    selectionPhase = 1;
    document.getElementById("car-select-title").innerText = gameMode === 'single' ? "SELECT YOUR CAR" : "PLAYER 1: SELECT YOUR CAR";
    startBtn.innerText = gameMode === 'single' ? "CONTINUE TO TRACK SELECT" : "NEXT PLAYER";
});
document.getElementById("btn-restart").addEventListener("click", initRace);
document.getElementById("btn-menu").addEventListener("click", () => {
    showScreen(menuScreen);
    currentState = STATE.MENU;
    nextBtn.disabled = true;
    nextBtn.innerText = "SELECT MODE TO CONTINUE";
    singleModeBtn.classList.remove("selected");
    splitModeBtn.classList.remove("selected");
    p2Instr.classList.add("hidden");
    gameMode = null;
});

// Screens state manager
function showScreen(screen) {
    graphicsSelectScreen.classList.add("hidden");
    comingSoon3dScreen.classList.add("hidden");
    menuScreen.classList.add("hidden");
    aiSelectScreen.classList.add("hidden");
    carSelectScreen.classList.add("hidden");
    trackSelectScreen.classList.add("hidden");
    gameContainer.classList.add("hidden");
    gameOverScreen.classList.add("hidden");
    screen.classList.remove("hidden");
}

function initRace() {
    // Blur any active element to prevent accidental re-triggering (e.g. by Space bar)
    if (document.activeElement) document.activeElement.blur();
    
    showScreen(gameContainer);
    currentState = STATE.COUNTDOWN;
    countdownNumber = 3;
    countdownEl.innerText = countdownNumber;
    countdownEl.classList.remove("hidden");
    
    // Reset track and cars
    track = new Track(selectedTrackType);
    cars = [];
    particles = [];
    
    const p1Stats = CAR_TYPES[p1CarType];
    const p2Stats = CAR_TYPES[p2CarType];

    if (gameMode === 'single') {
        // Human player
        const player = new Car(150, 420, -Math.PI / 2, p1Stats.color, p1Controls, false, p1CarType);
        // AI Opponent with selected difficulty
        const aiCar = new Car(100, 420, -Math.PI / 2, "#ff007f", null, true, 'balanced', selectedAIDifficulty);
        
        cars.push(player);
        cars.push(aiCar);
        
        document.getElementById("hud").classList.remove("hidden");
        document.getElementById("hud-1v1").classList.add("hidden");
    } else {
        // Player 1
        const p1 = new Car(150, 420, -Math.PI / 2, p1Stats.color, p1Controls, false, p1CarType);
        // Player 2 - Uses its own selected type and color
        const p2 = new Car(100, 420, -Math.PI / 2, p2Stats.color === p1Stats.color ? "#ff007f" : p2Stats.color, p2Controls, false, p2CarType);
        
        cars.push(p1);
        cars.push(p2);
        
        document.getElementById("hud").classList.add("hidden");
        document.getElementById("hud-1v1").classList.remove("hidden");
    }

    // Countdown sequence
    if (countdownTimer) clearInterval(countdownTimer);
    countdownTimer = setInterval(() => {
        countdownNumber--;
        if (countdownNumber > 0) {
            countdownEl.innerText = countdownNumber;
        } else if (countdownNumber === 0) {
            countdownEl.innerText = "GO!";
            currentState = STATE.PLAYING;
            startTime = Date.now();
        } else {
            countdownEl.classList.add("hidden");
            clearInterval(countdownTimer);
        }
    }, 1000);
}

// Particle Class
class Particle {
    constructor(x, y, vx, vy, size, color, life, type = 'smoke') {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.size = size;
        this.color = color;
        this.life = life;
        this.maxLife = life;
        this.type = type;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
    }

    draw(ctx) {
        ctx.save();
        const alpha = this.life / this.maxLife;
        if (this.type === 'smoke') {
            ctx.fillStyle = `rgba(100, 100, 100, ${alpha * 0.3})`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'spark') {
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 10;
            ctx.fillStyle = this.color;
            ctx.fillRect(this.x, this.y, this.size, this.size);
        }
        ctx.restore();
    }
}

// Spark & smoke generation
function spawnSparks(x, y, color) {
    for (let i = 0; i < 8; i++) {
        const vx = (Math.random() - 0.5) * 6;
        const vy = (Math.random() - 0.5) * 6;
        particles.push(new Particle(x, y, vx, vy, Math.random() * 3 + 2, color, 20 + Math.random() * 15, 'spark'));
    }
}

function spawnDriftSmoke(car) {
    if (Math.random() < 0.4) {
        const rx = car.x - Math.cos(car.angle) * (car.height / 2);
        const ry = car.y - Math.sin(car.angle) * (car.height / 2);
        const vx = (Math.random() - 0.5) * 1;
        const vy = (Math.random() - 0.5) * 1;
        particles.push(new Particle(rx, ry, vx, vy, Math.random() * 6 + 6, '#888', 30, 'smoke'));
    }
}

// Update HUD elements
function updateHUD() {
    let elapsed = 0;
    if (currentState === STATE.PLAYING) {
        elapsed = Date.now() - startTime;
    } else if (currentState === STATE.FINISHED) {
        const finishedCars = cars.filter(c => c.finished);
        if (finishedCars.length > 0) {
            elapsed = Math.min(...finishedCars.map(c => c.finishedTime)) - startTime;
        } else {
            elapsed = Date.now() - startTime;
        }
    }

    if (gameMode === 'single') {
        const player = cars[0];
        document.getElementById("hud-lap").innerText = player.finished ? "FINISHED" : `${player.lap}/3`;
        document.getElementById("hud-time").innerText = formatTime(elapsed);
    } else {
        const p1 = cars[0];
        const p2 = cars[1];
        
        document.getElementById("p1-lap").innerText = p1.finished ? "FINISHED" : `${p1.lap}/3`;
        document.getElementById("p2-lap").innerText = p2.finished ? "FINISHED" : `${p2.lap}/3`;
        document.getElementById("hud-1v1-time").innerText = formatTime(elapsed);
    }
}

function formatTime(ms) {
    if (ms <= 0) return "00:00.00";
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const centiseconds = Math.floor((ms % 1000) / 10);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${centiseconds.toString().padStart(2, '0')}`;
}

// Frame Update Loop
function gameLoop() {
    // Human player for rubber-banding (assuming first car is human in single mode)
    const humanPlayer = (gameMode === 'single') ? cars[0] : null;

    // Update cars
    cars.forEach(car => {
        if (currentState === STATE.PLAYING || (currentState === STATE.FINISHED && car.finished)) {
            car.update(keys, track, humanPlayer);
        }
        
        // Spawn smoke if drifting
        if (car.isDrifting) {
            spawnDriftSmoke(car);
        }
        
        // Spawn sparks if hit wall
        if (car.spawnSparks) {
            spawnSparks(car.x, car.y, car.color);
            car.spawnSparks = false;
        }
    });

    // Handle car-to-car collision
    for (let i = 0; i < cars.length; i++) {
        for (let j = i + 1; j < cars.length; j++) {
            checkCarCollision(cars[i], cars[j]);
        }
    }

    // Update particles (don't draw yet)
    if (particles.length > 500) particles.splice(0, particles.length - 500);
    particles = particles.filter(p => {
        p.update();
        return p.life > 0;
    });

    // Render step: choose between 2D and 3D paths
    if (graphicsMode === "3d" && (currentState === STATE.PLAYING || currentState === STATE.COUNTDOWN || currentState === STATE.FINISHED)) {
        renderer3D.render(ctx, canvas, track, cars, particles, gameMode);
    } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw track layout
        track.draw(ctx);

        // Draw cars
        cars.forEach(car => {
            car.draw(ctx);
        });

        // Draw particles
        particles.forEach(p => {
            p.draw(ctx);
        });
    }

    // State progression check
    if (currentState === STATE.PLAYING) {
        updateHUD();
        
        // Check if race ended
        const allFinished = cars.every(c => c.finished);
        if (allFinished) {
            endRace();
        }
    }

    requestAnimationFrame(gameLoop);
}

function checkCarCollision(car1, car2) {
    const dist = Math.hypot(car1.x - car2.x, car1.y - car2.y);
    const minDist = car1.radius + car2.radius;
    if (dist < minDist) {
        // Elastic / simple bounce collision resolution
        const nx = (car1.x - car2.x) / dist;
        const ny = (car1.y - car2.y) / dist;
        
        // Overlap correction
        const overlap = minDist - dist;
        car1.x += nx * overlap * 0.5;
        car1.y += ny * overlap * 0.5;
        car2.x -= nx * overlap * 0.5;
        car2.y -= ny * overlap * 0.5;
        
        // Swap speeds with factor based on weight
        // Heavier cars lose less speed and push others more
        const totalWeight = car1.weight + car2.weight;
        const v1 = car1.speed;
        const v2 = car2.speed;
        
        // Basic momentum-ish exchange
        car1.speed = (v1 * (car1.weight - car2.weight) + 2 * car2.weight * v2) / totalWeight * 0.8;
        car2.speed = (v2 * (car2.weight - car1.weight) + 2 * car1.weight * v1) / totalWeight * 0.8;
        
        // Spawn mutual collision sparks
        spawnSparks((car1.x + car2.x) / 2, (car1.y + car2.y) / 2, "#ffffff");
    }
}

function endRace() {
    currentState = STATE.FINISHED;
    showScreen(gameOverScreen);
    
    const winnerAnnounce = document.getElementById("winner-announcement");
    const resultsTable = document.getElementById("results-table");
    resultsTable.innerHTML = "";
    
    // Sort players/cars by finished time
    const sortedCars = [...cars].sort((a, b) => a.finishedTime - b.finishedTime);
    
    let isWin = false;
    if (gameMode === 'single') {
        const playerWon = (sortedCars[0] === cars[0]);
        isWin = playerWon;
        winnerAnnounce.innerText = playerWon ? "YOU WON THE RACE!" : "AI OPPONENT WON!";
        winnerAnnounce.style.textShadow = playerWon ? "0 0 15px var(--neon-blue)" : "0 0 15px var(--neon-pink)";
    } else {
        const p1Won = (sortedCars[0] === cars[0]);
        isWin = true; // In 1v1, someone always wins
        winnerAnnounce.innerText = p1Won ? "PLAYER 1 WINS!" : "PLAYER 2 WINS!";
        winnerAnnounce.style.textShadow = p1Won ? "0 0 15px var(--neon-blue)" : "0 0 15px var(--neon-pink)";
    }

    if (isWin) {
        showVictoryMessage();
    }

    sortedCars.forEach((car, index) => {
        const row = document.createElement("div");
        row.className = "result-row";
        
        let label = "PLAYER";
        if (gameMode === 'single') {
            label = car.isAI ? "AI OPPONENT" : "YOU";
        } else {
            label = (car === cars[0]) ? "PLAYER 1 (CYAN)" : "PLAYER 2 (MAGENTA)";
        }
        
        const elapsed = car.finishedTime - startTime;
        row.innerHTML = `
            <span>#${index + 1} ${label}</span>
            <span>${formatTime(elapsed)}</span>
        `;
        resultsTable.appendChild(row);
    });
}

// Start game loop
requestAnimationFrame(gameLoop);
