const RESERVOIRS = {
  atmosphere: {
    name: "Atmosphere",
    carbon: 720,
    unit: "GtC",
    x: 550, y: 40,
    width: 200, height: 50,
    description: "The atmosphere holds approximately 720 GtC as carbon dioxide (CO₂). On geological timescales, atmospheric CO₂ is regulated by the balance between volcanic outgassing (which adds CO₂) and silicate weathering (which removes it). This balance acts as Earth's thermostat, preventing runaway greenhouse or permanent icehouse conditions over billions of years.",
    color: "#B8D4E3"
  },
  volcano: {
    name: "Volcanic Degassing",
    carbon: null,
    unit: "",
    x: 55, y: 70,
    width: 100, height: 80,
    description: "Volcanoes release CO₂ stored deep in Earth's mantle and subducted carbonates back into the atmosphere. This process emits roughly 0.1 GtC per year. The chemical reaction at subduction zones is: CaCO₃ + SiO₂ → CaSiO₃ + CO₂. This CO₂ rises through magma and escapes via volcanic eruptions and diffuse venting.",
    color: "#8B4513"
  },
  exposed_rock: {
    name: "Silicate Rock (Weathering)",
    carbon: null,
    unit: "",
    x: 180, y: 100,
    width: 160, height: 60,
    description: "When rain absorbs atmospheric CO₂, it forms weak carbonic acid that dissolves silicate rocks. The reaction is: 2CO₂ + H₂O + CaSiO₃ → Ca²⁺ + 2HCO₃⁻ + SiO₂. This chemical weathering consumes about 0.1–0.15 GtC per year and is the primary long-term sink for atmospheric CO₂.",
    color: "#A0896C"
  },
  rivers: {
    name: "River Transport",
    carbon: null,
    unit: "",
    x: 390, y: 110,
    width: 100, height: 40,
    description: "Rivers carry dissolved calcium (Ca²⁺) and bicarbonate (HCO₃⁻) ions, the products of silicate and carbonate weathering, from land to the ocean. This dissolved inorganic carbon delivery is a crucial link in the geological carbon cycle, connecting terrestrial weathering to marine carbonate formation.",
    color: "#5B9BD5"
  },
  surface_ocean: {
    name: "Surface Ocean",
    carbon: 900,
    unit: "GtC",
    x: 620, y: 130,
    width: 180, height: 50,
    description: "The surface ocean holds about 900 GtC of dissolved inorganic carbon. It exchanges CO₂ with the atmosphere and receives dissolved weathering products from rivers. Marine organisms in these waters use dissolved calcium and bicarbonate to build calcium carbonate (CaCO₃) shells and skeletons.",
    color: "#3D8B7A"
  },
  deep_ocean: {
    name: "Deep Ocean",
    carbon: 37100,
    unit: "GtC",
    x: 640, y: 230,
    width: 180, height: 60,
    description: "The deep ocean is a massive carbon reservoir holding approximately 37,100 GtC as dissolved inorganic carbon (DIC). Dead marine organisms sink from the surface, carrying their carbon-rich shells into the deep. The deep ocean circulates on timescales of roughly 1,000 years, slowly mixing carbon throughout.",
    color: "#2C5F7C"
  },
  seafloor: {
    name: "Seafloor Sediments",
    carbon: 1750,
    unit: "GtC",
    x: 650, y: 340,
    width: 170, height: 50,
    description: "Seafloor sediments accumulate calcium carbonate shells and organic matter that sink from above. Over time, these sediments compact and lithify into sedimentary rock such as limestone and chalk. Approximately 0.15–0.2 GtC per year is buried in marine sediments. This is how carbon exits the ocean system on geological timescales.",
    color: "#D4C5A9"
  },
  sedimentary_rock: {
    name: "Sedimentary Rock",
    carbon: 60000000,
    unit: "GtC",
    x: 280, y: 300,
    width: 180, height: 70,
    description: "Sedimentary rocks, primarily limestone (CaCO₃) and kerogen-bearing shales, are Earth's largest carbon reservoir at over 60 million GtC in carbonates and 15 million GtC in organic kerogen. These rocks store carbon for hundreds of millions of years until tectonic processes carry them to subduction zones or expose them to weathering.",
    color: "#C4B596"
  },
  fossil_fuels: {
    name: "Fossil Fuel Deposits",
    carbon: 4130,
    unit: "GtC",
    x: 150, y: 260,
    width: 130, height: 50,
    description: "Fossil fuels (coal: 3,510 GtC, oil: 230 GtC, gas: 140 GtC, peat: 250 GtC) formed from ancient organic matter buried and transformed over millions of years by heat and pressure. They represent a small fraction of total sedimentary carbon but are significant because human extraction and burning releases this stored carbon back into the atmosphere far faster than geological processes can absorb it.",
    color: "#3D3D3D"
  },
  mantle: {
    name: "Earth's Mantle",
    carbon: 100000000,
    unit: "GtC",
    x: 350, y: 480,
    width: 200, height: 60,
    description: "The mantle contains an estimated 100 million GtC or more, making it one of the largest carbon reservoirs. Carbon enters the mantle via subduction of carbonate-bearing oceanic plates. It returns to the surface through volcanic degassing and mid-ocean ridge emissions. The mantle's carbon cycle operates on timescales of hundreds of millions of years.",
    color: "#8B4513"
  },
  subduction_zone: {
    name: "Subduction Zone",
    carbon: null,
    unit: "",
    x: 480, y: 380,
    width: 130, height: 80,
    description: "At subduction zones, oceanic plates carrying carbonate sediments and organic carbon dive beneath continental plates into the mantle. Intense heat and pressure cause metamorphism: CaCO₃ + SiO₂ → CaSiO₃ + CO₂. Some carbon is released as CO₂ through arc volcanism, while the rest descends deeper into the mantle. This process recycles roughly 0.02–0.05 GtC per year.",
    color: "#654321"
  }
};

const FLUXES = {
  volcanic_degassing: {
    name: "Volcanic Degassing",
    source: "mantle",
    target: "atmosphere",
    baseRate: 0.1,
    description: "CO₂ released from the mantle through volcanic eruptions and diffuse venting (~0.1 GtC/yr).",
    path: [
      { x: 75, y: 500 },
      { x: 75, y: 400 },
      { x: 75, y: 200 },
      { x: 75, y: 60 }
    ],
    color: "#E8A87C"
  },
  weathering: {
    name: "Silicate Weathering",
    source: "atmosphere",
    target: "exposed_rock",
    baseRate: 0.13,
    description: "Rainwater absorbs CO₂ and dissolves silicate rocks, removing carbon from the atmosphere (~0.13 GtC/yr).",
    path: [
      { x: 350, y: 50 },
      { x: 300, y: 80 },
      { x: 260, y: 120 }
    ],
    color: "#87CEEB"
  },
  river_transport: {
    name: "River Transport",
    source: "exposed_rock",
    target: "surface_ocean",
    baseRate: 0.13,
    description: "Dissolved calcium and bicarbonate ions are carried by rivers to the ocean (~0.13 GtC/yr).",
    path: [
      { x: 340, y: 130 },
      { x: 420, y: 125 },
      { x: 500, y: 120 },
      { x: 600, y: 140 }
    ],
    color: "#5B9BD5"
  },
  marine_uptake: {
    name: "Marine Carbonate Formation",
    source: "surface_ocean",
    target: "deep_ocean",
    baseRate: 0.2,
    description: "Marine organisms build CaCO₃ shells; dead organisms sink carrying carbon to depth (~0.2 GtC/yr).",
    path: [
      { x: 720, y: 170 },
      { x: 730, y: 220 },
      { x: 735, y: 260 }
    ],
    color: "#E8D5B7"
  },
  sedimentation: {
    name: "Sedimentation & Burial",
    source: "deep_ocean",
    target: "seafloor",
    baseRate: 0.18,
    description: "Carbonate shells and organic matter accumulate on the seafloor and are buried (~0.18 GtC/yr).",
    path: [
      { x: 740, y: 280 },
      { x: 735, y: 310 },
      { x: 730, y: 350 }
    ],
    color: "#D4C5A9"
  },
  lithification: {
    name: "Lithification",
    source: "seafloor",
    target: "sedimentary_rock",
    baseRate: 0.15,
    description: "Seafloor sediments compact and harden into sedimentary rock over millions of years (~0.15 GtC/yr).",
    path: [
      { x: 650, y: 370 },
      { x: 560, y: 360 },
      { x: 460, y: 340 }
    ],
    color: "#C4B596"
  },
  subduction: {
    name: "Subduction",
    source: "sedimentary_rock",
    target: "mantle",
    baseRate: 0.05,
    description: "Tectonic plates carry sedimentary rock into the mantle at subduction zones (~0.05 GtC/yr).",
    path: [
      { x: 460, y: 360 },
      { x: 500, y: 410 },
      { x: 480, y: 460 },
      { x: 430, y: 500 }
    ],
    color: "#8B6914"
  },
  fossil_formation: {
    name: "Fossil Fuel Formation",
    source: "sedimentary_rock",
    target: "fossil_fuels",
    baseRate: 0.01,
    description: "A small fraction of buried organic carbon transforms into coal, oil, and gas over millions of years (~0.01 GtC/yr).",
    path: [
      { x: 280, y: 310 },
      { x: 230, y: 290 },
      { x: 200, y: 275 }
    ],
    color: "#555555"
  }
};

const QUIZ_QUESTIONS = [
  {
    question: "What is the largest carbon reservoir on Earth?",
    options: [
      "The atmosphere",
      "The ocean",
      "Sedimentary rocks",
      "Fossil fuels"
    ],
    correct: 2,
    explanation: "Sedimentary rocks hold over 60 million GtC, far more than the ocean (38,000 GtC), atmosphere (720 GtC), or fossil fuels (4,130 GtC) combined."
  },
  {
    question: "What do volcanoes release into the atmosphere?",
    options: [
      "Oxygen from melted rock",
      "CO₂ from the Earth's interior",
      "Nitrogen from the mantle",
      "Water vapor only"
    ],
    correct: 1,
    explanation: "Volcanoes release CO₂ that was stored in the mantle and in subducted carbonate rocks. This is the main natural source of atmospheric CO₂ on geological timescales."
  },
  {
    question: "How does rain help remove CO₂ from the atmosphere?",
    options: [
      "Rain washes CO₂ into space",
      "Rainwater absorbs CO₂ and dissolves rocks, carrying carbon to the ocean",
      "Rain freezes CO₂ into ice caps",
      "Rain has no effect on CO₂"
    ],
    correct: 1,
    explanation: "Rain absorbs CO₂ to form a weak acid that breaks down silicate rocks. The dissolved carbon is then carried by rivers to the ocean, where it can be locked away in sediments."
  },
  {
    question: "What happens when the Earth gets warmer?",
    options: [
      "Weathering slows down, adding more CO₂",
      "Volcanoes stop erupting",
      "Weathering speeds up, removing more CO₂ and cooling the planet",
      "The ocean releases all its carbon at once"
    ],
    correct: 2,
    explanation: "Warmer temperatures mean more rain and faster chemical reactions, which speeds up rock weathering. This removes more CO₂ from the air, cooling things back down. This is called the geological thermostat."
  },
  {
    question: "How long does it take carbon to complete one trip through the geological cycle?",
    options: [
      "About 100 years",
      "About 10,000 years",
      "Millions to hundreds of millions of years",
      "About 1 billion years"
    ],
    correct: 2,
    explanation: "The geological carbon cycle is extremely slow. It takes 100 to 200 million years for carbon to move from rocks to the atmosphere to the ocean and back into rocks again."
  }
];

function formatCarbon(value) {
  if (value === null) return "";
  if (value >= 1000000) return (value / 1000000).toFixed(0) + "M GtC";
  if (value >= 1000) return (value / 1000).toFixed(1) + "K GtC";
  return value + " GtC";
}
