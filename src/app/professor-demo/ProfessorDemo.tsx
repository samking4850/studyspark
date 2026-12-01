"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, AudioLines, BookOpen, CalendarDays, Check, CircleHelp, FileText, Gamepad2, GraduationCap, Headphones, Image, Layers, Lightbulb, Network, Presentation, Shuffle, Sparkles, Target } from "lucide-react";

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
    question: "You can receive $100 today or $100 one year from now. Which would usually be worth more?",
    correct: "The $100 today",
    other: "The $100 next year",
    feedback: "Right. Money today has more time to earn interest.",
    hint: "Think about what the money could earn during the year.",
  },
  interest: {
    explanation: "Simple interest is calculated on the starting amount. Compound interest also earns interest on the interest that has already built up.",
    example: "At 10% a year, $100 earns $10 each year with simple interest. With compound interest, the second year earns interest on $110, so it grows a little more.",
    question: "After two years at the same positive rate, which usually grows more?",
    correct: "Compound interest",
    other: "Simple interest",
    feedback: "Right. Compound interest also earns on past interest.",
    hint: "With compounding, the amount earning interest grows each period.",
  },
  decisions: {
    explanation: "Time value of money helps you compare choices that happen at different times. The interest you could earn is one reason timing matters.",
    example: "Imagine choosing between $1,000 today and $1,000 a year from now. If you can earn interest, receiving the money today gives you a chance to grow it.",
    question: "If you can earn interest, which usually has greater value?",
    correct: "$1,000 today",
    other: "$1,000 next year",
    feedback: "Right. Receiving money sooner gives it time to earn interest.",
    hint: "Consider what you could do with money received sooner.",
  },
} as const;

const studyFormats = [
  { id: "audio", title: "Podcast", subtitle: "Listen to a conversation", icon: Headphones },
  { id: "slides", title: "Slide deck", subtitle: "Learn one idea at a time", icon: Presentation, recommended: true },
  { id: "quiz", title: "Trivia quiz", subtitle: "Check what you know", icon: CircleHelp },
  { id: "flashcards", title: "Flashcards", subtitle: "Recall key terms", icon: Layers },
  { id: "matching", title: "Matching", subtitle: "Connect terms and ideas", icon: Shuffle },
  { id: "notes", title: "Study notes", subtitle: "Review a clear summary", icon: FileText, recommended: true },
  { id: "mindmap", title: "Mind map", subtitle: "See how ideas connect", icon: Network },
  { id: "visual", title: "Visual guide", subtitle: "Learn with a visual summary", icon: Image },
  { id: "game", title: "Study game", subtitle: "Practice as you play", icon: Gamepad2 },
] as const;
type StudyFormat = (typeof studyFormats)[number]["id"];

export default function ProfessorDemo() {
  const [view, setView] = useState<"teacher" | "student">("teacher");
  const [targetId, setTargetId] = useState(targets[0].id);
  const [studyFormat, setStudyFormat] = useState<StudyFormat>("slides");
  const [answered, setAnswered] = useState<"correct" | "incorrect" | null>(null);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [preferencesOn, setPreferencesOn] = useState(true);
  const [customTargetInput, setCustomTargetInput] = useState("");
  const [customTarget, setCustomTarget] = useState("");
  const [slideIndex, setSlideIndex] = useState(0);
  const [podcastPlaying, setPodcastPlaying] = useState(false);
  const [podcastNotice, setPodcastNotice] = useState("");
  const [selectedMatch, setSelectedMatch] = useState("");
  const [matchedTerms, setMatchedTerms] = useState<string[]>([]);
  const [matchFeedback, setMatchFeedback] = useState("");
  const [activeAssessmentId, setActiveAssessmentId] = useState("");
  const target = targets.find((item) => item.id === targetId) ?? targets[0];
  const activeTarget = customTarget ? { id: "custom", title: customTarget, detail: "A custom goal set by the professor for this course." } : target;
  const activeAssessment = demoAssessments.find((item) => item.id === activeAssessmentId);
  const studyTarget = activeAssessment
    ? targets.find((item) => item.id === activeAssessment.targetId) ?? activeTarget
    : activeTarget;
  const studyTitle = activeAssessment?.title ?? activeTarget.title;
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
      question: `Which class source would best help you work toward “${studyTarget.title}”?`,
      correct: "A source that explains this goal",
      other: "A source unrelated to this goal",
      feedback: "Right. Connect the source back to the professor’s learning goal.",
      hint: "Look for a concept or example that matches the goal.",
    };

  function selectTarget(id: string) {
    setTargetId(id);
    setCustomTarget("");
    setAnswered(null);
    setSlideIndex(0);
    setMatchedTerms([]);
    setSelectedMatch("");
    setMatchFeedback("");
  }

  function applyCustomTarget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = customTargetInput.trim();
    if (!value) return;
    setCustomTarget(value);
    setAnswered(null);
    setSlideIndex(0);
    setMatchedTerms([]);
    setSelectedMatch("");
    setMatchFeedback("");
  }

  function playPodcast() {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setPodcastNotice("Audio playback isn’t available in this browser. The sample script is ready to read.");
      return;
    }
    window.speechSynthesis.cancel();
    const lines = [
      `Host one: ${studyTitle}. Let’s start with the big idea.`,
      `Host two: ${lesson.explanation}`,
      `Host one: Here’s a quick example. ${lesson.example}`,
      `Host two: Keep this in mind as you study: ${studyTarget.detail}`,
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
      setMatchFeedback(next.length === matchPairs.length ? "All matched. You connected the key terms." : "Correct match. Choose the next concept.");
      setSelectedMatch("");
    } else {
      setMatchFeedback("Not quite. Review the term in your class notes, then try another match.");
    }
  }

  return (
    <main className="professor-demo">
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
          <div className="professor-demo-actions"><button className="primary-button" onClick={() => setView("student")}>See the student view <span aria-hidden="true">→</span></button><span>Switch views anytime during your demo.</span></div>
        </section>
      ) : (
        <section className="student-view" aria-labelledby="student-view-title">
          <div className="student-welcome"><span className="student-avatar">J</span><div><span className="professor-demo-label">STUDENT VIEW · SAMPLE LEARNER</span><h2 id="student-view-title">Your course notebook</h2><p>Class material, learning goals, and study tools in one place.</p></div><span className="student-course-pill">FIN101 · TIME VALUE OF MONEY</span></div>
          <section className="student-assessments" aria-labelledby="upcoming-assessments-title"><div className="student-assessments-heading"><div><span className="eyebrow"><CalendarDays size={14}/> PLAN AHEAD</span><h3 id="upcoming-assessments-title">Upcoming assessments</h3><p>Study the topics your professor has listed for each quiz or exam.</p></div><span className="student-assessment-separation">SEPARATE FROM COURSE GOALS</span></div><div className="student-assessment-cards">{demoAssessments.map((assessment) => <article key={assessment.id} className={`student-assessment-card ${activeAssessmentId === assessment.id ? "active" : ""}`}><div className="student-assessment-card-top"><span className="assessment-card-icon"><CalendarDays size={16}/></span><span className="student-assessment-countdown">In {assessment.daysAway} days</span></div><div className="student-assessment-titleline"><h4>{assessment.title}</h4><span>{assessmentDate(assessment.daysAway)}</span></div><p>{assessment.topics.join(" · ")}</p><button className={activeAssessmentId === assessment.id ? "selected" : ""} onClick={() => { setActiveAssessmentId(activeAssessmentId === assessment.id ? "" : assessment.id); setAnswered(null); setSlideIndex(0); setMatchedTerms([]); setSelectedMatch(""); setMatchFeedback(""); setCardFlipped(false); if (podcastPlaying) { window.speechSynthesis?.cancel(); setPodcastPlaying(false); } }}>{activeAssessmentId === assessment.id ? "Studying for this" : "Study this assessment"}<ArrowRight size={15}/></button></article>)}</div></section>
          <div className="student-notebook-layout">
            <aside className="student-sources-panel"><div className="student-panel-title"><BookOpen size={16}/><strong>Class sources</strong></div><div className="student-source-item"><span className="professor-file-icon">PDF</span><span><strong>Time Value of Money lecture notes</strong><small>18 pages · Sample source</small></span></div><div className="student-source-item"><span className="professor-file-icon assignment">DOC</span><span><strong>Practice problem set 4</strong><small>6 pages · Sample source</small></span></div><div className="student-goal-panel"><span><Target size={14}/> PROFESSOR’S GOAL</span><strong>{activeTarget.title}</strong><small>{activeTarget.detail}</small></div><div className="student-onboarding-panel"><div className="student-panel-title"><Sparkles size={15}/><strong>Your study preferences</strong></div><p>From your onboarding quiz</p><div className="student-preference-tags"><span>Plain language</span><span>Worked examples</span><span>Practice with hints</span></div><button className="student-preference-toggle" aria-pressed={preferencesOn} onClick={() => setPreferencesOn(!preferencesOn)}>{preferencesOn ? "Using my preferences" : "Preferences paused"}</button><small>You can still choose any study format below.</small></div></aside>
            <section className="student-study-panel">{activeAssessment && <div className="student-assessment-focus"><div><span><CalendarDays size={13}/> STUDYING FOR · {activeAssessment.title}</span><strong>{assessmentDate(activeAssessment.daysAway)} <small>· in {activeAssessment.daysAway} days</small></strong><p>{activeAssessment.topics.join(" · ")}</p></div><button onClick={() => setActiveAssessmentId("")}>Back to course goal</button></div>}<div className="student-study-heading"><div><span className="eyebrow">YOUR STUDY STUDIO</span><h3>How would you like to study today?</h3><p>Pick a format for this session. Switch whenever you want.</p></div><span className="student-optional-badge">OPTIONAL STUDY TOOL</span></div><div className="student-format-grid" role="group" aria-label="Choose a study format">{studyFormats.map((format) => <button key={format.id} className={studyFormat === format.id ? "selected" : ""} onClick={() => { setStudyFormat(format.id); setAnswered(null); setCardFlipped(false); setSlideIndex(0); setMatchedTerms([]); setSelectedMatch(""); setMatchFeedback(""); if (podcastPlaying) { window.speechSynthesis?.cancel(); setPodcastPlaying(false); } }} aria-pressed={studyFormat === format.id}><format.icon size={17}/><strong>{format.title}{"recommended" in format && format.recommended && preferencesOn && <span className="student-recommended">FOR YOU</span>}</strong><small>{format.subtitle}</small></button>)}</div>
              <div className="student-learning-preview"><div className="student-output-heading"><div><span className="eyebrow">SAMPLE STUDY ACTIVITY</span><h4>{studyFormats.find((format) => format.id === studyFormat)?.title} · {studyTitle}</h4></div><span className="student-grounded-badge"><BookOpen size={13}/> Class sources</span></div>
                {studyFormat === "audio" && <div className="student-audio-preview"><div className="student-audio-icon"><AudioLines size={24}/></div><div><strong>A short podcast-style conversation</strong><p><b>Host 1:</b> {studyTarget.title}. Why does it matter?<br/><b>Host 2:</b> {lesson.explanation}<br/><b>Host 1:</b> {lesson.example}</p><div className="student-audio-controls"><button className="secondary-button" onClick={() => { if (podcastPlaying) { window.speechSynthesis?.cancel(); setPodcastPlaying(false); } else playPodcast(); }}>{podcastPlaying ? "Stop sample" : "Play short sample"}</button><small>About 20 seconds · Browser voice preview</small></div>{podcastNotice&&<small role="status">{podcastNotice}</small>}</div></div>}
                {studyFormat === "slides" && <div className="student-slide-deck"><div className="student-slide-toolbar"><span>FIN101 · TIME VALUE OF MONEY</span><span>SLIDE {slideIndex + 1} OF 3</span></div><article className={`student-deck-slide slide-${slideIndex + 1}`}>{slideIndex === 0 && <><span className="student-slide-overline">TODAY’S LEARNING GOAL</span><h5>{studyTarget.title}</h5><p>{studyTarget.detail}</p><div className="student-slide-pills"><span>Class goal</span><span>10 minute study</span></div></>}{slideIndex === 1 && <><span className="student-slide-overline">THE IDEA IN AN EXAMPLE</span><h5>Connect the idea to a course example</h5><p>{lesson.example}</p><div className="student-slide-compare"><div><small>FROM THE SOURCE</small><strong>Core idea</strong><span>{studyTarget.title}</span></div><b>→</b><div><small>THEN ASK</small><strong>Why it matters</strong><span>{studyTarget.detail}</span></div></div></>}{slideIndex === 2 && <><span className="student-slide-overline">PAUSE AND TRY</span><h5>{lesson.question}</h5><div className="student-answer-actions"><button onClick={() => setAnswered("correct")}>{lesson.correct}</button><button onClick={() => setAnswered("incorrect")}>{lesson.other}</button></div>{answered === "correct"&&<p className="student-feedback"><Check size={15}/> {lesson.feedback}</p>}{answered === "incorrect"&&<p className="student-feedback incorrect">{lesson.hint}</p>}</>}</article><div className="student-slide-navigation"><button className="secondary-button" onClick={() => { setSlideIndex(Math.max(0,slideIndex-1)); setAnswered(null); }} disabled={slideIndex===0}><ArrowLeft size={14}/> Previous</button><div className="student-slide-dots" aria-label={`Slide ${slideIndex + 1} of 3`}>{[0,1,2].map((index)=><button key={index} className={slideIndex===index?"active":""} aria-label={`Go to slide ${index+1}`} onClick={()=>{setSlideIndex(index);setAnswered(null);}}/>)}</div><button className="secondary-button" onClick={() => { setSlideIndex(Math.min(2,slideIndex+1)); setAnswered(null); }} disabled={slideIndex===2}>Next <ArrowRight size={14}/></button></div></div>}
                {studyFormat === "quiz" && <div className="student-quiz-preview"><p>{lesson.question}</p><div className="student-answer-actions"><button onClick={() => setAnswered("correct")}>{lesson.correct}</button><button onClick={() => setAnswered("incorrect")}>{lesson.other}</button></div>{answered === "correct"&&<p className="student-feedback"><Check size={15}/> {lesson.feedback}</p>}{answered === "incorrect"&&<p className="student-feedback incorrect">{lesson.hint} Try again.</p>}</div>}
                {studyFormat === "flashcards" && <button className="student-flashcard" onClick={() => setCardFlipped(!cardFlipped)}><span>{cardFlipped ? "ANSWER" : "TAP TO REVEAL"}</span><strong>{cardFlipped ? lesson.explanation : `What is one key idea behind “${studyTarget.title}”?`}</strong><small>{cardFlipped ? "Select the card to see the prompt again." : "Try recalling the idea before you flip."}</small></button>}
                {studyFormat === "matching" && <div className="student-match-preview"><p>Choose a term, then choose its matching meaning.</p><div className="student-match-board"><div className="student-match-column"><span>CONCEPT</span>{matchPairs.map((pair)=><button key={pair.term} className={`${selectedMatch===pair.term?"selected":""} ${matchedTerms.includes(pair.term)?"matched":""}`} disabled={matchedTerms.includes(pair.term)} onClick={()=>{setSelectedMatch(pair.term);setMatchFeedback("");}}>{matchedTerms.includes(pair.term)&&<Check size={13}/>} {pair.term}</button>)}</div><div className="student-match-column"><span>MEANING</span>{[...matchPairs].reverse().map((pair)=><button key={pair.meaning} className={matchedTerms.includes(pair.term)?"matched":""} disabled={matchedTerms.includes(pair.term)} onClick={()=>chooseMatch(pair.meaning)}>{matchedTerms.includes(pair.term)&&<Check size={13}/>} {pair.meaning}</button>)}</div></div>{matchFeedback&&<p className={`student-match-feedback ${matchedTerms.length===matchPairs.length?"success":""}`} role="status">{matchFeedback}</p>}<button className="student-match-reset" onClick={()=>{setMatchedTerms([]);setSelectedMatch("");setMatchFeedback("");}}>Start over</button></div>}
                {studyFormat === "notes" && <div className="student-notes-preview"><strong>Key ideas to remember</strong><ul><li>{lesson.explanation}</li><li>{lesson.example}</li><li>Check whether you can explain the idea and connect it to the professor’s goal.</li></ul></div>}
                {studyFormat === "mindmap" && <div className="student-concept-map" role="img" aria-label={`Mind map connecting ${studyTarget.title} to related finance concepts`}><svg viewBox="0 0 600 260" aria-hidden="true"><line x1="300" y1="130" x2="300" y2="35"/><line x1="300" y1="130" x2="105" y2="130"/><line x1="300" y1="130" x2="495" y2="130"/><line x1="300" y1="130" x2="300" y2="225"/></svg><div className="map-node map-center"><strong>{studyTarget.title}</strong><small>the course goal</small></div>{mapNodes.map((node)=><div key={node.position} className={`map-node ${node.position}`}><strong>{node.title}</strong><small>{node.detail}</small></div>)}<p>Each branch connects one course concept to the learning goal.</p></div>}
                {studyFormat === "visual" && <div className="student-visual-preview"><div><span>COURSE SOURCE</span><strong>Key concept</strong><small>Professor-selected material</small></div><b>→</b><div><span>LEARNING GOAL</span><strong>{studyTarget.title}</strong><small>{studyTarget.detail}</small></div><p>Follow the idea from class material to a clear study goal.</p></div>}
                {studyFormat === "game" && <div className="student-game-preview"><span className="game-level">LEVEL 1 · WARM UP</span><strong>Course Goal Quest</strong><p>{lesson.question}</p><div className="student-answer-actions"><button onClick={() => setAnswered("correct")}>{lesson.correct}</button><button onClick={() => setAnswered("incorrect")}>{lesson.other}</button></div>{answered === "correct"&&<p className="student-feedback"><Check size={15}/> Nice! You earned 10 practice points. {lesson.feedback}</p>}{answered === "incorrect"&&<p className="student-feedback incorrect">{lesson.hint} Try again.</p>}</div>}
                <p className="student-source-citation">Sample source reference · FIN101 lecture notes, page 4 · Generated outputs are concept previews, not AI results.</p>
              </div>
            </section>
          </div>
          <div className="student-support-note"><Lightbulb size={18}/><p><strong>Study your way, when it helps.</strong> Your onboarding preferences can guide suggestions, but you choose the format each time. This optional tool supports studying; it does not complete graded assignments.</p></div>
          <div className="professor-demo-actions"><button className="secondary-button" onClick={() => setView("teacher")}><GraduationCap size={16}/> Return to teacher view</button><span>Concept preview · sample content only.</span></div>
        </section>
      )}
      <footer className="professor-demo-footer">Concept preview · AI reading and generating from uploaded files is not connected in this demo. Sample content only; progress is not saved.</footer>
    </main>
  );
}
