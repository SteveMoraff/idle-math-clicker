import textFit from './textFit.js';
import { initGraphics } from './graphics.js';
import { MathProblem } from './math.js';
import { multiplicationBounceGame } from './ballGame.js';
import FlyScene, { spaceStation } from './fly.js';
import { BigNumber, nameOfNumber } from './bigNumber.js';

let sizesData = null;


// Asynchronously load the JSON data
async function loadSizesData() {
    const response = await fetch('sizes.json');
    if (!response.ok) {
        throw new Error('Network response was not ok');
    }
    sizesData = await response.json();
    return sizesData;
}

// Function that takes an index and returns the combined string
async function getSizeString(index) {
    if (!sizesData) {
        await loadSizesData();
    }
    if (!sizesData[index]) {
        // Choose a random valid element instead
        const randomIndex = Math.floor(Math.random() * sizesData.length);
        const { name, description } = sizesData[randomIndex];
        return `${name} - ${description}`;
    }
    const { name, description } = sizesData[index];
    return `${name} - ${description}`;
}

class SoundManager {
    constructor() {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.sounds = {};
    }

    async loadSound(name, url) {
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        this.sounds[name] = await this.audioContext.decodeAudioData(arrayBuffer);
    }

    playSound(name) {
        if (!this.sounds[name]) {
            console.warn(`Sound "${name}" not loaded yet!`);
            return;
        }
        const source = this.audioContext.createBufferSource();
        source.buffer = this.sounds[name];
        source.connect(this.audioContext.destination);
        source.start();
    }
}

let sounds = new SoundManager();
sounds.loadSound('soundClick1', "sounds/CLICKTILE.mp3");
sounds.loadSound('soundClick2', "sounds/UNCLICKTILE.mp3");
sounds.loadSound('soundWat', "sounds/wat2.ogg");

document.addEventListener("DOMContentLoaded", async function () {
    try {
        const sizeString = await getSizeString(0);
        console.log(sizeString);
    } catch (error) {
        console.error('Error:', error);
    }

    // ===== Global Variables =====
    // Use BigNumber for extremely large values
    let totalPoints = new BigNumber("0");
    let pointsPerClick = new BigNumber("1");
    let scoreA = 0;
    let scoreB = 0;
    let scoreC = 0;
    let name = "";
    let currentDigitCount = 0;
    let previousDigitCount = 1; // initial digit count for "0"
    let problems = [];
    let problemDivs = [];

    // ===== Element Creation Functions =====
    function makeChild(elementType, parentDiv, name, leftPercent, topPercent, widthPercent, heightPercent) {
        let child = document.createElement(elementType);
        if (name != null) child.id = name;
        child.style.position = 'absolute';
        child.style.left = leftPercent + '%';
        child.style.top = topPercent + '%';
        child.style.width = widthPercent + '%';
        child.style.height = heightPercent + '%';
        parentDiv.appendChild(child);
        return child;
    }

    function makeChildInput(inputType, parentDiv, name, leftPercent, topPercent, widthPercent, heightPercent) {
        let child = document.createElement('input');
        if (name != null) child.id = name;
        child.style.position = 'absolute';
        child.style.left = leftPercent + '%';
        child.style.top = topPercent + '%';
        child.style.width = widthPercent + '%';
        child.style.height = heightPercent + '%';
        child.type = inputType;
        parentDiv.appendChild(child);
        return child;
    }

    function makeDiv(text, parentDiv, name, leftPercent, topPercent, widthPercent, heightPercent, scroll) {
        let div = makeChild('div', parentDiv, name, leftPercent, topPercent, widthPercent, heightPercent);
        if (text != null) {
            div.textContent = text;
        }
        if (scroll) {
            div.style.overflowY = 'scroll';
        }
        return div;
    }

    // ===== Layout Configuration =====
    const layout = {
        mainContainer: [0, 0, 100, 100],
        leftPanel: [0, 0, 20, 100],
        middlePanel: [20, 0, 40, 100],
        rightPanel: [60, 0, 40, 100]
    };

    // ===== Overall Layout Setup =====
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.overflow = "hidden";

    const mainContainer = makeDiv(null, document.body, 'mainContainer', ...layout.mainContainer, false);
    mainContainer.style.position = "absolute";

    // --- Left Panel (Buttons/Menus and Keypad) ---
    const leftPanel = makeDiv(null, mainContainer, 'leftPanel', ...layout.leftPanel, false);
    leftPanel.style.backgroundColor = "#ddd";

    // ----- Modified Left Panel Layout -----
    const topLeftPanel = makeDiv(null, leftPanel, 'topLeftPanel', 0, 0, 100, 25, false);
    const checkboxesContainer = makeDiv(null, leftPanel, 'checkboxesContainer', 0, 25, 100, 35, false);

    // ----- Smaller Buttons in Top Panel -----
    const menuButton = makeChild('button', topLeftPanel, 'menuButton', 10, 5, 80, 25);
    menuButton.textContent = "Menu";
    menuButton.addEventListener("click", function (e) {
        e.stopPropagation();
        multiplicationBounceGame(gameCanvas);
    });

    const fullScreenButton = makeChild('button', topLeftPanel, 'fullScreenButton', 10, 35, 80, 25);
    fullScreenButton.textContent = "Full Screen";
    fullScreenButton.addEventListener("click", function (e) {
        e.stopPropagation();
        if (!document.fullScreenElement) {
            document.documentElement.requestfullScreen();
        } else if (document.exitfullScreen) {
            document.exitfullScreen();
        }
    });

    function resetGame() {
        totalPoints = new BigNumber("0");
        pointsPerClick = new BigNumber("1");
        localStorage.removeItem("gameData");
        updateStats();
    }

    const resetButton = makeChild('button', topLeftPanel, 'resetButton', 10, 65, 80, 25);
    resetButton.textContent = "Reset Game";
    resetButton.addEventListener("click", resetGame);

    // ----- Add Checkboxes Under Reset Button -----
    const problemTypes = {
        plusMinus: true,
        timesDivision: false,
        solveForX: false,
        leastCommonMultiple: false,
        greatestCommonFactor: false,
        bigPlusMinus: false,
        easyAlgebra: false,
        hardAlgebra: false
    };

    const mathOptions = [
        "Plus/Minus",
        "Times/Division",
        "Solve for x",
        "Least Common Multiple",
        "Greatest Common Factor",
        "Big Plus/Minus",
        "Easy Algebra",
        "Harder Algebra"
    ];

    mathOptions.forEach((option, index) => {
        const container = document.createElement("div");
        container.style.display = "flex";
        container.style.alignItems = "center";
        container.style.marginBottom = "2px";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.id = "option" + index;
        checkbox.style.marginRight = "5px";
        checkbox.checked = problemTypes[Object.keys(problemTypes)[index]];

        checkbox.addEventListener("change", () => {
            problemTypes[Object.keys(problemTypes)[index]] = checkbox.checked;
            saveGameData();  // Save settings whenever a checkbox changes
        });

        const label = document.createElement("label");
        label.htmlFor = checkbox.id;
        label.textContent = option;

        container.appendChild(checkbox);
        container.appendChild(label);
        checkboxesContainer.appendChild(container);
    });

    // Load saved game data (including checkbox settings)
    function loadGameData() {
        const savedData = localStorage.getItem("gameData");
        if (savedData) {
            try {
                const gameData = JSON.parse(savedData);
                totalPoints = gameData.totalPoints ? BigNumber.fromJSON(gameData.totalPoints) : new BigNumber("0");
                pointsPerClick = gameData.pointsPerClick ? BigNumber.fromJSON(gameData.pointsPerClick) : new BigNumber("1");
                scoreA = gameData.scoreA || 0;
                scoreB = gameData.scoreB || 0;
                scoreC = gameData.scoreC || 0;
                name = gameData.name || "";
                if (gameData.problemTypes) {
                    for (const key in gameData.problemTypes) {
                        if (problemTypes.hasOwnProperty(key)) {
                            problemTypes[key] = gameData.problemTypes[key];
                        }
                    }
                }
            } catch (e) {
                console.error("Error loading game data:", e);
                totalPoints = new BigNumber("0");
                pointsPerClick = new BigNumber("1");
            }
        }
        // Update checkboxes in the DOM to match the loaded settings
        mathOptions.forEach((option, index) => {
            const checkbox = document.getElementById("option" + index);
            if (checkbox) {
                checkbox.checked = problemTypes[Object.keys(problemTypes)[index]];
            }
        });
    }
    loadGameData();

    // Save game data (including checkbox settings)
    function saveGameData() {
        const gameData = {
            totalPoints: totalPoints.toJSON(),
            pointsPerClick: pointsPerClick.toJSON(),
            scoreA: scoreA,
            scoreB: scoreB,
            scoreC: scoreC,
            name: name,
            problemTypes: problemTypes
        };
        localStorage.setItem("gameData", JSON.stringify(gameData));
    }

    const keypadContainer = makeDiv(null, leftPanel, "keypadContainer", 0, 60, 100, 40, false);
    keypadContainer.style.backgroundColor = "#bbb";

    const keypadButtons = [
        ["7", "8", "9"],
        ["4", "5", "6"],
        ["1", "2", "3"],
        ["0", "/", "."],
        ["-", "Clear", "Back"]
    ];

    for (let row = 0; row < keypadButtons.length; row++) {
        for (let col = 0; col < keypadButtons[row].length; col++) {
            let btnLabel = keypadButtons[row][col];
            let leftPercent = col * (100 / 3);
            let topPercent = row * (100 / 5);
            let widthPercent = 100 / 3;
            let heightPercent = 100 / 5;
            let button = makeChild("button", keypadContainer, null, leftPercent, topPercent, widthPercent, heightPercent);
            button.textContent = btnLabel;
            button.style.fontSize = "16px";
            button.addEventListener("click", function (e) {
                e.stopPropagation();
                if (btnLabel === "Clear") {
                    answerInput.value = "";
                } else if (btnLabel === "Back") {
                    answerInput.value = answerInput.value.slice(0, -1);
                } else {
                    answerInput.value += btnLabel;
                }
                answerInput.dispatchEvent(new Event("input"));
            });
        }
    }

    // --- Middle Panel (Game Area) ---
    const middlePanel = makeDiv(null, mainContainer, 'middlePanel', ...layout.middlePanel, false);
    middlePanel.style.backgroundColor = "#222";

    // Canvas for Visual Effects (top 60% of middlePanel)
    const gameCanvas = makeChild('canvas', middlePanel, 'gameCanvas', 0, 0, 100, 70);
    const graphics = initGraphics(gameCanvas, "images/0.webp");

    // Container for math questions (bottom 40% of middlePanel)
    const questionsContainer = makeDiv(null, middlePanel, 'questionsContainer', 0, 70, 100, 30, false);
    questionsContainer.style.backgroundColor = "#444";
    questionsContainer.style.color = "#fff";

    const questionsList = makeDiv(null, questionsContainer, "questionsList", 0, 30, 100, 40, false);

    const answerInput = makeChildInput("text", questionsContainer, "answerInput", 10, 75, 80, 20);
    answerInput.style.fontSize = "18px";
    answerInput.style.textAlign = "center";
    answerInput.placeholder = "Type answer here";
    answerInput.readOnly = true;

    // --- Right Panel (Score, Stats, and 3D world) ---
    const rightPanel = makeDiv(null, mainContainer, 'rightPanel', ...layout.rightPanel, true);
    rightPanel.style.backgroundColor = "#eee";

    let pointsScoredDiv, digitCountDiv, pointsPerClickDiv, perClickDigitCountDiv;
    let sizeTextDiv;
    let renderStatsDiv;

    async function initStats() {
        rightPanel.innerHTML = "";
        // Top half: Stats display.
        pointsScoredDiv = makeDiv("Points:", rightPanel, 'pointsScored', 0, 0, 100, 5, false);
        textFit(pointsScoredDiv, { multiLine: false });

        digitCountDiv = makeDiv(null, rightPanel, 'digitCount', 0, 5, 100, 5, false);
        textFit(digitCountDiv, { multiLine: false });

        pointsPerClickDiv = makeDiv(null, rightPanel, 'pointsPerClick', 0, 10, 100, 5, false);
        textFit(pointsPerClickDiv, { multiLine: false });

        perClickDigitCountDiv = makeDiv(null, rightPanel, 'perClickDigitCount', 0, 15, 100, 5, false);
        textFit(perClickDigitCountDiv, { multiLine: false });

        renderStatsDiv = makeDiv(null, rightPanel, 'renderStats', 0, 20, 100, 5, false);
        textFit(renderStatsDiv, { multiLine: false });

        flyDiv = makeDiv("", rightPanel, "FlyDiv", 0, 25, 100, 63, false);

        sizeTextDiv = makeDiv("", rightPanel, "sizeTextDiv", 0, 80, 100, 20, false);
        sizeTextDiv.style.backgroundColor = "#deb";
    }

    let flyDiv;

    initStats();

    let myFlyScene;
    myFlyScene = new FlyScene(flyDiv, renderStatsDiv);
    myFlyScene.fancier(scoreA);

    // Helper to format BigNumbers (customize as needed)
    function formatBigNumber(bn) {
        return bn.toString();
    }

    function getDigitCount(bn) {
        return bn.value.toString().replace('-', '').length;
    }

    function updateStats() {
        pointsScoredDiv.textContent = 'Points: ' + formatBigNumber(totalPoints);
        textFit(pointsScoredDiv, { multiLine: false });

        currentDigitCount = getDigitCount(totalPoints);
        digitCountDiv.textContent = 'Points Number Size: ' + nameOfNumber(currentDigitCount) + ', ' + currentDigitCount + ' Digits';
        textFit(digitCountDiv, { multiLine: false });

        pointsPerClickDiv.textContent = 'Points per Click: ' + formatBigNumber(pointsPerClick);
        textFit(pointsPerClickDiv, { multiLine: false });

        let perClickDigitCount = getDigitCount(pointsPerClick);
        // Use the new nameOfNumber function for points per click as well
        perClickDigitCountDiv.textContent = 'Per Click Number Size: ' + nameOfNumber(perClickDigitCount) + ', ' + perClickDigitCount + ' Digits';
        textFit(perClickDigitCountDiv, { multiLine: false });
    }

    updateStats();

    function readText(text) {
        speechSynthesis.cancel();
        let sentences = text.split(/(?<=[.!?])\s+/).filter(sentence => sentence.trim().length > 0);
        let index = 0;
        function speakNext() {
            if (index < sentences.length) {
                const utterance = new SpeechSynthesisUtterance(sentences[index]);
                utterance.onend = () => { index++; speakNext(); };
                utterance.onerror = (e) => { console.error('SpeechSynthesisUtterance error:', e); index++; speakNext(); };
                speechSynthesis.speak(utterance);
            }
        }
        speakNext();
    }

    async function checkDigitChange() {
        let newDigitCount = getDigitCount(totalPoints);
        if (newDigitCount > previousDigitCount) {
            let word = nameOfNumber(newDigitCount);
            console.log("Digit change detected:", previousDigitCount, "->", newDigitCount, "Word:", word);
            graphics.slideNumberWord(word, true);
            let newBackground = `images/${newDigitCount - 1}.webp`;
            graphics.setBackground(newBackground);
            if (newDigitCount > 1) {
                sizeTextDiv.textContent = await getSizeString(newDigitCount - 2);
                textFit(sizeTextDiv, { multiLine: false });
                readText(sizeTextDiv.textContent);
            }
            scoreA++;
            myFlyScene.fancier(1);
        }
        previousDigitCount = newDigitCount;
    }

    // ===== Canvas Interaction =====
    gameCanvas.addEventListener("mousedown", function (e) {
        e.preventDefault();
        sounds.playSound('soundClick2');
        handleCanvasInteraction(e.clientX, e.clientY, e.button);
    });

    gameCanvas.addEventListener("contextmenu", function (e) {
        e.preventDefault();
    });

    gameCanvas.addEventListener("touchstart", function (e) {
        e.preventDefault();
        if (e.touches.length > 0) {
            let touch = e.touches[0];
            handleCanvasInteraction(touch.clientX, touch.clientY, 0);
        }
    });

    gameCanvas.addEventListener("wheel", function (e) {
        e.preventDefault();
        sounds.playSound('soundClick1');
        handleCanvasInteraction(e.clientX, e.clientY, 0);
    });

    function handleCanvasInteraction(clientX, clientY, button) {
        const rect = gameCanvas.getBoundingClientRect();
        const clickX = clientX - rect.left;
        const clickY = clientY - rect.top;
        // Add points using BigNumber arithmetic
        totalPoints = totalPoints.plus(pointsPerClick);
        updateStats();
        saveGameData();
        graphics.createParticleBurst(clickX, clickY);
        checkDigitChange();
    }

    // ===== Math Problems (Left & Middle Panels) =====
    const numProblems = 4;

    function createProblem(index) {
        const problemDiv = makeDiv(null, questionsList, null, 1 + 50 * (index % 2), 50 * Math.floor(index / 2), 48, 44, false);
        problemDiv.style.borderRadius = "5px";
        problemDiv.style.border = "2px solid #48B";

        const mathProblem = new MathProblem(problems);
        problems.push(mathProblem);

        problemDiv.innerHTML = mathProblem.text;
        textFit(problemDiv, { multiLine: false });
        problemDivs.push(problemDiv);
        return mathProblem;
    }

    for (let i = 0; i < numProblems; i++) {
        createProblem(i);
    }

    answerInput.addEventListener("input", function (e) {
        let val = answerInput.value.trim();
        if (val === "") return;

        // Safely evaluate the entered expression.
        let userAnswer;
        try {
            userAnswer = Function("return " + val)();
        } catch (error) {
            return;
        }

        // Compare answers with a tolerance for floating point values.
        const tolerance = 0.00001;
        for (let i = 0; i < problems.length; i++) {
            let mathProblem = problems[i];
            if (Math.abs(userAnswer - mathProblem.correctAnswer) < tolerance) {
                let bonus = mathProblem.bonus;
                // Increase pointsPerClick: pointsPerClick += pointsPerClick * (bonus/100)
                pointsPerClick = pointsPerClick.plus(pointsPerClick.times(new BigNumber(bonus.toString()).dividedBy(new BigNumber("100"))));
                graphics.slideNumberWord(mathProblem.getQuestionText() + " = " + mathProblem.correctAnswer, false);
                updateStats();
                saveGameData();
                checkDigitChange();
                graphics.triggerFireworks(bonus);
                graphics.triggerRipple(bonus);
                // Replace the solved problem with a new one.
                let others = problems.filter((_, idx) => idx !== i);
                let newProblem = new MathProblem(others);
                problems[i] = newProblem;
                problemDivs[i].innerHTML = newProblem.text;
                textFit(problemDivs[i], { multiLine: false });
                answerInput.value = "";

                switch (mathProblem.operator) {
                    case "addition":
                    case "subtraction":
                        spaceStation.addBlockPile();
                        break;
                    case "multiplication":
                    case "division":
                        spaceStation.addSticks();
                        break;
                    case "solveForX":
                        spaceStation.addTetrahedrons();
                        break;
                    case "leastCommonMultiple":
                    case "greatestCommonFactor":
                        spaceStation.addHexCylinders();
                        break;
                    case "bigPlusMinus":
                        spaceStation.addLowPolySpheres();
                        break;
                    case "easyAlgebra":
                        spaceStation.addFlatPanels();
                        break;
                    case "harderAlgebra":
                        spaceStation.addFlatPanels();
                        spaceStation.addHexCylinders();
                        spaceStation.addLowPolySpheres();
                        spaceStation.addTetrahedrons();
                        break;
                    default:
                        console.warn("Unknown problem type:", mathProblem.operator);
                }

                break;
            }
        }
    });

    // ===== Pointer Tracking and Shockwave on Spacebar =====
    let lastPointer = { x: gameCanvas.width / 2, y: gameCanvas.height / 2 };

    gameCanvas.addEventListener("mousemove", function (e) {
        const rect = gameCanvas.getBoundingClientRect();
        lastPointer.x = e.clientX - rect.left;
        lastPointer.y = e.clientY - rect.top;
    });

    document.addEventListener("keydown", function (e) {
        if (document.activeElement !== answerInput) {
            let allowedKeys = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "/", ".", "-"];
            if (allowedKeys.includes(e.key)) {
                answerInput.value += e.key;
                answerInput.dispatchEvent(new Event("input"));
                e.preventDefault();
            } else if (e.key === "Backspace") {
                answerInput.value = answerInput.value.slice(0, -1);
                answerInput.dispatchEvent(new Event("input"));
                e.preventDefault();
            } else if (e.key === "Escape") {
                answerInput.value = "";
                answerInput.dispatchEvent(new Event("input"));
                e.preventDefault();
            } else if (e.key === " ") { // Spacebar
                totalPoints = totalPoints.plus(pointsPerClick);
                updateStats();
                saveGameData();
                checkDigitChange();
                sounds.playSound('soundWat');
                graphics.triggerShockwave(lastPointer.x, lastPointer.y);
                e.preventDefault();
            } else if (false && e.key === "|") { // Multiply pointsPerClick by 10^10
                pointsPerClick = pointsPerClick.times(new BigNumber("11"));
            } else if (false && e.key === "~") {
                spaceStation.addBlockPile();
                spaceStation.addTetrahedrons();
                spaceStation.addSticks();
                spaceStation.addHexCylinders();
                spaceStation.addLowPolySpheres();
                spaceStation.addFlatPanels();
                if (false && myFlyScene != null) {
                    //myFlyScene.fancier(25);
                    scoreA -= 5;
                    saveGameData();
                }
            } else if (e.key === "}") { // Halve scores
                totalPoints = totalPoints.dividedBy(new BigNumber("2"));
                pointsPerClick = pointsPerClick.dividedBy(new BigNumber("2"));
                updateStats();
                saveGameData();
            }
        }
    });
});
