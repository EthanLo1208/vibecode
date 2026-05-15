const TUTORIAL_STEPS = [
  {
    title: "Welcome to the Geological Carbon Cycle",
    text: "This interactive simulation shows how carbon moves through Earth's rocks, oceans, and atmosphere over millions of years. Let's walk through it step by step.",
    highlight: null,
    position: "center"
  },
  {
    title: "The Atmosphere",
    text: "At the top is the atmosphere, holding about 720 GtC as CO₂. On geological timescales, its CO₂ level is controlled by the balance between volcanic emissions and rock weathering.",
    highlight: { x: 0, y: 0, w: 100, h: 15 },
    position: "below"
  },
  {
    title: "Volcanic Degassing",
    text: "On the left, volcanoes release CO₂ from deep within the Earth back into the atmosphere. This adds about 0.1 GtC per year. Watch for the golden carbon particles rising upward from the volcano.",
    highlight: { x: 0, y: 4, w: 14, h: 25 },
    position: "right"
  },
  {
    title: "Silicate Weathering",
    text: "Rain absorbs CO₂ from the air and forms a weak acid that dissolves exposed rocks. This reaction (2CO₂ + H₂O + CaSiO₃ → Ca²⁺ + 2HCO₃⁻ + SiO₂) removes CO₂ from the atmosphere. Look for particles moving downward from the sky onto the mountains.",
    highlight: { x: 12, y: 8, w: 25, h: 12 },
    position: "right"
  },
  {
    title: "River Transport",
    text: "Dissolved calcium and bicarbonate ions from weathering are carried by rivers to the ocean. Follow the particles flowing from land to sea across the coastline.",
    highlight: { x: 33, y: 15, w: 20, h: 8 },
    position: "below"
  },
  {
    title: "The Ocean",
    text: "The ocean holds about 38,000 GtC total. Marine organisms use dissolved ions to build calcium carbonate (CaCO₃) shells. When they die, their shells sink toward the seafloor, carrying carbon downward.",
    highlight: { x: 52, y: 15, w: 48, h: 45 },
    position: "left"
  },
  {
    title: "Seafloor Sediments & Burial",
    text: "Shells and organic matter accumulate on the seafloor. Over millions of years, these sediments compact and harden into sedimentary rock like limestone. About 0.18 GtC per year gets buried this way.",
    highlight: { x: 52, y: 58, w: 48, h: 12 },
    position: "above"
  },
  {
    title: "Sedimentary Rock — The Largest Reservoir",
    text: "Sedimentary rocks hold over 60 million GtC in carbonates plus 15 million GtC as kerogen. This is by far the largest carbon reservoir on Earth, storing carbon for hundreds of millions of years.",
    highlight: { x: 0, y: 33, w: 48, h: 20 },
    position: "right"
  },
  {
    title: "Subduction",
    text: "At tectonic plate boundaries, ocean plates carrying carbonate sediments dive beneath continental plates. This subduction carries carbon deep into the Earth's mantle, completing the cycle. Look for particles moving downward along the dashed line.",
    highlight: { x: 42, y: 60, w: 15, h: 22 },
    position: "left"
  },
  {
    title: "The Geological Thermostat",
    text: "This cycle is self-regulating: if CO₂ rises, warming accelerates weathering, which removes more CO₂. If CO₂ falls, cooling slows weathering, letting volcanic CO₂ build back up. Try adjusting the Volcanic Activity and Weathering Intensity sliders to see this balance shift.",
    highlight: null,
    position: "center",
    highlightControls: true
  },
  {
    title: "Try It Yourself!",
    text: "Click on any part of the diagram to read detailed descriptions. Adjust the sliders to experiment with the geological thermostat. When you're ready, scroll down to take the knowledge quiz. Have fun exploring!",
    highlight: null,
    position: "center"
  }
];

let tutorialActive = false;
let tutorialStep = 0;

function startTutorial() {
  tutorialActive = true;
  tutorialStep = 0;
  renderTutorialStep();
  document.getElementById("tutorial-overlay").style.display = "flex";
}

function endTutorial() {
  tutorialActive = false;
  document.getElementById("tutorial-overlay").style.display = "none";
  localStorage.setItem("tutorialSeen", "true");
}

function nextTutorialStep() {
  tutorialStep++;
  if (tutorialStep >= TUTORIAL_STEPS.length) {
    endTutorial();
    return;
  }
  renderTutorialStep();
}

function prevTutorialStep() {
  if (tutorialStep > 0) {
    tutorialStep--;
    renderTutorialStep();
  }
}

function renderTutorialStep() {
  const step = TUTORIAL_STEPS[tutorialStep];
  const overlay = document.getElementById("tutorial-overlay");
  const spotlight = document.getElementById("tutorial-spotlight");
  const card = document.getElementById("tutorial-card");
  const title = document.getElementById("tutorial-title");
  const text = document.getElementById("tutorial-text");
  const counter = document.getElementById("tutorial-counter");
  const prevBtn = document.getElementById("tutorial-prev");
  const nextBtn = document.getElementById("tutorial-next");
  const dots = document.getElementById("tutorial-dots");

  title.textContent = step.title;
  text.textContent = step.text;
  counter.textContent = `Step ${tutorialStep + 1} of ${TUTORIAL_STEPS.length}`;
  prevBtn.style.display = tutorialStep === 0 ? "none" : "inline-block";
  nextBtn.textContent = tutorialStep === TUTORIAL_STEPS.length - 1 ? "Get Started" : "Next";

  renderDots(dots);

  if (step.highlight) {
    positionSpotlight(spotlight, step.highlight);
    spotlight.style.display = "block";
  } else {
    spotlight.style.display = "none";
  }

  positionCard(card, step);

  if (step.highlightControls) {
    document.querySelector(".control-panel").classList.add("tutorial-highlight-controls");
  } else {
    document.querySelector(".control-panel").classList.remove("tutorial-highlight-controls");
  }
}

function getCanvasRect() {
  const wrapper = document.querySelector(".simulation-wrapper");
  const canvas = document.getElementById("canvas-container");
  const wRect = wrapper.getBoundingClientRect();
  const cRect = canvas.getBoundingClientRect();
  return {
    offsetLeft: cRect.left - wRect.left,
    offsetTop: cRect.top - wRect.top,
    width: cRect.width,
    height: cRect.height,
    wrapperWidth: wRect.width,
    wrapperHeight: wRect.height
  };
}

function positionSpotlight(spotlight, highlight) {
  const cr = getCanvasRect();
  const left = cr.offsetLeft + (highlight.x / 100) * cr.width;
  const top = cr.offsetTop + (highlight.y / 100) * cr.height;
  const width = (highlight.w / 100) * cr.width;
  const height = (highlight.h / 100) * cr.height;

  spotlight.style.left = left + "px";
  spotlight.style.top = top + "px";
  spotlight.style.width = width + "px";
  spotlight.style.height = height + "px";
}

function positionCard(card, step) {
  card.removeAttribute("style");
  card.className = "tutorial-card";

  if (!step.highlight || step.position === "center") {
    card.classList.add("tutorial-card-center");
    return;
  }

  const cr = getCanvasRect();
  const h = step.highlight;
  const spotLeft = cr.offsetLeft + (h.x / 100) * cr.width;
  const spotTop = cr.offsetTop + (h.y / 100) * cr.height;
  const spotW = (h.w / 100) * cr.width;
  const spotH = (h.h / 100) * cr.height;
  const gap = 12;

  card.classList.add("tutorial-card-positioned");

  switch (step.position) {
    case "right":
      card.style.left = (spotLeft + spotW + gap) + "px";
      card.style.top = spotTop + "px";
      break;
    case "left":
      card.style.right = (cr.wrapperWidth - spotLeft + gap) + "px";
      card.style.top = spotTop + "px";
      break;
    case "below":
      card.style.left = spotLeft + "px";
      card.style.top = (spotTop + spotH + gap) + "px";
      break;
    case "above":
      card.style.left = spotLeft + "px";
      card.style.bottom = (cr.wrapperHeight - spotTop + gap) + "px";
      break;
  }
}

function renderDots(container) {
  container.innerHTML = "";
  for (let i = 0; i < TUTORIAL_STEPS.length; i++) {
    const dot = document.createElement("span");
    dot.className = "tutorial-dot" + (i === tutorialStep ? " active" : "");
    container.appendChild(dot);
  }
}

function initTutorial() {
  const startBtn = document.getElementById("start-tutorial-btn");
  const restartBtn = document.getElementById("restart-tutorial-btn");
  const nextBtn = document.getElementById("tutorial-next");
  const prevBtn = document.getElementById("tutorial-prev");
  const skipBtn = document.getElementById("tutorial-skip");

  startBtn.addEventListener("click", startTutorial);
  restartBtn.addEventListener("click", startTutorial);
  nextBtn.addEventListener("click", nextTutorialStep);
  prevBtn.addEventListener("click", prevTutorialStep);
  skipBtn.addEventListener("click", endTutorial);

  document.addEventListener("keydown", function (e) {
    if (!tutorialActive) return;
    if (e.key === "ArrowRight" || e.key === "Enter") nextTutorialStep();
    if (e.key === "ArrowLeft") prevTutorialStep();
    if (e.key === "Escape") endTutorial();
  });

  if (!localStorage.getItem("tutorialSeen")) {
    startTutorial();
  }
}

document.addEventListener("DOMContentLoaded", initTutorial);
