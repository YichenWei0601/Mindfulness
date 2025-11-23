const flowerCanvas = document.getElementById("flowerCanvas");
const flowerCtx = flowerCanvas.getContext("2d");
const bulbCanvas = document.getElementById("bulbCanvas");
const bulbCtx = bulbCanvas ? bulbCanvas.getContext("2d") : null;
const paletteButtons = document.querySelectorAll(".palette-swatch");
const flowerContainer = document.querySelector(".flower-container");
const bulbContainer = document.querySelector(".bulb-container");
const edgeHintButton = document.querySelector(".edge-hint");
const edgeHintLeftButton = document.querySelector(".edge-hint-left");
const root = document.body;
const activePalette = {
    layers: [],
    center: "#fde5d4",
};
let paletteVisible = root.classList.contains("palette-visible");
let currentScene = root.classList.contains("scene-bulb") ? "bulb" : "flower";
let edgeHintVisible = false;
let edgeHintLeftVisible = false;
let currentBulbShape = "classic"; // 'classic' or 'elongated'
const shapeButtons = document.querySelectorAll(".shape-option");
let bulbMenuVisible = false;
const bulbMenu = document.querySelector('.bulb-menu');

const layerBlueprint = [
    { count: 12, orbit: 0.36, size: 84 },
    { count: 16, orbit: 0.54, size: 60 },
    { count: 20, orbit: 0.72, size: 40 },
];

const durations = {
    inhale: 4,
    hold: 2,
    exhale: 4,
};

const phases = [
    { key: "inhale", duration: durations.inhale },
    { key: "hold", duration: durations.hold },
    { key: "exhale", duration: durations.exhale },
];

let currentPhaseIndex = 0;
let phaseStartTime = performance.now();
let rotationOffset = 0;
let lastScale = 0;
let prevScene = currentScene;

function setPaletteFromButton(button) {
    const colors = button.dataset.colors.split(",").map((color) => color.trim());
    activePalette.layers = colors;
    activePalette.center = button.dataset.center || activePalette.center;
}

if (paletteButtons.length) {
    const defaultButton = document.querySelector(".palette-swatch.active") || paletteButtons[0];
    setPaletteFromButton(defaultButton);

    paletteButtons.forEach((button) => {
        button.addEventListener("click", () => {
            paletteButtons.forEach((btn) => btn.classList.remove("active"));
            button.classList.add("active");
            setPaletteFromButton(button);
        });
    });
}

function setPaletteVisibility(isVisible) {
    if (currentScene !== "flower") {
        paletteVisible = false;
    } else {
        paletteVisible = isVisible;
    }
    root.classList.toggle("palette-visible", paletteVisible);
    if (flowerContainer) {
        flowerContainer.setAttribute("aria-expanded", String(paletteVisible));
    }
}

function togglePalette() {
    if (currentScene !== "flower") return;
    setPaletteVisibility(!paletteVisible);
}

function setScene(nextScene) {
    prevScene = currentScene;
    // If we're entering the flower from the bulb, make the flower start dim
    if (currentScene === 'bulb' && nextScene === 'flower' && flowerContainer) {
        flowerContainer.style.setProperty('--flower-brightness', '0.45');
        // ensure style applied
        void flowerContainer.offsetHeight;
        currentScene = nextScene;
        root.classList.toggle("scene-bulb", currentScene === "bulb");
        // animate back to full brightness next frames
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (flowerContainer) flowerContainer.style.setProperty('--flower-brightness', '1');
        }));
    } else {
        currentScene = nextScene;
        root.classList.toggle("scene-bulb", currentScene === "bulb");
    }
    if (flowerContainer) {
        flowerContainer.setAttribute("aria-hidden", String(currentScene === "bulb"));
    }
    if (bulbContainer) {
        bulbContainer.setAttribute("aria-hidden", String(currentScene !== "bulb"));
    }
    setEdgeHintVisibility(false);
    setEdgeHintLeftVisibility(false);
    const bulbMenu = document.querySelector('.bulb-menu');
    if (bulbMenu) {
        bulbMenu.setAttribute('aria-hidden', String(currentScene !== "bulb"));
    }
    // If we just transitioned from bulb -> flower, brightness is handled above (pre-toggle)
}

function setBulbMenuVisibility(isVisible) {
    bulbMenuVisible = Boolean(isVisible) && (currentScene === 'bulb');
    root.classList.toggle('bulb-menu-visible', bulbMenuVisible);
    if (bulbMenu) bulbMenu.setAttribute('aria-hidden', String(!bulbMenuVisible));
    if (flowerContainer) {
        // set bulb container aria-expanded to reflect the menu state
        if (bulbContainer) bulbContainer.setAttribute('aria-expanded', String(bulbMenuVisible));
    }
    if (bulbMenuVisible) {
        // focus first element inside menu for keyboard users
        const first = bulbMenu.querySelector('.shape-option');
        if (first) first.focus();
    }
}

function toggleBulbMenu() {
    setBulbMenuVisibility(!bulbMenuVisible);
}

function playFlowerEntryAnimation() {
    if (!flowerContainer) return;
    try {
        flowerContainer.style.setProperty('--flower-brightness', '0.45');
        // Force reflow and animate to 1.0
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                flowerContainer.style.setProperty('--flower-brightness', '1');
            });
        });
    } catch (e) {
        // ignore
    }
}

function setCurrentBulbShape(shape) {
    currentBulbShape = shape;
    shapeButtons.forEach((btn) => btn.classList.toggle("active", btn.dataset.shape === shape));
}

function setEdgeHintVisibility(isVisible) {
    const allowHint = currentScene === "flower" && !paletteVisible;
    edgeHintVisible = Boolean(isVisible && allowHint);
    root.classList.toggle("edge-hint-visible", edgeHintVisible);
}

function setEdgeHintLeftVisibility(isVisible) {
    const allowHint = currentScene === "bulb" && !paletteVisible;
    edgeHintLeftVisible = Boolean(isVisible && allowHint);
    root.classList.toggle("edge-hint-left-visible", edgeHintLeftVisible);
}

function handleEdgeHover(event) {
    const threshold = 60;
    const nearRight = window.innerWidth - event.clientX <= threshold;
    const nearLeft = event.clientX <= threshold;

    // If palette is open, hide both hints
    if (paletteVisible) {
        setEdgeHintVisibility(false);
        setEdgeHintLeftVisibility(false);
        return;
    }

    // Right hint only active while viewing the flower
    setEdgeHintVisibility(currentScene === "flower" && nearRight);

    // Left hint only active while viewing the bulb
    setEdgeHintLeftVisibility(currentScene === "bulb" && nearLeft);
}

function enterBulbScene() {
    if (currentScene === "bulb") return;
    setScene("bulb");
}

function enterBulbSceneInstant() {
    if (currentScene === "bulb") return;
    // Temporarily disable flower transition so it disappears immediately
    root.classList.add("no-flower-transition");
    setScene("bulb");
    // Restore transitions after next frame so bulb can still animate
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("no-flower-transition")));
}

function exitBulbScene() {
    if (currentScene === "flower") return;
    setScene("flower");
}

function exitBulbSceneInstant() {
    if (currentScene === "flower") return;
    // Temporarily disable bulb transition so it disappears immediately
    root.classList.add("no-bulb-transition");
    setScene("flower");
    // Restore transitions on next frame
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("no-bulb-transition")));
}

function handleGlobalKeydown(event) {
    if (event.key === "Escape") {
        if (bulbMenuVisible) {
            setBulbMenuVisibility(false);
            event.preventDefault();
            return;
        }
        if (currentScene === "bulb") {
            exitBulbScene();
        }
    }
}

setScene(currentScene);
setPaletteVisibility(paletteVisible);
setEdgeHintVisibility(false);

if (flowerContainer) {
    flowerContainer.addEventListener("click", togglePalette);
    flowerContainer.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            togglePalette();
        }
    });
}

if (edgeHintButton) {
    // clicking the right edge should instantly hide the flower and bring in the bulb
    edgeHintButton.addEventListener("click", (ev) => {
        ev.stopPropagation();
        enterBulbSceneInstant();
    });
    edgeHintButton.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            ev.stopPropagation();
            enterBulbSceneInstant();
        }
    });
}

if (edgeHintLeftButton) {
    edgeHintLeftButton.addEventListener("click", (ev) => {
        ev.stopPropagation();
        // Instant hide when clicking the left edge (no slide)
        exitBulbSceneInstant();
    });
    edgeHintLeftButton.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            ev.stopPropagation();
            exitBulbScene();
        }
    });
}

if (bulbContainer) {
    // Clicking the bulb toggles the bulb menu (fade in/out); use left edge or Escape to leave scene
    bulbContainer.addEventListener("click", (ev) => {
        ev.stopPropagation();
        toggleBulbMenu();
    });
    bulbContainer.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            toggleBulbMenu();
        }
    });
}

// Close bulb menu if clicking outside of it when open
document.addEventListener('click', (ev) => {
    if (!bulbMenuVisible) return;
    if (!bulbMenu) return;
    // If click is inside the menu or on the bulb container, do nothing
    if (ev.target.closest('.bulb-menu') || ev.target.closest('.bulb-container')) return;
    setBulbMenuVisibility(false);
});

if (shapeButtons.length) {
    setCurrentBulbShape(currentBulbShape);
    shapeButtons.forEach((button) => {
        button.addEventListener("click", () => {
            const shape = button.dataset.shape;
            setCurrentBulbShape(shape);
        });
    });
}

window.addEventListener("mousemove", handleEdgeHover);
window.addEventListener("keydown", handleGlobalKeydown);

function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function ensureCanvasSize(targetCanvas, targetCtx) {
    if (!targetCanvas || !targetCtx) return { width: 0, height: 0 };
    const dpr = window.devicePixelRatio || 1;
    const displayWidth = targetCanvas.clientWidth || targetCanvas.width;
    const displayHeight = targetCanvas.clientHeight || targetCanvas.height;
    if (!displayWidth || !displayHeight) {
        return { width: 0, height: 0 };
    }
    const needWidth = Math.floor(displayWidth * dpr);
    const needHeight = Math.floor(displayHeight * dpr);

    if (targetCanvas.width !== needWidth || targetCanvas.height !== needHeight) {
        targetCanvas.width = needWidth;
        targetCanvas.height = needHeight;
    }

    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.scale(dpr, dpr);

    return { width: displayWidth, height: displayHeight };
}

function getPhaseMetrics(now) {
    let elapsedSec = (now - phaseStartTime) / 1000;
    let phase = phases[currentPhaseIndex];

    while (elapsedSec >= phase.duration) {
        elapsedSec -= phase.duration;
        phaseStartTime += phase.duration * 1000;
        currentPhaseIndex = (currentPhaseIndex + 1) % phases.length;
        phase = phases[currentPhaseIndex];
    }

    const progress = phase.duration > 0 ? Math.min(elapsedSec / phase.duration, 1) : 1;
    const countdown = Math.max(phase.duration - elapsedSec, 0);
    return { phase, progress, countdown };
}

function calculateScale(phase, progress) {
    if (phase.key === "inhale") return easeInOutCubic(progress);
    if (phase.key === "hold") return 1;
    return 1 - easeInOutCubic(progress);
}

function drawFlower(scale, rotation) {
    if (!flowerCanvas || !flowerCtx) return;
    const { width, height } = ensureCanvasSize(flowerCanvas, flowerCtx);
    if (!width || !height) return;
    const centerX = width / 2;
    const centerY = height / 2;
    flowerCtx.clearRect(0, 0, width, height);

    const layers = layerBlueprint.map((layer, index) => ({
        ...layer,
        color: activePalette.layers[index % activePalette.layers.length] || "#ffffff",
    }));

    const glow = flowerCtx.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        Math.max(centerX, centerY)
    );
    glow.addColorStop(0, "rgba(255, 226, 210, 0.25)");
    glow.addColorStop(1, "rgba(5, 3, 3, 0)");

    flowerCtx.fillStyle = glow;
    flowerCtx.fillRect(0, 0, width, height);

    const bloom = 0.65 + scale * 0.35;

    layers.forEach((layer, index) => {
        for (let i = 0; i < layer.count; i++) {
            const rotationFactor = rotation * (1 + index * 0.3);
            const angle = (i / layer.count) * Math.PI * 2 + rotationFactor;
            const orbitRadius = centerX * layer.orbit * bloom;
            const x = centerX + Math.cos(angle) * orbitRadius;
            const y = centerY + Math.sin(angle) * orbitRadius;
            const radius = layer.size * (0.7 + scale * 0.4) * (1 - index * 0.08);

            const gradient = flowerCtx.createRadialGradient(
                x - radius * 0.2,
                y - radius * 0.2,
                radius * 0.15,
                x,
                y,
                radius
            );
            gradient.addColorStop(0, "rgba(255, 255, 255, 0.7)");
            gradient.addColorStop(1, layer.color);

            flowerCtx.globalAlpha = 0.9 - index * 0.25;
            flowerCtx.beginPath();
            flowerCtx.fillStyle = gradient;
            flowerCtx.arc(x, y, radius, 0, Math.PI * 2);
            flowerCtx.fill();
        }
    });

    flowerCtx.globalAlpha = 0.4;
    flowerCtx.beginPath();
    flowerCtx.fillStyle = activePalette.center;
    flowerCtx.arc(centerX, centerY, 30 + scale * 10, 0, Math.PI * 2);
    flowerCtx.fill();
    flowerCtx.globalAlpha = 1;
}

function drawBulb(scale) {
    if (!bulbCanvas || !bulbCtx) return;
    const { width, height } = ensureCanvasSize(bulbCanvas, bulbCtx);
    if (!width || !height) return;

    bulbCtx.clearRect(0, 0, width, height);
    const centerX = width / 2;
    const centerY = height * 0.55;
    const baseSize = Math.min(width, height);
    const referenceSize = Math.min(baseSize, 520);
        const unit = Math.min(referenceSize, Math.min(width, height)) * 0.38;
    const glowStrength = 0.1 + scale * 0.9;
    const pulse = 0.2 + scale * 0.8;
    // haloAlpha maps directly to current breathing scale so at darkest (scale=0) there's no yellow
    const haloAlpha = Math.min(0.45, Math.max(0, scale * 0.55));
    const haloSizePx = Math.round(unit * 2.2); // about 2.2x the bulb unit, tighter ring
    if (bulbContainer) {
        bulbContainer.style.setProperty("--halo-alpha", String(haloAlpha));
        bulbContainer.style.setProperty("--halo-size", `${haloSizePx}px`);
    }

    // Small soft glow inside canvas (keep subtle); large halo is drawn by CSS .bulb-halo
    const backgroundGlow = bulbCtx.createRadialGradient(
        centerX,
        centerY,
        unit * 0.2,
        centerX,
        centerY,
        unit * 1.4
    );
    // make the internal glow small and controlled by scale so darkest has no yellow
    backgroundGlow.addColorStop(0, `rgba(255, 240, 200, ${0.08 * scale})`);
    backgroundGlow.addColorStop(0.6, `rgba(255, 210, 140, ${0.04 * scale})`);
    backgroundGlow.addColorStop(1, "rgba(5, 3, 3, 0)");
    bulbCtx.save();
    bulbCtx.globalCompositeOperation = "screen";
    bulbCtx.beginPath();
    bulbCtx.arc(centerX, centerY, unit * 1.25, 0, Math.PI * 2);
    bulbCtx.fillStyle = backgroundGlow;
    bulbCtx.fill();
    bulbCtx.restore();

    const bulbPath = new Path2D();
    let topY = centerY - unit * 0.95;
    const shoulderY = centerY - unit * 0.2;
    const bellyY = centerY + unit * 0.32;
    let bottomY = centerY + unit * 0.72;
    let halfWidth = unit * 0.7;

    if (currentBulbShape === "classic") {
        bulbPath.moveTo(centerX, topY);
        bulbPath.bezierCurveTo(
            centerX + halfWidth * 0.5, topY,
            centerX + halfWidth * 1.05, topY + unit * 0.25,
            centerX + halfWidth * 0.95, bellyY
        );
    } else if (currentBulbShape === "elongated") {
        // Pill-shaped elongated bulb: cylinder middle + top/bottom hemispheres
        const cylRadius = halfWidth * 0.52; // radius of cylindrical middle
        const domeRadius = cylRadius;
        const tallTopY = centerY - unit * 1.28;
        const tallBottomY = centerY + unit * 1.28;
        // top dome center Y is tallTopY + domeRadius
        const topDomeCenterY = tallTopY + domeRadius;
        const bottomDomeCenterY = tallBottomY - domeRadius;
        // Start on right side of top dome
        bulbPath.moveTo(centerX + cylRadius, topDomeCenterY);
        // top semicircle (right -> left)
        bulbPath.arc(centerX, topDomeCenterY, cylRadius, 0, Math.PI, true);
        // left side: line down to bottom dome center-left
        bulbPath.lineTo(centerX - cylRadius, bottomDomeCenterY);
        // bottom semicircle (left -> right)
        bulbPath.arc(centerX, bottomDomeCenterY, cylRadius, Math.PI, 0, true);
        // right side: line up to start
        bulbPath.lineTo(centerX + cylRadius, topDomeCenterY);
        // override topY and bottomY for gradient & neck
        topY = tallTopY;
        bottomY = tallBottomY;
        // adjust halfWidth for later calculations like highlights
        halfWidth = cylRadius;
    }
    if (currentBulbShape === "classic") {
        bulbPath.bezierCurveTo(
            centerX + halfWidth * 0.82, bottomY,
            centerX + halfWidth * 0.4, bottomY + unit * 0.05,
            centerX, bottomY + unit * 0.02
        );
        bulbPath.bezierCurveTo(
            centerX - halfWidth * 0.4, bottomY + unit * 0.05,
            centerX - halfWidth * 0.82, bottomY,
            centerX - halfWidth * 0.95, bellyY
        );
        bulbPath.bezierCurveTo(
            centerX - halfWidth * 1.05,
            topY + unit * 0.25,
            centerX - halfWidth * 0.5,
            topY,
            centerX,
            topY
        );
    }
    bulbPath.closePath();

    const glassGradient = bulbCtx.createLinearGradient(centerX, topY, centerX, bottomY);
    glassGradient.addColorStop(0, `rgba(255, 255, 255, ${0.35 + glowStrength * 0.3})`);
    glassGradient.addColorStop(0.45, `rgba(255, 236, 190, ${0.25 + glowStrength * 0.5})`);
    glassGradient.addColorStop(1, `rgba(255, 185, 120, ${0.3 + glowStrength * 0.45})`);
    bulbCtx.fillStyle = glassGradient;
    bulbCtx.fill(bulbPath);

    bulbCtx.strokeStyle = `rgba(255, 255, 255, ${0.2 + glowStrength * 0.2})`;
    bulbCtx.lineWidth = 1.5;
    bulbCtx.stroke(bulbPath);

    let filamentY = centerY - unit * 0.1;
    let filamentWidth = halfWidth * 1.1;
    if (currentBulbShape === "elongated") {
        filamentY = centerY - unit * 0.3;
        filamentWidth = halfWidth * 0.7;
    }
    const filamentGradient = bulbCtx.createLinearGradient(
        centerX - filamentWidth / 2,
        filamentY,
        centerX + filamentWidth / 2,
        filamentY
    );
    filamentGradient.addColorStop(0, `rgba(255, 190, 110, ${0.25 + pulse * 0.6})`);
    filamentGradient.addColorStop(0.5, `rgba(255, 255, 235, ${0.45 + pulse * 0.35})`);
    filamentGradient.addColorStop(1, `rgba(255, 190, 110, ${0.25 + pulse * 0.6})`);

    bulbCtx.lineCap = "round";
    bulbCtx.lineWidth = 2.5 + pulse * 3.2;
    bulbCtx.strokeStyle = filamentGradient;
    bulbCtx.beginPath();
    bulbCtx.moveTo(centerX - filamentWidth / 2, filamentY);
    bulbCtx.lineTo(centerX + filamentWidth / 2, filamentY);
    bulbCtx.stroke();

    bulbCtx.beginPath();
    const filamentArcRadius = unit * (0.18 + pulse * 0.05);
        const arcYOffset = currentBulbShape === "elongated" ? unit * 0.08 : unit * 0.05;
        bulbCtx.arc(centerX - filamentWidth / 4, filamentY - arcYOffset, filamentArcRadius, Math.PI * 0.15, Math.PI * 0.85);
        bulbCtx.arc(centerX + filamentWidth / 4, filamentY - arcYOffset, filamentArcRadius, Math.PI * 0.15, Math.PI * 0.85);
    bulbCtx.strokeStyle = `rgba(255, 225, 170, ${0.2 + pulse * 0.55})`;
    bulbCtx.lineWidth = 1.6 + pulse * 0.8;
    bulbCtx.stroke();

    const filamentNodeRadius = 4 + pulse * 2.2;
    bulbCtx.fillStyle = `rgba(255, 239, 200, ${0.5 + pulse * 0.4})`;
    bulbCtx.beginPath();
    bulbCtx.arc(centerX - filamentWidth / 2, filamentY, filamentNodeRadius, 0, Math.PI * 2);
    bulbCtx.arc(centerX + filamentWidth / 2, filamentY, filamentNodeRadius, 0, Math.PI * 2);
    bulbCtx.fill();

    const coreGradient = bulbCtx.createRadialGradient(
        centerX,
        filamentY,
        0,
        centerX,
        filamentY,
        unit * 0.55
    );
    coreGradient.addColorStop(0, `rgba(255, 255, 245, ${0.85 * pulse})`);
    coreGradient.addColorStop(0.35, `rgba(255, 225, 150, ${0.55 * pulse})`);
    coreGradient.addColorStop(1, "rgba(255, 200, 120, 0)");
    bulbCtx.fillStyle = coreGradient;
    bulbCtx.fill(bulbPath);

    const neckWidth = halfWidth * 0.7;
    const neckHeight = unit * 0.28;
    const neckPath = new Path2D();
    neckPath.moveTo(centerX - neckWidth / 2, bottomY - unit * 0.05);
    neckPath.bezierCurveTo(
        centerX - neckWidth * 0.7,
        bottomY + unit * 0.1,
        centerX - neckWidth * 0.55,
        bottomY + neckHeight,
        centerX - neckWidth * 0.2,
        bottomY + neckHeight * 1.05
    );
    neckPath.lineTo(centerX + neckWidth * 0.2, bottomY + neckHeight * 1.05);
    neckPath.bezierCurveTo(
        centerX + neckWidth * 0.55,
        bottomY + neckHeight,
        centerX + neckWidth * 0.7,
        bottomY + unit * 0.1,
        centerX + neckWidth / 2,
        bottomY - unit * 0.05
    );
    neckPath.closePath();

    const neckGradient = bulbCtx.createLinearGradient(centerX, bottomY - unit * 0.05, centerX, bottomY + neckHeight * 1.1);
    neckGradient.addColorStop(0, "#3a3a43");
    neckGradient.addColorStop(1, "#1c1c21");
    bulbCtx.fillStyle = neckGradient;
    bulbCtx.fill(neckPath);

    const screwHeight = neckHeight * 1.15;
    const screwRadius = neckWidth * 0.55;
    const screwGradient = bulbCtx.createLinearGradient(centerX - screwRadius, bottomY + neckHeight * 0.9, centerX + screwRadius, bottomY + neckHeight * 0.9 + screwHeight);
    screwGradient.addColorStop(0, "#1a1a1f");
    screwGradient.addColorStop(0.5, "#2c2c31");
    screwGradient.addColorStop(1, "#111115");
    bulbCtx.fillStyle = screwGradient;
    bulbCtx.beginPath();
    bulbCtx.moveTo(centerX - screwRadius, bottomY + neckHeight * 0.9);
    bulbCtx.lineTo(centerX - screwRadius, bottomY + neckHeight * 0.9 + screwHeight);
    bulbCtx.lineTo(centerX + screwRadius, bottomY + neckHeight * 0.9 + screwHeight);
    bulbCtx.lineTo(centerX + screwRadius, bottomY + neckHeight * 0.9);
    bulbCtx.closePath();
    bulbCtx.fill();

    bulbCtx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    bulbCtx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
        const y = bottomY + neckHeight * 0.9 + (screwHeight / 5) * i;
        bulbCtx.beginPath();
        bulbCtx.moveTo(centerX - screwRadius, y);
        bulbCtx.lineTo(centerX + screwRadius, y);
        bulbCtx.stroke();
    }

    const highlightPath = new Path2D();
    highlightPath.moveTo(centerX - halfWidth * 0.25, centerY - unit * 0.55);
    highlightPath.quadraticCurveTo(
        centerX - halfWidth * 0.55,
        centerY - unit * 0.2,
        centerX - halfWidth * 0.15,
        centerY + unit * 0.3
    );
    highlightPath.quadraticCurveTo(
        centerX - halfWidth * 0.05,
        centerY + unit * 0.05,
        centerX - halfWidth * 0.25,
        centerY - unit * 0.55
    );
    bulbCtx.fillStyle = `rgba(255, 255, 255, ${0.08 + glowStrength * 0.08})`;
    bulbCtx.fill(highlightPath);
}

function animate(now) {
    const metrics = getPhaseMetrics(now);
    const scale = calculateScale(metrics.phase, metrics.progress);
    const deltaScale = scale - lastScale;
    rotationOffset += deltaScale * Math.PI;
    rotationOffset %= Math.PI * 8;
    if (rotationOffset < 0) rotationOffset += Math.PI * 8;
    lastScale = scale;
    drawFlower(scale, rotationOffset);
    drawBulb(scale);
    requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
