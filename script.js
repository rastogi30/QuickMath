// QuickMath - independent timed tests
// Each topic has 10 questions. Core settings can be changed below.

const QUESTIONS_PER_TEST = 10;
const STANDARD_TIME = 10; // seconds per question
const MIXED_TIME = 30;    // seconds per mixed-calculation question
const FEEDBACK_DELAY = 650; // brief pause after an answer before next question

const topicInfo = {
  tables: { title: "Multiplication Tables", seconds: STANDARD_TIME },
  consecutive: { title: "Consecutive Multiplication", seconds: STANDARD_TIME },
  squares: { title: "Square Numbers", seconds: STANDARD_TIME },
  cubes: { title: "Cube Numbers", seconds: STANDARD_TIME },
  mixed: { title: "Mixed Calculations", seconds: MIXED_TIME }
};

const $ = (id) => document.getElementById(id);
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

let selectedTopic = null;
let questions = [];
let currentIndex = 0;
let timeLeft = 0;
let timerId = null;
let advanceId = null;
let questionStartedAt = 0;
let testStartedAt = 0;
let testEndedAt = 0;
let isAnswered = false;

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function makeQuestion(topic) {
  let a, b, c, answer, html;

  if (topic === "tables") {
    const [min, max] = $("tableRange").value.split("-").map(Number);
    a = rand(min, max);
    b = rand(1, 12);
    answer = a * b;
    html = `${a} <span class="op">×</span> ${b} = ?`;
  } else if (topic === "consecutive") {
    a = rand(1, 25);
    answer = a * (a + 1);
    html = `${a} <span class="op">×</span> ${a + 1} = ?`;
  } else if (topic === "squares") {
    a = rand(1, 30);
    answer = a * a;
    html = `${a}<sup>2</sup> = ?`;
  } else if (topic === "cubes") {
    a = rand(1, 25);
    answer = a * a * a;
    html = `${a}<sup>3</sup> = ?`;
  } else {
    return makeMixedQuestion();
  }

  return { html, answer, userAnswer: null, status: "pending", secondsUsed: 0 };
}

function makeMixedQuestion() {
  const type = rand(0, 7);
  let a, b, c, answer, html;

  switch (type) {
    case 0: // Addition
      a = rand(10, 999); b = rand(10, 999);
      answer = a + b;
      html = `${a} <span class="op">+</span> ${b} = ?`;
      break;
    case 1: // Subtraction, non-negative result
      a = rand(100, 1500); b = rand(1, a);
      answer = a - b;
      html = `${a} <span class="op">−</span> ${b} = ?`;
      break;
    case 2: // Multiplication
      a = rand(2, 50); b = rand(2, 25);
      answer = a * b;
      html = `${a} <span class="op">×</span> ${b} = ?`;
      break;
    case 3: // Exact division
      b = rand(2, 25); c = rand(2, 50); a = b * c;
      answer = c;
      html = `${a} <span class="op">÷</span> ${b} = ?`;
      break;
    case 4: // Addition + multiplication (BODMAS)
      a = rand(10, 200); b = rand(2, 25); c = rand(2, 15);
      answer = a + b * c;
      html = `${a} <span class="op">+</span> ${b} <span class="op">×</span> ${c} = ?`;
      break;
    case 5: // Subtraction + multiplication (BODMAS)
      b = rand(2, 20); c = rand(2, 12); a = rand(b * c, 1000);
      answer = a - b * c;
      html = `${a} <span class="op">−</span> ${b} <span class="op">×</span> ${c} = ?`;
      break;
    case 6: // Addition + subtraction
      a = rand(100, 800); b = rand(10, 200); c = rand(1, a + b);
      answer = a + b - c;
      html = `${a} <span class="op">+</span> ${b} <span class="op">−</span> ${c} = ?`;
      break;
    default: // Multiplication + addition + subtraction
      a = rand(10, 100); b = rand(2, 15); c = rand(1, 100);
      answer = a * b + c;
      html = `${a} <span class="op">×</span> ${b} <span class="op">+</span> ${c} = ?`;
  }

  return { html, answer, userAnswer: null, status: "pending", secondsUsed: 0 };
}

function clearClocks() {
  if (timerId) clearInterval(timerId);
  if (advanceId) clearTimeout(advanceId);
  timerId = null;
  advanceId = null;
}

function startTest(topic) {
  clearClocks();
  selectedTopic = topic;
  questions = Array.from({ length: QUESTIONS_PER_TEST }, () => makeQuestion(topic));
  currentIndex = 0;
  testStartedAt = Date.now();
  testEndedAt = 0;

  $("homeScreen").classList.add("hidden");
  $("resultScreen").classList.add("hidden");
  $("testScreen").classList.remove("hidden");

  $("testTitle").textContent = topicInfo[topic].title;
  $("testTopicLabel").textContent = `${QUESTIONS_PER_TEST} QUESTIONS`;
  showQuestion();
}

function showQuestion() {
  clearClocks();

  if (currentIndex >= questions.length) {
    finishTest();
    return;
  }

  isAnswered = false;
  const question = questions[currentIndex];
  timeLeft = topicInfo[selectedTopic].seconds;
  questionStartedAt = Date.now();

  $("question").innerHTML = question.html;
  $("questionCounter").textContent = `Question ${currentIndex + 1} of ${QUESTIONS_PER_TEST}`;
  $("progressPercent").textContent = `${Math.round(((currentIndex + 1) / QUESTIONS_PER_TEST) * 100)}%`;
  $("progressBar").style.width = `${((currentIndex + 1) / QUESTIONS_PER_TEST) * 100}%`;
  $("timer").textContent = timeLeft;
  $("timer").parentElement.classList.remove("warning");
  $("answerInput").value = "";
  $("answerInput").disabled = false;
  $("submitAnswer").disabled = false;
  $("instantFeedback").textContent = "";
  $("instantFeedback").className = "instant-feedback";
  $("answerInput").focus();

  timerId = setInterval(() => {
    timeLeft -= 1;
    $("timer").textContent = timeLeft;

    if (timeLeft <= 5) $("timer").parentElement.classList.add("warning");

    if (timeLeft <= 0) {
      clearInterval(timerId);
      timerId = null;
      handleTimeout();
    }
  }, 1000);
}

function recordAnswer() {
  if (isAnswered) return;

  const raw = $("answerInput").value.trim();
  if (raw === "") {
    $("answerInput").focus();
    return;
  }

  const value = Number(raw);
  if (!Number.isFinite(value)) return;

  isAnswered = true;
  clearClocks();

  const question = questions[currentIndex];
  question.userAnswer = value;
  question.secondsUsed = Math.min(
    topicInfo[selectedTopic].seconds,
    (Date.now() - questionStartedAt) / 1000
  );

  if (Math.abs(value - question.answer) < 1e-9) {
    question.status = "correct";
    $("instantFeedback").textContent = "Correct!";
    $("instantFeedback").className = "instant-feedback good";
  } else {
    question.status = "incorrect";
    $("instantFeedback").textContent = `Incorrect. Correct answer: ${question.answer}`;
    $("instantFeedback").className = "instant-feedback bad";
  }

  lockAnswer();
  advanceId = setTimeout(() => {
    currentIndex += 1;
    showQuestion();
  }, FEEDBACK_DELAY);
}

function handleTimeout() {
  if (isAnswered) return;

  isAnswered = true;
  const question = questions[currentIndex];
  question.status = "unattempted";
  question.userAnswer = null;
  question.secondsUsed = topicInfo[selectedTopic].seconds;

  $("instantFeedback").textContent = `Time's up. Answer: ${question.answer}`;
  $("instantFeedback").className = "instant-feedback bad";
  lockAnswer();

  advanceId = setTimeout(() => {
    currentIndex += 1;
    showQuestion();
  }, FEEDBACK_DELAY);
}

function lockAnswer() {
  $("answerInput").disabled = true;
  $("submitAnswer").disabled = true;
}

function finishTest() {
  clearClocks();
  testEndedAt = Date.now();
  showResults();
}

function showResults() {
  $("testScreen").classList.add("hidden");
  $("resultScreen").classList.remove("hidden");

  const correct = questions.filter(q => q.status === "correct").length;
  const incorrect = questions.filter(q => q.status === "incorrect").length;
  const unattempted = questions.filter(q => q.status === "unattempted").length;
  const accuracy = Math.round((correct / QUESTIONS_PER_TEST) * 100);
  const elapsed = Math.round((testEndedAt - testStartedAt) / 1000);

  $("accuracy").textContent = `${accuracy}%`;
  $("accuracyBar").style.width = `${accuracy}%`;
  $("resultSummary").textContent = `You got ${correct} out of ${QUESTIONS_PER_TEST} questions correct.`;
  $("resultSubtitle").textContent = `${topicInfo[selectedTopic].title} · Test completed`;
  $("resultCorrect").textContent = correct;
  $("resultIncorrect").textContent = incorrect;
  $("resultUnattempted").textContent = unattempted;
  $("resultTime").textContent = formatTime(elapsed);

  $("reviewList").innerHTML = questions.map((q, index) => {
    const statusLabel = q.status === "correct" ? "Correct" :
      q.status === "incorrect" ? "Incorrect" : "Unattempted";
    const answerLine = q.status === "unattempted"
      ? `Correct answer: ${q.answer}`
      : `Your answer: ${q.userAnswer} · Correct answer: ${q.answer}`;
    return `
      <div class="review-item">
        <div>
          <div class="review-question">Q${index + 1}. ${q.html}</div>
          <div class="review-detail">${answerLine}</div>
        </div>
        <span class="review-status ${q.status === "correct" ? "good" : q.status === "incorrect" ? "bad" : "skip"}">${statusLabel}</span>
      </div>`;
  }).join("");
}

function goHome() {
  clearClocks();
  $("testScreen").classList.add("hidden");
  $("resultScreen").classList.add("hidden");
  $("homeScreen").classList.remove("hidden");
  selectedTopic = null;
}

$("answerForm").addEventListener("submit", event => {
  event.preventDefault();
  recordAnswer();
});

document.querySelectorAll(".topic-card").forEach(button => {
  button.addEventListener("click", () => startTest(button.dataset.topic));
});

$("exitTest").addEventListener("click", () => {
  const confirmed = window.confirm("Exit this test? Your current test progress will be lost.");
  if (confirmed) goHome();
});

$("retryTest").addEventListener("click", () => startTest(selectedTopic));
$("backHome").addEventListener("click", goHome);

// Initial screen is the topic-selection page.
