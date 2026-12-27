
// ==================================
// CURRENT YEAR
// ==================================

document.getElementById("year").textContent =
    new Date().getFullYear();


// ==================================
// ADD APPLICATION NOTIFICATION
// ==================================

const addButton = document.getElementById("addFeature");
const toast = document.getElementById("toast");

let toastTimeout;

addButton.addEventListener("click", () => {

    toast.classList.add("show");

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);

});


// ==================================
// VIDEO BACKGROUND FALLBACK
// ==================================

const video = document.querySelector(".background-video");

video.addEventListener("error", () => {

    video.style.display = "none";

});


// ==================================
// PAUSE VIDEO WHEN TAB IS HIDDEN
// ==================================

document.addEventListener("visibilitychange", () => {

    if (document.hidden) {
        video.pause();
    } else {
        video.play().catch(() => {});
    }

});
