// ==================================
// S A I B R O S  W O R K S P A C E
// ==================================

// Set to false to hide tile layout/colour customization from the settings menu.
// Card blur remains active and available independently.
const ENABLE_TILE_CUSTOMIZER = false;
const tileCustomizerPanel = document.getElementById("tileCustomizer");
if (tileCustomizerPanel) tileCustomizerPanel.hidden = !ENABLE_TILE_CUSTOMIZER;

const yearElement = document.getElementById("year");
if (yearElement) yearElement.textContent = new Date().getFullYear();


// ==================================
// TOAST
// ==================================

const addButton = document.getElementById("addFeature");
const toast = document.getElementById("toast");
let toastTimeout;

if (addButton && toast) {
    addButton.addEventListener("click", () => {
        toast.classList.add("show");
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => toast.classList.remove("show"), 2500);
    });
}


// ==================================
// PROFILE SETTINGS DROPDOWN
// ==================================

const profileControl = document.querySelector(".profile-control");
const profileButton = document.getElementById("profileButton");
const profileMenu = document.getElementById("profileMenu");

function setProfileMenuOpen(isOpen) {
    if (!profileButton || !profileMenu) return;
    profileMenu.hidden = !isOpen;
    profileButton.setAttribute("aria-expanded", String(isOpen));

    if (isOpen) {
        document.getElementById("blurSlider")?.focus({ preventScroll: true });
    }
}

if (profileControl && profileButton && profileMenu) {
    profileButton.addEventListener("click", () => {
        setProfileMenuOpen(profileButton.getAttribute("aria-expanded") !== "true");
    });

    document.addEventListener("pointerdown", (event) => {
        if (!profileControl.contains(event.target)) setProfileMenuOpen(false);
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" &&
            profileButton.getAttribute("aria-expanded") === "true") {
            setProfileMenuOpen(false);
            profileButton.focus();
        }
    });
}


// ==================================
// SAFE LOCAL PREVIEW STORAGE
// ==================================

const BLUR_STORAGE_KEY = "saibros-card-blur";
const ORDER_STORAGE_KEY = "saibros-workspace-order-preview-v1";
const STYLE_STORAGE_KEY = "saibros-tile-style-preview-v1";

function readStorage(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : JSON.parse(value);
    } catch (error) {
        return fallback;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        return false;
    }
}

function removeStorage(key) {
    try {
        localStorage.removeItem(key);
    } catch (error) {
        // The active preview can still be reset for this session.
    }
}


// ==================================
// GLOBAL CARD BLUR
// ==================================

const blurSlider = document.getElementById("blurSlider");
const blurValue = document.getElementById("blurValue");
const rootElement = document.documentElement;
const DEFAULT_BLUR = 26;

function applyCardBlur(value, save = true) {
    const blur = Math.min(40, Math.max(1, Number(value)));
    if (!Number.isFinite(blur)) return;

    rootElement.style.setProperty("--card-blur", blur + "px");

    if (blurValue) {
        blurValue.value = blur + "px";
        blurValue.textContent = blur + "px";
    }

    if (blurSlider) blurSlider.value = String(blur);

    if (save) {
        try {
            localStorage.setItem(BLUR_STORAGE_KEY, String(blur));
        } catch (error) {
            // Keep the active-session value if storage is unavailable.
        }
    }
}

let savedBlur = DEFAULT_BLUR;
try {
    const storedBlur = localStorage.getItem(BLUR_STORAGE_KEY);
    if (storedBlur !== null && storedBlur.trim() !== "") {
        const parsed = Number(storedBlur);
        if (Number.isFinite(parsed)) savedBlur = Math.min(40, Math.max(1, parsed));
    }
} catch (error) {
    // Use default.
}
applyCardBlur(savedBlur, false);

blurSlider?.addEventListener("input", (event) => {
    applyCardBlur(event.target.value);
});


// ==================================
// TILE IDENTITIES AND REORDERING
// ==================================

const dashboard = document.querySelector(".dashboard");
const ORDER = ["media", "nex", "notes", "status", "letter", "beta"];
const TILE_NAMES = {
    media: "Media",
    nex: "NEX",
    notes: "Notes",
    letter: "Letter",
    status: "Status",
    beta: "NEX Beta"
};

function getCardsInOrder() {
    return dashboard
        ? Array.from(dashboard.querySelectorAll(".app-card[data-app-id]"))
        : [];
}

function getCardById(id) {
    return getCardsInOrder().find((card) => card.dataset.appId === id);
}

function applyTileOrder(order) {
    if (!dashboard || !Array.isArray(order)) return;

    const cardsById = new Map(
        getCardsInOrder().map((card) => [card.dataset.appId, card])
    );

    if (order.length !== ORDER.length ||
        new Set(order).size !== ORDER.length ||
        !ORDER.every((id) => order.includes(id)) ||
        !order.every((id) => cardsById.has(id))) {
        return;
    }

    dashboard.replaceChildren(...order.map((id) => cardsById.get(id)));
}

let initialTileOrder = getCardsInOrder().map((card) => card.dataset.appId);
let currentTileOrder = [...initialTileOrder];

const savedOrder = readStorage(ORDER_STORAGE_KEY, null);
if (savedOrder) {
    applyTileOrder(savedOrder);
    currentTileOrder = getCardsInOrder().map((card) => card.dataset.appId);
}

const swapTileA = document.getElementById("swapTileA");
const swapTileB = document.getElementById("swapTileB");
const swapTilesButton = document.getElementById("swapTiles");
const previewStatus = document.getElementById("previewStatus");

function announcePreview(message) {
    if (previewStatus) previewStatus.textContent = message;
}

swapTilesButton?.addEventListener("click", () => {
    const first = swapTileA?.value;
    const second = swapTileB?.value;

    if (!first || !second || first === second) {
        announcePreview("Choose two different tiles to swap.");
        return;
    }

    const order = getCardsInOrder().map((card) => card.dataset.appId);
    const firstIndex = order.indexOf(first);
    const secondIndex = order.indexOf(second);

    if (firstIndex < 0 || secondIndex < 0) {
        announcePreview("The selected tiles could not be found.");
        return;
    }

    [order[firstIndex], order[secondIndex]] = [order[secondIndex], order[firstIndex]];
    applyTileOrder(order);
    currentTileOrder = order;
    writeStorage(ORDER_STORAGE_KEY, order);

    announcePreview(TILE_NAMES[first] + " and " + TILE_NAMES[second] +
        " swapped in your local preview.");
});


// ==================================
// PER-TILE COLOUR AND GLASS OPACITY
// ==================================

const styleTile = document.getElementById("styleTile");
const tileColour = document.getElementById("tileColour");
const tileOpacity = document.getElementById("tileOpacity");
const tileOpacityValue = document.getElementById("tileOpacityValue");
const tileTransparency = document.getElementById("tileTransparency");

const DEFAULT_TILE_STYLES = {
    media:  { color: "#367fc2", opacity: 32 },
    nex:    { color: "#7355e6", opacity: 34 },
    notes:  { color: "#825eb5", opacity: 34 },
    letter: { color: "#a64f8c", opacity: 32 },
    status: { color: "#31939e", opacity: 32 },
    beta:   { color: "#2bff00", opacity: 20 }
};

// These are the permanent site defaults selected for the dashboard.
// Other saved local previews can still override them in that browser.
const PERMANENT_TILE_PREVIEWS = {
    media: { color: "#367fc2", opacity: 32 },
    beta:  { color: "#2bff00", opacity: 20 }
};

const storedTileStyles = readStorage(STYLE_STORAGE_KEY, {});
const validStoredTileStyles = storedTileStyles &&
    typeof storedTileStyles === "object" &&
    !Array.isArray(storedTileStyles)
    ? { ...storedTileStyles }
    : {};

// Promote the previously selected NEX Beta 23% preview to the confirmed 20% setting.
if (validStoredTileStyles.beta?.color?.toLowerCase() === "#2bff00" &&
    Number(validStoredTileStyles.beta.opacity) === 23) {
    validStoredTileStyles.beta = { ...PERMANENT_TILE_PREVIEWS.beta };
}

let tileStyles = { ...PERMANENT_TILE_PREVIEWS, ...validStoredTileStyles };

function normalizeTileStyle(id, value) {
    const fallback = DEFAULT_TILE_STYLES[id];
    if (!fallback) return null;

    const color = value && /^#[0-9a-f]{6}$/i.test(value.color)
        ? value.color
        : fallback.color;

    const parsedOpacity = Number(value?.opacity);
    const opacity = Number.isFinite(parsedOpacity)
        ? Math.min(80, Math.max(5, parsedOpacity))
        : fallback.opacity;

    return { color, opacity };
}

function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    return {
        r: parseInt(clean.slice(0, 2), 16),
        g: parseInt(clean.slice(2, 4), 16),
        b: parseInt(clean.slice(4, 6), 16)
    };
}

function rgba(hex, alpha) {
    const { r, g, b } = hexToRgb(hex);
    return "rgba(" + r + ", " + g + ", " + b + ", " + alpha.toFixed(3) + ")";
}

function applyTilePreview(id, style) {
    const card = getCardById(id);
    if (!card || !style) return;

    const alpha = style.opacity / 100;
    const hoverAlpha = Math.min(.88, alpha + .16);
    const endAlpha = alpha * .68;

    card.style.setProperty("--custom-fill-start", rgba(style.color, alpha));
    card.style.setProperty("--custom-fill-end", rgba(style.color, endAlpha));
    card.style.setProperty("--custom-fill-hover", rgba(style.color, hoverAlpha));
    card.style.setProperty("--custom-fill-hover-end", rgba(style.color, hoverAlpha * .72));
    card.style.setProperty("--custom-border", rgba(style.color, Math.min(.82, alpha + .22)));
    card.style.setProperty("--custom-border-hover", rgba(style.color, Math.min(.95, alpha + .40)));
    card.style.setProperty("--custom-glow", rgba(style.color, Math.min(.34, alpha * .62)));
    card.classList.add("custom-preview");
}

function updateOpacityReadout(value) {
    const opacity = Math.min(80, Math.max(5, Number(value)));
    const transparency = 100 - opacity;

    if (tileOpacityValue) {
        tileOpacityValue.value = opacity + "% fill";
        tileOpacityValue.textContent = opacity + "% fill";
    }

    if (tileTransparency) {
        tileTransparency.textContent =
            transparency + "% transparent · " + opacity + "% colour fill";
    }
}

function loadSelectedTileControls() {
    const id = styleTile?.value;
    if (!id || !DEFAULT_TILE_STYLES[id]) return;

    const style = normalizeTileStyle(id, tileStyles[id] || DEFAULT_TILE_STYLES[id]);
    tileColour.value = style.color;
    tileOpacity.value = String(style.opacity);
    updateOpacityReadout(style.opacity);
}

function previewSelectedTile() {
    const id = styleTile?.value;
    if (!id || !DEFAULT_TILE_STYLES[id]) return;

    const style = {
        color: tileColour.value,
        opacity: Number(tileOpacity.value)
    };

    tileStyles[id] = style;
    applyTilePreview(id, style);
    writeStorage(STYLE_STORAGE_KEY, tileStyles);

    announcePreview(TILE_NAMES[id] + " preview updated · " +
        (100 - style.opacity) + "% transparent.");
}

styleTile?.addEventListener("change", loadSelectedTileControls);

tileColour?.addEventListener("input", previewSelectedTile);

tileOpacity?.addEventListener("input", () => {
    updateOpacityReadout(tileOpacity.value);
    previewSelectedTile();
});

// Restore previously previewed appearances on this browser.
Object.entries(tileStyles).forEach(([id, value]) => {
    const style = normalizeTileStyle(id, value);
    if (style) {
        tileStyles[id] = style;
        applyTilePreview(id, style);
    }
});
writeStorage(STYLE_STORAGE_KEY, tileStyles);
loadSelectedTileControls();


// ==================================
// RESET LOCAL PREVIEW
// ==================================

const resetPreviewButton = document.getElementById("resetPreview");

resetPreviewButton?.addEventListener("click", () => {
    removeStorage(ORDER_STORAGE_KEY);
    removeStorage(STYLE_STORAGE_KEY);

    applyTileOrder(initialTileOrder);
    currentTileOrder = [...initialTileOrder];
    tileStyles = {
        media: { ...PERMANENT_TILE_PREVIEWS.media },
        beta: { ...PERMANENT_TILE_PREVIEWS.beta }
    };

    getCardsInOrder().forEach((card) => {
        card.classList.remove("custom-preview");
        [
            "--custom-fill-start",
            "--custom-fill-end",
            "--custom-fill-hover",
            "--custom-fill-hover-end",
            "--custom-border",
            "--custom-border-hover",
            "--custom-glow"
        ].forEach((property) => card.style.removeProperty(property));
    });

    Object.entries(tileStyles).forEach(([id, style]) => applyTilePreview(id, style));
    writeStorage(STYLE_STORAGE_KEY, tileStyles);

    if (swapTileA) swapTileA.value = "media";
    if (swapTileB) swapTileB.value = "beta";
    if (styleTile) styleTile.value = "media";

    loadSelectedTileControls();
    announcePreview("Preview reset. Original card order and colours restored.");
});


// ==================================
// POINTER-TRACKING CARD GLOW
// ==================================

function attachCardSpotlight(card) {
    card.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") return;

        const bounds = card.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;

        const x = event.clientX - bounds.left;
        const y = event.clientY - bounds.top;

        card.style.setProperty("--pointer-x", (x / bounds.width) * 100 + "%");
        card.style.setProperty("--pointer-y", (y / bounds.height) * 100 + "%");
        card.classList.add("is-pointer-active");
    });

    card.addEventListener("pointerleave", () => {
        card.classList.remove("is-pointer-active");
    });
}

getCardsInOrder().forEach(attachCardSpotlight);


// ==================================
// VIDEO BACKGROUND FALLBACK
// ==================================

const video = document.querySelector(".background-video");

if (video) {
    video.addEventListener("error", () => {
        video.style.display = "none";
    });

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            video.pause();
        } else {
            video.play().catch(() => {
                // Autoplay may be restricted by the browser.
            });
        }
    });
}
