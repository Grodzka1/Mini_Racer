// game.js
// Orchestrates the main game loop, state management, particle systems, HUD rendering, and keyboard inputs.

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Game States
const STATE = {
    GRAPHICS_SELECT: "GRAPHICS_SELECT",
    TWOD_SELECT: "TWOD_SELECT",
    COMING_SOON_3D: "COMING_SOON_3D",
    MENU: "MENU",
    AI_SELECT: "AI_SELECT",
    CAR_SELECT: "CAR_SELECT",
    TRACK_SELECT: "TRACK_SELECT",
    NAME_INPUT: "NAME_INPUT",
    LEADERBOARD: "LEADERBOARD",
    COUNTDOWN: "COUNTDOWN",
    PLAYING: "PLAYING",
    FINISHED: "FINISHED"
};

let currentState = STATE.GRAPHICS_SELECT;
let graphicsMode = "2d"; // "2d" or "3d"
let twoDMode = "race"; // "race" or "drift" (applies to 2d mode)
let p1Name = "Player 1";
let p2Name = "Player 2";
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

    // Prevent default scrolling for arrow keys & space
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
    }
});



window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
});

// UI elements
const graphicsSelectScreen = document.getElementById("graphics-select");
const twodSelectScreen = document.getElementById("twod-select");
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

// Player Name Input Elements
const nameInputScreen = document.getElementById("name-input-screen");
const nameConfirmBtn = document.getElementById("btn-name-confirm");
const nameBackBtn = document.getElementById("btn-name-back");
const p1NameInput = document.getElementById("player1-name");
const p2NameInput = document.getElementById("player2-name");
const p2NameGroup = document.getElementById("p2-name-group");
const nameErrorMsg = document.getElementById("name-error-msg");

// Leaderboard Elements
const leaderboardScreen = document.getElementById("leaderboard-screen");
const leaderboardContent = document.getElementById("leaderboard-content");
const leaderboardBackBtn = document.getElementById("btn-leaderboard-back");
const clearLeaderboardBtn = document.getElementById("btn-clear-leaderboard");
const tabRaceBtn = document.getElementById("btn-tab-race");
const tabDriftBtn = document.getElementById("btn-tab-drift");
const mainLeaderboardBtn = document.getElementById("btn-leaderboard");
const gameoverLeaderboardBtn = document.getElementById("btn-gameover-leaderboard");
let currentLeaderboardTab = "race";
let currentLeaderboardGraphics = "2d";


// Graphics Selection Listeners
const btnGraphics2d = document.getElementById("btn-graphics-2d");
const btnGraphics3d = document.getElementById("btn-graphics-3d");
const btn3dBack = document.getElementById("btn-3d-back");

// 2D Mode Type Selection Elements & Listeners
const btnTwodRace = document.getElementById("btn-twod-race");
const btnTwodDrift = document.getElementById("btn-twod-drift");
const btnTwodBack = document.getElementById("btn-twod-back");

btnGraphics2d.addEventListener("click", () => {
    graphicsMode = "2d";
    document.querySelector("#twod-select h1.game-title").innerText = "2D MODE";
    showScreen(twodSelectScreen);
    currentState = STATE.TWOD_SELECT;
});

btnGraphics3d.addEventListener("click", () => {
    graphicsMode = "3d";
    document.querySelector("#twod-select h1.game-title").innerText = "3D MODE";
    showScreen(twodSelectScreen);
    currentState = STATE.TWOD_SELECT;
});

btnTwodRace.addEventListener("click", () => {
    twoDMode = "race";
    showScreen(menuScreen);
    currentState = STATE.MENU;
});

btnTwodDrift.addEventListener("click", () => {
    twoDMode = "drift";
    gameMode = 'single'; // Solo drift practice
    updateCarSelectUI();
    showScreen(carSelectScreen);
    currentState = STATE.CAR_SELECT;
    selectionPhase = 1;
    document.getElementById("car-select-title").innerText = "SELECT YOUR CAR";
    startBtn.innerText = "CONTINUE TO TRACK SELECT";
    carCards.forEach(c => c.classList.remove("selected"));
    document.querySelector('.car-card[data-type="balanced"]').classList.add("selected");
    p1CarType = 'balanced';
});

btnTwodBack.addEventListener("click", () => {
    showScreen(graphicsSelectScreen);
    currentState = STATE.GRAPHICS_SELECT;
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
        const isDrift = (twoDMode === 'drift');
        if (isDrift) {
            updateCarSelectUI();
            showScreen(carSelectScreen);
            currentState = STATE.CAR_SELECT;
            selectionPhase = 1;
            document.getElementById("car-select-title").innerText = "SELECT YOUR CAR";
            startBtn.innerText = "CONTINUE TO TRACK SELECT";
            carCards.forEach(c => c.classList.remove("selected"));
            document.querySelector('.car-card[data-type="balanced"]').classList.add("selected");
            p1CarType = 'balanced';
        } else {
            showScreen(aiSelectScreen);
            currentState = STATE.AI_SELECT;
        }
    } else {
        updateCarSelectUI();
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
    updateCarSelectUI();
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
    const isDrift = (twoDMode === 'drift');
    if (isDrift) {
        showScreen(twodSelectScreen);
        currentState = STATE.TWOD_SELECT;
    } else if (gameMode === 'single') {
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
        updateTrackSelectUI();
        showScreen(trackSelectScreen);
        currentState = STATE.TRACK_SELECT;
    }
});

function updateTrackSelectUI() {
    const isDrift = (twoDMode === 'drift');
    let hasSelectedVisible = false;
    
    trackCards.forEach(card => {
        const trackType = card.dataset.track;
        if (trackType === 'drift_arena') {
            if (isDrift) {
                card.classList.remove("hidden");
            } else {
                card.classList.add("hidden");
                if (selectedTrackType === 'drift_arena') {
                    card.classList.remove("selected");
                }
            }
        } else {
            // Hide standard race tracks in drift mode, show them in other modes
            if (isDrift) {
                card.classList.add("hidden");
                if (selectedTrackType === trackType) {
                    card.classList.remove("selected");
                }
            } else {
                card.classList.remove("hidden");
            }
        }
        
        if (card.classList.contains("selected") && !card.classList.contains("hidden")) {
            hasSelectedVisible = true;
        }
    });
    
    if (!hasSelectedVisible) {
        trackCards.forEach(c => c.classList.remove("selected"));
        if (isDrift) {
            const driftCard = document.querySelector('.track-card[data-track="drift_arena"]');
            if (driftCard) {
                driftCard.classList.add("selected");
                selectedTrackType = 'drift_arena';
            }
        } else {
            const ovalCard = document.querySelector('.track-card[data-track="oval"]');
            if (ovalCard) {
                ovalCard.classList.add("selected");
                selectedTrackType = 'oval';
            }
        }
    }
}

trackCards.forEach(card => {
    card.addEventListener("click", () => {
        trackCards.forEach(c => c.classList.remove("selected"));
        card.classList.add("selected");
        selectedTrackType = card.dataset.track;
    });
});

startRaceBtn.addEventListener("click", showNameInputScreen);
backToCarBtn.addEventListener("click", () => {
    updateCarSelectUI();
    showScreen(carSelectScreen);
    currentState = STATE.CAR_SELECT;
    selectionPhase = 1;
    document.getElementById("car-select-title").innerText = gameMode === 'single' ? "SELECT YOUR CAR" : "PLAYER 1: SELECT YOUR CAR";
    startBtn.innerText = gameMode === 'single' ? "CONTINUE TO TRACK SELECT" : "NEXT PLAYER";
});
document.getElementById("btn-restart").addEventListener("click", showNameInputScreen);
document.getElementById("btn-menu").addEventListener("click", () => {
    if (twoDMode === 'drift') {
        showScreen(twodSelectScreen);
        currentState = STATE.TWOD_SELECT;
    } else {
        showScreen(menuScreen);
        currentState = STATE.MENU;
        nextBtn.disabled = true;
        nextBtn.innerText = "SELECT MODE TO CONTINUE";
        singleModeBtn.classList.remove("selected");
        splitModeBtn.classList.remove("selected");
        p2Instr.classList.add("hidden");
        gameMode = null;
    }
});

function showScreen(screen) {
    graphicsSelectScreen.classList.add("hidden");
    twodSelectScreen.classList.add("hidden");
    comingSoon3dScreen.classList.add("hidden");
    menuScreen.classList.add("hidden");
    aiSelectScreen.classList.add("hidden");
    carSelectScreen.classList.add("hidden");
    trackSelectScreen.classList.add("hidden");
    nameInputScreen.classList.add("hidden");
    leaderboardScreen.classList.add("hidden");
    gameContainer.classList.add("hidden");
    gameOverScreen.classList.add("hidden");
    screen.classList.remove("hidden");
}

function updateCarSelectUI() {
    const isDrift = (twoDMode === 'drift');
    const cards = document.querySelectorAll(".car-card");
    cards.forEach(card => {
        const type = card.dataset.type;
        const previewEl = card.querySelector(".car-preview");
        const titleEl = card.querySelector("h3");
        const statsEl = card.querySelector(".car-stats");
        
        if (isDrift) {
            if (type === 'fast') {
                titleEl.innerText = "PRO DRIFT";
                statsEl.innerHTML = `
                    <li>Speed: Fastest</li>
                    <li>Angle: Max</li>
                    <li>Score Mult: 2.8x</li>
                `;
            } else if (type === 'balanced') {
                titleEl.innerText = "STREET DRIFT";
                statsEl.innerHTML = `
                    <li>Speed: High</li>
                    <li>Angle: Medium</li>
                    <li>Score Mult: 1.8x</li>
                `;
            } else if (type === 'heavy') {
                titleEl.innerText = "BEGINNER DRIFT";
                statsEl.innerHTML = `
                    <li>Speed: Medium</li>
                    <li>Control: Easiest</li>
                    <li>Score Mult: 1.0x</li>
                `;
            }
        } else {
            // Restore normal race car names and stats
            if (type === 'fast') {
                titleEl.innerText = "FAST CAR";
                statsEl.innerHTML = `
                    <li>Max Speed: High</li>
                    <li>Accel: Slower</li>
                    <li>Handling: Hard</li>
                `;
            } else if (type === 'balanced') {
                titleEl.innerText = "BALANCED";
                statsEl.innerHTML = `
                    <li>Max Speed: Medium</li>
                    <li>Accel: Medium</li>
                    <li>Handling: Normal</li>
                `;
            } else if (type === 'heavy') {
                titleEl.innerText = "HEAVY CAR";
                statsEl.innerHTML = `
                    <li>Max Speed: Low</li>
                    <li>Accel: Strong</li>
                    <li>Handling: Stable</li>
                `;
            }
        }
    });
}

// Vulgarity checker list (Multilingual: English, Polish, German, Italian, Spanish, French)
const VULGAR_WORDS = [
    // English
    "fuck", "shit", "ass", "bitch", "cunt", "dick", "bastard", "nigger", "faggot", "whore", "pussy", "asshole",
    // Polish
    "kurwa", "chuj", "jebac", "pierdol", "pizda", "suka", "kutas",
    // German
    "scheiss", "arsch", "schlampe", "wixer", "fotze", "hurensohn",
    // Italian
    "cazzo", "stronzo", "puttana", "vaffan", "coglione", "merda",
    // Spanish
    "mierda", "cabron", "puta", "joder", "pendejo", "gilipol", "maricon",
    // French
    "connard", "salope", "putain", "encule", "chier", "conne"
];

function isVulgar(name) {
    // 1. Convert to lowercase
    let normal = name.toLowerCase();
    
    // 2. Map lookalike characters to prevent bypass (e.g. 1 -> i, 0 -> o, etc.)
    const charMap = {
        '0': 'o', '1': 'i', 'l': 'i', '!': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', 'v': 'u'
    };
    let substituted = normal.split('').map(c => charMap[c] || c).join('');
    
    // 3. Remove spaces, underscores, and special characters to catch hidden words
    let clean = substituted.replace(/[^a-z0-9]/g, '');
    
    // 4. Collapse repeated consecutive characters (e.g. shiiit -> shit)
    let collapsed = clean.replace(/(.)\1+/g, '$1');
    
    // 5. Check if any vulgar word is a substring of clean or collapsed
    for (const word of VULGAR_WORDS) {
        if (clean.includes(word) || collapsed.includes(word)) {
            return true;
        }
    }
    return false;
}

function validatePlayerNameFormat(name) {
    const trimmed = name.trim();
    if (trimmed.length < 3 || trimmed.length > 16) return false;
    
    // Allowed characters: letters, numbers, spaces, underscore
    const regex = /^[A-Za-z0-9_ ]+$/;
    if (!regex.test(trimmed)) return false;
    
    // Must contain at least one alphabetical letter (blocks names containing only numbers or only symbols/spaces)
    const hasLetter = /[A-Za-z]/.test(trimmed);
    return hasLetter;
}

function checkInputsValidity() {
    const p1Val = p1NameInput.value.trim();
    let isValid = validatePlayerNameFormat(p1Val) && !isVulgar(p1Val);
    
    if (gameMode === '1v1') {
        const p2Val = p2NameInput.value.trim();
        isValid = isValid && validatePlayerNameFormat(p2Val) && !isVulgar(p2Val);
    }
    
    nameConfirmBtn.disabled = !isValid;
    if (isValid) {
        nameErrorMsg.innerText = "";
    } else {
        const p2Val = gameMode === '1v1' ? p2NameInput.value.trim() : "";
        // Only display error messages if the user has entered some characters
        if (p1Val.length > 0 || p2Val.length > 0) {
            if (isVulgar(p1Val) || isVulgar(p2Val)) {
                nameErrorMsg.innerText = "This player name is not allowed. Please choose another name.";
            } else {
                nameErrorMsg.innerText = "Please enter a valid player name.";
            }
        } else {
            nameErrorMsg.innerText = "";
        }
    }
}

function showNameInputScreen() {
    nameErrorMsg.innerText = "";
    
    // Always start empty
    p1NameInput.value = "";
    p2NameInput.value = "";
    
    if (gameMode === '1v1') {
        p2NameGroup.classList.remove("hidden");
    } else {
        p2NameGroup.classList.add("hidden");
    }
    
    showScreen(nameInputScreen);
    currentState = STATE.NAME_INPUT;
    checkInputsValidity();
}

// Keydown listeners on input fields to prevent Enter key bypass and run validation
p1NameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        if (!nameConfirmBtn.disabled) {
            nameConfirmBtn.click();
        }
    }
});

p2NameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        if (!nameConfirmBtn.disabled) {
            nameConfirmBtn.click();
        }
    }
});

p1NameInput.addEventListener("input", checkInputsValidity);
p2NameInput.addEventListener("input", checkInputsValidity);

nameConfirmBtn.addEventListener("click", () => {
    const p1Val = p1NameInput.value.trim();
    if (!validatePlayerNameFormat(p1Val)) {
        nameErrorMsg.innerText = "Please enter a valid player name.";
        return;
    }
    if (isVulgar(p1Val)) {
        nameErrorMsg.innerText = "This player name is not allowed. Please choose another name.";
        return;
    }
    
    let p2Val = "Player 2";
    if (gameMode === '1v1') {
        p2Val = p2NameInput.value.trim();
        if (!validatePlayerNameFormat(p2Val)) {
            nameErrorMsg.innerText = "Please enter a valid player name.";
            return;
        }
        if (isVulgar(p2Val)) {
            nameErrorMsg.innerText = "This player name is not allowed. Please choose another name.";
            return;
        }
    }
    
    // Save names in memory for this session run only
    p1Name = p1Val;
    p2Name = p2Val;
    
    initRace();
});

nameBackBtn.addEventListener("click", () => {
    showScreen(trackSelectScreen);
    currentState = STATE.TRACK_SELECT;
});

// Leaderboard Logic
function loadLeaderboard(graphics, mode) {
    const key = `miniracer_leaderboard_${graphics}_${mode}`;
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
}

function saveLeaderboardRecord(name, mode, trackType, carType, scoreOrTime) {
    // Re-run validation to be 100% sure no invalid or vulgar name is saved to localStorage
    if (!validatePlayerNameFormat(name) || isVulgar(name)) {
        console.warn("Attempted to save invalid/vulgar name to leaderboard blocked:", name);
        return -1;
    }

    const records = loadLeaderboard(graphicsMode, mode);
    const dateStr = new Date().toLocaleDateString();
    
    // Check for duplicate name case-insensitively
    const existingIndex = records.findIndex(r => r.name.toLowerCase() === name.toLowerCase());
    
    if (existingIndex !== -1) {
        const existingRecord = records[existingIndex];
        let isBetter = false;
        if (mode === 'race') {
            isBetter = scoreOrTime < existingRecord.value;
        } else {
            isBetter = scoreOrTime > existingRecord.value;
        }
        
        if (isBetter) {
            // Replace with better score/time
            existingRecord.value = scoreOrTime;
            existingRecord.track = trackType;
            existingRecord.car = carType;
            existingRecord.date = dateStr;
            existingRecord.name = name; // Update casing if different
        } else {
            // Current run is not better, so we do not update and do not save duplicate
            if (mode === 'race') {
                records.sort((a, b) => a.value - b.value);
            } else {
                records.sort((a, b) => b.value - a.value);
            }
            const top3 = records.slice(0, 3);
            localStorage.setItem(`miniracer_leaderboard_${graphicsMode}_${mode}`, JSON.stringify(top3));
            return -1;
        }
    } else {
        // No duplicate, add the new record
        records.push({
            name,
            graphicsMode: graphicsMode,
            mode: mode,
            track: trackType,
            car: carType,
            value: scoreOrTime,
            date: dateStr
        });
    }
    
    // Sort: Race mode: lower is better; Drift mode: higher is better
    if (mode === 'race') {
        records.sort((a, b) => a.value - b.value);
    } else {
        records.sort((a, b) => b.value - a.value);
    }
    
    // Keep only top 3
    const top3 = records.slice(0, 3);
    localStorage.setItem(`miniracer_leaderboard_${graphicsMode}_${mode}`, JSON.stringify(top3));
    
    // Return index if it made top 3, otherwise -1
    return top3.findIndex(r => r.name.toLowerCase() === name.toLowerCase() && r.value === scoreOrTime && r.date === dateStr);
}

function sanitizeExistingLeaderboards() {
    ['2d', '3d'].forEach(graphics => {
        ['race', 'drift'].forEach(mode => {
            const key = `miniracer_leaderboard_${graphics}_${mode}`;
            const data = localStorage.getItem(key);
            if (data) {
                try {
                    const records = JSON.parse(data);
                    const cleanRecords = records.filter(r => {
                        const name = r.name || "";
                        // Keep only if name matches format AND is not vulgar
                        return validatePlayerNameFormat(name) && !isVulgar(name);
                    });
                    // Restrict existing storage to top 3
                    const top3 = cleanRecords.slice(0, 3);
                    localStorage.setItem(key, JSON.stringify(top3));
                } catch (e) {
                    console.error("Error parsing leaderboard data during sanitization", e);
                }
            }
        });
    });
}
// Run sanitization immediately when script is loaded
sanitizeExistingLeaderboards();

function renderLeaderboard() {
    const records = loadLeaderboard(currentLeaderboardGraphics, currentLeaderboardTab);
    const top3 = records.slice(0, 3);
    leaderboardContent.innerHTML = "";
    
    // Render headers
    const headerRow = document.createElement("div");
    headerRow.className = "leaderboard-row header";
    
    if (currentLeaderboardTab === "race") {
        headerRow.innerHTML = `
            <span style="flex: 2; text-align: left;">POS / NAME</span>
            <span style="flex: 3; font-size: 0.8rem; text-align: left;">TRACK / CAR / DATE</span>
            <span style="flex: 1.5; text-align: right;">TIME</span>
        `;
    } else {
        headerRow.innerHTML = `
            <span style="flex: 2; text-align: left;">POS / NAME</span>
            <span style="flex: 3; font-size: 0.8rem; text-align: left;">TRACK / CAR / DATE</span>
            <span style="flex: 1.5; text-align: right;">SCORE</span>
        `;
    }
    leaderboardContent.appendChild(headerRow);
    
    if (top3.length === 0) {
        const emptyRow = document.createElement("div");
        emptyRow.className = "leaderboard-row";
        emptyRow.innerHTML = `<span style="width: 100%; text-align: center; color: #888;">NO RECORDS YET</span>`;
        leaderboardContent.appendChild(emptyRow);
        return;
    }
    
    top3.forEach((record, index) => {
        const row = document.createElement("div");
        row.className = "leaderboard-row";
        
        const displayName = record.name.toUpperCase();
        const displayCar = record.car.toUpperCase();
        const displayTrack = record.track.replace('_', ' ').toUpperCase();
        const displayDate = record.date || new Date().toLocaleDateString();
        
        if (currentLeaderboardTab === "race") {
            row.innerHTML = `
                <span style="flex: 2; text-align: left;">#${index + 1} ${displayName}</span>
                <span style="flex: 3; font-size: 0.8rem; color: #8a95a5; text-align: left;">${displayTrack} (${displayCar}) - ${displayDate}</span>
                <span style="flex: 1.5; color: var(--neon-blue); text-align: right;">${formatTime(record.value)}</span>
            `;
        } else {
            row.innerHTML = `
                <span style="flex: 2; text-align: left;">#${index + 1} ${displayName}</span>
                <span style="flex: 3; font-size: 0.8rem; color: #8a95a5; text-align: left;">${displayTrack} (${displayCar}) - ${displayDate}</span>
                <span style="flex: 1.5; color: var(--neon-pink); text-align: right;">${record.value} PTS</span>
            `;
        }
        leaderboardContent.appendChild(row);
    });
}

function showLeaderboardScreen(tab = "race", graphics = "2d") {
    currentLeaderboardTab = tab;
    currentLeaderboardGraphics = graphics;
    
    // Update active tab buttons UI
    const tab2dBtn = document.getElementById("btn-tab-2d");
    const tab3dBtn = document.getElementById("btn-tab-3d");
    
    if (currentLeaderboardGraphics === "2d") {
        tab2dBtn.classList.add("selected");
        tab3dBtn.classList.remove("selected");
    } else {
        tab3dBtn.classList.add("selected");
        tab2dBtn.classList.remove("selected");
    }
    
    if (tab === "race") {
        tabRaceBtn.classList.add("selected");
        tabDriftBtn.classList.remove("selected");
    } else {
        tabDriftBtn.classList.add("selected");
        tabRaceBtn.classList.remove("selected");
    }
    
    renderLeaderboard();
    showScreen(leaderboardScreen);
    currentState = STATE.LEADERBOARD;
}

// Button bindings for Leaderboard Screen
mainLeaderboardBtn.addEventListener("click", () => {
    showLeaderboardScreen("race", graphicsMode);
});

gameoverLeaderboardBtn.addEventListener("click", () => {
    showLeaderboardScreen(twoDMode === 'drift' ? 'drift' : 'race', graphicsMode);
});

leaderboardBackBtn.addEventListener("click", () => {
    if (currentState === STATE.LEADERBOARD) {
        // Go back to where we came from (Main Menu or Game Over)
        if (gameOverScreen.classList.contains("hidden")) {
            showScreen(menuScreen);
            currentState = STATE.MENU;
        } else {
            showScreen(gameOverScreen);
            currentState = STATE.FINISHED;
        }
    }
});

function clearLeaderboard() {
    localStorage.removeItem("miniracer_leaderboard_2d_race");
    localStorage.removeItem("miniracer_leaderboard_2d_drift");
    localStorage.removeItem("miniracer_leaderboard_3d_race");
    localStorage.removeItem("miniracer_leaderboard_3d_drift");
    if (currentState === STATE.LEADERBOARD) {
        renderLeaderboard();
    }
}
window.clearLeaderboard = clearLeaderboard;

clearLeaderboardBtn.addEventListener("click", () => {
    if (confirm("Are you sure you want to clear the leaderboards?")) {
        clearLeaderboard();
    }
});

document.getElementById("btn-tab-2d").addEventListener("click", () => {
    showLeaderboardScreen(currentLeaderboardTab, "2d");
});

document.getElementById("btn-tab-3d").addEventListener("click", () => {
    showLeaderboardScreen(currentLeaderboardTab, "3d");
});

tabRaceBtn.addEventListener("click", () => {
    showLeaderboardScreen("race", currentLeaderboardGraphics);
});

tabDriftBtn.addEventListener("click", () => {
    showLeaderboardScreen("drift", currentLeaderboardGraphics);
});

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
    
    // Map p1CarType and p2CarType to drift car types if in Drift mode
    let p1Type = p1CarType;
    let p2Type = p2CarType;
    if (twoDMode === 'drift') {
        p1Type = p1CarType === 'fast' ? 'pro' : (p1CarType === 'balanced' ? 'street' : 'beginner');
        p2Type = p2CarType === 'fast' ? 'pro' : (p2CarType === 'balanced' ? 'street' : 'beginner');
    }
    
    const p1Stats = (twoDMode === 'drift') ? DRIFT_CAR_TYPES[p1Type] : CAR_TYPES[p1Type];
    const p2Stats = (twoDMode === 'drift') ? DRIFT_CAR_TYPES[p2Type] : CAR_TYPES[p2Type];

    if (gameMode === 'single') {
        // Human player
        const player = new Car(180, 460, -Math.PI / 2, p1Stats.color, p1Controls, false, p1Type);
        cars.push(player);
        
        // Spawn AI Opponent only if NOT in Drift Mode
        const isDrift = (twoDMode === 'drift');
        if (!isDrift) {
            const aiCar = new Car(260, 460, -Math.PI / 2, "#ff007f", null, true, 'balanced', selectedAIDifficulty);
            cars.push(aiCar);
        }
        
        document.getElementById("hud").classList.remove("hidden");
        document.getElementById("hud-1v1").classList.add("hidden");
    } else {
        // Player 1
        const p1 = new Car(180, 460, -Math.PI / 2, p1Stats.color, p1Controls, false, p1Type);
        // Player 2 - Uses its own selected type and color
        const p2 = new Car(260, 460, -Math.PI / 2, p2Stats.color === p1Stats.color ? "#ff007f" : p2Stats.color, p2Controls, false, p2Type);
        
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
    const isDrift = (typeof twoDMode !== 'undefined' && twoDMode === 'drift');
    const slip = Math.abs(car.angle - car.moveAngle);
    
    // Spawn smoke with higher probability in drift mode
    const spawnChance = isDrift ? 0.75 : 0.4;
    
    if (Math.random() < spawnChance) {
        // Calculate rear left and rear right wheel positions
        const rlX = car.x - Math.cos(car.angle) * (car.height / 2) + Math.sin(car.angle) * (car.width / 3);
        const rlY = car.y - Math.sin(car.angle) * (car.height / 2) - Math.cos(car.angle) * (car.width / 3);
        
        const rrX = car.x - Math.cos(car.angle) * (car.height / 2) - Math.sin(car.angle) * (car.width / 3);
        const rrY = car.y - Math.sin(car.angle) * (car.height / 2) + Math.cos(car.angle) * (car.width / 3);
        
        // Exaggerate particles count if sliding heavily in drift mode
        const count = (isDrift && slip > 0.12) ? 2 : 1;
        for (let i = 0; i < count; i++) {
            const vx1 = (Math.random() - 0.5) * 1.5;
            const vy1 = (Math.random() - 0.5) * 1.5;
            const vx2 = (Math.random() - 0.5) * 1.5;
            const vy2 = (Math.random() - 0.5) * 1.5;
            
            // Smoke behind rear left wheel
            particles.push(new Particle(rlX, rlY, vx1, vy1, Math.random() * 8 + 6, '#aaaaaa', 35, 'smoke'));
            // Smoke behind rear right wheel
            particles.push(new Particle(rrX, rrY, vx2, vy2, Math.random() * 8 + 6, '#aaaaaa', 35, 'smoke'));
        }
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

    const isDrift = (twoDMode === 'drift');

    if (gameMode === 'single') {
        const player = cars[0];
        if (isDrift) {
            document.getElementById("hud-lap-label").innerText = "DRIFT";
            document.getElementById("hud-lap").innerText = player.driftScore;
            
            let remaining = 35000 - elapsed;
            if (remaining < 0) remaining = 0;
            document.getElementById("hud-time").innerText = formatTime(remaining);
        } else {
            document.getElementById("hud-lap-label").innerText = "LAPS";
            document.getElementById("hud-lap").innerText = player.finished ? "FINISHED" : `${player.lap}/3`;
            document.getElementById("hud-time").innerText = formatTime(elapsed);
        }
    } else {
        const p1 = cars[0];
        const p2 = cars[1];
        
        if (isDrift) {
            document.getElementById("p1-lap-label").innerText = "P1 DRIFT";
            document.getElementById("p1-lap").innerText = p1.driftScore;
            document.getElementById("p2-lap-label").innerText = "P2 DRIFT";
            document.getElementById("p2-lap").innerText = p2.driftScore;
            
            let remaining = 35000 - elapsed;
            if (remaining < 0) remaining = 0;
            document.getElementById("hud-1v1-time").innerText = formatTime(remaining);
        } else {
            document.getElementById("p1-lap-label").innerText = "P1 LAPS";
            document.getElementById("p1-lap").innerText = p1.finished ? "FINISHED" : `${p1.lap}/3`;
            document.getElementById("p2-lap-label").innerText = "P2 LAPS";
            document.getElementById("p2-lap").innerText = p2.finished ? "FINISHED" : `${p2.lap}/3`;
            document.getElementById("hud-1v1-time").innerText = formatTime(elapsed);
        }
    }
}

function formatTime(ms) {
    if (ms <= 0) return "00:00.00";
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const centiseconds = Math.floor((ms % 1000) / 10);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${centiseconds.toString().padStart(2, '0')}`;
}

// Profiling and Time-based movement variables
let perfLastTime = performance.now();
let perfFrameCount = 0;
let perfFps = 0;
let perfAccumulatedFpsTime = 0;
let perfLastUpdateMs = 0;
let perfLastRenderMs = 0;

let lastFrameTime = performance.now();

// Frame Update Loop
function gameLoop() {
    const nowTime = performance.now();
    let dt = (nowTime - lastFrameTime) / 16.666; // 1.0 at 60 FPS
    lastFrameTime = nowTime;
    
    // Clamp deltaTime to avoid huge jumps on window stutters
    if (dt > 3.0) dt = 3.0;
    if (dt < 0.1) dt = 0.1;

    const updateStart = performance.now();
    
    // Human player for rubber-banding (assuming first car is human in single mode)
    const humanPlayer = (gameMode === 'single') ? cars[0] : null;

    // Update cars
    cars.forEach(car => {
        if (currentState === STATE.PLAYING || (currentState === STATE.FINISHED && car.finished)) {
            car.update(keys, track, humanPlayer, dt);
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

    // Update particles (don't draw yet) - Capped to 150 to optimize 3D rendering
    if (particles.length > 150) particles.splice(0, particles.length - 150);
    particles = particles.filter(p => {
        p.update();
        return p.life > 0;
    });

    const updateEnd = performance.now();
    perfLastUpdateMs = updateEnd - updateStart;

    const renderStart = performance.now();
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
    const renderEnd = performance.now();
    perfLastRenderMs = renderEnd - renderStart;

    // State progression check
    if (currentState === STATE.PLAYING) {
        updateHUD();
        
        // Check if race ended
        if (twoDMode === 'drift') {
            // Drift mode ends after 35 seconds of play
            const elapsed = Date.now() - startTime;
            if (elapsed >= 35000) {
                cars.forEach(car => {
                    car.finished = true;
                    car.finishedTime = Date.now();
                });
                endRace();
            }
        } else {
            const shouldEnd = cars.every(c => c.finished);
            if (shouldEnd) {
                endRace();
            }
        }
    }

    // Calculate FPS and print debug info to console
    perfFrameCount++;
    const now = performance.now();
    const fpsDt = now - perfLastTime;
    perfLastTime = now;
    perfAccumulatedFpsTime += fpsDt;
    if (perfAccumulatedFpsTime >= 1000) {
        perfFps = Math.round((perfFrameCount * 1000) / perfAccumulatedFpsTime);
        perfFrameCount = 0;
        perfAccumulatedFpsTime = 0;
        
        const activeParticles = particles.length;
        const activeAICars = cars.filter(c => c.isAI).length;
        const wallSegmentCount = track.outerWall.length + track.innerWall.length;
        
        console.log(`[PROFILE] FPS: ${perfFps} | Active Particles: ${activeParticles} | Active AI Cars: ${activeAICars} | Wall Segment Count: ${wallSegmentCount} | Update Time: ${perfLastUpdateMs.toFixed(2)} ms | Render Time: ${perfLastRenderMs.toFixed(2)} ms`);
    }

    requestAnimationFrame(gameLoop);
}

function checkCarCollision(car1, car2) {
    const dist = Math.hypot(car1.x - car2.x, car1.y - car2.y);
    const minDist = car1.radius + car2.radius;
    if (dist < minDist) {
        // Prevent division by zero if cars are exactly at the same spot
        if (dist < 0.01) {
            car1.x += 1;
            car2.x -= 1;
            return;
        }

        // Elastic / simple bounce collision resolution
        const nx = (car1.x - car2.x) / dist;
        const ny = (car1.y - car2.y) / dist;
        
        // Overlap correction (capped to max 8 pixels per frame to prevent teleportation/jumping)
        const overlap = minDist - dist;
        const correction = Math.min(8, overlap * 0.5);
        car1.x += nx * correction;
        car1.y += ny * correction;
        car2.x -= nx * correction;
        car2.y -= ny * correction;
        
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
    const alertEl = document.getElementById("leaderboard-alert");
    resultsTable.innerHTML = "";
    alertEl.innerText = "";
    
    const isDrift = (twoDMode === 'drift');
    const finishTitle = document.querySelector("#game-over .finish-title");
    if (finishTitle) {
        finishTitle.innerText = isDrift ? "DRIFT RUN FINISHED" : "RACE FINISHED";
    }
    
    // Sort players/cars by finished time (race) or driftScore (drift)
    let sortedCars;
    if (isDrift) {
        sortedCars = [...cars].sort((a, b) => b.driftScore - a.driftScore);
    } else {
        sortedCars = [...cars].sort((a, b) => a.finishedTime - b.finishedTime);
    }
    
    let isWin = false;
    if (gameMode === 'single') {
        const playerWon = (sortedCars[0] === cars[0]);
        isWin = playerWon;
        if (isDrift) {
            winnerAnnounce.innerText = `${p1Name.toUpperCase()} SCORE: ${cars[0].driftScore}`;
        } else {
            winnerAnnounce.innerText = playerWon ? `${p1Name.toUpperCase()} WON THE RACE!` : "AI OPPONENT WON!";
        }
        winnerAnnounce.style.textShadow = playerWon ? "0 0 15px var(--neon-blue)" : "0 0 15px var(--neon-pink)";
    } else {
        const p1Won = (sortedCars[0] === cars[0]);
        isWin = true; // In 1v1, someone always wins
        if (isDrift) {
            winnerAnnounce.innerText = p1Won ? `${p1Name.toUpperCase()} WINS! SCORE: ${cars[0].driftScore}` : `${p2Name.toUpperCase()} WINS! SCORE: ${cars[1].driftScore}`;
        } else {
            winnerAnnounce.innerText = p1Won ? `${p1Name.toUpperCase()} WINS!` : `${p2Name.toUpperCase()} WINS!`;
        }
        winnerAnnounce.style.textShadow = p1Won ? "0 0 15px var(--neon-blue)" : "0 0 15px var(--neon-pink)";
    }

    // Save leaderboard records automatically
    if (gameMode === 'single') {
        const playerCar = cars[0];
        const val = isDrift ? playerCar.driftScore : (playerCar.finishedTime - startTime);
        const rank = saveLeaderboardRecord(p1Name, isDrift ? 'drift' : 'race', selectedTrackType, p1CarType, val);
        if (rank !== -1) {
            alertEl.innerText = `NEW LEADERBOARD RECORD! RANK #${rank + 1}`;
        }
    } else {
        const p1Car = cars[0];
        const p2Car = cars[1];
        const val1 = isDrift ? p1Car.driftScore : (p1Car.finishedTime - startTime);
        const val2 = isDrift ? p2Car.driftScore : (p2Car.finishedTime - startTime);
        const rank1 = saveLeaderboardRecord(p1Name, isDrift ? 'drift' : 'race', selectedTrackType, p1CarType, val1);
        const rank2 = saveLeaderboardRecord(p2Name, isDrift ? 'drift' : 'race', selectedTrackType, p2CarType, val2);
        
        let alertMsg = "";
        if (rank1 !== -1) alertMsg += `${p1Name.toUpperCase()}: #${rank1 + 1}! `;
        if (rank2 !== -1) alertMsg += `${p2Name.toUpperCase()}: #${rank2 + 1}!`;
        if (alertMsg) alertEl.innerText = "NEW RECORDS! " + alertMsg;
    }

    sortedCars.forEach((car, index) => {
        const row = document.createElement("div");
        row.className = "result-row";
        
        let label = "PLAYER";
        if (gameMode === 'single') {
            label = car.isAI ? "AI OPPONENT" : p1Name.toUpperCase();
        } else {
            label = (car === cars[0]) ? `${p1Name.toUpperCase()} (CYAN)` : `${p2Name.toUpperCase()} (MAGENTA)`;
        }
        
        if (twoDMode === 'drift') {
            row.innerHTML = `
                <span>#${index + 1} ${label}</span>
                <span>${car.driftScore} PTS</span>
            `;
        } else {
            const elapsed = car.finishedTime - startTime;
            row.innerHTML = `
                <span>#${index + 1} ${label}</span>
                <span>${formatTime(elapsed)}</span>
            `;
        }
        resultsTable.appendChild(row);
    });
}

// Start game loop
requestAnimationFrame(gameLoop);
