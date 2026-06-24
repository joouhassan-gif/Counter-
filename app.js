// Select DOM Elements
const displayTitle = document.getElementById("display-title");
const displaySubtitle = document.getElementById("display-subtitle");
const timerGrid = document.getElementById("timer-grid");
const completedView = document.getElementById("completed-view");
const resetBtn = document.getElementById("reset-timer");

// Settings elements
const openSettingsBtn = document.getElementById("open-settings");
const closeSettingsBtn = document.getElementById("close-settings");
const settingsOverlay = document.getElementById("settings-overlay");
const settingsPanel = document.getElementById("settings-panel");
const inputTitle = document.getElementById("input-title");
const inputDate = document.getElementById("input-date");
const saveSettingsBtn = document.getElementById("save-settings");
const themeBtns = document.querySelectorAll(".theme-btn");

// Timer unit element references
const elements = {
  months: document.getElementById("months"),
  weeks: document.getElementById("weeks"),
  days: document.getElementById("days"),
  hours: document.getElementById("hours"),
  minutes: document.getElementById("minutes"),
  seconds: document.getElementById("seconds"),
};

const rings = {
  months: document.getElementById("ring-months"),
  weeks: document.getElementById("ring-weeks"),
  days: document.getElementById("ring-days"),
  hours: document.getElementById("ring-hours"),
  minutes: document.getElementById("ring-minutes"),
  seconds: document.getElementById("ring-seconds"),
};

// Tree elements
const treeImg = document.getElementById("tree");
const progressText = document.getElementById("progressText");
const progressFill = document.getElementById("progress-fill");
const treePanel = document.getElementById("tree-stage-panel");

// Preload Tree stage images to prevent flickering on swap
const treeImageFiles = ["tree1.png", "tree2.png", "tree3.png", "tree4.png", "tree5.png", "tree6.png"];
treeImageFiles.forEach(src => {
  const img = new Image();
  img.src = src;
});

// State Variables
let targetDate = null;
let startDate = null;
let countdownTitle = "365 Day Countdown";
let currentTheme = "midnight";
let countdownMode = "total"; // "total" or "split"
let timerInterval = null;

// SVG Ring Circumference constant (2 * PI * r) where r = 40
const RING_CIRCUMFERENCE = 251.327;

// --- Confetti Engine ---
const canvas = document.getElementById("confetti-canvas");
const ctx = canvas.getContext("2d");
let confettiActive = false;
let confettiParticles = [];
const colors = [
  "#f43f5e", "#3b82f6", "#14b8a6", "#f59e0b", 
  "#a855f7", "#ec4899", "#10b981", "#ff007f"
];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

class ConfettiParticle {
  constructor() {
    this.x = Math.random() * canvas.width;
    this.y = Math.random() * -canvas.height - 20;
    this.size = Math.random() * 8 + 6;
    this.color = colors[Math.floor(Math.random() * colors.length)];
    this.speedX = Math.random() * 4 - 2;
    this.speedY = Math.random() * 5 + 4;
    this.rotation = Math.random() * 360;
    this.rotationSpeed = Math.random() * 4 - 2;
  }

  update() {
    this.x += this.speedX;
    this.y += this.speedY;
    this.rotation += this.rotationSpeed;

    // Check bounds
    if (this.y > canvas.height) {
      this.y = -20;
      this.x = Math.random() * canvas.width;
    }
  }

  draw() {
    ctx.save();
    ctx.translate(this.x + this.size / 2, this.y + this.size / 2);
    ctx.rotate((this.rotation * Math.PI) / 180);
    ctx.fillStyle = this.color;
    ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
    ctx.restore();
  }
}

function startConfetti() {
  if (confettiActive) return;
  confettiActive = true;
  confettiParticles = Array.from({ length: 120 }, () => new ConfettiParticle());
  animateConfetti();
}

function stopConfetti() {
  confettiActive = false;
}

function animateConfetti() {
  if (!confettiActive && confettiParticles.length === 0) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  confettiParticles.forEach((p, idx) => {
    p.update();
    p.draw();
  });

  if (!confettiActive) {
    // Gracefully fade out and remove particles
    confettiParticles = confettiParticles.filter(p => p.y < canvas.height - 20);
  }

  requestAnimationFrame(animateConfetti);
}

// --- Dynamic Font Size Adjustment ---
function setBoxValue(unit, value) {
  const el = elements[unit];
  if (!el) return;

  const strVal = value.toLocaleString();
  el.textContent = strVal;

  // Dynamically shrink text if it's too long to fit inside the circle
  if (strVal.length > 7) {
    el.style.fontSize = "0.95rem";
  } else if (strVal.length > 5) {
    el.style.fontSize = "1.2rem";
  } else if (strVal.length > 3) {
    el.style.fontSize = "1.5rem";
  } else {
    el.style.fontSize = "1.8rem";
  }
}

// --- Load and Apply Themes ---
function applyTheme(themeName) {
  currentTheme = themeName;
  document.documentElement.setAttribute("data-theme", themeName);
  
  // Update active state in UI
  themeBtns.forEach(btn => {
    if (btn.getAttribute("data-theme-name") === themeName) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });
}

// --- Settings Management ---
function loadSettings() {
  const storedTitle = localStorage.getItem("countdown_title");
  const storedTarget = localStorage.getItem("countdown_target");
  const storedStart = localStorage.getItem("countdown_start");
  const storedTheme = localStorage.getItem("countdown_theme");
  const storedMode = localStorage.getItem("countdown_mode");

  if (storedTitle) countdownTitle = storedTitle;
  if (storedTheme) applyTheme(storedTheme);
  if (storedMode) countdownMode = storedMode;

  if (storedTarget) {
    targetDate = new Date(storedTarget);
    startDate = storedStart ? new Date(storedStart) : new Date();
  } else {
    // Default: 365 Days Countdown
    resetToDefault();
  }
}

function saveSettings(title, targetStr, themeName) {
  countdownTitle = title || "365 Day Countdown";
  targetDate = new Date(targetStr);
  startDate = new Date(); // Reset start date to now
  
  localStorage.setItem("countdown_title", countdownTitle);
  localStorage.setItem("countdown_target", targetDate.toISOString());
  localStorage.setItem("countdown_start", startDate.toISOString());
  localStorage.setItem("countdown_theme", themeName);
  
  applyTheme(themeName);
  stopConfetti();
  
  displayTitle.textContent = countdownTitle;
  initTimer();
}

function resetToDefault() {
  countdownTitle = "365 Day Countdown";
  startDate = new Date();
  targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + 365);

  localStorage.setItem("countdown_title", countdownTitle);
  localStorage.setItem("countdown_target", targetDate.toISOString());
  localStorage.setItem("countdown_start", startDate.toISOString());
  localStorage.setItem("countdown_theme", "midnight");
  
  applyTheme("midnight");
  stopConfetti();

  displayTitle.textContent = countdownTitle;
  initTimer();
}

// --- Dynamic Tree Growth Display ---
function setTreeProgress(progress, remainingSeconds) {
  // Show elapsed % with enough decimal places to visibly tick every second
  const secondsPerPercent = (targetDate - startDate) / 1000 / 100;
  const decimals = secondsPerPercent > 1 ? 6 : 2;
  const pctText = progress.toFixed(decimals);

  // Also show total seconds remaining ticking live
  const rmText = remainingSeconds !== undefined
    ? ` — ${remainingSeconds.toLocaleString()}s left`
    : '';

  if (progressText) progressText.textContent = `${pctText}%${rmText}`;
  if (progressFill) progressFill.style.width = `${progress}%`;

  let targetSrc = "tree1.png";
  if (progress >= 90) {
    targetSrc = "tree6.png";
  } else if (progress >= 70) {
    targetSrc = "tree5.png";
  } else if (progress >= 50) {
    targetSrc = "tree4.png";
  } else if (progress >= 30) {
    targetSrc = "tree3.png";
  } else if (progress >= 15) {
    targetSrc = "tree2.png";
  }

  if (treeImg) {
    const currentSrc = treeImg.getAttribute("src");
    if (currentSrc !== targetSrc) {
      treeImg.style.opacity = 0;
      setTimeout(() => {
        treeImg.setAttribute("src", targetSrc);
        treeImg.style.opacity = 1;
      }, 400);
    }
  }
}

// --- Countdown Logic ---
function updateCountdown() {
  const now = new Date();
  const diff = targetDate - now;

  if (diff <= 0) {
    // Timer Completed State
    clearInterval(timerInterval);
    timerGrid.style.display = "none";
    completedView.style.display = "block";
    displaySubtitle.textContent = "Celebration Time!";
    startConfetti();
    setTreeProgress(100);
    
    // Set all elements to 0
    Object.keys(elements).forEach(unit => {
      setBoxValue(unit, 0);
      if (rings[unit]) rings[unit].style.strokeDashoffset = RING_CIRCUMFERENCE;
    });
    return;
  }

  // Ensure active layout is visible
  timerGrid.style.display = "grid";
  completedView.style.display = "none";
  displaySubtitle.textContent = "Time Remaining";

  const totalSeconds = Math.floor(diff / 1000);
  const totalDuration = targetDate - startDate;
  const elapsed = now - startDate;
  
  // Calculate and update tree growth progress
  let progress = totalDuration > 0 ? (elapsed / totalDuration) * 100 : 100;
  if (progress < 0) progress = 0;
  if (progress > 100) progress = 100;
  setTreeProgress(progress, Math.floor(diff / 1000));

  // Calculations for Totals (mode: total)
  const totals = {
    months: Math.floor(totalSeconds / (30 * 24 * 60 * 60)),
    weeks: Math.floor(totalSeconds / (7 * 24 * 60 * 60)),
    days: Math.floor(totalSeconds / (24 * 60 * 60)),
    hours: Math.floor(totalSeconds / 3600),
    minutes: Math.floor(totalSeconds / 60),
    seconds: totalSeconds
  };

  // Max values for relative progress computation
  const maxSecondsTotal = Math.max(Math.floor(totalDuration / 1000), 1);
  const maxValues = {
    months: Math.max(Math.floor(totalDuration / (30 * 24 * 60 * 60 * 1000)), 1),
    weeks: Math.max(Math.floor(totalDuration / (7 * 24 * 60 * 60 * 1000)), 1),
    days: Math.max(Math.floor(totalDuration / (24 * 60 * 60 * 1000)), 1),
    hours: Math.max(Math.floor(totalDuration / (3600 * 1000)), 1),
    minutes: Math.max(Math.floor(totalDuration / (60 * 1000)), 1),
    seconds: maxSecondsTotal
  };

  // Update UI values & progress rings
  Object.keys(elements).forEach(unit => {
    const value = totals[unit];
    setBoxValue(unit, value);

    // Calculate ring offset based on total remaining vs initial total duration
    if (rings[unit]) {
      const maxVal = maxValues[unit];
      const ratio = Math.min(value / maxVal, 1);
      const offset = RING_CIRCUMFERENCE * (1 - ratio);
      rings[unit].style.strokeDashoffset = offset;
    }
  });
}

function initTimer() {
  if (timerInterval) clearInterval(timerInterval);
  updateCountdown();
  timerInterval = setInterval(updateCountdown, 1000);
}

// --- Event Handlers & Modal Logic ---
function openModal() {
  inputTitle.value = countdownTitle;
  
  // Format target date for datetime-local input (YYYY-MM-DDTHH:MM)
  const tzOffset = targetDate.getTimezoneOffset() * 60000;
  const localISOTime = (new Date(targetDate - tzOffset)).toISOString().slice(0, 16);
  inputDate.value = localISOTime;

  settingsOverlay.classList.add("open");
  settingsPanel.classList.add("open");
}

function closeModal() {
  settingsOverlay.classList.remove("open");
  settingsPanel.classList.remove("open");
}

// Register Listeners
openSettingsBtn.addEventListener("click", openModal);
closeSettingsBtn.addEventListener("click", closeModal);
settingsOverlay.addEventListener("click", closeModal);

// Theme selectors
themeBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    const themeName = btn.getAttribute("data-theme-name");
    applyTheme(themeName);
  });
});

// Save settings form
saveSettingsBtn.addEventListener("click", () => {
  const title = inputTitle.value.trim();
  const dateVal = inputDate.value;

  if (!dateVal) {
    alert("Please select a target date and time.");
    return;
  }

  const newTargetDate = new Date(dateVal);
  if (newTargetDate <= new Date()) {
    alert("Please select a future target date and time.");
    return;
  }

  saveSettings(title, dateVal, currentTheme);
  closeModal();
});

// Reset timer to default 365 days
resetBtn.addEventListener("click", () => {
  resetToDefault();
});

// Load everything on start
loadSettings();
displayTitle.textContent = countdownTitle;
initTimer();
