"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpen, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Download, ExternalLink, Lightbulb, RotateCcw, Sparkles, Target } from "lucide-react";
import styles from "./activation-test.module.css";

type Group = "control" | "studyspark";
type Stage = "pretest" | "choose-group" | "study" | "posttest" | "complete";
type Answer = number | null;
type Session = {
  id: string;
  createdAt: number;
  stage: Stage;
  familiarity: number | null;
  group: Group | null;
  preAnswers: Answer[];
  postAnswers: Answer[];
  studyStartedAt: number | null;
  studyEndsAt: number | null;
  completedAt: number | null;
};
type SavedResult = {
  participantId: string;
  group: Group;
  familiarity: number | null;
  preScore: number;
  postScore: number;
  gainPoints: number;
  studyStartedAt: number;
  completedAt: number;
};

const SESSION_KEY = "studyspark-cave-activation-session-v1";
const RESULTS_KEY = "studyspark-cave-activation-results-v1";
const SESSION_LENGTH_MINUTES = 10;
const SESSION_LENGTH_MS = SESSION_LENGTH_MINUTES * 60 * 1000;

const sources = [
  { title: "Growing Speleothems", publisher: "National Park Service · How water forms cave deposits", url: "https://www.nps.gov/subjects/caves/growing-speleothems.htm" },
  { title: "Speleothems", publisher: "National Park Service · Stalagmites, columns, and flowstone", url: "https://www.nps.gov/subjects/caves/speleothems.htm" },
  { title: "Speleothems (Cave Formations)", publisher: "Great Basin National Park · Formation types and calcite", url: "https://home.nps.gov/grba/learn/nature/speleothems-cave-formations.htm" },
  { title: "Cave Geology in Depth", publisher: "Great Basin National Park · How common formations grow", url: "https://www.nps.gov/grba/planyourvisit/cave-geology-in-depth.htm" },
  { title: "Formations of Jewel Cave", publisher: "Jewel Cave National Monument · Formation examples", url: "https://www.nps.gov/jeca/formations-of-jewel-cave.htm" },
  { title: "Geology of Mammoth Cave National Park", publisher: "U.S. Geological Survey · Cave formation and speleothems", url: "https://www.usgs.gov/geology-and-ecology-of-national-parks/geology-mammoth-cave-national-park" },
  { title: "Formations", publisher: "National Cave and Karst Research Institute · Speleothems and speleogens", url: "https://nckri.org/about-caves/formations/" },
];

const preQuestions = [
  { prompt: "What is a speleothem?", options: ["A mineral deposit formed in a cave", "A kind of cave animal", "A crack in bedrock", "A layer of soil"], answer: 0 },
  { prompt: "What does rainwater absorb from soil to form a weak acid?", options: ["Oxygen", "Carbon dioxide", "Salt", "Nitrogen"], answer: 1 },
  { prompt: "How does that weak acid help form a cave?", options: ["It turns soil into limestone", "It dissolves some underlying rock", "It freezes the rock into tunnels", "It pushes cave walls apart mechanically"], answer: 1 },
  { prompt: "What can happen when mineral-rich water enters an air-filled cave and loses carbon dioxide?", options: ["The cave air turns into groundwater", "The water becomes limestone immediately", "Calcite can deposit on cave surfaces", "All minerals disappear from the water"], answer: 2 },
  { prompt: "Which formation hangs down from a cave ceiling?", options: ["Stalagmite", "Stalactite", "Flowstone", "Column"], answer: 1 },
  { prompt: "Where does a stalagmite grow?", options: ["Down from the ceiling", "Up from the floor beneath dripping water", "Sideways from a dry cave wall", "Only under a cave pool"], answer: 1 },
  { prompt: "What forms when a stalactite and stalagmite grow together?", options: ["A sinkhole", "A column", "A cave pearl", "A fossil"], answer: 1 },
  { prompt: "What is flowstone?", options: ["A pool filled with groundwater", "Calcite left where water flows along a wall or sloping floor", "A tube made only by wind", "A pile of broken cave rock"], answer: 1 },
  { prompt: "Which description best fits a helictite?", options: ["A cone that grows upward below a drip", "A twisted, branch-like formation associated with very small amounts of seepage", "A column joining ceiling and floor", "A sheet of calcite on a sloping floor"], answer: 1 },
  { prompt: "What can scientists learn from records preserved in some cave formations?", options: ["Past climate and precipitation patterns", "The exact names of ancient cave visitors", "How quickly modern cars travel", "The age of every rock on Earth's surface"], answer: 0 },
];

const postQuestions = [
  { prompt: "A mineral feature deposited inside a cave is generally called a:", options: ["Fault", "Speleothem", "Fossil bed", "Sinkhole"], answer: 1 },
  { prompt: "Which sequence helps rainwater dissolve rock above a cave?", options: ["Water freezes, expands, and becomes carbonic acid", "Water absorbs calcite and becomes alkaline", "Water absorbs soil carbon dioxide and becomes weakly acidic", "Water loses all minerals before reaching the ground"], answer: 2 },
  { prompt: "After weakly acidic water dissolves rock and enters a cave, what may help calcite deposit?", options: ["The water absorbs more soil", "The cave becomes darker", "The water stops moving forever", "The water releases carbon dioxide into the cave air"], answer: 3 },
  { prompt: "You see an icicle-like mineral deposit hanging from a cave ceiling. It is a:", options: ["Stalactite", "Stalagmite", "Flowstone", "Cave popcorn"], answer: 0 },
  { prompt: "A mound grows upward where drops hit the cave floor. It is a:", options: ["Stalactite", "Stalagmite", "Helictite", "Drapery"], answer: 1 },
  { prompt: "A ceiling formation and a floor formation eventually connect. What have they made?", options: ["A cave pearl", "A sinkhole", "A column", "A soda straw"], answer: 2 },
  { prompt: "A broad sheet of calcite follows water running down a cave wall. This is:", options: ["A stalagmite", "A helictite", "A column", "Flowstone"], answer: 3 },
  { prompt: "Which feature is most likely to have a twisted or branching shape?", options: ["Stalagmite", "Helictite", "Column", "Rimstone dam"], answer: 1 },
  { prompt: "What kind of information can scientists study in layers and crystals of some speleothems?", options: ["Past weather and vegetation changes", "The location of every cave entrance", "The number of animals currently in the cave", "The age of nearby human buildings"], answer: 0 },
  { prompt: "Which statement best describes cave formation growth?", options: ["All formations grow only from cave floors", "They form only when cave water freezes", "Mineral deposits build up gradually as water seeps, drips, or flows", "Cave formations are carved instantly by wind"], answer: 2 },
];

const flashcards = [
  { front: "Speleothem", back: "A mineral deposit formed in a cave." },
  { front: "Speleogen", back: "A shape carved into cave rock as the cave forms, often by flowing water." },
  { front: "Carbonic acid", back: "A weak acid formed when water mixes with carbon dioxide; it helps dissolve underlying rock." },
  { front: "Calcite", back: "A common mineral deposited by cave water to build many speleothems." },
  { front: "Stalactite", back: "A mineral formation that hangs down from a cave ceiling. Think: tight to the ceiling." },
  { front: "Soda straw", back: "A thin, hollow tube hanging from a cave ceiling; calcite rings build at its tip." },
  { front: "Stalagmite", back: "A formation that builds upward from the cave floor where drops land." },
  { front: "Flowstone", back: "A sheet-like calcite deposit where water runs down cave walls or across sloping floors." },
  { front: "Column", back: "A pillar formed when a stalactite and stalagmite grow together." },
  { front: "Drapery (cave bacon)", back: "A curtain-like sheet of calcite formed as mineral-rich water runs along an overhanging surface." },
  { front: "Cave popcorn", back: "Small, bumpy mineral growths that can form on cave walls." },
  { front: "Helictite", back: "A twisted or branching formation that can grow in unusual directions from tiny water flows." },
  { front: "Speleothem climate record", back: "Layers and crystals in some cave deposits can preserve clues about past precipitation, temperature, and vegetation." },
];

const practiceQuestions = [
  { prompt: "Water running down a sloped cave wall leaves a broad mineral sheet. What is it?", options: ["Flowstone", "Stalagmite", "Column"], answer: 0, explain: "Flowstone forms where mineral-rich water runs along walls or sloping floors." },
  { prompt: "Which way does a stalagmite grow?", options: ["Up from the floor", "Down from the ceiling", "Sideways from a wall"], answer: 0, explain: "Water drops hit the floor and leave calcite that builds upward." },
  { prompt: "What changes in water can help calcite deposit inside a cave?", options: ["It loses carbon dioxide", "It gains soil", "It turns to ice"], answer: 0, explain: "When water enters cave air, it can lose carbon dioxide and deposit calcite." },
  { prompt: "What forms when a stalactite and stalagmite meet?", options: ["A column", "A helictite", "A sinkhole"], answer: 0, explain: "The two deposits can join to form a column." },
  { prompt: "What is the main difference between a speleogen and a speleothem?", options: ["A speleogen is carved cave rock; a speleothem is a mineral deposit", "A speleogen is an animal; a speleothem is a plant", "They are two names for the same deposit"], answer: 0, explain: "Speleogens are sculpted into the cave as it forms; speleothems are mineral deposits added to cave surfaces." },
  { prompt: "What makes a soda straw different from a typical stalactite?", options: ["It is a thin hollow tube", "It grows upward from the floor", "It is made of ice"], answer: 0, explain: "Soda straws are thin-walled hollow tubes that hang from ceilings or ledges." },
  { prompt: "Which formation can grow in twisted or branching shapes?", options: ["Helictite", "Column", "Stalagmite"], answer: 0, explain: "Helictites can curve or branch as small amounts of water move through tiny channels." },
  { prompt: "What past conditions may be studied from some speleothem layers?", options: ["Precipitation, temperature, and vegetation", "The names of cave visitors", "The speed of underground animals"], answer: 0, explain: "Some speleothem layers preserve evidence that helps researchers study past climate and vegetation." },
];

function makeSession(): Session {
  return {
    id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `pilot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(), stage: "pretest", familiarity: null, group: null,
    preAnswers: Array(preQuestions.length).fill(null), postAnswers: Array(postQuestions.length).fill(null),
    studyStartedAt: null, studyEndsAt: null, completedAt: null,
  };
}

function score(questions: typeof preQuestions, answers: Answer[]) {
  return questions.reduce((total, question, index) => total + (answers[index] === question.answer ? 1 : 0), 0);
}

function readResults(): SavedResult[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(RESULTS_KEY) || "[]");
    return Array.isArray(saved) ? saved as SavedResult[] : [];
  } catch { return []; }
}

function downloadCsv() {
  const results = readResults();
  const header = ["participant_id", "group", "familiarity_1_to_5", "pre_score_out_of_10", "post_score_out_of_10", "gain_percentage_points", "study_started_at", "completed_at"];
  const rows = results.map((result) => [result.participantId, result.group, result.familiarity ?? "", result.preScore, result.postScore, result.gainPoints, new Date(result.studyStartedAt).toISOString(), new Date(result.completedAt).toISOString()]);
  const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = "studyspark-cave-activation-results.csv"; anchor.click();
  URL.revokeObjectURL(url);
}

export default function ActivationTest() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [sparkTab, setSparkTab] = useState<"learn" | "cards" | "practice">("learn");
  const [cardIndex, setCardIndex] = useState(0);
  const [cardRevealed, setCardRevealed] = useState(false);
  const [style, setStyle] = useState<"visual" | "plain" | "example">("visual");
  const [practiceAnswers, setPracticeAnswers] = useState<Answer[]>(Array(practiceQuestions.length).fill(null));

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Session;
        if (parsed && ["pretest", "choose-group", "study", "posttest", "complete"].includes(parsed.stage)) {
          setSession(parsed);
          setReady(true);
          return;
        }
      }
    } catch { /* Start a fresh anonymous session if saved browser data is invalid. */ }
    setSession(makeSession());
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready && session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }, [ready, session]);

  useEffect(() => {
    if (!session || session.stage !== "study" || !session.studyEndsAt) return;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current >= session.studyEndsAt!) {
        setSession((previous) => previous && previous.stage === "study" ? { ...previous, stage: "posttest" } : previous);
      }
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [session?.stage, session?.studyEndsAt]);

  useEffect(() => {
    if (!session || session.stage !== "complete" || !session.group || !session.studyStartedAt || !session.completedAt) return;
    const results = readResults();
    if (results.some((result) => result.participantId === session.id)) return;
    const preScore = score(preQuestions, session.preAnswers);
    const postScore = score(postQuestions, session.postAnswers);
    const next = [...results, {
      participantId: session.id, group: session.group, familiarity: session.familiarity,
      preScore, postScore, gainPoints: Math.round((postScore - preScore) * 10),
      studyStartedAt: session.studyStartedAt, completedAt: session.completedAt,
    }];
    window.localStorage.setItem(RESULTS_KEY, JSON.stringify(next));
  }, [session]);

  const remainingSeconds = useMemo(() => session?.studyEndsAt ? Math.max(0, Math.ceil((session.studyEndsAt - now) / 1000)) : 0, [now, session?.studyEndsAt]);
  const preScore = session ? score(preQuestions, session.preAnswers) : 0;
  const postScore = session ? score(postQuestions, session.postAnswers) : 0;
  function updateAnswer(index: number, answer: number) {
    setSession((previous) => {
      if (!previous) return previous;
      const key = previous.stage === "pretest" ? "preAnswers" : "postAnswers";
      const answers = [...previous[key]];
      answers[index] = answer;
      return { ...previous, [key]: answers };
    });
  }

  function submitQuiz() {
    setSession((previous) => {
      if (!previous) return previous;
      if (previous.stage === "pretest") return { ...previous, stage: "choose-group" };
      if (previous.stage === "posttest") return { ...previous, stage: "complete", completedAt: Date.now() };
      return previous;
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startStudy() {
    setSession((previous) => previous && previous.group ? {
      ...previous, stage: "study", studyStartedAt: Date.now(), studyEndsAt: Date.now() + SESSION_LENGTH_MS,
    } : previous);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function restart() {
    const fresh = makeSession();
    setSession(fresh);
    setSparkTab("learn"); setPracticeAnswers(Array(practiceQuestions.length).fill(null));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (!ready || !session) return <main className={styles.page}><div className={styles.loading}>Preparing your study test…</div></main>;

  return <main className={styles.page}>
    <div className={styles.shell}>
      <header className={styles.header}>
        <a className={styles.brand} href="/" aria-label="StudySpark home"><span className={styles.brandMark}><Sparkles size={19}/></span>StudySpark<span className={styles.brandDot}>.</span></a>
        <span className={styles.pilotBadge}><span/> PILOT STUDY</span>
      </header>

      <div className={styles.topline}><span>LEARNING EXPERIMENT</span><span>Anonymous participant · {session.id.slice(0, 8)}</span></div>
      <div className={styles.progressTrack} aria-label={`Step ${stageNumber(session.stage)} of 4`}><span style={{ width: `${stageNumber(session.stage) * 25}%` }}/></div>

      {session.stage === "pretest" && <QuizScreen
        title="Starting quiz"
        description="Answer what you know now. You’ll study cave formations for 10 minutes, then take a different quiz on the same material. This is not graded."
        questions={preQuestions}
        answers={session.preAnswers}
        familiarity={session.familiarity}
        onFamiliarity={(value) => setSession((previous) => previous ? { ...previous, familiarity: value } : previous)}
        onAnswer={updateAnswer}
        onSubmit={submitQuiz}
        submitLabel="Submit starting quiz"
      />}

      {session.stage === "choose-group" && <section className={styles.card}>
        <span className={styles.eyebrow}><CheckCircle2 size={15}/> STARTING QUIZ SAVED</span>
        <h1>Choose your study group</h1>
        <p className={styles.lede}>Your answers are saved. Select the group you’re participating in, then start the 10-minute study period.</p>
        <div className={styles.groupGrid}>
          <button type="button" className={`${styles.groupCard} ${session.group === "control" ? styles.selected : ""}`} onClick={() => setSession((previous) => previous ? { ...previous, group: "control" } : previous)}>
            <span className={styles.groupIcon}><BookOpen size={20}/></span><strong>Control group</strong><span>Study on your own using the National Park Service, U.S. Geological Survey, and cave research institute sources.</span>
          </button>
          <button type="button" className={`${styles.groupCard} ${session.group === "studyspark" ? styles.selected : ""}`} onClick={() => setSession((previous) => previous ? { ...previous, group: "studyspark" } : previous)}>
            <span className={styles.groupIcon}><Sparkles size={20}/></span><strong>StudySpark group</strong><span>Study using StudySpark’s lesson, interactive flashcards, and practice.</span>
          </button>
        </div>
        <div className={styles.methodNote}><Lightbulb size={16}/><span>For a fair comparison, the facilitator should randomly assign groups before students select their assigned option. Self-selection can affect the results.</span></div>
        <button type="button" className={styles.primaryButton} disabled={!session.group} onClick={startStudy}>Start 10-minute study session <ArrowRight size={16}/></button>
      </section>}

      {session.stage === "study" && <section className={styles.card}>
        <div className={styles.studyHeader}>
          <div><span className={styles.eyebrow}>{session.group === "control" ? "CONTROL GROUP" : "STUDYSPARK GROUP"}</span><h1>{session.group === "control" ? "Study your way" : "Your StudySpark session"}</h1><p className={styles.lede}>{session.group === "control" ? "Use the source articles below and study however you prefer. The same 10-minute timer applies to both groups." : "Use the lesson, learning tools, and source articles below. StudySpark uses the same source material provided to the control group."}</p></div>
          <Timer seconds={remainingSeconds}/>
        </div>
        {session.group === "control" ? <ControlStudy/> : <StudySparkStudy
          activeTab={sparkTab} setActiveTab={setSparkTab} style={style} setStyle={setStyle}
          cardIndex={cardIndex} setCardIndex={setCardIndex} cardRevealed={cardRevealed} setCardRevealed={setCardRevealed}
          practiceAnswers={practiceAnswers} setPracticeAnswers={setPracticeAnswers}
        />}
      </section>}

      {session.stage === "posttest" && <QuizScreen
        title="Final quiz"
        description="This is a different set of questions about the same cave-formation information. Answer without reopening the study materials."
        questions={postQuestions}
        answers={session.postAnswers}
        familiarity={session.familiarity}
        onAnswer={updateAnswer}
        onSubmit={submitQuiz}
        submitLabel="Finish final quiz"
      />}

      {session.stage === "complete" && <section className={styles.card}>
        <span className={styles.eyebrow}><CheckCircle2 size={15}/> SESSION COMPLETE</span>
        <h1>Thanks for taking part</h1>
        <p className={styles.lede}>Your scores are saved anonymously in this browser. They are not uploaded to a shared database.</p>
        <div className={styles.scoreGrid}>
          <Score label="Starting quiz" value={`${preScore}/10`} detail={`${preScore * 10}%`}/>
          <Score label="Final quiz" value={`${postScore}/10`} detail={`${postScore * 10}%`}/>
          <Score label="Change" value={`${postScore - preScore > 0 ? "+" : ""}${(postScore - preScore) * 10} pts`} detail="percentage points"/>
        </div>
        <div className={styles.completionNote}><strong>Group:</strong> {session.group === "studyspark" ? "StudySpark" : "Control"} <span>·</span> <strong>Prior familiarity:</strong> {session.familiarity ?? "Not recorded"}{session.familiarity ? "/5" : ""}</div>
        <div className={styles.actionRow}>
          <button type="button" className={styles.primaryButton} onClick={downloadCsv}><Download size={16}/> Export all saved results</button>
          <button type="button" className={styles.secondaryButton} onClick={restart}><RotateCcw size={15}/> Start a new participant</button>
        </div>
        <p className={styles.privacyNote}>No name or email is collected. Export the CSV before clearing this browser or using another device; this prototype does not sync participants’ results.</p>
      </section>}

      <footer className={styles.footer}>Cave formation study · 10-minute session · 10 questions before and after</footer>
    </div>
  </main>;
}

function stageNumber(stage: Stage) {
  if (stage === "pretest") return 1;
  if (stage === "choose-group") return 2;
  if (stage === "study") return 3;
  return 4;
}

function QuizScreen({ title, description, questions, answers, familiarity, onFamiliarity, onAnswer, onSubmit, submitLabel }: {
  title: string; description: string; questions: typeof preQuestions; answers: Answer[]; familiarity: number | null;
  onFamiliarity?: (value: number) => void; onAnswer: (index: number, answer: number) => void; onSubmit: () => void; submitLabel: string;
}) {
  const answered = answers.filter((answer) => answer !== null).length;
  const readyToSubmit = answered === questions.length && (onFamiliarity ? familiarity !== null : true);
  return <section className={styles.card}>
    <span className={styles.eyebrow}><Target size={15}/> {title.toUpperCase()}</span>
    <h1>{title}</h1>
    <p className={styles.lede}>{description}</p>
    {onFamiliarity && <fieldset className={styles.familiarity}>
      <legend>Before today, how familiar were you with cave formations?</legend>
      <div>{[1,2,3,4,5].map((value) => <label key={value} className={familiarity === value ? styles.ratingSelected : ""}><input type="radio" name="familiarity" checked={familiarity === value} onChange={() => onFamiliarity(value)}/><span>{value}</span></label>)}</div>
      <small>1 = not familiar · 5 = very familiar</small>
    </fieldset>}
    <div className={styles.questions}>
      {questions.map((question, index) => <fieldset className={styles.question} key={`${title}-${index}`}>
        <legend><span className={styles.questionNumber}>{String(index + 1).padStart(2,"0")}</span>{question.prompt}</legend>
        <div className={styles.options}>{question.options.map((option, optionIndex) => <label key={option} className={answers[index] === optionIndex ? styles.optionSelected : ""}>
          <input type="radio" name={`${title}-${index}`} checked={answers[index] === optionIndex} onChange={() => onAnswer(index, optionIndex)}/><span className={styles.optionLetter}>{String.fromCharCode(65 + optionIndex)}</span><span>{option}</span>
        </label>)}</div>
      </fieldset>)}
    </div>
    <div className={styles.quizFooter}><span>{answered} of {questions.length} answered</span><button type="button" className={styles.primaryButton} disabled={!readyToSubmit} onClick={onSubmit}>{submitLabel} <ArrowRight size={16}/></button></div>
  </section>;
}

function Timer({ seconds }: { seconds: number }) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2,"0");
  const rest = (seconds % 60).toString().padStart(2,"0");
  return <div className={styles.timer} aria-live="polite"><Clock3 size={17}/><span>{minutes}:{rest}</span><small>remaining</small></div>;
}

function SourceList() {
  return <div className={styles.sourceBox}>
    <div className={styles.sourceHeading}><BookOpen size={17}/><div><strong>Study sources</strong><small>All 7 sources are available to both groups.</small></div></div>
    {sources.map((source) => <a href={source.url} target="_blank" rel="noreferrer" key={source.url}>{source.title}<span>{source.publisher}<ExternalLink size={13}/></span></a>)}
  </div>;
}

function ControlStudy() {
  return <div className={styles.controlLayout}>
    <div className={styles.controlInstructions}><span className={styles.eyebrow}>YOUR {SESSION_LENGTH_MINUTES} MINUTES</span><h2>Read, take notes, and review however you prefer.</h2><p>Open any of the source articles. You can switch between them, take notes on your own, and use any study method you normally use. When the timer reaches zero, the final quiz will open.</p><div className={styles.controlSteps}><span><Check size={15}/> Same topic and source content as StudySpark</span><span><Check size={15}/> No help or feedback during the final quiz</span></div></div>
    <SourceList/>
  </div>;
}

function StudySparkStudy({ activeTab, setActiveTab, style, setStyle, cardIndex, setCardIndex, cardRevealed, setCardRevealed, practiceAnswers, setPracticeAnswers }: {
  activeTab: "learn"|"cards"|"practice"; setActiveTab: (tab: "learn"|"cards"|"practice") => void;
  style: "visual"|"plain"|"example"; setStyle: (style: "visual"|"plain"|"example") => void;
  cardIndex:number;setCardIndex:(value:number)=>void;cardRevealed:boolean;setCardRevealed:(value:boolean)=>void;
  practiceAnswers:Answer[];setPracticeAnswers:(value:Answer[])=>void;
}) {
  const practiceScore = practiceAnswers.reduce<number>((sum,answer,index)=>sum+(answer===practiceQuestions[index].answer?1:0),0);
  return <div className={styles.sparkLayout}>
    <div className={styles.sparkMain}>
      <nav className={styles.studyTabs} aria-label="Study tools">
        <button className={activeTab === "learn" ? styles.tabActive : ""} onClick={()=>setActiveTab("learn")}><BookOpen size={15}/> Learn</button>
        <button className={activeTab === "cards" ? styles.tabActive : ""} onClick={()=>setActiveTab("cards")}><Target size={15}/> Flashcards</button>
        <button className={activeTab === "practice" ? styles.tabActive : ""} onClick={()=>setActiveTab("practice")}><CheckCircle2 size={15}/> Practice</button>
      </nav>
      {activeTab === "learn" && <section className={styles.lessonPanel}>
        <span className={styles.eyebrow}>STUDYSPARK LESSON · BUILT FROM THE SHARED SOURCES</span><h2>How cave formations grow</h2>
        <label className={styles.stylePicker}>Choose how you want it explained<select value={style} onChange={(event)=>setStyle(event.target.value as typeof style)}><option value="visual">Visual steps</option><option value="plain">Plain-language explanation</option><option value="example">Walk-through example</option></select></label>
        {style === "visual" && <div className={styles.flowSequence}><span>Rainwater</span><ArrowRight size={17}/><span>Absorbs soil CO₂</span><ArrowRight size={17}/><span>Weak carbonic acid</span><ArrowRight size={17}/><span>Dissolves rock</span></div>}
        {style === "plain" && <div className={styles.explanation}><strong>In plain language</strong><p>Rainwater picks up carbon dioxide in the soil. That makes it slightly acidic, so it can dissolve some rock as it moves underground. When the water reaches cave air, it can release carbon dioxide and leave calcite behind.</p></div>}
        {style === "example" && <div className={styles.explanation}><strong>Follow one drop</strong><p>Imagine a drop seeping through soil and cracked rock. It carries dissolved minerals into a cave. As it loses carbon dioxide, a little calcite remains on the ceiling, wall, or floor. Repeated drops slowly build a formation.</p></div>}
        <div className={styles.lessonGrid}>
          <article><span>01 · PROCESS</span><h3>From rain to mineral deposit</h3><p>Rainwater absorbs carbon dioxide in the soil and forms a weak acid. It dissolves some underlying rock. In cave air, the water can lose carbon dioxide and deposit calcite.</p></article>
          <article><span>02 · DRIPSTONE</span><h3>Ceiling and floor</h3><p><b>Stalactites</b> hang down from ceilings. <b>Stalagmites</b> build upward where drops hit the floor. If they meet, they form a <b>column</b>.</p></article>
          <article><span>03 · OTHER SHAPES</span><h3>Flowstone, draperies, and helictites</h3><p><b>Flowstone</b> forms where water runs along walls or sloping floors. <b>Draperies</b> are curtain-like sheets. <b>Helictites</b> can twist or branch as small amounts of water seep through tiny channels.</p></article>
          <article><span>04 · CAVE ROCK AND DEPOSITS</span><h3>Speleogens and speleothems</h3><p><b>Speleogens</b> are shapes carved into cave rock as the cave forms. <b>Speleothems</b> are mineral deposits added to cave walls, ceilings, or floors.</p></article>
          <article><span>05 · SMALL CEILING FORMS</span><h3>Soda straws and cave popcorn</h3><p><b>Soda straws</b> are thin, hollow tubes that hang from ceilings. <b>Cave popcorn</b> describes small, bumpy deposits that may form on walls.</p></article>
          <article><span>06 · WHAT THEY RECORD</span><h3>Clues to past climates</h3><p>Some speleothems preserve layers and tiny crystals that scientists study for clues about past precipitation, temperature, and vegetation.</p></article>
        </div>
      </section>}
      {activeTab === "cards" && <section className={styles.lessonPanel}><span className={styles.eyebrow}>ACTIVE RECALL · {cardIndex + 1} OF {flashcards.length}</span><h2>Flashcards</h2><button type="button" className={styles.flashcard} onClick={()=>setCardRevealed(!cardRevealed)}><small>{cardRevealed ? "ANSWER" : "TAP TO REVEAL"}</small><strong>{cardRevealed ? flashcards[cardIndex].back : flashcards[cardIndex].front}</strong></button><div className={styles.cardControls}><button className={styles.secondaryButton} disabled={cardIndex===0} onClick={()=>{setCardIndex(cardIndex-1);setCardRevealed(false)}}><ChevronLeft size={15}/> Previous</button><button className={styles.secondaryButton} disabled={cardIndex===flashcards.length-1} onClick={()=>{setCardIndex(cardIndex+1);setCardRevealed(false)}}>Next <ChevronRight size={15}/></button></div></section>}
      {activeTab === "practice" && <section className={styles.lessonPanel}><span className={styles.eyebrow}>CHECK YOUR UNDERSTANDING · {practiceScore}/{practiceQuestions.length}</span><h2>Practice round</h2><div className={styles.practiceList}>{practiceQuestions.map((question,index)=><fieldset className={styles.practiceQuestion} key={question.prompt}><legend>{index+1}. {question.prompt}</legend><div>{question.options.map((option,optionIndex)=><label key={option} className={practiceAnswers[index]===optionIndex?styles.optionSelected:""}><input type="radio" name={`practice-${index}`} checked={practiceAnswers[index]===optionIndex} onChange={()=>{const next=[...practiceAnswers];next[index]=optionIndex;setPracticeAnswers(next)}}/><span>{option}</span></label>)}</div>{practiceAnswers[index]!==null&&<p className={styles.feedback}>{practiceAnswers[index]===question.answer?"Correct. ":"Review this: "}{question.explain}</p>}</fieldset>)}</div></section>}
    </div>
    <aside className={styles.sparkAside}><div className={styles.progressCard}><span className={styles.eyebrow}>SUGGESTED 10-MINUTE PLAN</span><strong><Sparkles size={17}/> Three ways to study</strong><div className={styles.studyPlan}><span><b>3 min</b> Learn the key ideas</span><span><b>3 min</b> Test yourself with flashcards</span><span><b>4 min</b> Practice and review feedback</span></div><p>You can switch between tools or revisit the lesson at any time. The final quiz opens when the timer ends.</p></div><SourceList/></aside>
  </div>;
}

function Score({ label, value, detail }: { label:string;value:string;detail:string }) {
  return <div className={styles.scoreCard}><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>;
}
