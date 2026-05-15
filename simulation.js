const canvas = document.getElementById("simulation-canvas");
const ctx = canvas.getContext("2d");

const CANVAS_W = 1100;
const CANVAS_H = 600;
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

let simulationSpeed = 1;
let volcanicMultiplier = 1;
let weatheringMultiplier = 1;
let isPaused = false;
let elapsedMy = 0;
let lastTimestamp = 0;

let atmosphericCO2 = 720;
const BASE_CO2 = 720;
const MIN_CO2 = 180;
const MAX_CO2 = 2400;

let simTime = 0;

let eruptionParticles = [];
let raindrops = [];
let weatheringParticles = [];

let zoomMode = null; // null, "volcano", "forest"
let zoomTransition = 0; // 0 = full out, 1 = full in

function getCO2Fraction() {
  return (atmosphericCO2 - MIN_CO2) / (MAX_CO2 - MIN_CO2);
}

function getTemperatureAnomaly() {
  return (atmosphericCO2 - BASE_CO2) / 300;
}

/* ───── IR Radiation System ───── */

let irPhotons = [];
let solarPhotons = [];

function spawnSolarPhotons() {
  if (Math.random() < 0.12) {
    solarPhotons.push({
      x: 420 + Math.random() * 680,
      y: -5,
      vy: 60 + Math.random() * 30,
      size: 2,
      life: 1
    });
  }
}

function spawnIRPhotons() {
  if (Math.random() < 0.08 + getCO2Fraction() * 0.05) {
    const fromOcean = Math.random() < 0.5;
    irPhotons.push({
      x: fromOcean ? (540 + Math.random() * 540) : (20 + Math.random() * 480),
      y: fromOcean ? 90 : 145,
      vy: -(40 + Math.random() * 25),
      vx: (Math.random() - 0.5) * 8,
      size: 2,
      life: 1,
      absorbed: false,
      bounced: false,
      glowTimer: 0
    });
  }
}

function updateSolarPhotons(dt) {
  for (let i = solarPhotons.length - 1; i >= 0; i--) {
    const p = solarPhotons[i];
    p.y += p.vy * dt;
    if (p.y > 150) {
      solarPhotons.splice(i, 1);
    }
  }
}

function updateIRPhotons(dt) {
  const co2f = getCO2Fraction();
  for (let i = irPhotons.length - 1; i >= 0; i--) {
    const p = irPhotons[i];

    if (!p.bounced && p.y < 85 && p.y > 5) {
      for (let j = 0; j < co2Molecules.length; j++) {
        const m = co2Molecules[j];
        const bobY = m.y + Math.sin(m.phase) * 3;
        const dx = p.x - m.x;
        const dy = p.y - bobY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 12) {
          const absorbChance = 0.15 + co2f * 0.55;
          if (Math.random() < absorbChance) {
            p.bounced = true;
            p.vy = Math.abs(p.vy) * (0.6 + Math.random() * 0.4);
            p.vx = (Math.random() - 0.5) * 30;
            m.glowTimer = 1.0;
            break;
          }
        }
      }
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (p.y < -10 || p.y > 160 || p.x < -20 || p.x > CANVAS_W + 20) {
      irPhotons.splice(i, 1);
    }
  }
}

function drawSolarPhotons() {
  solarPhotons.forEach(p => {
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = "#FFD740";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y - 8);
    ctx.stroke();
    ctx.fillStyle = "#FFD740";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawIRPhotons() {
  irPhotons.forEach(p => {
    const color = p.bounced ? "#FF4500" : "#FF6B35";
    const alpha = p.bounced ? 0.8 : 0.5;
    ctx.globalAlpha = alpha;

    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    const dirY = p.vy > 0 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - p.vx * 0.08, p.y - dirY * 8);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();

    if (p.bounced) {
      ctx.fillStyle = `rgba(255, 69, 0, 0.2)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.globalAlpha = 1;
}

/* ───── Eruption Particles ───── */

function spawnEruptionParticles() {
  const rate = volcanicMultiplier * 0.6;
  if (Math.random() < rate * 0.15) {
    const count = Math.floor(1 + volcanicMultiplier * 1.5);
    for (let i = 0; i < count; i++) {
      eruptionParticles.push({
        x: 75 + (Math.random() - 0.5) * 12,
        y: 28,
        vx: (Math.random() - 0.5) * 30 * volcanicMultiplier,
        vy: -20 - Math.random() * 40 * volcanicMultiplier,
        life: 1,
        decay: 0.008 + Math.random() * 0.015,
        size: 2 + Math.random() * 3,
        type: Math.random() < 0.4 ? "ember" : "ash"
      });
    }
  }
}

function updateEruptionParticles(dt) {
  for (let i = eruptionParticles.length - 1; i >= 0; i--) {
    const p = eruptionParticles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 40 * dt;
    p.vx *= 0.99;
    p.life -= p.decay;
    if (p.life <= 0) eruptionParticles.splice(i, 1);
  }
}

function drawEruptionParticles() {
  eruptionParticles.forEach(p => {
    if (p.type === "ember") {
      ctx.fillStyle = `rgba(255, ${Math.floor(120 + p.life * 100)}, 30, ${p.life * 0.9})`;
    } else {
      ctx.fillStyle = `rgba(100, 90, 80, ${p.life * 0.5})`;
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    ctx.fill();
  });
}

/* ───── Rain System ───── */

function spawnRain() {
  const rate = weatheringMultiplier;
  const count = Math.floor(rate * 2);
  for (let i = 0; i < count; i++) {
    if (Math.random() < rate * 0.3) {
      raindrops.push({
        x: 140 + Math.random() * 240,
        y: 40 + Math.random() * 20,
        speed: 120 + Math.random() * 80,
        length: 6 + Math.random() * 8,
        opacity: 0.15 + Math.random() * 0.25
      });
    }
  }
}

function updateRain(dt) {
  for (let i = raindrops.length - 1; i >= 0; i--) {
    const r = raindrops[i];
    r.y += r.speed * dt;
    r.x -= 8 * dt;
    if (r.y > 150) {
      if (Math.random() < 0.3) {
        weatheringParticles.push({
          x: r.x, y: 148,
          vx: (Math.random() - 0.5) * 15,
          vy: -8 - Math.random() * 10,
          life: 1, size: 1.5
        });
      }
      raindrops.splice(i, 1);
    }
  }
  for (let i = weatheringParticles.length - 1; i >= 0; i--) {
    const p = weatheringParticles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 30 * dt;
    p.life -= 0.03;
    if (p.life <= 0) weatheringParticles.splice(i, 1);
  }
}

function drawRain() {
  if (weatheringMultiplier < 0.5) return;
  ctx.strokeStyle = `rgba(130, 180, 220, ${0.15 * weatheringMultiplier})`;
  ctx.lineWidth = 1;
  raindrops.forEach(r => {
    ctx.globalAlpha = r.opacity * Math.min(weatheringMultiplier, 1.5);
    ctx.beginPath();
    ctx.moveTo(r.x, r.y);
    ctx.lineTo(r.x - 2, r.y + r.length);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
  weatheringParticles.forEach(p => {
    ctx.fillStyle = `rgba(130, 180, 220, ${p.life * 0.4})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    ctx.fill();
  });
}

/* ───── Scene Drawing ───── */

function drawSky() {
  const co2f = getCO2Fraction();
  const r1 = Math.round(135 + co2f * 80);
  const g1 = Math.round(206 - co2f * 80);
  const b1 = Math.round(235 - co2f * 120);
  const r2 = Math.round(184 + co2f * 50);
  const g2 = Math.round(212 - co2f * 60);
  const b2 = Math.round(227 - co2f * 100);

  const grad = ctx.createLinearGradient(0, 0, 0, 90);
  grad.addColorStop(0, `rgb(${r1},${g1},${b1})`);
  grad.addColorStop(1, `rgb(${r2},${g2},${b2})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, 90);

  if (co2f > 0.3) {
    const hazeAlpha = (co2f - 0.3) * 0.25;
    ctx.fillStyle = `rgba(200, 140, 80, ${hazeAlpha})`;
    ctx.fillRect(0, 0, CANVAS_W, 90);
  }
}

function drawAtmosphereLabel() {
  const co2f = getCO2Fraction();
  ctx.fillStyle = `rgba(200, 120, 80, ${0.06 + co2f * 0.15})`;
  ctx.fillRect(0, 0, CANVAS_W, 90);

  ctx.font = "bold 13px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#1B3A4B";
  ctx.textAlign = "center";
  ctx.fillText("ATMOSPHERE", 550, 20);
  ctx.font = "11px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#4A6B7C";
  ctx.fillText(Math.round(atmosphericCO2) + " GtC CO₂", 550, 36);
  const co2ppm = Math.round(280 * (atmosphericCO2 / BASE_CO2));
  ctx.font = "10px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#7A8B9C";
  ctx.fillText("~" + co2ppm + " ppm", 550, 50);
}

function drawTemperatureGauge() {
  const tempA = getTemperatureAnomaly();
  const gaugeX = CANVAS_W - 50;
  const gaugeY = 15;
  const gaugeH = 60;
  const gaugeW = 8;

  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.beginPath();
  ctx.roundRect(gaugeX - 4, gaugeY - 4, gaugeW + 8, gaugeH + 8, 6);
  ctx.fill();

  const grad = ctx.createLinearGradient(0, gaugeY, 0, gaugeY + gaugeH);
  grad.addColorStop(0, "#C62828");
  grad.addColorStop(0.35, "#FF8F00");
  grad.addColorStop(0.5, "#4CAF50");
  grad.addColorStop(0.65, "#1565C0");
  grad.addColorStop(1, "#0D47A1");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(gaugeX, gaugeY, gaugeW, gaugeH, 3);
  ctx.fill();

  const clampedTemp = Math.max(-3, Math.min(3, tempA));
  const markerY = gaugeY + gaugeH * 0.5 - (clampedTemp / 3) * (gaugeH * 0.5);
  ctx.strokeStyle = "#333";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(gaugeX - 3, markerY);
  ctx.lineTo(gaugeX + gaugeW + 3, markerY);
  ctx.stroke();

  ctx.font = "bold 9px 'Inter', system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillStyle = "#1B3A4B";
  const sign = tempA >= 0 ? "+" : "";
  ctx.fillText(sign + tempA.toFixed(1) + "°C", gaugeX - 8, markerY + 3);
  ctx.font = "8px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#5A7A8A";
  ctx.textAlign = "center";
  ctx.fillText("TEMP", gaugeX + gaugeW / 2, gaugeY - 7);
}

function drawVolcano() {
  const intensity = volcanicMultiplier;
  ctx.beginPath();
  ctx.moveTo(20, 150);
  ctx.lineTo(60, 30);
  ctx.lineTo(90, 30);
  ctx.lineTo(130, 150);
  ctx.closePath();
  const vGrad = ctx.createLinearGradient(75, 30, 75, 150);
  vGrad.addColorStop(0, "#5C4033");
  vGrad.addColorStop(0.5, "#6B5042");
  vGrad.addColorStop(1, "#7A6052");
  ctx.fillStyle = vGrad;
  ctx.fill();

  if (intensity > 0.5) {
    const glowAlpha = Math.min((intensity - 0.5) * 0.3, 0.4);
    const gGrad = ctx.createRadialGradient(75, 34, 5, 75, 34, 30 + intensity * 10);
    gGrad.addColorStop(0, `rgba(255, 100, 20, ${glowAlpha})`);
    gGrad.addColorStop(0.5, `rgba(255, 60, 10, ${glowAlpha * 0.5})`);
    gGrad.addColorStop(1, "rgba(255, 60, 10, 0)");
    ctx.fillStyle = gGrad;
    ctx.fillRect(40, 10, 70, 60);
  }

  ctx.beginPath();
  ctx.moveTo(60, 30);
  ctx.lineTo(68, 38);
  ctx.lineTo(82, 38);
  ctx.lineTo(90, 30);
  ctx.closePath();
  const craterR = Math.floor(160 + intensity * 40);
  const craterG = Math.floor(100 - intensity * 20);
  ctx.fillStyle = `rgb(${craterR}, ${Math.max(craterG, 40)}, 60)`;
  ctx.fill();

  if (intensity > 1.5) {
    ctx.fillStyle = `rgba(255, 80, 20, ${(intensity - 1.5) * 0.3})`;
    ctx.beginPath();
    ctx.moveTo(68, 38);
    ctx.lineTo(72, 55);
    ctx.lineTo(78, 55);
    ctx.lineTo(82, 38);
    ctx.closePath();
    ctx.fill();
  }

  drawSmoke(75, 22);
}

function drawSmoke(x, y) {
  const intensity = volcanicMultiplier;
  const numPuffs = Math.floor(4 + intensity * 4);
  ctx.fillStyle = "#888";
  const t = simTime / 1000;
  for (let i = 0; i < numPuffs; i++) {
    const offsetX = Math.sin(t * 0.8 + i * 1.2) * (6 + intensity * 3);
    const offsetY = -i * (6 + intensity * 2) - Math.sin(t * 0.7 + i) * 3;
    const r = (3 + i * 1.2) * (0.6 + intensity * 0.4);
    const alpha = (0.15 + intensity * 0.08) * (1 - i / numPuffs);
    ctx.globalAlpha = Math.min(alpha, 0.5);
    ctx.beginPath();
    ctx.arc(x + offsetX, y + offsetY, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMountains() {
  const peaks = [
    { x: 130, base: 150, top: 70 },
    { x: 190, base: 150, top: 55 },
    { x: 260, base: 150, top: 80 },
    { x: 320, base: 150, top: 65 }
  ];
  const wIntensity = weatheringMultiplier;
  const erosion = Math.max(0, (wIntensity - 1) * 5);
  const mGrad = ctx.createLinearGradient(0, 55, 0, 150);
  const rockDarkness = Math.max(0, 1 - (wIntensity - 1) * 0.15);
  mGrad.addColorStop(0, `rgb(${Math.floor(139 * rockDarkness)},${Math.floor(128 * rockDarkness)},${Math.floor(112 * rockDarkness)})`);
  mGrad.addColorStop(0.3, `rgb(${Math.floor(154 * rockDarkness)},${Math.floor(139 * rockDarkness)},${Math.floor(120 * rockDarkness)})`);
  mGrad.addColorStop(1, `rgb(${Math.floor(122 * rockDarkness)},${Math.floor(107 * rockDarkness)},${Math.floor(88 * rockDarkness)})`);
  ctx.fillStyle = mGrad;

  ctx.beginPath();
  ctx.moveTo(120, 150);
  peaks.forEach(p => {
    ctx.lineTo(p.x - 30, 150);
    ctx.lineTo(p.x, p.top + erosion);
    ctx.lineTo(p.x + 30, 150);
  });
  ctx.lineTo(380, 150);
  ctx.closePath();
  ctx.fill();

  // Snow caps melt with rising temperature
  const tempA = getTemperatureAnomaly();
  const snowFactor = Math.max(0, 1 - tempA * 0.25);
  if (snowFactor > 0.05) {
    ctx.fillStyle = "#F0EDE8";
    peaks.forEach(p => {
      const snowTop = p.top + erosion;
      const snowSize = Math.max(2, 15 * snowFactor);
      ctx.beginPath();
      ctx.moveTo(p.x, snowTop);
      ctx.lineTo(p.x - snowSize * 0.5, snowTop + snowSize);
      ctx.lineTo(p.x + snowSize * 0.5, snowTop + snowSize);
      ctx.closePath();
      ctx.fill();
    });
  }

  if (wIntensity > 1.2) {
    const streamAlpha = Math.min((wIntensity - 1.2) * 0.3, 0.5);
    ctx.strokeStyle = `rgba(100, 170, 220, ${streamAlpha})`;
    ctx.lineWidth = 1.5;
    peaks.forEach((p, idx) => {
      if (idx % 2 === 0) {
        ctx.beginPath();
        ctx.moveTo(p.x + 5, p.top + erosion + 15);
        ctx.quadraticCurveTo(p.x + 15, p.top + erosion + 35, p.x + 25, 150);
        ctx.stroke();
      }
    });
  }
}

function getVegetationHealth() {
  const tempA = getTemperatureAnomaly();
  // Mild warming + CO2 fertilization = some greening (up to ~+1.5°C)
  // Beyond +2°C, heat stress and drought cause decline
  // Beyond +4°C, severe dieback
  if (tempA < -1.5) return 0.4; // too cold, glacial conditions
  if (tempA < 0) return 0.6 + tempA * 0.13; // cool but okay
  if (tempA < 1.5) return 0.6 + tempA * 0.2; // mild warming, CO2 fertilization helps
  if (tempA < 3) return 0.9 - (tempA - 1.5) * 0.25; // heat stress kicks in
  return Math.max(0.15, 0.5 - (tempA - 3) * 0.15); // severe drought/dieback
}

function drawLandSurface() {
  const health = getVegetationHealth();
  const tempA = getTemperatureAnomaly();

  // Ground color: green when healthy, brown/yellow when stressed
  const gGreen = Math.floor(130 * health);
  const gRed = Math.floor(107 + (1 - health) * 60);
  const gBlue = Math.floor(62 * health + 30 * (1 - health));
  ctx.fillStyle = `rgb(${gRed}, ${gGreen}, ${gBlue})`;
  ctx.fillRect(120, 145, 400, 8);
  ctx.fillStyle = `rgb(${gRed + 15}, ${gGreen + 16}, ${gBlue + 16})`;
  ctx.fillRect(350, 145, 170, 8);

  // Tree count drops under extreme heat
  const treeCount = Math.max(2, Math.floor(health * 12));
  const spacing = 380 / Math.max(treeCount, 1);
  for (let i = 0; i < treeCount; i++) {
    drawTree(140 + i * spacing, 145, health, tempA);
  }
}

function drawTree(x, groundY, health, tempA) {
  ctx.fillStyle = "#5C4033";
  ctx.fillRect(x - 1, groundY - 12, 3, 12);

  if (health < 0.3) {
    // Dead/bare tree — just branches, no leaves
    ctx.strokeStyle = "#5C4033";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, groundY - 12);
    ctx.lineTo(x - 5, groundY - 20);
    ctx.moveTo(x, groundY - 14);
    ctx.lineTo(x + 4, groundY - 22);
    ctx.moveTo(x, groundY - 17);
    ctx.lineTo(x - 3, groundY - 24);
    ctx.stroke();
    return;
  }

  // Foliage color: green when healthy, yellow-brown when stressed
  const r = Math.floor(107 + (1 - health) * 100);
  const g = Math.floor(127 * health + 80 * (1 - health));
  const b = Math.floor(62 * health);
  ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;

  const size = 0.7 + health * 0.3;
  ctx.beginPath();
  ctx.moveTo(x - 7 * size, groundY - 10);
  ctx.lineTo(x + 1, groundY - 10 - 15 * size);
  ctx.lineTo(x + 8 * size, groundY - 10);
  ctx.closePath();
  ctx.fill();
}

function drawUnderground() {
  const soilGrad = ctx.createLinearGradient(0, 150, 0, 200);
  soilGrad.addColorStop(0, "#6B5B3E");
  soilGrad.addColorStop(1, "#7A6B4E");
  ctx.fillStyle = soilGrad;
  ctx.fillRect(0, 150, 520, 50);
  const sedGrad = ctx.createLinearGradient(0, 200, 0, 400);
  sedGrad.addColorStop(0, "#D4C5A9");
  sedGrad.addColorStop(0.3, "#C4B596");
  sedGrad.addColorStop(0.6, "#B8A888");
  sedGrad.addColorStop(1, "#A89878");
  ctx.fillStyle = sedGrad;
  ctx.fillRect(0, 200, 520, 200);
  drawSedimentaryLayers();
  drawFossilFuels();
}

function drawSedimentaryLayers() {
  ctx.strokeStyle = "rgba(160, 140, 110, 0.4)";
  ctx.lineWidth = 1;
  for (let y = 220; y < 400; y += 25) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x < 520; x += 40) {
      ctx.lineTo(x + 20, y + Math.sin(x * 0.05) * 3);
    }
    ctx.stroke();
  }
}

function drawFossilFuels() {
  ctx.fillStyle = "#2A2A2A";
  ctx.beginPath();
  ctx.ellipse(190, 275, 40, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1A1A1A";
  ctx.beginPath();
  ctx.ellipse(230, 295, 25, 10, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "bold 9px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#F0E6D3";
  ctx.textAlign = "center";
  ctx.fillText("COAL", 190, 278);
  ctx.fillText("OIL", 230, 298);
}

function drawOcean() {
  const co2f = getCO2Fraction();
  const acidShift = co2f * 30;
  const surfGrad = ctx.createLinearGradient(520, 90, 520, 200);
  surfGrad.addColorStop(0, `rgb(${77 + Math.floor(acidShift)}, ${166 - Math.floor(acidShift * 0.5)}, ${160 - Math.floor(acidShift)})`);
  surfGrad.addColorStop(1, `rgb(${61 + Math.floor(acidShift * 0.5)}, ${139 - Math.floor(acidShift * 0.3)}, ${122 - Math.floor(acidShift * 0.5)})`);
  ctx.fillStyle = surfGrad;
  ctx.fillRect(520, 90, 580, 110);
  const deepGrad = ctx.createLinearGradient(520, 200, 520, 380);
  deepGrad.addColorStop(0, "#2C5F7C");
  deepGrad.addColorStop(1, "#1B3A4B");
  ctx.fillStyle = deepGrad;
  ctx.fillRect(520, 200, 580, 180);
  drawWaves();
  drawMarineLife();
  const sfGrad = ctx.createLinearGradient(520, 380, 520, 420);
  sfGrad.addColorStop(0, "#D4C5A9");
  sfGrad.addColorStop(1, "#C4B596");
  ctx.fillStyle = sfGrad;
  ctx.fillRect(520, 380, 580, 40);
  drawShells();
}

function drawWaves() {
  ctx.strokeStyle = "rgba(255,255,255,0.15)";
  ctx.lineWidth = 1.5;
  const t = simTime / 2000;
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    const baseY = 100 + row * 35;
    for (let x = 520; x < CANVAS_W; x += 5) {
      const y = baseY + Math.sin((x + t * 100) * 0.03) * 4;
      if (x === 520) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawMarineLife() {
  drawFish(620, 140, 1);
  drawFish(780, 160, -1);
  drawFish(700, 130, 1);
  drawFish(850, 250, -1);
  drawFish(650, 280, 1);
  drawShellOrganism(760, 200);
  drawShellOrganism(680, 220);
  drawShellOrganism(840, 180);
}

function drawFish(x, y, dir) {
  const t = simTime / 1500;
  const offsetX = Math.sin(t + x) * 8 * dir;
  const fx = x + offsetX;
  ctx.fillStyle = "rgba(200, 220, 240, 0.6)";
  ctx.beginPath();
  ctx.ellipse(fx, y, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(fx - 10 * dir, y);
  ctx.lineTo(fx - 16 * dir, y - 5);
  ctx.lineTo(fx - 16 * dir, y + 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#1B3A4B";
  ctx.beginPath();
  ctx.arc(fx + 5 * dir, y - 1, 1.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawShellOrganism(x, y) {
  ctx.fillStyle = "rgba(228, 213, 183, 0.5)";
  ctx.beginPath();
  ctx.arc(x, y, 5, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(228, 213, 183, 0.7)";
  ctx.lineWidth = 0.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x, y, 2 + i * 1.5, Math.PI, 0);
    ctx.stroke();
  }
}

function drawShells() {
  ctx.fillStyle = "rgba(228, 213, 183, 0.6)";
  for (let i = 0; i < 12; i++) {
    const sx = 540 + i * 45 + Math.sin(i * 2.3) * 15;
    const sy = 388 + Math.sin(i * 1.7) * 5;
    ctx.beginPath();
    ctx.arc(sx, sy, 3, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
  }
}

function drawMantle() {
  const mGrad = ctx.createLinearGradient(0, 420, 0, CANVAS_H);
  mGrad.addColorStop(0, "#7A4520");
  mGrad.addColorStop(0.5, "#8B4513");
  mGrad.addColorStop(1, "#6B3510");
  ctx.fillStyle = mGrad;
  ctx.fillRect(0, 420, CANVAS_W, 180);
  const convectionIntensity = 0.5 + volcanicMultiplier * 0.5;
  ctx.fillStyle = `rgba(200, 80, 30, ${0.1 + volcanicMultiplier * 0.06})`;
  for (let i = 0; i < 6; i++) {
    const t = simTime / (3000 / convectionIntensity) + i;
    const bx = 100 + i * 170 + Math.sin(t) * 20;
    const by = 470 + Math.cos(t * 0.7) * 15;
    const radius = (15 + Math.sin(t * 1.3) * 5) * (0.7 + volcanicMultiplier * 0.3);
    ctx.beginPath();
    ctx.arc(bx, by, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  drawSubductionZone();
}

function drawSubductionZone() {
  ctx.strokeStyle = "#9A7050";
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 4]);
  ctx.beginPath();
  ctx.moveTo(520, 380);
  ctx.quadraticCurveTo(500, 430, 440, 500);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#9A7050";
  ctx.beginPath();
  ctx.moveTo(440, 500);
  ctx.lineTo(448, 488);
  ctx.lineTo(432, 492);
  ctx.closePath();
  ctx.fill();
}

function drawCoastline() {
  ctx.strokeStyle = "#5C4033";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(520, 88);
  ctx.lineTo(520, 420);
  ctx.stroke();
}

/* ───── CO2 Molecules ───── */

let co2Molecules = [];
function ensureCO2Molecules() {
  const targetCount = Math.floor(3 + getCO2Fraction() * 25);
  while (co2Molecules.length < targetCount) {
    co2Molecules.push({
      x: Math.random() * CANVAS_W,
      y: 8 + Math.random() * 70,
      vx: (Math.random() - 0.5) * 12,
      phase: Math.random() * Math.PI * 2,
      size: 2 + Math.random() * 2,
      glowTimer: 0
    });
  }
  while (co2Molecules.length > targetCount) {
    co2Molecules.pop();
  }
}

function updateCO2Molecules(dt) {
  co2Molecules.forEach(m => {
    m.x += m.vx * dt;
    m.phase += dt * 1.5;
    if (m.glowTimer > 0) m.glowTimer -= dt * 2;
    if (m.x < -10) m.x = CANVAS_W + 10;
    if (m.x > CANVAS_W + 10) m.x = -10;
  });
}

function drawCO2Molecules() {
  const co2f = getCO2Fraction();
  if (co2f < 0.05) return;
  co2Molecules.forEach(m => {
    const bobY = m.y + Math.sin(m.phase) * 3;
    const alpha = 0.15 + co2f * 0.35;
    const glow = Math.max(0, m.glowTimer);

    if (glow > 0) {
      ctx.globalAlpha = glow * 0.5;
      ctx.fillStyle = "#FF4500";
      ctx.beginPath();
      ctx.arc(m.x, bobY, m.size * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = alpha + glow * 0.4;
    ctx.fillStyle = glow > 0 ? `rgb(${200 + Math.floor(glow * 55)}, ${80 + Math.floor((1 - glow) * 50)}, ${50})` : "#C08050";
    ctx.beginPath();
    ctx.arc(m.x, bobY, m.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = glow > 0 ? "#FF8040" : "#D4A070";
    ctx.beginPath();
    ctx.arc(m.x - m.size * 1.3, bobY, m.size * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(m.x + m.size * 1.3, bobY, m.size * 0.65, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

/* ───── Cycle Path & Carbon Dots ───── */

const CYCLE_PATH = [
  { x: 75, y: 500, label: "", speed: 0.08 },
  { x: 75, y: 400, label: "", speed: 0.08 },
  { x: 75, y: 200, label: "", speed: 6 },
  { x: 75, y: 60,  label: "Volcanic\nDegassing", speed: 8 },
  { x: 200, y: 50, label: "", speed: 8 },
  { x: 350, y: 50, label: "", speed: 5 },
  { x: 300, y: 80, label: "", speed: 4 },
  { x: 260, y: 120, label: "Silicate\nWeathering", speed: 3 },
  { x: 340, y: 130, label: "", speed: 3 },
  { x: 420, y: 125, label: "", speed: 3 },
  { x: 500, y: 120, label: "", speed: 3 },
  { x: 600, y: 140, label: "River\nTransport", speed: 2 },
  { x: 720, y: 170, label: "", speed: 1.5 },
  { x: 730, y: 220, label: "", speed: 1 },
  { x: 735, y: 260, label: "Marine\nSinking", speed: 0.8 },
  { x: 740, y: 280, label: "", speed: 0.6 },
  { x: 735, y: 310, label: "", speed: 0.4 },
  { x: 730, y: 350, label: "Sedimentation", speed: 0.15 },
  { x: 650, y: 370, label: "", speed: 0.12 },
  { x: 560, y: 360, label: "", speed: 0.1 },
  { x: 460, y: 340, label: "Lithification", speed: 0.08 },
  { x: 460, y: 360, label: "", speed: 0.08 },
  { x: 500, y: 410, label: "", speed: 0.08 },
  { x: 480, y: 460, label: "Subduction", speed: 0.06 },
  { x: 430, y: 500, label: "", speed: 0.06 },
  { x: 300, y: 520, label: "", speed: 0.06 },
  { x: 150, y: 510, label: "", speed: 0.06 },
];

const NUM_CARBON = 12;

function getSegmentTime(i) {
  const n = CYCLE_PATH.length;
  const next = (i + 1) % n;
  const dx = CYCLE_PATH[next].x - CYCLE_PATH[i].x;
  const dy = CYCLE_PATH[next].y - CYCLE_PATH[i].y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  let speed = CYCLE_PATH[i].speed || 1;
  if (i <= 3) speed *= volcanicMultiplier;
  if (i >= 5 && i <= 10) speed *= weatheringMultiplier;
  return dist / speed;
}

function getTotalCycleTime() {
  let total = 0;
  for (let i = 0; i < CYCLE_PATH.length; i++) total += getSegmentTime(i);
  return total;
}

function getPointOnCycle(progress) {
  const totalTime = getTotalCycleTime();
  let targetTime = (progress % 1) * totalTime;
  let accumulated = 0;
  const n = CYCLE_PATH.length;
  for (let i = 0; i < n; i++) {
    const segTime = getSegmentTime(i);
    if (accumulated + segTime >= targetTime) {
      const t = (targetTime - accumulated) / segTime;
      const next = (i + 1) % n;
      const dx = CYCLE_PATH[next].x - CYCLE_PATH[i].x;
      const dy = CYCLE_PATH[next].y - CYCLE_PATH[i].y;
      return {
        x: CYCLE_PATH[i].x + dx * t,
        y: CYCLE_PATH[i].y + dy * t,
        angle: Math.atan2(dy, dx)
      };
    }
    accumulated += segTime;
  }
  return { x: CYCLE_PATH[0].x, y: CYCLE_PATH[0].y, angle: 0 };
}

function drawCyclePath() {
  ctx.strokeStyle = "#E8A87C";
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.5;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(CYCLE_PATH[0].x, CYCLE_PATH[0].y);
  for (let i = 1; i < CYCLE_PATH.length; i++) ctx.lineTo(CYCLE_PATH[i].x, CYCLE_PATH[i].y);
  ctx.lineTo(CYCLE_PATH[0].x, CYCLE_PATH[0].y);
  ctx.stroke();
  ctx.globalAlpha = 1;
  drawCycleArrowheads();
  drawCycleLabels();
}

function drawCycleArrowheads() {
  ctx.fillStyle = "#E8A87C";
  ctx.globalAlpha = 0.7;
  const spacing = 1.0 / 8;
  for (let i = 0; i < 8; i++) {
    const pt = getPointOnCycle(i * spacing);
    const size = 7;
    ctx.beginPath();
    ctx.moveTo(pt.x + Math.cos(pt.angle) * size, pt.y + Math.sin(pt.angle) * size);
    ctx.lineTo(pt.x + Math.cos(pt.angle + 2.5) * size * 0.6, pt.y + Math.sin(pt.angle + 2.5) * size * 0.6);
    ctx.lineTo(pt.x + Math.cos(pt.angle - 2.5) * size * 0.6, pt.y + Math.sin(pt.angle - 2.5) * size * 0.6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCycleLabels() {
  ctx.font = "bold 9px 'Inter', system-ui, sans-serif";
  ctx.globalAlpha = 0.85;
  CYCLE_PATH.forEach(function(pt) {
    if (!pt.label) return;
    var lines = pt.label.split("\n");
    var maxW = 0;
    lines.forEach(function(line) {
      var w = ctx.measureText(line).width;
      if (w > maxW) maxW = w;
    });
    var padX = 5, padY = 3;
    var boxW = maxW + padX * 2;
    var boxH = lines.length * 12 + padY * 2;
    var bx = pt.x + 10;
    var by = pt.y - boxH / 2;
    ctx.fillStyle = "rgba(27, 58, 75, 0.75)";
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 3);
    ctx.fill();
    ctx.fillStyle = "#FAF7F2";
    ctx.textAlign = "left";
    lines.forEach(function(line, idx) {
      ctx.fillText(line, bx + padX, by + padY + 10 + idx * 12);
    });
    ctx.textAlign = "center";
  });
  ctx.globalAlpha = 1;
}

function drawCarbonDots() {
  var t = simTime / 1000;
  var speed = 0.02 * simulationSpeed;
  ctx.globalAlpha = 1;
  for (var i = 0; i < NUM_CARBON; i++) {
    var progress = ((t * speed) + (i / NUM_CARBON)) % 1;
    var pt = getPointOnCycle(progress);
    ctx.fillStyle = "rgba(255, 210, 80, 0.3)";
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFBF40";
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFF";
    ctx.font = "bold 6px 'Inter', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("C", pt.x, pt.y + 2.2);
  }
  ctx.globalAlpha = 1;
}

function drawFluxArrows() {
  drawCyclePath();
  drawCarbonDots();
}

function drawLabels() {
  ctx.font = "bold 10px 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  const labels = [
    { text: "VOLCANO", x: 75, y: 165, color: "#F0E6D3" },
    { text: "SILICATE ROCK", x: 260, y: 115, color: "#F0E6D3" },
    { text: "RIVERS", x: 440, y: 138, color: "#1B3A4B" },
    { text: "SURFACE OCEAN", x: 750, y: 105, color: "#F0E6D3" },
    { text: "DEEP OCEAN", x: 750, y: 215, color: "#B8D4E3" },
    { text: "SEAFLOOR SEDIMENTS", x: 750, y: 395, color: "#1B3A4B" },
    { text: "SEDIMENTARY ROCK", x: 300, y: 235, color: "#1B3A4B" },
    { text: "FOSSIL FUELS", x: 190, y: 258, color: "#F0E6D3" },
    { text: "MANTLE", x: 550, y: 450, color: "#E8A87C" },
    { text: "SUBDUCTION", x: 510, y: 430, color: "#D4A878" }
  ];
  labels.forEach(l => {
    ctx.fillStyle = l.color;
    ctx.fillText(l.text, l.x, l.y);
  });
  ctx.font = "9px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#4A6B7C";
  ctx.fillText("900 GtC", 750, 118);
  ctx.fillText("37,100 GtC", 750, 228);
  ctx.fillText("1,750 GtC", 750, 408);
  ctx.fillText(">60M GtC", 300, 248);
  ctx.fillText("4,130 GtC", 190, 318);
  ctx.fillText("~100M GtC", 550, 463);
}

function drawFluxRates() {
  const volFlux = (0.1 * volcanicMultiplier).toFixed(2);
  const weaFlux = (0.13 * weatheringMultiplier).toFixed(2);
  ctx.font = "bold 9px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = volcanicMultiplier > 1 ? "rgba(255, 120, 50, 0.9)" : "rgba(232, 168, 124, 0.8)";
  ctx.textAlign = "left";
  ctx.fillText(volFlux + " GtC/yr ↑", 100, 50);
  ctx.fillStyle = weatheringMultiplier > 1 ? "rgba(80, 160, 220, 0.9)" : "rgba(130, 180, 220, 0.8)";
  ctx.textAlign = "left";
  ctx.fillText(weaFlux + " GtC/yr ↓", 280, 68);
}

/* ───── IR Radiation Legend ───── */

function drawIRLegend() {
  const co2f = getCO2Fraction();
  const bounced = irPhotons.filter(p => p.bounced).length;
  const total = irPhotons.length;
  const trappedPct = total > 0 ? Math.round((bounced / total) * 100) : 0;

  const lx = 400;
  const ly = 60;

  ctx.fillStyle = "rgba(27, 58, 75, 0.75)";
  ctx.beginPath();
  ctx.roundRect(lx, ly, 175, 28, 5);
  ctx.fill();

  // Solar arrow sample
  ctx.strokeStyle = "#FFD740";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(lx + 8, ly + 8);
  ctx.lineTo(lx + 8, ly + 20);
  ctx.stroke();
  ctx.fillStyle = "#FFD740";
  ctx.beginPath();
  ctx.moveTo(lx + 8, ly + 22);
  ctx.lineTo(lx + 5, ly + 17);
  ctx.lineTo(lx + 11, ly + 17);
  ctx.closePath();
  ctx.fill();

  ctx.font = "8px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#FFD740";
  ctx.textAlign = "left";
  ctx.fillText("Sun", lx + 16, ly + 17);

  // IR arrow sample (going up)
  ctx.strokeStyle = "#FF6B35";
  ctx.setLineDash([2, 2]);
  ctx.beginPath();
  ctx.moveTo(lx + 44, ly + 20);
  ctx.lineTo(lx + 44, ly + 8);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#FF6B35";
  ctx.beginPath();
  ctx.moveTo(lx + 44, ly + 6);
  ctx.lineTo(lx + 41, ly + 11);
  ctx.lineTo(lx + 47, ly + 11);
  ctx.closePath();
  ctx.fill();

  ctx.font = "8px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#FF6B35";
  ctx.fillText("IR Heat", lx + 51, ly + 17);

  // Bounced arrow sample (going back down)
  ctx.strokeStyle = "#FF4500";
  ctx.setLineDash([2, 2]);
  ctx.beginPath();
  ctx.moveTo(lx + 96, ly + 8);
  ctx.lineTo(lx + 96, ly + 20);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#FF4500";
  ctx.beginPath();
  ctx.moveTo(lx + 96, ly + 22);
  ctx.lineTo(lx + 93, ly + 17);
  ctx.lineTo(lx + 99, ly + 17);
  ctx.closePath();
  ctx.fill();

  ctx.font = "8px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#FF4500";
  ctx.fillText("Trapped " + trappedPct + "%", lx + 103, ly + 17);
}

/* ───── Zoom Buttons on Canvas ───── */

function drawZoomButtons() {
  const buttons = [
    { label: "🔍 Volcano", x: 20, y: CANVAS_H - 32, w: 85, h: 24, mode: "volcano" },
    { label: "🔍 Forest", x: 115, y: CANVAS_H - 32, w: 80, h: 24, mode: "forest" }
  ];
  buttons.forEach(b => {
    const active = zoomMode === b.mode;
    ctx.fillStyle = active ? "rgba(61, 139, 122, 0.9)" : "rgba(27, 58, 75, 0.7)";
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 5);
    ctx.fill();
    ctx.font = "bold 10px 'Inter', system-ui, sans-serif";
    ctx.fillStyle = "#FAF7F2";
    ctx.textAlign = "center";
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 16);
  });
  if (zoomMode) {
    ctx.fillStyle = "rgba(27, 58, 75, 0.7)";
    ctx.beginPath();
    ctx.roundRect(205, CANVAS_H - 32, 70, 24, 5);
    ctx.fill();
    ctx.font = "bold 10px 'Inter', system-ui, sans-serif";
    ctx.fillStyle = "#FAF7F2";
    ctx.textAlign = "center";
    ctx.fillText("← Back", 240, CANVAS_H - 16);
  }
}

function handleCanvasClick(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CANVAS_W / rect.width;
  const scaleY = CANVAS_H / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;

  if (my > CANVAS_H - 38 && my < CANVAS_H - 6) {
    if (mx > 20 && mx < 105) {
      zoomMode = zoomMode === "volcano" ? null : "volcano";
      if (typeof updateHotspotsVisibility === "function") updateHotspotsVisibility();
      return;
    }
    if (mx > 115 && mx < 195) {
      zoomMode = zoomMode === "forest" ? null : "forest";
      if (typeof updateHotspotsVisibility === "function") updateHotspotsVisibility();
      return;
    }
    if (zoomMode && mx > 205 && mx < 275) {
      zoomMode = null;
      if (typeof updateHotspotsVisibility === "function") updateHotspotsVisibility();
      return;
    }
  }
}

canvas.addEventListener("click", handleCanvasClick);

/* ───── Zoom: Volcano Detail View ───── */

let zoomMagmaBubbles = [];

function drawVolcanoZoom() {
  const t = simTime / 1000;
  const intensity = volcanicMultiplier;

  // Sky
  const co2f = getCO2Fraction();
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 180);
  skyGrad.addColorStop(0, `rgb(${135 + Math.floor(co2f * 80)}, ${206 - Math.floor(co2f * 80)}, ${235 - Math.floor(co2f * 120)})`);
  skyGrad.addColorStop(1, `rgb(${184 + Math.floor(co2f * 50)}, ${212 - Math.floor(co2f * 60)}, ${227 - Math.floor(co2f * 100)})`);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_W, 180);

  // Ground surface
  ctx.fillStyle = "#6B5B3E";
  ctx.fillRect(0, 350, CANVAS_W, 10);

  // Underground cross-section
  const ugGrad = ctx.createLinearGradient(0, 360, 0, CANVAS_H);
  ugGrad.addColorStop(0, "#7A6B4E");
  ugGrad.addColorStop(0.3, "#8B6D3F");
  ugGrad.addColorStop(0.7, "#8B4513");
  ugGrad.addColorStop(1, "#6B3510");
  ctx.fillStyle = ugGrad;
  ctx.fillRect(0, 360, CANVAS_W, 240);

  // Magma chamber
  const chamberGlow = 0.5 + intensity * 0.15;
  const chamberGrad = ctx.createRadialGradient(550, 520, 20, 550, 520, 120 + intensity * 20);
  chamberGrad.addColorStop(0, `rgba(255, 120, 20, ${chamberGlow})`);
  chamberGrad.addColorStop(0.4, `rgba(220, 60, 10, ${chamberGlow * 0.7})`);
  chamberGrad.addColorStop(0.7, `rgba(180, 40, 10, ${chamberGlow * 0.4})`);
  chamberGrad.addColorStop(1, "rgba(139, 69, 19, 0)");
  ctx.fillStyle = chamberGrad;
  ctx.beginPath();
  ctx.ellipse(550, 530, 130 + intensity * 15, 70 + intensity * 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Magma chamber outline
  ctx.strokeStyle = `rgba(255, 100, 30, ${0.3 + intensity * 0.1})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(550, 530, 120, 60, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = "bold 11px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#FFD0A0";
  ctx.textAlign = "center";
  ctx.fillText("MAGMA CHAMBER", 550, 535);

  // Volcanic conduit
  ctx.fillStyle = `rgba(200, 60, 20, ${0.3 + intensity * 0.15})`;
  ctx.beginPath();
  ctx.moveTo(530, 470);
  ctx.lineTo(540, 350);
  ctx.lineTo(560, 350);
  ctx.lineTo(570, 470);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = `rgba(255, 100, 40, ${0.3 + intensity * 0.1})`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Rising gas bubbles in conduit
  for (let i = 0; i < 8; i++) {
    const by = 470 - ((t * 30 * intensity + i * 18) % 130);
    const bx = 545 + Math.sin(t * 2 + i * 1.5) * 8 + (Math.random() - 0.5) * 3;
    const br = 2 + Math.sin(t + i) * 1;
    ctx.globalAlpha = 0.4 + intensity * 0.15;
    ctx.fillStyle = "#FFE0B0";
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "bold 5px 'Inter', system-ui, sans-serif";
    ctx.fillStyle = "#C06020";
    ctx.textAlign = "center";
    ctx.fillText("CO₂", bx, by + 1.5);
  }
  ctx.globalAlpha = 1;

  // The volcano itself (large)
  ctx.beginPath();
  ctx.moveTo(300, 350);
  ctx.lineTo(500, 60);
  ctx.lineTo(600, 60);
  ctx.lineTo(800, 350);
  ctx.closePath();
  const vGrad = ctx.createLinearGradient(550, 60, 550, 350);
  vGrad.addColorStop(0, "#5C4033");
  vGrad.addColorStop(0.5, "#6B5042");
  vGrad.addColorStop(1, "#7A6052");
  ctx.fillStyle = vGrad;
  ctx.fill();

  // Lava veins on the volcano
  if (intensity > 1) {
    const lavaAlpha = Math.min((intensity - 1) * 0.2, 0.4);
    ctx.strokeStyle = `rgba(255, 80, 20, ${lavaAlpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(540, 80);
    ctx.quadraticCurveTo(520, 150, 480, 250);
    ctx.quadraticCurveTo(450, 300, 420, 350);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(580, 90);
    ctx.quadraticCurveTo(620, 180, 650, 260);
    ctx.quadraticCurveTo(680, 310, 720, 350);
    ctx.stroke();
  }

  // Crater
  ctx.beginPath();
  ctx.moveTo(500, 60);
  ctx.lineTo(520, 85);
  ctx.lineTo(580, 85);
  ctx.lineTo(600, 60);
  ctx.closePath();
  const craterIntensity = Math.min(intensity * 1.2, 3);
  ctx.fillStyle = `rgb(${160 + Math.floor(craterIntensity * 30)}, ${Math.max(40, 80 - Math.floor(craterIntensity * 15))}, 40)`;
  ctx.fill();

  // Crater glow
  if (intensity > 0.5) {
    const glowGrad = ctx.createRadialGradient(550, 72, 10, 550, 72, 60 + intensity * 20);
    glowGrad.addColorStop(0, `rgba(255, 160, 40, ${Math.min(intensity * 0.25, 0.5)})`);
    glowGrad.addColorStop(0.5, `rgba(255, 80, 20, ${Math.min(intensity * 0.12, 0.25)})`);
    glowGrad.addColorStop(1, "rgba(255, 60, 10, 0)");
    ctx.fillStyle = glowGrad;
    ctx.fillRect(440, 10, 220, 120);
  }

  // Smoke plume (large)
  const numPuffs = Math.floor(6 + intensity * 6);
  ctx.fillStyle = "#888";
  for (let i = 0; i < numPuffs; i++) {
    const ox = Math.sin(t * 0.6 + i * 0.9) * (10 + intensity * 6);
    const oy = -i * (10 + intensity * 4) - Math.sin(t * 0.5 + i) * 5;
    const r = (5 + i * 2.5) * (0.5 + intensity * 0.3);
    const alpha = (0.1 + intensity * 0.06) * (1 - i / numPuffs);
    ctx.globalAlpha = Math.min(alpha, 0.4);
    ctx.beginPath();
    ctx.arc(550 + ox, 50 + oy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // CO2 molecules rising from crater
  for (let i = 0; i < Math.floor(4 + intensity * 6); i++) {
    const mx = 550 + Math.sin(t * 0.5 + i * 1.1) * (30 + i * 8);
    const my = 50 - i * 15 + Math.sin(t * 0.8 + i * 0.7) * 5 - ((t * 10 * intensity) % 20);
    if (my < 5 || my > 50) continue;
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = "#C08050";
    ctx.beginPath();
    ctx.arc(mx, my, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#D4A070";
    ctx.beginPath();
    ctx.arc(mx - 4, my, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx + 4, my, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "bold 6px 'Inter', system-ui, sans-serif";
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.fillText("CO₂", mx, my + 2);
  }
  ctx.globalAlpha = 1;

  // Labels
  ctx.font = "bold 12px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#FFD0A0";
  ctx.textAlign = "center";
  ctx.fillText("VOLCANIC CONDUIT", 550, 420);

  ctx.font = "11px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#F0E6D3";
  ctx.fillText("CaCO₃ + SiO₂ → CaSiO₃ + CO₂", 550, 490);
  ctx.font = "9px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#D4A878";
  ctx.fillText("Metamorphic decarbonation releases CO₂ from subducted rock", 550, 505);

  // Eruption rate label
  ctx.font = "bold 11px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#FFB070";
  ctx.fillText("Volcanic Flux: " + (0.1 * intensity).toFixed(2) + " GtC/yr", 550, 175);

  // Legend in corner
  ctx.fillStyle = "rgba(27, 58, 75, 0.8)";
  ctx.beginPath();
  ctx.roundRect(15, 15, 200, 75, 8);
  ctx.fill();
  ctx.font = "bold 11px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#FAF7F2";
  ctx.textAlign = "left";
  ctx.fillText("Volcano Cross-Section", 25, 33);
  ctx.font = "10px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#B8D4E3";
  ctx.fillText("• CO₂ rises through magma", 25, 50);
  ctx.fillText("• Gas escapes via eruptions", 25, 64);
  ctx.fillText("• Activity: " + intensity.toFixed(1) + "x baseline", 25, 78);
}

/* ───── Zoom: Forest & Weathering Detail View ───── */

let zoomRaindrops = [];
let zoomIons = [];

function drawForestZoom() {
  const t = simTime / 1000;
  const co2f = getCO2Fraction();
  const wIntensity = weatheringMultiplier;

  // Sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 200);
  skyGrad.addColorStop(0, `rgb(${135 + Math.floor(co2f * 80)}, ${206 - Math.floor(co2f * 80)}, ${235 - Math.floor(co2f * 120)})`);
  skyGrad.addColorStop(1, `rgb(${184 + Math.floor(co2f * 50)}, ${212 - Math.floor(co2f * 60)}, ${227 - Math.floor(co2f * 100)})`);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_W, 200);

  // CO2 in the air
  for (let i = 0; i < Math.floor(5 + co2f * 20); i++) {
    const mx = (i * 83 + Math.sin(t * 0.3 + i) * 30) % CANVAS_W;
    const my = 20 + Math.sin(t * 0.5 + i * 0.8) * 15 + (i % 5) * 30;
    if (my > 180) continue;
    ctx.globalAlpha = 0.3 + co2f * 0.2;
    ctx.fillStyle = "#C08050";
    ctx.beginPath();
    ctx.arc(mx, my, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#D4A070";
    ctx.beginPath();
    ctx.arc(mx - 5, my, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx + 5, my, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "bold 7px 'Inter', system-ui, sans-serif";
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.fillText("CO₂", mx, my + 2.5);
  }
  ctx.globalAlpha = 1;

  // Ground — color reflects vegetation health
  const health = getVegetationHealth();
  const gndR = Math.floor(90 + (1 - health) * 70);
  const gndG = Math.floor(130 * health + 80 * (1 - health));
  const gndB = Math.floor(50 * health + 30 * (1 - health));
  ctx.fillStyle = `rgb(${gndR}, ${gndG}, ${gndB})`;
  ctx.fillRect(0, 370, CANVAS_W, 15);

  // Underground soil & rock
  ctx.fillStyle = "#6B5B3E";
  ctx.fillRect(0, 385, CANVAS_W, 30);
  const rockGrad = ctx.createLinearGradient(0, 415, 0, CANVAS_H);
  rockGrad.addColorStop(0, "#9A8B78");
  rockGrad.addColorStop(1, "#7A6B58");
  ctx.fillStyle = rockGrad;
  ctx.fillRect(0, 415, CANVAS_W, 185);

  // Rock label
  ctx.font = "bold 11px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#F0E6D3";
  ctx.textAlign = "center";
  ctx.fillText("SILICATE BEDROCK (CaSiO₃)", 550, 470);

  // Rock texture
  ctx.strokeStyle = "rgba(130, 115, 95, 0.4)";
  ctx.lineWidth = 1;
  for (let y = 430; y < CANVAS_H; y += 20) {
    ctx.beginPath();
    for (let x = 0; x < CANVAS_W; x += 30) {
      ctx.lineTo(x + 15, y + Math.sin(x * 0.08 + y * 0.05) * 4);
    }
    ctx.stroke();
  }

  // Draw detailed trees
  const treePositions = [100, 250, 420, 600, 780, 950];
  treePositions.forEach((tx, idx) => {
    drawDetailedTree(tx, 370, health, t, idx, co2f);
  });

  // Rain falling
  if (wIntensity > 0.4) {
    for (let i = 0; i < Math.floor(wIntensity * 15); i++) {
      const rx = (i * 73 + t * 80) % CANVAS_W;
      const ry = ((t * 150 + i * 47) % 370);
      ctx.globalAlpha = 0.2 + wIntensity * 0.1;
      ctx.strokeStyle = "#82B4DC";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 2, ry + 10 + wIntensity * 3);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Weathering reaction at rock surface
  if (wIntensity > 0.5) {
    const numReactions = Math.floor(2 + wIntensity * 3);
    for (let i = 0; i < numReactions; i++) {
      const rx = 80 + i * (CANVAS_W / (numReactions + 1));
      const ry = 415;

      // Fizzing effect at rock surface
      for (let j = 0; j < 3; j++) {
        const bx = rx + Math.sin(t * 3 + i + j * 2) * 8;
        const by = ry - Math.abs(Math.sin(t * 2 + i * 1.5 + j)) * 12;
        ctx.globalAlpha = 0.4 * wIntensity;
        ctx.fillStyle = "#82B4DC";
        ctx.beginPath();
        ctx.arc(bx, by, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ion labels drifting away
      const ionDrift = (t * 15 + i * 40) % 80;
      if (ionDrift < 60) {
        ctx.globalAlpha = 0.6 * (1 - ionDrift / 60);
        ctx.font = "bold 8px 'Inter', system-ui, sans-serif";
        ctx.fillStyle = "#5B9BD5";
        ctx.textAlign = "center";
        ctx.fillText("Ca²⁺", rx - 15, ry - 15 - ionDrift * 0.3);
        ctx.fillText("HCO₃⁻", rx + 15, ry - 10 - ionDrift * 0.4);
      }
    }
    ctx.globalAlpha = 1;
  }

  // River at bottom carrying ions
  const riverY = 540;
  ctx.fillStyle = `rgba(91, 155, 213, ${0.4 + wIntensity * 0.15})`;
  ctx.beginPath();
  ctx.moveTo(0, riverY);
  for (let x = 0; x < CANVAS_W; x += 20) {
    ctx.lineTo(x + 10, riverY + Math.sin(t * 2 + x * 0.05) * 3);
  }
  ctx.lineTo(CANVAS_W, riverY + 20);
  ctx.lineTo(0, riverY + 20);
  ctx.closePath();
  ctx.fill();

  // Ions in river
  for (let i = 0; i < Math.floor(3 + wIntensity * 4); i++) {
    const ix = (t * 30 + i * 150) % CANVAS_W;
    ctx.globalAlpha = 0.6;
    ctx.font = "bold 7px 'Inter', system-ui, sans-serif";
    ctx.fillStyle = "#E8F5FF";
    ctx.textAlign = "center";
    ctx.fillText(i % 2 === 0 ? "Ca²⁺" : "HCO₃⁻", ix, riverY + 12);
  }
  ctx.globalAlpha = 1;
  ctx.font = "9px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#B8D4E3";
  ctx.textAlign = "center";
  ctx.fillText("→ River carries dissolved ions to the ocean →", 550, riverY + 35);

  // Chemical equation
  ctx.fillStyle = "rgba(27, 58, 75, 0.8)";
  ctx.beginPath();
  ctx.roundRect(300, 485, 500, 40, 8);
  ctx.fill();
  ctx.font = "bold 11px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#FAF7F2";
  ctx.textAlign = "center";
  ctx.fillText("2CO₂ + H₂O + CaSiO₃ → Ca²⁺ + 2HCO₃⁻ + SiO₂", 550, 503);
  ctx.font = "9px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#B8D4E3";
  ctx.fillText("Silicate weathering removes CO₂ from the atmosphere", 550, 518);

  // Legend
  ctx.fillStyle = "rgba(27, 58, 75, 0.8)";
  ctx.beginPath();
  ctx.roundRect(15, 15, 220, 90, 8);
  ctx.fill();
  ctx.font = "bold 11px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#FAF7F2";
  ctx.textAlign = "left";
  ctx.fillText("Forest & Weathering Close-Up", 25, 33);
  ctx.font = "10px 'Inter', system-ui, sans-serif";
  ctx.fillStyle = "#B8D4E3";
  ctx.fillText("• Trees absorb CO₂ via photosynthesis", 25, 50);
  ctx.fillText("• Rain + CO₂ = carbonic acid → dissolves rock", 25, 64);
  ctx.fillText("• Dissolved ions flow to the ocean", 25, 78);
  ctx.fillText("• Weathering rate: " + wIntensity.toFixed(1) + "x baseline", 25, 92);
}

function drawDetailedTree(x, groundY, health, t, idx, co2f) {
  const treeHeight = 80 + health * 50;
  const canopyR = 25 + health * 20;

  // Trunk
  ctx.fillStyle = health < 0.3 ? "#7A6B58" : "#5C4033";
  ctx.fillRect(x - 5, groundY - treeHeight * 0.6, 10, treeHeight * 0.6);

  // Roots
  ctx.strokeStyle = health < 0.3 ? "#7A6B58" : "#5C4033";
  ctx.lineWidth = 2;
  for (let r = -1; r <= 1; r++) {
    ctx.beginPath();
    ctx.moveTo(x + r * 4, groundY);
    ctx.quadraticCurveTo(x + r * 25, groundY + 15, x + r * 35, groundY + 25);
    ctx.stroke();
  }

  if (health < 0.25) {
    // Dead tree — bare branches only
    ctx.strokeStyle = "#7A6B58";
    ctx.lineWidth = 1.5;
    for (let b = 0; b < 4; b++) {
      const angle = -0.8 + b * 0.5;
      const bLen = 15 + b * 5;
      ctx.beginPath();
      ctx.moveTo(x, groundY - treeHeight * 0.6 + b * 8 + 10);
      ctx.lineTo(x + Math.cos(angle) * bLen, groundY - treeHeight * 0.6 + b * 8 + 10 + Math.sin(angle) * bLen);
      ctx.stroke();
    }
    return;
  }

  // Canopy layers — color shifts from green to yellow-brown with stress
  const cr = Math.floor(80 + (1 - health) * 120);
  const cg = Math.floor(130 * health + 100 * (1 - health));
  const cb = Math.floor(45 * health);
  for (let layer = 0; layer < 3; layer++) {
    const ly = groundY - treeHeight * 0.6 - layer * 15 + 20;
    const lr = canopyR - layer * 5;
    ctx.fillStyle = `rgb(${cr + layer * 10}, ${cg + layer * 8}, ${cb + layer * 8})`;
    ctx.beginPath();
    ctx.arc(x, ly, lr * health + lr * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Leaves rustling — fewer when stressed
  const leafCount = Math.floor(health * 5);
  for (let l = 0; l < leafCount; l++) {
    const lx = x + Math.cos(t * 0.7 + idx + l * 1.3) * canopyR * 0.8;
    const ly = groundY - treeHeight * 0.6 + Math.sin(t * 0.9 + idx + l) * 10;
    ctx.fillStyle = `rgba(${cr - 20}, ${cg + 20}, ${cb}, 0.7)`;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 6, 3, t * 0.3 + l, 0, Math.PI * 2);
    ctx.fill();
  }

  // CO2 absorption arrows (pulling CO2 into stomata)
  if (co2f > 0.1) {
    const arrowCount = Math.floor(1 + co2f * 2);
    for (let a = 0; a < arrowCount; a++) {
      const phase = (t * 0.6 + idx * 0.7 + a * 2.1) % 4;
      if (phase < 3) {
        const progress = phase / 3;
        const startX = x + (Math.cos(a * 2.5 + idx) * 60);
        const startY = groundY - treeHeight * 0.6 - 30 + a * 10;
        const endX = x + Math.cos(a * 2.5 + idx) * canopyR * 0.3;
        const endY = groundY - treeHeight * 0.6;
        const px = startX + (endX - startX) * progress;
        const py = startY + (endY - startY) * progress;

        ctx.globalAlpha = 0.4 * (1 - progress);
        ctx.fillStyle = "#C08050";
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "bold 5px 'Inter', system-ui, sans-serif";
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.fillText("CO₂", px, py + 1.5);
      }
    }
    ctx.globalAlpha = 1;
  }

  // O2 release
  const o2Phase = (t * 0.4 + idx) % 3;
  if (o2Phase < 2) {
    const progress = o2Phase / 2;
    const ox = x + Math.cos(t + idx * 2) * canopyR * 0.5;
    const oy = groundY - treeHeight * 0.6 - 15 - progress * 30;
    ctx.globalAlpha = 0.4 * (1 - progress);
    ctx.fillStyle = "#70C0E0";
    ctx.beginPath();
    ctx.arc(ox, oy, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "bold 5px 'Inter', system-ui, sans-serif";
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.fillText("O₂", ox, oy + 1.5);
    ctx.globalAlpha = 1;
  }
}

/* ───── Main Scene ───── */

function drawScene() {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  if (zoomMode === "volcano") {
    drawVolcanoZoom();
    drawZoomButtons();
    return;
  }
  if (zoomMode === "forest") {
    drawForestZoom();
    drawZoomButtons();
    return;
  }

  drawSky();
  drawVolcano();
  drawEruptionParticles();
  drawMountains();
  drawLandSurface();
  drawRain();
  drawUnderground();
  drawOcean();
  drawMantle();
  drawCoastline();
  drawFluxArrows();
  drawLabels();
  drawFluxRates();
  drawSolarPhotons();
  drawIRPhotons();
  drawCO2Molecules();
  drawAtmosphereLabel();
  drawTemperatureGauge();
  drawIRLegend();
  drawZoomButtons();
}

/* ───── Animation Loop ───── */

function animate(timestamp) {
  if (!lastTimestamp) lastTimestamp = timestamp;
  const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
  lastTimestamp = timestamp;

  if (!isPaused) {
    simTime += dt * 1000;
    elapsedMy += dt * simulationSpeed * 0.5;

    const volcanicFlux = 0.1 * volcanicMultiplier;
    const weatheringFlux = 0.13 * weatheringMultiplier;
    const netCO2Change = (volcanicFlux - weatheringFlux) * dt * simulationSpeed * 50;
    atmosphericCO2 = Math.max(MIN_CO2, Math.min(MAX_CO2, atmosphericCO2 + netCO2Change));
    RESERVOIRS.atmosphere.carbon = Math.round(atmosphericCO2);

    spawnEruptionParticles();
    updateEruptionParticles(dt);
    spawnRain();
    updateRain(dt);
    ensureCO2Molecules();
    updateCO2Molecules(dt);
    spawnSolarPhotons();
    spawnIRPhotons();
    updateSolarPhotons(dt);
    updateIRPhotons(dt);
  }

  drawScene();
  updateTimeDisplay();
  requestAnimationFrame(animate);
}

function updateTimeDisplay() {
  const display = document.getElementById("time-display");
  if (display) {
    if (elapsedMy < 1) {
      display.textContent = (elapsedMy * 1000).toFixed(0) + " thousand years";
    } else {
      display.textContent = elapsedMy.toFixed(1) + " million years";
    }
  }
}

function setSimulationSpeed(value) { simulationSpeed = value; }
function setVolcanicActivity(value) { volcanicMultiplier = value; }
function setWeatheringRate(value) { weatheringMultiplier = value; }

function togglePause() {
  isPaused = !isPaused;
  return isPaused;
}

function resetSimulation() {
  elapsedMy = 0;
  simTime = 0;
  simulationSpeed = 1;
  volcanicMultiplier = 1;
  weatheringMultiplier = 1;
  atmosphericCO2 = BASE_CO2;
  RESERVOIRS.atmosphere.carbon = BASE_CO2;
  isPaused = false;
  eruptionParticles = [];
  raindrops = [];
  weatheringParticles = [];
  co2Molecules = [];
  irPhotons = [];
  solarPhotons = [];
  zoomMode = null;
}

requestAnimationFrame(animate);
