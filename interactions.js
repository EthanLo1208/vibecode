const popup = document.getElementById("info-popup");
const popupTitle = document.getElementById("popup-title");
const popupBody = document.getElementById("popup-body");
const popupClose = document.getElementById("popup-close");
const tooltip = document.getElementById("tooltip");

let activePopup = null;

const HOTSPOTS = [
  { key: "atmosphere", x: 0, y: 0, w: 1100, h: 90 },
  { key: "volcano", x: 20, y: 25, w: 115, h: 130 },
  { key: "exposed_rock", x: 140, y: 55, w: 220, h: 95 },
  { key: "rivers", x: 360, y: 110, w: 160, h: 40 },
  { key: "surface_ocean", x: 520, y: 90, w: 580, h: 110 },
  { key: "deep_ocean", x: 520, y: 200, w: 580, h: 180 },
  { key: "seafloor", x: 520, y: 380, w: 580, h: 40 },
  { key: "sedimentary_rock", x: 0, y: 200, w: 520, h: 200 },
  { key: "fossil_fuels", x: 140, y: 250, w: 130, h: 65 },
  { key: "mantle", x: 0, y: 420, w: 1100, h: 180 },
  { key: "subduction_zone", x: 440, y: 370, w: 100, h: 140 }
];

function createHotspots() {
  const container = document.getElementById("canvas-container");
  HOTSPOTS.forEach(h => {
    const div = document.createElement("div");
    div.className = "hotspot";
    div.dataset.key = h.key;
    div.style.left = (h.x / CANVAS_W * 100) + "%";
    div.style.top = (h.y / CANVAS_H * 100) + "%";
    div.style.width = (h.w / CANVAS_W * 100) + "%";
    div.style.height = (h.h / CANVAS_H * 100) + "%";

    div.addEventListener("mouseenter", handleHotspotHover);
    div.addEventListener("mouseleave", handleHotspotLeave);
    div.addEventListener("click", handleHotspotClick);
    container.appendChild(div);
  });

  // Zoom button overlay that sits above hotspots
  const zoomBar = document.createElement("div");
  zoomBar.id = "zoom-bar";
  zoomBar.style.cssText = "position:absolute;bottom:0;left:0;width:100%;height:15%;z-index:20;cursor:pointer;";
  zoomBar.addEventListener("click", function(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;
    handleCanvasClick({ clientX: e.clientX, clientY: e.clientY });
    e.stopPropagation();
  });
  container.appendChild(zoomBar);
}

function updateHotspotsVisibility() {
  const hotspots = document.querySelectorAll(".hotspot");
  hotspots.forEach(h => {
    h.style.display = zoomMode ? "none" : "";
  });
}

function handleHotspotHover(e) {
  const key = e.target.dataset.key;
  const reservoir = RESERVOIRS[key];
  if (!reservoir) return;

  e.target.style.backgroundColor = "rgba(61, 139, 122, 0.12)";
  e.target.style.borderColor = "rgba(61, 139, 122, 0.4)";

  showTooltip(reservoir.name, e);
}

function handleHotspotLeave(e) {
  e.target.style.backgroundColor = "transparent";
  e.target.style.borderColor = "transparent";
  hideTooltip();
}

function handleHotspotClick(e) {
  const key = e.target.dataset.key;
  const reservoir = RESERVOIRS[key];
  if (!reservoir) return;

  hideTooltip();
  showPopup(reservoir);
}

function showTooltip(text, event) {
  tooltip.textContent = text;
  tooltip.style.display = "block";

  const rect = event.target.getBoundingClientRect();
  const tooltipRect = tooltip.getBoundingClientRect();

  let left = rect.left + rect.width / 2 - tooltipRect.width / 2;
  let top = rect.top - tooltipRect.height - 8;

  if (top < 0) top = rect.bottom + 8;
  if (left < 0) left = 8;
  if (left + tooltipRect.width > window.innerWidth) {
    left = window.innerWidth - tooltipRect.width - 8;
  }

  tooltip.style.left = left + "px";
  tooltip.style.top = top + "px";
}

function hideTooltip() {
  tooltip.style.display = "none";
}

function showPopup(reservoir) {
  popupTitle.textContent = reservoir.name;
  let content = reservoir.description;
  if (reservoir.carbon !== null) {
    content += `\n\nCarbon stored: ${formatCarbon(reservoir.carbon)}`;
  }
  popupBody.textContent = content;
  popup.classList.add("visible");
  activePopup = reservoir;
}

function closePopup() {
  popup.classList.remove("visible");
  activePopup = null;
}

popupClose.addEventListener("click", closePopup);

popup.addEventListener("click", function (e) {
  if (e.target === popup) closePopup();
});

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") closePopup();
});

function initControls() {
  const speedSlider = document.getElementById("speed-slider");
  const speedValue = document.getElementById("speed-value");
  speedSlider.addEventListener("input", function () {
    const val = parseFloat(this.value);
    setSimulationSpeed(val);
    speedValue.textContent = val.toFixed(1) + "x";
  });

  const volcanicSlider = document.getElementById("volcanic-slider");
  const volcanicValue = document.getElementById("volcanic-value");
  volcanicSlider.addEventListener("input", function () {
    const val = parseFloat(this.value);
    setVolcanicActivity(val);
    volcanicValue.textContent = val.toFixed(1) + "x";
    updateBalanceIndicator();
  });

  const weatheringSlider = document.getElementById("weathering-slider");
  const weatheringValue = document.getElementById("weathering-value");
  weatheringSlider.addEventListener("input", function () {
    const val = parseFloat(this.value);
    setWeatheringRate(val);
    weatheringValue.textContent = val.toFixed(1) + "x";
    updateBalanceIndicator();
  });

  const pauseBtn = document.getElementById("pause-btn");
  pauseBtn.addEventListener("click", function () {
    const paused = togglePause();
    this.textContent = paused ? "Resume" : "Pause";
  });

  const resetBtn = document.getElementById("reset-btn");
  resetBtn.addEventListener("click", function () {
    resetSimulation();
    speedSlider.value = 1;
    speedValue.textContent = "1.0x";
    volcanicSlider.value = 1;
    volcanicValue.textContent = "1.0x";
    weatheringSlider.value = 1;
    weatheringValue.textContent = "1.0x";
    document.getElementById("pause-btn").textContent = "Pause";
    updateBalanceIndicator();
  });

  updateBalanceIndicator();
}

function updateBalanceIndicator() {
  const indicator = document.getElementById("balance-indicator");
  const label = document.getElementById("balance-label");
  const volcanicOut = 0.1 * volcanicMultiplier;
  const weatheringIn = 0.13 * weatheringMultiplier;
  const net = volcanicOut - weatheringIn;

  if (Math.abs(net) < 0.01) {
    indicator.style.background = "#3D8B7A";
    label.textContent = "CO₂ Balance: Stable";
  } else if (net > 0) {
    indicator.style.background = "#C67B5C";
    label.textContent = "CO₂ Balance: Rising (+" + (net * 1000).toFixed(0) + " MtC/yr)";
  } else {
    indicator.style.background = "#5B9BD5";
    label.textContent = "CO₂ Balance: Falling (" + (net * 1000).toFixed(0) + " MtC/yr)";
  }
}

document.addEventListener("DOMContentLoaded", function () {
  createHotspots();
  initControls();
});
