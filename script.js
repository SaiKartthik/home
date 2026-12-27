// ==================================
// CURRENT YEAR
// ==================================

const yearElement = document.getElementById("year");

if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}


// ==================================
// ADD APPLICATION NOTIFICATION
// ==================================

const addButton = document.getElementById("addFeature");
const toast = document.getElementById("toast");

let toastTimeout;

if (addButton && toast) {
    addButton.addEventListener("click", () => {
        toast.classList.add("show");

        clearTimeout(toastTimeout);

        toastTimeout = setTimeout(() => {
            toast.classList.remove("show");
        }, 2500);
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
        const blurSlider = document.getElementById("blurSlider");
        blurSlider?.focus({ preventScroll: true });
    }
}

if (profileControl && profileButton && profileMenu) {
    profileButton.addEventListener("click", () => {
        const isOpen = profileButton.getAttribute("aria-expanded") === "true";
        setProfileMenuOpen(!isOpen);
    });

    document.addEventListener("pointerdown", (event) => {
        if (!profileControl.contains(event.target)) {
            setProfileMenuOpen(false);
        }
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
// LIVE CARD BLUR SLIDER
// ==================================

const blurSlider = document.getElementById("blurSlider");
const blurValue = document.getElementById("blurValue");
const rootElement = document.documentElement;
const BLUR_STORAGE_KEY = "saibros-card-blur";
const DEFAULT_BLUR = 22;

function applyCardBlur(value, save = true) {
    const blur = Math.min(40, Math.max(0, Number(value)));

    if (!Number.isFinite(blur)) return;

    rootElement.style.setProperty("--card-blur", blur + "px");

    if (blurValue) {
        blurValue.value = blur + "px";
        blurValue.textContent = blur + "px";
    }

    if (blurSlider) {
        blurSlider.value = String(blur);
    }

    if (save) {
        try {
            localStorage.setItem(BLUR_STORAGE_KEY, String(blur));
        } catch (error) {
            // The current-session setting still works if storage is unavailable.
        }
    }
}

let savedBlur = DEFAULT_BLUR;

try {
    const storedBlur = localStorage.getItem(BLUR_STORAGE_KEY);

    if (storedBlur !== null && storedBlur.trim() !== "") {
        const parsedBlur = Number(storedBlur);

        if (Number.isFinite(parsedBlur)) {
            savedBlur = Math.min(40, Math.max(0, parsedBlur));
        }
    }
} catch (error) {
    // Use the default blur when browser storage is unavailable.
}

applyCardBlur(savedBlur, false);

blurSlider?.addEventListener("input", (event) => {
    applyCardBlur(event.target.value);
});


// ==================================
// POINTER-TRACKING CARD GLOW
// ==================================

const applicationCards = document.querySelectorAll(".app-card");

applicationCards.forEach((card) => {
    card.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") return;

        const bounds = card.getBoundingClientRect();
        const x = event.clientX - bounds.left;
        const y = event.clientY - bounds.top;

        card.style.setProperty("--pointer-x", (x / bounds.width) * 100 + "%");
        card.style.setProperty("--pointer-y", (y / bounds.height) * 100 + "%");
        card.classList.add("is-pointer-active");
    });

    card.addEventListener("pointerleave", () => {
        card.classList.remove("is-pointer-active");
    });
});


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
