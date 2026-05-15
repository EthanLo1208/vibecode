let currentQuestion = 0;
let score = 0;
let answers = [];
let quizStarted = false;
let quizFinished = false;

function initQuiz() {
  const startBtn = document.getElementById("start-quiz-btn");
  startBtn.addEventListener("click", startQuiz);
}

function startQuiz() {
  quizStarted = true;
  quizFinished = false;
  currentQuestion = 0;
  score = 0;
  answers = [];

  document.getElementById("quiz-intro").style.display = "none";
  document.getElementById("quiz-questions").style.display = "block";
  document.getElementById("quiz-results").style.display = "none";

  renderQuestion();
}

function renderQuestion() {
  const container = document.getElementById("quiz-questions");
  const q = QUIZ_QUESTIONS[currentQuestion];

  const progressText = `Question ${currentQuestion + 1} of ${QUIZ_QUESTIONS.length}`;
  const progressPct = ((currentQuestion) / QUIZ_QUESTIONS.length) * 100;

  container.innerHTML = `
    <div class="quiz-progress">
      <span class="quiz-progress-text">${progressText}</span>
      <div class="quiz-progress-bar">
        <div class="quiz-progress-fill" style="width: ${progressPct}%"></div>
      </div>
    </div>
    <h3 class="quiz-question">${q.question}</h3>
    <div class="quiz-options" id="quiz-options"></div>
    <div class="quiz-feedback" id="quiz-feedback"></div>
    <button class="quiz-next-btn" id="quiz-next" style="display: none;">
      ${currentQuestion < QUIZ_QUESTIONS.length - 1 ? "Next Question" : "See Results"}
    </button>
  `;

  const optionsContainer = document.getElementById("quiz-options");
  q.options.forEach(function (option, index) {
    const btn = document.createElement("button");
    btn.className = "quiz-option";
    btn.textContent = option;
    btn.addEventListener("click", function () {
      selectAnswer(index);
    });
    optionsContainer.appendChild(btn);
  });

  document.getElementById("quiz-next").addEventListener("click", nextQuestion);
}

function selectAnswer(index) {
  const q = QUIZ_QUESTIONS[currentQuestion];
  const options = document.querySelectorAll(".quiz-option");
  const feedback = document.getElementById("quiz-feedback");
  const nextBtn = document.getElementById("quiz-next");

  options.forEach(function (btn) {
    btn.disabled = true;
    btn.classList.add("disabled");
  });

  const isCorrect = index === q.correct;
  options[index].classList.add(isCorrect ? "correct" : "incorrect");
  options[q.correct].classList.add("correct");

  if (isCorrect) {
    score++;
    feedback.innerHTML = `<span class="feedback-correct">Correct!</span> ${q.explanation}`;
  } else {
    feedback.innerHTML = `<span class="feedback-incorrect">Not quite.</span> ${q.explanation}`;
  }

  feedback.style.display = "block";
  nextBtn.style.display = "inline-block";

  answers.push({
    question: currentQuestion,
    selected: index,
    correct: q.correct,
    isCorrect: isCorrect
  });
}

function nextQuestion() {
  currentQuestion++;
  if (currentQuestion >= QUIZ_QUESTIONS.length) {
    showResults();
  } else {
    renderQuestion();
  }
}

function showResults() {
  quizFinished = true;
  document.getElementById("quiz-questions").style.display = "none";
  const resultsDiv = document.getElementById("quiz-results");
  resultsDiv.style.display = "block";

  const pct = Math.round((score / QUIZ_QUESTIONS.length) * 100);
  const grade = getGrade(pct);

  resultsDiv.innerHTML = `
    <div class="results-card">
      <div class="results-score-circle">
        <span class="results-score-number">${pct}%</span>
        <span class="results-score-label">${score}/${QUIZ_QUESTIONS.length}</span>
      </div>
      <h3 class="results-grade">${grade.label}</h3>
      <p class="results-message">${grade.message}</p>
      <div class="results-breakdown">
        <h4>Question Breakdown</h4>
        ${renderBreakdown()}
      </div>
      <button class="quiz-retry-btn" id="retry-quiz">Retake Quiz</button>
    </div>
  `;

  document.getElementById("retry-quiz").addEventListener("click", startQuiz);
}

function getGrade(pct) {
  if (pct >= 90) return { label: "Excellent", message: "You have a strong understanding of the geological carbon cycle." };
  if (pct >= 75) return { label: "Good", message: "Solid grasp of the key concepts. Review the processes you missed." };
  if (pct >= 50) return { label: "Fair", message: "You understand the basics. Try exploring the simulation more, then retake the quiz." };
  return { label: "Needs Review", message: "Spend more time with the interactive simulation above, clicking on each reservoir and process to learn how they connect." };
}

function renderBreakdown() {
  return answers.map(function (a, i) {
    const q = QUIZ_QUESTIONS[i];
    const icon = a.isCorrect ? "&#10003;" : "&#10007;";
    const cls = a.isCorrect ? "breakdown-correct" : "breakdown-incorrect";
    return `
      <div class="breakdown-item ${cls}">
        <span class="breakdown-icon">${icon}</span>
        <span class="breakdown-text">Q${i + 1}: ${q.question}</span>
      </div>
    `;
  }).join("");
}

document.addEventListener("DOMContentLoaded", initQuiz);
