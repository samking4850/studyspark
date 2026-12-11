"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, AudioLines, BookOpen, Bot, CalendarDays, Check, CheckCircle2, CircleHelp, Clock3, Coffee, FileText, Gamepad2, GraduationCap, Headphones, Image, Layers, Lightbulb, MessageCircle, Network, Pause, Play, Presentation, RotateCcw, Send, Shuffle, Sparkles, Target, Users, X } from "lucide-react";
import CommunityChatPanel from "./CommunityChatPanel";

const targets = [
  { id: "present-value", title: "Explain present value", detail: "Connect a future amount of money to what it is worth today." },
  { id: "interest", title: "Compare simple and compound interest", detail: "See how interest grows over time in two different ways." },
  { id: "decisions", title: "Apply time value of money", detail: "Use time value of money to think through a real financial choice." },
];

const demoAssessments = [
  { id: "exam-1", title: "Exam 1", daysAway: 14, targetId: "present-value", topics: ["Present and future value", "Simple and compound interest", "Comparing money over time"] },
  { id: "quiz-4", title: "Quiz 4", daysAway: 5, targetId: "interest", topics: ["Simple interest", "Compound interest", "Interest earned over time"] },
  { id: "quiz-5", title: "Quiz 5", daysAway: 12, targetId: "decisions", topics: ["Present and future value", "Interest rate", "Timing a financial choice"] },
] as const;

function assessmentDate(daysAway: number) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + daysAway);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const lessonExamples = {
  "present-value": {
    explanation: "Present value helps you compare money you have now with money you may receive later. Time matters because money today can be saved or invested.",
    example: "You can receive $100 today or $100 one year from now. If your money can earn interest, the $100 today can grow—so it is worth more than the same amount received later.",
    formula: "PV = FV ÷ (1 + r)ᵗ",
    worked: "$100 ÷ 1.10 = $90.91 today, if $100 arrives in one year and the annual rate is 10%.",
    question: "You can receive $100 today or $100 one year from now. Which would usually be worth more?",
    correct: "The $100 today",
    other: "The $100 next year",
    feedback: "Right. Money today has more time to earn interest.",
    hint: "Think about what the money could earn during the year.",
  },
  interest: {
    explanation: "Simple interest is calculated on the starting amount. Compound interest also earns interest on the interest that has already built up.",
    example: "At 10% a year, $100 earns $10 each year with simple interest. With compound interest, the second year earns interest on $110, so it grows a little more.",
    formula: "Simple: A = P(1 + rt) · Compound: A = P(1 + r)ᵗ",
    worked: "For $100 at 10% over 2 years: simple interest = $120; annual compounding = $121.",
    question: "After two years at the same positive rate, which usually grows more?",
    correct: "Compound interest",
    other: "Simple interest",
    feedback: "Right. Compound interest also earns on past interest.",
    hint: "With compounding, the amount earning interest grows each period.",
  },
  decisions: {
    explanation: "Time value of money helps you compare choices that happen at different times. The interest you could earn is one reason timing matters.",
    example: "Imagine choosing between $1,000 today and $1,000 a year from now. If you can earn interest, receiving the money today gives you a chance to grow it.",
    formula: "Compare each option in today’s dollars: PV = FV ÷ (1 + r)ᵗ",
    worked: "$1,050 in one year is worth $1,000 today at a 5% annual rate: $1,050 ÷ 1.05 = $1,000.",
    question: "If you can earn interest, which usually has greater value?",
    correct: "$1,000 today",
    other: "$1,000 next year",
    feedback: "Right. Receiving money sooner gives it time to earn interest.",
    hint: "Consider what you could do with money received sooner.",
  },
} as const;

const studyFormats = [
  { id: "audio", title: "Podcast", subtitle: "Listen to a conversation", icon: Headphones },
  { id: "slides", title: "Slide deck", subtitle: "Learn one idea at a time", icon: Presentation },
  { id: "quiz", title: "Trivia quiz", subtitle: "Check what you know", icon: CircleHelp },
  { id: "flashcards", title: "Flashcards", subtitle: "Recall key terms", icon: Layers },
  { id: "matching", title: "Matching", subtitle: "Connect terms and ideas", icon: Shuffle },
  { id: "notes", title: "Study notes", subtitle: "Review a clear summary", icon: FileText },
  { id: "mindmap", title: "Mind map", subtitle: "See how ideas connect", icon: Network },
  { id: "visual", title: "Visual guide", subtitle: "Learn with a visual summary", icon: Image },
  { id: "game", title: "Study game", subtitle: "Practice as you play", icon: Gamepad2 },
] as const;
type StudyFormat = (typeof studyFormats)[number]["id"];

type PracticeQuestion = { prompt: string; choices: string[]; answer: number; hint: string; explanation: string };

const practiceQuestionSets: Record<string, PracticeQuestion[]> = {
  "present-value": [
    { prompt: "$100 arrives one year from now. At a 10% annual rate, about what is it worth today?", choices: ["$100.00", "$90.91", "$110.00"], answer: 1, hint: "Discount one year by dividing by 1.10.", explanation: "$100 ÷ 1.10 = $90.91, so the future $100 is worth about $90.91 today." },
    { prompt: "If the discount rate rises, what usually happens to the present value of the same future payment?", choices: ["It rises", "It stays exactly the same", "It falls"], answer: 2, hint: "A higher rate means each future dollar is discounted more.", explanation: "A higher discount rate reduces present value because the future payment is compared with a stronger return today." },
    { prompt: "Why can $100 today be worth more than $100 received next year?", choices: ["Present value ignores time", "Today’s $100 can earn a return during the year", "The later $100 is always smaller"], answer: 1, hint: "Think about what you could do with money received now.", explanation: "Money received today has time to be saved or invested before next year." },
  ],
  interest: [
    { prompt: "$100 earns 10% simple interest for two years. What is the ending balance?", choices: ["$121", "$120", "$110"], answer: 1, hint: "Simple interest is based on the original $100 each year.", explanation: "It earns $10 per year for two years: $100 + $20 = $120." },
    { prompt: "What makes compound interest grow faster over time?", choices: ["The rate must double each year", "Interest can earn interest", "The starting principal disappears"], answer: 1, hint: "Look at what the second year earns interest on.", explanation: "With compounding, each period’s interest is added to the balance and can earn interest later." },
    { prompt: "At a positive rate over multiple years, which usually ends with the larger balance?", choices: ["Simple interest", "They are always equal", "Annual compounding"], answer: 2, hint: "One method includes interest earned on earlier interest.", explanation: "Compound interest can earn returns on both principal and accumulated interest." },
  ],
  decisions: [
    { prompt: "At a 5% annual rate, what is $1,050 received in one year worth today?", choices: ["$1,050", "$1,000", "$1,102.50"], answer: 1, hint: "Divide the future amount by 1.05.", explanation: "$1,050 ÷ 1.05 = $1,000 in present value." },
    { prompt: "When comparing cash flows at different dates, what should you do first?", choices: ["Compare only the largest number", "Convert them to the same point in time", "Ignore the interest rate"], answer: 1, hint: "A dollar today and a dollar later are not automatically equivalent.", explanation: "Translate the options to the same date, often today, before comparing them." },
    { prompt: "What does a higher opportunity return generally do to the value today of money received later?", choices: ["Lower its present value", "Raise its present value", "Remove the time difference"], answer: 0, hint: "A stronger return available today makes waiting more costly.", explanation: "A higher discount rate lowers the present value of a fixed future amount." },
  ],
};

const preferredStudyPlan: { format: StudyFormat; minutes: number; reason: string }[] = [
  { format: "slides", minutes: 5, reason: "Plain-language explanations and worked examples are a strong fit." },
  { format: "flashcards", minutes: 4, reason: "Quick recall practice helps reinforce the key terms." },
  { format: "quiz", minutes: 4, reason: "Hinted questions give a low-pressure way to check understanding." },
];

export default function ProfessorDemo() {
  const [view, setView] = useState<"teacher" | "student">("teacher");
  const [targetId, setTargetId] = useState(targets[0].id);
  const [studyFormat, setStudyFormat] = useState<StudyFormat>("slides");
  const [answered, setAnswered] = useState<"correct" | "incorrect" | null>(null);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelection, setQuizSelection] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizComplete, setQuizComplete] = useState(false);
  const [gameIndex, setGameIndex] = useState(0);
  const [gameSelection, setGameSelection] = useState<number | null>(null);
  const [gameScore, setGameScore] = useState(0);
  const [gameLastPoints, setGameLastPoints] = useState(0);
  const [gameTopicIndex, setGameTopicIndex] = useState(0);
  const [gameTopicCorrect, setGameTopicCorrect] = useState(0);
  const [trainCars, setTrainCars] = useState(3);
  const [powerCharge, setPowerCharge] = useState(0);
  const [powerUpChoiceOpen, setPowerUpChoiceOpen] = useState(false);
  const [doubleAnswers, setDoubleAnswers] = useState(0);
  const [skipCharges, setSkipCharges] = useState(0);
  const [gameMessage, setGameMessage] = useState("");
  const [gameResult, setGameResult] = useState<"crash" | "complete" | null>(null);
  const [gameComplete, setGameComplete] = useState(false);
  const [studyModeOpen, setStudyModeOpen] = useState(false);
  const [preferencesOn, setPreferencesOn] = useState(false);
  const [customTargetInput, setCustomTargetInput] = useState("");
  const [customTarget, setCustomTarget] = useState("");
  const [slideIndex, setSlideIndex] = useState(0);
  const [podcastPlaying, setPodcastPlaying] = useState(false);
  const [podcastNotice, setPodcastNotice] = useState("");
  const [selectedMatch, setSelectedMatch] = useState("");
  const [matchedTerms, setMatchedTerms] = useState<string[]>([]);
  const [matchFeedback, setMatchFeedback] = useState("");
  const [activeAssessmentId, setActiveAssessmentId] = useState("");
  const [masteryEvidence, setMasteryEvidence] = useState<Record<string, string[]>>({});
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerMode, setTimerMode] = useState<"focus" | "break">("focus");
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerOpen, setTimerOpen] = useState(false);
  const [communityOpen, setCommunityOpen] = useState(false);
  const [chatText, setChatText] = useState("");
  const [tutorOpen, setTutorOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: "student" | "tutor"; text: string }[]>([
    { role: "tutor", text: "Hi! I can help you work through this course goal. What part feels confusing?" },
  ]);
  const target = targets.find((item) => item.id === targetId) ?? targets[0];
  const activeTarget = customTarget ? { id: "custom", title: customTarget, detail: "A custom goal set by the professor for this course." } : target;
  const activeAssessment = demoAssessments.find((item) => item.id === activeAssessmentId);
  const studyTarget = activeAssessment
    ? targets.find((item) => item.id === activeAssessment.targetId) ?? activeTarget
    : activeTarget;
  const studyTitle = activeAssessment?.title ?? activeTarget.title;
  const progressTopics = activeAssessment?.topics ?? ["Explain the main idea", "Work through a course example", "Apply it to a new question"];
  const completedTopics = Math.min(progressTopics.length, masteryEvidence[studyTitle]?.length ?? 0);
  const progressPercent = Math.round((completedTopics / progressTopics.length) * 100);
  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((remaining) => {
        if (remaining <= 1) {
          setTimerRunning(false);
          setTimerMode((mode) => mode === "focus" ? "break" : "focus");
          return timerMode === "focus" ? 5 * 60 : 25 * 60;
        }
        return remaining - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning, timerMode]);
  function sendTutorMessage(text = chatText) {
    const message = text.trim();
    if (!message) return;
    setChatMessages((messages) => [...messages, { role: "student", text: message }, { role: "tutor", text: `Let’s break that down using your class goal: ${studyTarget.detail} Start by explaining what happens to the amount over time. Which part would you like to look at first?` }]);
    setChatText("");
  }
  function resetStudyTimer() {
    setTimerRunning(false);
    setTimerMode("focus");
    setSecondsLeft(25 * 60);
  }
  function recordMasteryEvidence(activity: string) {
    setMasteryEvidence((evidence) => {
      const current = evidence[studyTitle] ?? [];
      if (current.includes(activity)) return evidence;
      return { ...evidence, [studyTitle]: [...current, activity] };
    });
  }
  function answerQuestion(result: "correct" | "incorrect", activity: string) {
    setAnswered(result);
    if (result === "correct") recordMasteryEvidence(activity);
  }
  const matchPairs = studyTarget.id === "custom" ? [
    { term: "Learning goal", meaning: "What students are working to understand" },
    { term: "Course source", meaning: "Material selected by the professor" },
    { term: "Study check", meaning: "Practice to check understanding" },
  ] : studyTarget.id === "interest" ? [
    { term: "Simple interest", meaning: "Earns on starting amount" },
    { term: "Compound interest", meaning: "Earns on growing balance" },
    { term: "Principal", meaning: "Initial amount invested" },
  ] : studyTarget.id === "decisions" ? [
    { term: "Present choice", meaning: "Money available now" },
    { term: "Future choice", meaning: "Money received later" },
    { term: "Interest rate", meaning: "Growth used to compare" },
  ] : [
    { term: "Present value", meaning: "Value in today’s terms" },
    { term: "Future value", meaning: "Amount received later" },
    { term: "Interest rate", meaning: "Rate money can grow" },
  ];
  const mapNodes = studyTarget.id === "custom" ? [
    { position: "map-top", title: "Course concept", detail: "idea in the lesson" },
    { position: "map-left", title: "Source example", detail: "from class material" },
    { position: "map-right", title: "Key detail", detail: "supports the goal" },
    { position: "map-bottom", title: "Practice", detail: "explain in your own words" },
  ] : studyTarget.id === "interest" ? [
    { position: "map-top", title: "Starting amount", detail: "principal" },
    { position: "map-left", title: "Simple interest", detail: "on the principal" },
    { position: "map-right", title: "Compound interest", detail: "on a growing balance" },
    { position: "map-bottom", title: "Time periods", detail: "how long it grows" },
  ] : studyTarget.id === "decisions" ? [
    { position: "map-top", title: "Amount", detail: "how much money" },
    { position: "map-left", title: "Timing", detail: "now or later" },
    { position: "map-right", title: "Interest rate", detail: "potential growth" },
    { position: "map-bottom", title: "Compare", detail: "weigh the choices" },
  ] : [
    { position: "map-top", title: "Money today", detail: "current value" },
    { position: "map-left", title: "Future amount", detail: "received later" },
    { position: "map-right", title: "Interest rate", detail: "growth over time" },
    { position: "map-bottom", title: "Time period", detail: "when value changes" },
  ];
  const lesson = studyTarget.id in lessonExamples
    ? lessonExamples[studyTarget.id as keyof typeof lessonExamples]
    : {
      explanation: `Use the class materials to understand the key ideas behind “${studyTarget.title}.”`,
      example: `Review a relevant example in the class materials. Then explain how it supports this goal: ${studyTarget.title}.`,
      formula: "Use the relationship shown in your class material.",
      worked: "Find the known values, identify what the question asks, then apply the course method.",
      question: `Which class source would best help you work toward “${studyTarget.title}”?`,
      correct: "A source that explains this goal",
      other: "A source unrelated to this goal",
      feedback: "Right. Connect the source back to the professor’s learning goal.",
      hint: "Look for a concept or example that matches the goal.",
    };
  const practiceQuestions = practiceQuestionSets[studyTarget.id] ?? [
    { prompt: lesson.question, choices: ["A source unrelated to this goal", lesson.correct, "There is not enough information to study"], answer: 1, hint: lesson.hint, explanation: lesson.feedback },
    { prompt: `Which approach best supports “${studyTarget.title}”?`, choices: ["Connect an example to the course goal", "Memorize unrelated details", "Skip the source material"], answer: 0, hint: "Look for evidence that connects directly to the stated goal.", explanation: "Using a relevant example helps connect the source to the learning goal." },
    { prompt: `What should you do if “${studyTarget.title}” still feels unclear?`, choices: ["Move on without checking", "Review a step, explain it, then try a new example", "Guess and stop"], answer: 1, hint: "Break the idea into steps and check it with another example.", explanation: "A fresh example helps check whether the underlying idea makes sense." },
  ];
  const flashcardDeck = matchPairs.map((pair) => ({ front: pair.term, back: pair.meaning }));
  const gameTopicIds = studyTarget.id === "interest"
    ? [studyTarget.id, "present-value", "decisions"]
    : studyTarget.id === "decisions"
      ? [studyTarget.id, "present-value", "interest"]
      : [studyTarget.id, "interest", "decisions"];
  const gameTopicId = gameTopicIds[gameTopicIndex] ?? studyTarget.id;
  const gameTopic = targets.find((item) => item.id === gameTopicId) ?? studyTarget;
  const gameQuestions = gameTopicId === studyTarget.id ? practiceQuestions : practiceQuestionSets[gameTopicId] ?? practiceQuestions;
  const currentGameQuestion = gameQuestions[gameIndex] ?? gameQuestions[0];
  const gameCorrectChoice = currentGameQuestion.choices[currentGameQuestion.answer];
  const gameWrongChoice = currentGameQuestion.choices.find((_, index) => index !== currentGameQuestion.answer) ?? currentGameQuestion.choices[0];
  const gameOptions = gameIndex % 2 === 0
    ? [{ text: gameCorrectChoice, correct: true }, { text: gameWrongChoice, correct: false }]
    : [{ text: gameWrongChoice, correct: false }, { text: gameCorrectChoice, correct: true }];

  function resetStudyFormats() {
    setAnswered(null);
    setCardFlipped(false);
    setFlashcardIndex(0);
    setSlideIndex(0);
    setQuizIndex(0);
    setQuizSelection(null);
    setQuizScore(0);
    setQuizComplete(false);
    setGameIndex(0);
    setGameSelection(null);
    setGameScore(0);
    setGameLastPoints(0);
    setGameTopicIndex(0);
    setGameTopicCorrect(0);
    setTrainCars(3);
    setPowerCharge(0);
    setPowerUpChoiceOpen(false);
    setDoubleAnswers(0);
    setSkipCharges(0);
    setGameMessage("");
    setGameResult(null);
    setGameComplete(false);
    setStudyModeOpen(false);
    setMatchedTerms([]);
    setSelectedMatch("");
    setMatchFeedback("");
  }

  function choosePracticeAnswer(choice: number) {
    if (quizSelection !== null) return;
    setQuizSelection(choice);
    if (choice === practiceQuestions[quizIndex].answer) setQuizScore((score) => score + 1);
  }

  function advancePractice() {
    const index = quizIndex;
    const selection = quizSelection;
    if (selection === null) return;
    if (index === practiceQuestions.length - 1) {
      setQuizComplete(true);
      if (quizScore >= 2) recordMasteryEvidence("quiz-mastery");
      return;
    }
    setQuizIndex(index + 1);
    setQuizSelection(null);
  }

  function chooseGameBranch(choice: number) {
    if (gameSelection !== null || gameComplete || powerUpChoiceOpen) return;
    const isCorrect = gameOptions[choice]?.correct ?? false;
    setGameSelection(choice);
    if (doubleAnswers > 0) setDoubleAnswers((count) => Math.max(0, count - 1));
    if (!isCorrect) {
      setGameLastPoints(0);
      if (trainCars <= 1) {
        setTrainCars(0);
        setGameResult("crash");
        setGameComplete(true);
      } else setTrainCars(trainCars - 1);
      return;
    }
    setGameTopicCorrect((count) => count + 1);
    const points = doubleAnswers > 0 ? 200 : 100;
    setGameLastPoints(points);
    setGameScore((score) => score + points);
    const nextCharge = powerCharge + 1;
    setPowerCharge(Math.min(3, nextCharge));
    if (nextCharge >= 3) setPowerUpChoiceOpen(true);
  }

  function choosePowerUp(powerUp: "double" | "skip" | "car") {
    setPowerCharge(0);
    setPowerUpChoiceOpen(false);
    if (powerUp === "double") {
      setDoubleAnswers(3);
      setGameMessage("Double travel is active for your next three correct answers.");
    } else if (powerUp === "skip") {
      setSkipCharges((count) => count + 1);
      setGameMessage("You earned one Skip Fork. Use it at a question to save a train car.");
    } else {
      setTrainCars((cars) => Math.min(5, cars + 1));
      setGameMessage("Extra train car added to your run.");
    }
  }

  function skipFork() {
    if (skipCharges < 1 || gameSelection !== null || powerUpChoiceOpen) return;
    setSkipCharges((count) => count - 1);
    setGameSelection(-1);
    setGameMessage("Skip Fork used. You moved ahead without losing a train car.");
  }

  function advanceGameTrack() {
    if (gameSelection === null || powerUpChoiceOpen || gameComplete) return;
    setGameMessage("");
    if (gameIndex < gameQuestions.length - 1) {
      setGameIndex((index) => index + 1);
      setGameSelection(null);
      return;
    }

    if (gameTopicCorrect >= 2) {
      recordMasteryEvidence(`game-mastery-${gameTopicId}`);
      const nextTopicIndex = gameTopicIndex + 1;
      if (nextTopicIndex < gameTopicIds.length) {
        const nextTopic = targets.find((item) => item.id === gameTopicIds[nextTopicIndex]);
        setGameTopicIndex(nextTopicIndex);
        setGameIndex(0);
        setGameTopicCorrect(0);
        setGameSelection(null);
        setGameMessage(`Topic mastered! Next station: ${nextTopic?.title ?? "your next course concept"}.`);
      } else {
        setGameComplete(true);
        setGameResult("complete");
      }
      return;
    }

    setGameIndex(0);
    setGameTopicCorrect(0);
    setGameSelection(null);
    setGameMessage(`Let’s make another pass through ${gameTopic.title}. You need two correct forks to master this stop.`);
  }

  function restartTrainRun() {
    setGameIndex(0);
    setGameSelection(null);
    setGameScore(0);
    setGameLastPoints(0);
    setGameTopicIndex(0);
    setGameTopicCorrect(0);
    setTrainCars(3);
    setPowerCharge(0);
    setPowerUpChoiceOpen(false);
    setDoubleAnswers(0);
    setSkipCharges(0);
    setGameMessage("");
    setGameResult(null);
    setGameComplete(false);
  }

  function returnToStudentHome() {
    setStudyModeOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function selectTarget(id: string) {
    setTargetId(id);
    setCustomTarget("");
    resetStudyFormats();
  }

  function applyCustomTarget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = customTargetInput.trim();
    if (!value) return;
    setCustomTarget(value);
    resetStudyFormats();
  }

  function playPodcast() {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setPodcastNotice("Audio playback isn’t available in this browser. The sample script is ready to read.");
      return;
    }
    window.speechSynthesis.cancel();
    const lines = [
      `Host one: Welcome to this short FIN101 review. Today we are working on ${studyTitle}.`,
      `Host two: Start with the main idea. ${lesson.explanation}`,
      `Host one: Let’s make it concrete. ${lesson.example}`,
      `Host two: Here is the key relationship to remember. ${lesson.formula}`,
      `Host one: A common mix-up is forgetting how timing changes a comparison. ${lesson.hint}`,
      `Host two: Quick check. ${lesson.question}`,
      `Host one: The answer is ${lesson.correct}. ${lesson.feedback}`,
      `Host two: Recap the idea in your own words: ${studyTarget.detail}`,
    ];
    lines.forEach((line, index) => {
      const utterance = new SpeechSynthesisUtterance(line);
      utterance.rate = 0.96;
      if (index === lines.length - 1) utterance.onend = () => setPodcastPlaying(false);
      window.speechSynthesis.speak(utterance);
    });
    setPodcastNotice("");
    setPodcastPlaying(true);
  }

  function chooseMatch(meaning: string) {
    if (!selectedMatch) {
      setMatchFeedback("Choose a concept on the left first.");
      return;
    }
    const pair = matchPairs.find((item) => item.term === selectedMatch);
    if (pair?.meaning === meaning) {
      const next = [...matchedTerms, selectedMatch];
      setMatchedTerms(next);
      if (next.length === matchPairs.length) recordMasteryEvidence("matching-activity");
      setMatchFeedback(next.length === matchPairs.length ? "All matched. You connected the key terms." : "Correct match. Choose the next concept.");
      setSelectedMatch("");
    } else {
      setMatchFeedback("Not quite. Review the term in your class notes, then try another match.");
    }
  }

  return (
    <main className={`professor-demo ${view === "student" && studyModeOpen ? "study-session-open" : ""}`}>
      <header className="professor-demo-header">
        <a className="professor-demo-brand" href="/"><span><Sparkles size={18}/></span>study<strong>spark.</strong></a>
        <a className="professor-demo-back" href="/"><ArrowLeft size={15}/> Back to StudySpark</a>
      </header>

      <section className="professor-demo-intro">
        <span className="eyebrow">A QUICK LOOK · SAMPLE FIN101 COURSE</span>
        <h1>One course goal.<br/><em>A study path that fits the student.</em></h1>
        <p>Professors bring the class materials and learning goals. Each student gets optional study support in a way that works for them.</p>
      </section>

      <nav className="professor-demo-switch" aria-label="Choose demo view">
        <button className={view === "teacher" ? "active" : ""} aria-pressed={view === "teacher"} onClick={() => setView("teacher")}><GraduationCap size={17}/> Teacher view</button>
        <button className={view === "student" ? "active" : ""} aria-pressed={view === "student"} onClick={() => setView("student")}><BookOpen size={17}/> Student view</button>
      </nav>

      {view === "teacher" ? (
        <section className="professor-view" aria-labelledby="teacher-view-title">
          <div className="professor-panel-head"><div><span className="professor-demo-label"><GraduationCap size={15}/> PROFESSOR WORKSPACE · CONCEPT PREVIEW</span><h2 id="teacher-view-title">Bring the course into focus</h2><p>Share class materials and choose the goals students should study. StudySpark uses that course context to shape optional study support.</p></div><span className="professor-course-chip">FIN101 <span>Introduction to Finance</span></span></div>
          <div className="professor-materials"><div className="professor-materials-heading"><BookOpen size={17}/><strong>Course materials</strong><span>ADDED BY THE PROFESSOR</span></div><div className="professor-material-list"><div className="professor-material"><span className="professor-file-icon">PDF</span><span><strong>Time Value of Money lecture notes</strong><small>Lecture slides · 18 pages · Sample file</small></span><Check size={16}/></div><div className="professor-material"><span className="professor-file-icon assignment">DOC</span><span><strong>Practice problem set 4</strong><small>Assignment context · 6 pages · Sample file</small></span><Check size={16}/></div></div><p>Material upload and AI reading are shown as a concept here; no files are processed in this demo.</p></div>
          <section className="professor-assessment-schedule"><div className="professor-assessment-heading"><span className="assessment-icon"><CalendarDays size={18}/></span><div><strong>Exam &amp; quiz schedule</strong><small>Sample schedule · in a full course, added by the professor</small></div></div><div className="professor-assessment-list">{demoAssessments.map((assessment) => <article className="professor-assessment-row" key={assessment.id}><div className="assessment-date-block"><strong>{assessmentDate(assessment.daysAway).split(" ")[0]}</strong><span>{assessmentDate(assessment.daysAway).split(" ")[1]}</span></div><div className="professor-assessment-info"><strong>{assessment.title}</strong><small>In {assessment.daysAway} days · FIN101</small><span>Topics: {assessment.topics.join(" · ")}</span></div><span className="assessment-coverage-tag">TOPICS SET</span></article>)}</div><p>Professors can set an assessment date and choose what material it covers. The student study plan stays separate from course learning goals.</p></section>
          <div className="professor-course-overview"><span className="professor-overview-icon"><Target size={20}/></span><div><strong>Course unit</strong><span>Time Value of Money</span></div><div><strong>Professor’s learning goals</strong><span>Set the focus students can work toward</span></div></div>
          <div className="professor-targets"><div className="professor-targets-heading"><Target size={17}/><strong>Suggested learning targets</strong></div><p className="professor-targets-hint">AI-suggested from the listed course materials · concept preview. Choose a goal or write your own.</p>{targets.map((item, index) => <button key={item.id} className={`professor-target ${activeTarget.id === item.id ? "selected" : ""}`} onClick={() => selectTarget(item.id)} aria-pressed={activeTarget.id === item.id}><span className="professor-target-check">{activeTarget.id === item.id ? <Check size={15}/> : index + 1}</span><span><strong>{item.title}</strong><small>{item.detail}</small></span><span className="professor-target-state">{activeTarget.id === item.id ? "SELECTED" : "SUGGESTED"}</span></button>)}{customTarget&&<div className="professor-custom-target"><Check size={15}/><span><strong>{customTarget}</strong><small>Custom professor goal · selected for student preview</small></span></div>}<form className="professor-custom-form" onSubmit={applyCustomTarget}><label htmlFor="custom-learning-goal">Or write a custom learning goal</label><div><input id="custom-learning-goal" value={customTargetInput} onChange={(event)=>setCustomTargetInput(event.target.value)} maxLength={160} placeholder="Example: Explain when compound interest is useful"/><button className="secondary-button" type="submit" disabled={!customTargetInput.trim()}>Use this goal</button></div><small>In the full product, AI would use your goal and uploaded course sources to shape the student study activities.</small></form></div>
          <div className="professor-note"><Lightbulb size={19}/><p><strong>That’s the teacher’s role.</strong> Bring trusted class context and decide what students should learn. StudySpark helps students practice toward those goals in their own way.</p></div>
          <section className="teacher-insights" aria-labelledby="teacher-insights-title"><div className="teacher-insights-heading"><span className="insight-icon"><Lightbulb size={17}/></span><div><span className="eyebrow">AGGREGATED CLASS PATTERNS · SAMPLE</span><h3 id="teacher-insights-title">What students may need help with</h3><p>Common themes from student study sessions, shown without names or individual chat transcripts.</p></div><span className="insight-sample-badge">DEMO DATA</span></div><div className="teacher-insight-grid"><article><span className="insight-stat">18</span><div><strong>students asked about discounting</strong><small>Common question: “Why do we divide to find present value?”</small></div></article><article><span className="insight-stat">12</span><div><strong>students struggled with rate conversions</strong><small>Frequent sticking point: matching the rate to the time period.</small></div></article><article><span className="insight-stat">9</span><div><strong>students requested another example</strong><small>Most asked for a step-by-step worked problem.</small></div></article></div><p className="teacher-insights-privacy"><CheckCircle2 size={14}/> Teachers see class-level themes only. Individual conversations are private to the student.</p></section>
          <div className="professor-demo-actions"><button className="primary-button" onClick={() => setView("student")}>See the student view <span aria-hidden="true">→</span></button><span>Switch views anytime during your demo.</span></div>
        </section>
      ) : (
        <section className="student-view" aria-labelledby="student-view-title">
          <div className="student-welcome"><span className="student-avatar">J</span><div><span className="professor-demo-label">STUDENT VIEW · SAMPLE LEARNER</span><h2 id="student-view-title">Your course notebook</h2><p>Class material, learning goals, and study tools in one place.</p></div><span className="student-course-pill">FIN101 · TIME VALUE OF MONEY</span></div>
          <section className="student-assessments" aria-labelledby="upcoming-assessments-title"><div className="student-assessments-heading"><div><span className="eyebrow"><CalendarDays size={14}/> PLAN AHEAD</span><h3 id="upcoming-assessments-title">Upcoming assessments</h3><p>Study the topics your professor has listed for each quiz or exam.</p></div><span className="student-assessment-separation">SEPARATE FROM COURSE GOALS</span></div><div className="student-assessment-cards">{demoAssessments.map((assessment) => <article key={assessment.id} className={`student-assessment-card ${activeAssessmentId === assessment.id ? "active" : ""}`}><div className="student-assessment-card-top"><span className="assessment-card-icon"><CalendarDays size={16}/></span><span className="student-assessment-countdown">In {assessment.daysAway} days</span></div><div className="student-assessment-titleline"><h4>{assessment.title}</h4><span>{assessmentDate(assessment.daysAway)}</span></div><p>{assessment.topics.join(" · ")}</p><button className={activeAssessmentId === assessment.id ? "selected" : ""} onClick={() => { setActiveAssessmentId(activeAssessmentId === assessment.id ? "" : assessment.id); resetStudyFormats(); if (podcastPlaying) { window.speechSynthesis?.cancel(); setPodcastPlaying(false); } }}>{activeAssessmentId === assessment.id ? "Studying for this" : "Study this assessment"}<ArrowRight size={15}/></button></article>)}</div></section>
          <section className="student-goal-progress" aria-labelledby="student-goal-progress-title"><div className="goal-progress-heading"><div><span className="eyebrow"><Target size={13}/> YOUR LEARNING GOAL</span><h3 id="student-goal-progress-title">{studyTitle}</h3><p>Progress grows as you study and show understanding in practice.</p></div><strong>{completedTopics} of {progressTopics.length}</strong></div><div className="goal-progress-track" role="progressbar" aria-label={`${studyTitle} learning progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercent}><span style={{ width: `${progressPercent}%` }}/></div><div className="goal-progress-topics">{progressTopics.map((topic, index) => { const complete = index < completedTopics; return <div key={topic} className={`goal-progress-topic ${complete ? "complete" : ""}`}><span>{complete ? <Check size={13}/> : index + 1}</span>{topic}</div>; })}</div>{progressPercent === 100 && <p className="goal-progress-complete"><CheckCircle2 size={15}/> You’ve demonstrated understanding across this goal’s study activities.</p>}</section>
          <div className="student-notebook-layout">
            <aside className="student-sources-panel"><div className="student-panel-title"><BookOpen size={16}/><strong>Class sources</strong></div><div className="student-source-item"><span className="professor-file-icon">PDF</span><span><strong>Time Value of Money lecture notes</strong><small>18 pages · Sample source</small></span></div><div className="student-source-item"><span className="professor-file-icon assignment">DOC</span><span><strong>Practice problem set 4</strong><small>6 pages · Sample source</small></span></div><p className="student-source-placeholder-note">These source cards are visual placeholders. No lecture PDF or problem set is loaded into the demo.</p><div className="student-goal-panel"><span><Target size={14}/> PROFESSOR’S GOAL</span><strong>{activeTarget.title}</strong><small>{activeTarget.detail}</small></div><div className="student-onboarding-panel"><div className="student-panel-title"><Sparkles size={15}/><strong>Your study preferences</strong></div><p>From your onboarding quiz</p><div className="student-preference-tags"><span>Plain language</span><span>Worked examples</span><span>Practice with hints</span></div><button className="student-preference-toggle" aria-pressed={preferencesOn} onClick={() => setPreferencesOn(!preferencesOn)}>{preferencesOn ? "Using my preferences" : "Use my preferences"}</button>{preferencesOn ? <div className="student-personalized-plan"><div className="personalized-plan-heading"><Sparkles size={13}/><strong>Spark’s study plan</strong><span>3 formats · 13 min</span></div><p>Based on this student’s onboarding answers and past study activity.</p><ol>{preferredStudyPlan.map((step, index) => { const format = studyFormats.find((item) => item.id === step.format)!; return <li key={step.format}><span className="personalized-plan-step">{index + 1}</span><div><strong>{format.title} · {step.minutes} min</strong><small>{step.reason}</small></div><button aria-label={`Open ${format.title}`} onClick={() => { setStudyFormat(step.format); resetStudyFormats(); setStudyModeOpen(true); }}>Open</button></li>; })}</ol></div> : <small>Turn preferences on to see study formats matched to this student.</small>}<small>You can still choose any format or use the plan in any order.</small></div></aside>
            <section className="student-study-panel">{activeAssessment && <div className="student-assessment-focus"><div><span><CalendarDays size={13}/> STUDYING FOR · {activeAssessment.title}</span><strong>{assessmentDate(activeAssessment.daysAway)} <small>· in {activeAssessment.daysAway} days</small></strong><p>{activeAssessment.topics.join(" · ")}</p></div><button onClick={() => setActiveAssessmentId("")}>Back to course goal</button></div>}<div className="student-study-heading"><div><span className="eyebrow">YOUR STUDY STUDIO</span><h3>How would you like to study today?</h3><p>Pick a format for this session. Switch whenever you want.</p></div><span className="student-optional-badge">OPTIONAL STUDY TOOL</span></div><div className="student-format-grid" role="group" aria-label="Choose a study format">{studyFormats.map((format) => <button key={format.id} className={`${studyFormat === format.id ? "selected " : ""}${preferencesOn && preferredStudyPlan.some((step) => step.format === format.id) ? "personalized" : ""}`} onClick={() => { setStudyFormat(format.id); resetStudyFormats(); setStudyModeOpen(true); if (podcastPlaying) { window.speechSynthesis?.cancel(); setPodcastPlaying(false); } }} aria-pressed={studyFormat === format.id}><format.icon size={17}/><strong>{format.title}{preferencesOn && preferredStudyPlan.some((step) => step.format === format.id) && <span className="student-recommended">FOR YOU</span>}</strong><small>{format.subtitle}</small></button>)}</div>
              {studyModeOpen && <div className="study-session-toolbar"><button className="study-back-home" onClick={returnToStudentHome}><ArrowLeft size={15}/> Back to Home</button><div><span>FOCUSED STUDY</span><strong>{studyFormats.find((format) => format.id === studyFormat)?.title} · {studyTitle}</strong></div><span className="study-session-progress">{completedTopics}/{progressTopics.length} concepts</span></div>}
              <div className="student-learning-preview"><div className="student-output-heading"><div><span className="eyebrow">SAMPLE STUDY ACTIVITY</span><h4>{studyFormats.find((format) => format.id === studyFormat)?.title} · {studyTitle}</h4></div><span className="student-grounded-badge"><BookOpen size={13}/> Sample course content</span></div>
                {studyFormat === "audio" && <div className="student-audio-preview"><div className="student-audio-icon"><AudioLines size={24}/></div><div className="podcast-content"><span className="podcast-meta">FIN101 STUDY PODCAST · ABOUT 1 MINUTE</span><strong>Making sense of {studyTitle.toLowerCase()}</strong><div className="podcast-transcript"><p><b>Host 1</b><span>What’s the main idea?</span></p><p><b>Host 2</b><span>{lesson.explanation}</span></p><p><b>Host 1</b><span>Can you walk through an example?</span></p><p><b>Host 2</b><span>{lesson.example}</span></p><p><b>Host 1</b><span>What should students remember?</span></p><p><b>Host 2</b><span>{lesson.formula} {lesson.worked}</span></p></div><div className="student-audio-controls"><button className="secondary-button" onClick={() => { if (podcastPlaying) { window.speechSynthesis?.cancel(); setPodcastPlaying(false); } else playPodcast(); }}>{podcastPlaying ? <><Pause size={14}/> Stop podcast</> : <><Play size={14}/> Play podcast</>}</button><small>Spoken sample · voice depends on browser</small></div>{podcastNotice&&<small role="status">{podcastNotice}</small>}</div></div>}
                {studyFormat === "slides" && <div className="student-slide-deck"><div className="student-slide-toolbar"><span>FIN101 · TIME VALUE OF MONEY</span><span>SLIDE {slideIndex + 1} OF 3</span></div><article className={`student-deck-slide slide-${slideIndex + 1}`}>{slideIndex === 0 && <><span className="student-slide-overline">TODAY’S LEARNING GOAL</span><h5>{studyTarget.title}</h5><p>{studyTarget.detail}</p><div className="student-formula-callout"><small>KEY RELATIONSHIP</small><strong>{lesson.formula}</strong></div></>}{slideIndex === 1 && <><span className="student-slide-overline">THE IDEA IN AN EXAMPLE</span><h5>Connect the idea to a course example</h5><p>{lesson.example}</p><div className="student-slide-compare"><div><small>THE CONCEPT</small><strong>{studyTarget.title}</strong><span>{studyTarget.detail}</span></div><b>→</b><div><small>WORK IT THROUGH</small><strong>{lesson.formula}</strong><span>{lesson.worked}</span></div></div></>}{slideIndex === 2 && <><span className="student-slide-overline">PAUSE AND TRY</span><h5>{practiceQuestions[0].prompt}</h5><div className="practice-choices">{practiceQuestions[0].choices.map((choice,index)=><button key={choice} disabled={answered!==null} className={answered!==null&&index===practiceQuestions[0].answer?"answer-reveal":answered==="incorrect"&&index!==practiceQuestions[0].answer?"":""} onClick={() => answerQuestion(index===practiceQuestions[0].answer?"correct":"incorrect", "slide-practice")}><span>{String.fromCharCode(65+index)}</span>{choice}</button>)}</div>{answered === "correct"&&<p className="student-feedback"><Check size={15}/> {practiceQuestions[0].explanation}</p>}{answered === "incorrect"&&<p className="student-feedback incorrect">{practiceQuestions[0].hint} {practiceQuestions[0].explanation}</p>}</>}</article><div className="student-slide-navigation"><button className="secondary-button" onClick={() => { setSlideIndex(Math.max(0,slideIndex-1)); setAnswered(null); }} disabled={slideIndex===0}><ArrowLeft size={14}/> Previous</button><div className="student-slide-dots" aria-label={`Slide ${slideIndex + 1} of 3`}>{[0,1,2].map((index)=><button key={index} className={slideIndex===index?"active":""} aria-label={`Go to slide ${index+1}`} onClick={()=>{setSlideIndex(index);setAnswered(null);}}/>)}</div><button className="secondary-button" onClick={() => { setSlideIndex(Math.min(2,slideIndex+1)); setAnswered(null); }} disabled={slideIndex===2}>Next <ArrowRight size={14}/></button></div></div>}
                {studyFormat === "quiz" && <div className="student-quiz-preview">{quizComplete ? <div className="practice-summary"><span className="practice-summary-icon"><CheckCircle2 size={18}/></span><strong>Practice set complete</strong><p>You got {quizScore} of {practiceQuestions.length} correct.</p><small>{quizScore >= 2 ? "Strong work. You showed understanding across this check." : "Review the worked example, then give it another try."}</small><button className="secondary-button" onClick={() => { setQuizIndex(0); setQuizScore(0); setQuizSelection(null); setQuizComplete(false); }}>Retry practice set</button></div> : <><div className="practice-activity-top"><span>CONCEPT CHECK</span><strong>Question {quizIndex + 1} of {practiceQuestions.length}</strong><span>Score {quizScore}/{practiceQuestions.length}</span></div><div className="practice-step-track"><span style={{width:`${((quizIndex + 1) / practiceQuestions.length) * 100}%`}}/></div><p className="practice-prompt">{practiceQuestions[quizIndex].prompt}</p><div className="practice-choices">{practiceQuestions[quizIndex].choices.map((choice, index) => <button key={choice} disabled={quizSelection !== null} className={quizSelection === index ? index === practiceQuestions[quizIndex].answer ? "correct" : "incorrect" : quizSelection !== null && index === practiceQuestions[quizIndex].answer ? "answer-reveal" : ""} onClick={() => choosePracticeAnswer(index)}><span>{String.fromCharCode(65 + index)}</span>{choice}</button>)}</div>{quizSelection !== null && <p className={`practice-feedback ${quizSelection === practiceQuestions[quizIndex].answer ? "correct" : "incorrect"}`} role="status">{quizSelection === practiceQuestions[quizIndex].answer ? practiceQuestions[quizIndex].explanation : `${practiceQuestions[quizIndex].hint} ${practiceQuestions[quizIndex].explanation}`}</p>}<button className="primary-button practice-next" disabled={quizSelection === null} onClick={() => advancePractice()}>{quizIndex === practiceQuestions.length - 1 ? "Finish practice" : "Next question"} <ArrowRight size={14}/></button></>}</div>}
                {studyFormat === "flashcards" && <div className="flashcard-deck"><div className="flashcard-deck-top"><span>RECALL PRACTICE</span><strong>Card {flashcardIndex + 1} of {flashcardDeck.length}</strong></div><button className={`student-flashcard ${cardFlipped ? "flipped" : ""}`} onClick={() => setCardFlipped(!cardFlipped)}><span>{cardFlipped ? "MEANING" : "TERM"}</span><strong>{cardFlipped ? flashcardDeck[flashcardIndex].back : flashcardDeck[flashcardIndex].front}</strong><small>{cardFlipped ? "Click to see the term again" : "Try to explain it before revealing"}</small></button><div className="flashcard-navigation"><button className="secondary-button" disabled={flashcardIndex === 0} onClick={() => { setFlashcardIndex(flashcardIndex - 1); setCardFlipped(false); }}><ArrowLeft size={13}/> Previous</button><span>{flashcardDeck.length} key terms</span><button className="secondary-button" disabled={flashcardIndex === flashcardDeck.length - 1} onClick={() => { setFlashcardIndex(flashcardIndex + 1); setCardFlipped(false); }}>Next <ArrowRight size={13}/></button></div></div>}
                {studyFormat === "matching" && <div className="student-match-preview"><p>Match each course term to its definition. Finish all three pairs to complete this activity.</p><div className="student-match-board"><div className="student-match-column"><span>CONCEPT</span>{matchPairs.map((pair)=><button key={pair.term} className={`${selectedMatch===pair.term?"selected":""} ${matchedTerms.includes(pair.term)?"matched":""}`} disabled={matchedTerms.includes(pair.term)} onClick={()=>{setSelectedMatch(pair.term);setMatchFeedback("");}}>{matchedTerms.includes(pair.term)&&<Check size={13}/>} {pair.term}</button>)}</div><div className="student-match-column"><span>MEANING</span>{[...matchPairs].reverse().map((pair)=><button key={pair.meaning} className={matchedTerms.includes(pair.term)?"matched":""} disabled={matchedTerms.includes(pair.term)} onClick={()=>chooseMatch(pair.meaning)}>{matchedTerms.includes(pair.term)&&<Check size={13}/>} {pair.meaning}</button>)}</div></div>{matchFeedback&&<p className={`student-match-feedback ${matchedTerms.length===matchPairs.length?"success":""}`} role="status">{matchFeedback}</p>}<button className="student-match-reset" onClick={()=>{setMatchedTerms([]);setSelectedMatch("");setMatchFeedback("");}}>Start over</button></div>}
                {studyFormat === "notes" && <div className="student-notes-preview"><div className="notes-page-heading"><span>FIN101 · {studyTitle.toUpperCase()}</span><small>STUDY NOTES · 4 MIN READ</small></div><section><span>01 · MAIN IDEA</span><p>{lesson.explanation}</p></section><section><span>02 · KEY RELATIONSHIP</span><strong className="notes-formula">{lesson.formula}</strong><p>{lesson.worked}</p></section><section><span>03 · CONNECT IT</span><p>{lesson.example}</p></section><aside><strong>Check your understanding</strong><p>{lesson.hint}</p></aside></div>}
                {studyFormat === "mindmap" && <div className="student-concept-map" role="img" aria-label={`Mind map connecting ${studyTarget.title} to related finance concepts`}><svg viewBox="0 0 600 260" aria-hidden="true"><line x1="300" y1="130" x2="300" y2="35"/><line x1="300" y1="130" x2="105" y2="130"/><line x1="300" y1="130" x2="495" y2="130"/><line x1="300" y1="130" x2="300" y2="225"/></svg><div className="map-node map-center"><strong>{studyTarget.title}</strong><small>the course goal</small></div>{mapNodes.map((node)=><div key={node.position} className={`map-node ${node.position}`}><strong>{node.title}</strong><small>{node.detail}</small></div>)}<p>Each branch connects one course concept to the learning goal.</p></div>}
                {studyFormat === "visual" && <div className="student-visual-guide"><div className="visual-guide-heading"><span>TIME VALUE OF MONEY · VISUAL WALKTHROUGH</span><strong>{studyTarget.title}</strong></div><div className="visual-guide-steps"><article><span>1</span><small>IDENTIFY</small><strong>Cash flow</strong><p>What amount do you have or expect to receive?</p></article><b>→</b><article><span>2</span><small>ACCOUNT FOR</small><strong>Rate &amp; time</strong><p>{lesson.formula}</p></article><b>→</b><article><span>3</span><small>COMPARE</small><strong>Same date</strong><p>{lesson.worked}</p></article></div><div className="visual-guide-takeaway"><Sparkles size={14}/><p>{lesson.example}</p></div></div>}
                {studyFormat === "game" && <section className="student-game-preview train-game" aria-label="Study train game">{gameComplete ? <div className={`train-game-ending ${gameResult === "crash" ? "crashed" : "route-complete"}`}><div className="ending-train">{gameResult === "crash" ? "🚂" : "🚂 ✨"}</div><span>{gameResult === "crash" ? "RUN ENDED" : "ALL STATIONS CLEARED"}</span><h5>{gameResult === "crash" ? "The train ran out of cars." : "You mastered the route!"}</h5><p>{gameResult === "crash" ? `You earned ${gameScore.toLocaleString()} points and reached ${gameTopic.title}. Review the concept and try another run.` : "You mastered each concept, and Spark moved you through the next study topics along the way."}</p><div className="ending-stat-row"><strong>{gameScore.toLocaleString()}<small>POINTS</small></strong><strong>{gameTopicIds.length}<small>TOPICS CLEARED</small></strong></div><button className="primary-button" onClick={restartTrainRun}>Ride again <RotateCcw size={14}/></button></div> : <><div className="train-game-topbar"><div><span className="train-game-kicker"><Sparkles size={13}/> SPARK RAILWAY · STUDY RUN</span><h5>{gameTopic.title}</h5><small>Station {gameTopicIndex + 1} of {gameTopicIds.length} · Fork {gameIndex + 1} of {gameQuestions.length}</small></div><div className="train-game-stats"><div className="train-cars-stat"><span>TRAIN CARS</span><div>{[0,1,2,3,4].slice(0, Math.max(3, trainCars)).map((car) => <span key={car} className={car < trainCars ? "car-active" : "car-lost"}>▰</span>)}</div><small>{trainCars} remaining</small></div><div className="train-score-stat"><span>RUN SCORE</span><strong>{gameScore.toLocaleString()}</strong><small>{doubleAnswers > 0 ? `2× travel · ${doubleAnswers} left` : skipCharges > 0 ? `Skip Fork ×${skipCharges}` : "Keep your cars"}</small></div></div></div><div className="power-charge-row"><div><span>POWER-UP CHARGE</span><small>{powerCharge}/3 correct forks</small></div><div className="power-charge-pips">{[0,1,2].map((point) => <i key={point} className={point < powerCharge ? "charged" : ""}/>)}</div>{doubleAnswers > 0 && <span className="active-power-tag">2× points · {doubleAnswers} answers</span>}</div><div className={`railway-scene ${gameSelection === 0 ? "route-choice-left" : gameSelection === 1 ? "route-choice-right" : ""}`}><div className="railway-sun"/><div className="railway-hill hill-far"/><div className="railway-hill hill-near"/><svg className="railway-tracks" viewBox="0 0 900 250" preserveAspectRatio="none" aria-hidden="true"><path className="track-bed" d="M450 260 C450 190 300 185 185 45 M450 260 C450 190 600 185 715 45"/><path className="track-rail" d="M432 260 C432 204 280 190 166 45 M448 260 C448 202 295 191 181 45 M452 260 C452 202 605 191 719 45 M468 260 C468 204 620 190 734 45"/><path className="track-ties" d="M425 238l34 4 M414 216l55 5 M393 195l89 7 M360 177l145 9 M323 158l220 12 M285 137l294 15 M251 114l365 18 M218 88l432 21 M190 61l500 24"/></svg><div className="railway-locomotive" aria-label={`${trainCars} train cars remaining`}>🚂<span>{trainCars > 0 ? `+ ${trainCars} cars` : ""}</span></div><div className="fork-sign"><span>Y</span><small>CHOOSE A TRACK</small></div><div className="railway-scene-caption">A correct route earns power. A wrong turn costs a car.</div></div>{gameMessage && <p className="train-game-message" role="status">{gameMessage}</p>}<div className="railway-question-card"><div className="railway-question-heading"><span>FORK {String(gameIndex + 1).padStart(2,"0")}</span><small>{gameTopicCorrect} correct · {trainCars} cars left</small></div><h6>{currentGameQuestion.prompt}</h6><div className="railway-branch-options">{gameOptions.map((option,index)=><button key={`${index}-${option.text}`} className={`railway-branch ${index === 0 ? "left-branch" : "right-branch"} ${gameSelection === index ? option.correct ? "chosen-correct" : "chosen-wrong" : gameSelection !== null && gameSelection !== -1 && option.correct ? "revealed-correct" : ""}`} disabled={gameSelection !== null || powerUpChoiceOpen} onClick={() => chooseGameBranch(index)}><span className="branch-label">{index === 0 ? "LEFT TRACK" : "RIGHT TRACK"}</span><strong>{option.text}</strong><span className="branch-turn">{index === 0 ? "↖" : "↗"}</span></button>)}</div>{gameSelection === -1 ? <p className="railway-answer-feedback skipped" role="status">Skip Fork used. No car lost.</p> : gameSelection !== null && <p className={`railway-answer-feedback ${gameOptions[gameSelection]?.correct ? "correct" : "incorrect"}`} role="status">{gameOptions[gameSelection]?.correct ? `Right track! +${gameLastPoints} travel points. ${currentGameQuestion.explanation}` : `Wrong turn. You lost a train car. ${currentGameQuestion.hint}`}</p>}<div className="railway-action-row"><button className="railway-skip-button" disabled={skipCharges < 1 || gameSelection !== null || powerUpChoiceOpen} onClick={skipFork}><ArrowRight size={14}/> Skip Fork {skipCharges > 0 ? `· ${skipCharges} ready` : "· power-up needed"}</button><button className="primary-button railway-continue" disabled={gameSelection === null || powerUpChoiceOpen} onClick={advanceGameTrack}>{gameIndex === gameQuestions.length - 1 ? gameTopicCorrect >= 2 ? "Next station" : "Run this station again" : "Ride to next fork"} <ArrowRight size={14}/></button></div></div>{powerUpChoiceOpen && <div className="powerup-choice-layer" role="dialog" aria-modal="true" aria-labelledby="powerup-title"><div className="powerup-choice-card"><span className="powerup-earned-badge"><Sparkles size={13}/> POWER-UP EARNED</span><h5 id="powerup-title">Pick your next advantage</h5><p>Three correct forks filled your power meter. Choose one upgrade for this run.</p><div className="powerup-options"><button onClick={() => choosePowerUp("double")}><span>⚡</span><strong>2× travel</strong><small>Travel twice as far for your next 3 correct answers.</small></button><button onClick={() => choosePowerUp("skip")}><span>🛤️</span><strong>Skip Fork</strong><small>Skip one question without losing a train car.</small></button><button onClick={() => choosePowerUp("car")}><span>🚃</span><strong>Extra train car</strong><small>Add one car to your train, up to five.</small></button></div></div></div>}</>}</section>}<p className="student-source-citation">Sample FIN101 lesson content · no linked document or AI-generated source material.</p>
              </div>
            </section>
          </div>
          <div className="student-support-note"><Lightbulb size={18}/><p><strong>Study your way, when it helps.</strong> Your onboarding preferences can guide suggestions, but you choose the format each time. This optional tool supports studying; it does not complete graded assignments.</p></div>
          <div className="professor-demo-actions"><button className="secondary-button" onClick={() => setView("teacher")}><GraduationCap size={16}/> Return to teacher view</button><span>Concept preview · sample content only.</span></div>
          <CommunityChatPanel open={communityOpen} onClose={() => setCommunityOpen(false)}/>
          {tutorOpen && <aside className="student-tutor-popover" aria-label="Ask Spark chat"><div className="tutor-popover-heading"><span><Bot size={18}/> Ask Spark</span><button onClick={() => setTutorOpen(false)} aria-label="Close Ask Spark"><X size={17}/></button></div><div className="tutor-chat-window" aria-live="polite">{chatMessages.map((message, index) => <p key={`${message.role}-${index}`} className={`tutor-message ${message.role}`}><span>{message.role === "tutor" ? "Spark" : "You"}</span>{message.text}</p>)}</div><div className="tutor-suggested-prompts"><button onClick={() => sendTutorMessage("Can you explain this in simpler words?")}>Explain it simply</button><button onClick={() => sendTutorMessage("Can you show me another example?")}>Show another example</button></div><form className="tutor-message-form" onSubmit={(event) => { event.preventDefault(); sendTutorMessage(); }}><input value={chatText} onChange={(event) => setChatText(event.target.value)} placeholder="Ask a question…" aria-label="Ask Spark a question"/><button type="submit" aria-label="Send question"><Send size={16}/></button></form><small className="tutor-privacy-note">Concept preview · teachers can’t see your individual chat.</small></aside>}
          {timerOpen && <aside className="study-timer-popover" aria-label="Focus and break timer"><div className="timer-popover-heading"><span><Clock3 size={16}/> {timerMode === "focus" ? "Focus timer" : "Break time"}</span><button onClick={() => setTimerOpen(false)} aria-label="Close timer"><X size={15}/></button></div><p>{timerMode === "focus" ? "A focused session, then a short rest." : "Take a short break before your next focus session."}</p><div className={`study-timer-readout ${timerMode}`}>{String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:{String(secondsLeft % 60).padStart(2, "0")}</div><div className="study-timer-actions"><button className="primary-button" onClick={() => setTimerRunning(!timerRunning)}>{timerRunning ? <Pause size={14}/> : <Play size={14}/>} {timerRunning ? "Pause" : timerMode === "focus" ? "Start focus" : "Start break"}</button><button className="secondary-button" onClick={resetStudyTimer}><RotateCcw size={13}/> Reset</button></div><small className="timer-cycle-note"><Coffee size={13}/> 25 minutes to focus · 5 minutes to rest</small></aside>}
          <div className="student-floating-study-tools"><button className={`community-chat-trigger ${communityOpen ? "open" : ""}`} aria-expanded={communityOpen} aria-label="Open class community chat" onClick={() => { setCommunityOpen((open) => !open); setTimerOpen(false); }}><Users size={16}/><span>Class chat</span><i>8</i></button><button className={`study-timer-bubble ${timerOpen ? "open" : ""}`} aria-label={`${timerMode === "focus" ? "Focus timer" : "Break timer"}, ${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`} aria-expanded={timerOpen} onClick={() => { setTimerOpen((open) => !open); setCommunityOpen(false); }}><Clock3 size={16}/><span>{String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:{String(secondsLeft % 60).padStart(2, "0")}</span></button><div className="floating-goal-progress" title={`${studyTitle}: ${completedTopics} of ${progressTopics.length} study activities completed`}><span>GOAL · {completedTopics}/{progressTopics.length}</span><div className="floating-goal-track" role="progressbar" aria-label={`${studyTitle} study progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercent}><span style={{ width: `${progressPercent}%` }}/></div></div></div>
          <button className={`ask-spark-bubble ${tutorOpen ? "open" : ""}`} aria-expanded={tutorOpen} onClick={() => setTutorOpen((open) => !open)}><MessageCircle size={18}/><span>Ask Spark</span></button>
        </section>
      )}
      <footer className="professor-demo-footer">Concept preview · AI reading and generating from uploaded files is not connected in this demo. Sample content only; progress is not saved.</footer>
    </main>
  );
}
