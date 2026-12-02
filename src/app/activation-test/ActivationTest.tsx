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

const SESSION_KEY = "studyspark-cave-activation-session-v2";
const RESULTS_KEY = "studyspark-cave-activation-results-v2";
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
  { prompt: "What is a speleogen?", options: ["A shape carved into cave bedrock", "A mineral coating on a cave wall", "A type of cave pool", "A mineral found only outside caves"], answer: 0 },
  { prompt: "Which description fits a soda straw?", options: ["A thin, hollow tube hanging from a ceiling", "A solid cone growing from a floor", "A flat mineral ledge under a pool", "A crack filled with mud"], answer: 0 },
  { prompt: "Where do cave pearls commonly form?", options: ["In shallow cave pools", "On dry cave ceilings", "Inside tree roots", "Only in open-air streams"], answer: 0 },
  { prompt: "What can act as the starting particle for a cave pearl?", options: ["A grain of sand", "A pocket of air", "A beam of sunlight", "A piece of ice"], answer: 0 },
  { prompt: "What is one way calcite can be left behind in a cave?", options: ["Water evaporates", "The cave becomes darker", "The rock freezes permanently", "Wind carries soil into the ceiling"], answer: 0 },
  { prompt: "Which group includes small, knobby or coral-like cave deposits?", options: ["Coralloids", "Faults", "Sinkholes", "Springs"], answer: 0 },
  { prompt: "What does a cave shield consist of?", options: ["Two parallel mineral plates separated by a crack", "A fossil protected by sediment", "A pool rim made of sand", "A ceiling tube filled with water"], answer: 0 },
  { prompt: "Why can the size of a cave formation be misleading when guessing its age?", options: ["Growth rates and conditions vary", "All formations grow at exactly the same speed", "Large formations always form first", "Small formations are never mineral deposits"], answer: 0 },
  { prompt: "What is karst terrain commonly associated with?", options: ["Sinkholes and underground drainage", "Volcanic cones and lava rivers", "Sand dunes and glaciers", "Coral reefs and ocean trenches"], answer: 0 },
  { prompt: "What may happen to a formation that is dry today?", options: ["It may become wet again if water changes its path", "It must have stopped existing", "It will turn into a fossil", "It can never grow again"], answer: 0 },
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
  { prompt: "Which pair best describes how a limestone cave can develop?", options: ["Water dissolves rock chemically and also wears it away physically", "Wind melts limestone and sunlight hardens it", "Roots push every passage open", "Minerals freeze and expand into a cave"], answer: 0 },
  { prompt: "A region has sinkholes, springs, and streams that disappear underground. What kind of landscape is this?", options: ["Karst", "Dune field", "Volcanic plateau", "Glacial moraine"], answer: 0 },
  { prompt: "What may happen when a stream carries sediment into a cave system?", options: ["Sediment can fill an older passage", "It creates sunlight underground", "It turns every stalactite to ice", "It stops all groundwater movement"], answer: 0 },
  { prompt: "A mineral deposit remains after water leaves a cave pool. Which process could leave it behind?", options: ["Evaporation", "Photosynthesis", "Freezing of the bedrock", "Wind erosion outside the cave"], answer: 0 },
  { prompt: "A water path shifts away from a cave wall. What could happen to deposits there?", options: ["They may become dormant", "They instantly dissolve into air", "They turn into stalagmites", "They become younger than the cave"], answer: 0 },
  { prompt: "A soda straw becomes blocked and water begins running over its outside. What may it develop into?", options: ["A thicker stalactite", "A cave pearl", "A sinkhole", "A spring"], answer: 0 },
  { prompt: "What gives many cave pearls their rounded layers?", options: ["Mineral material builds around a small particle", "Wind blows them in circles", "They are carved from a solid column", "They freeze into spheres"], answer: 0 },
  { prompt: "What is moonmilk described as in the National Park Service source?", options: ["A soft-looking deposit of very small crystals", "A pool of glowing water", "A cave animal nest", "A layer of ancient snow"], answer: 0 },
  { prompt: "How can gypsum flowers form in a cave?", options: ["Water brings dissolved gypsum and evaporation leaves crystals", "Calcite freezes into flower shapes", "Wind presses cave popcorn together", "A stalactite breaks into petals"], answer: 0 },
  { prompt: "Why might current cave growth be a poor guide to growth in the distant past?", options: ["Water and climate conditions can change", "Minerals never respond to water", "Caves have constant weather forever", "Old formations cannot record growth"], answer: 0 },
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
  { front: "Karst", back: "A landscape shaped by soluble rock dissolving, often marked by sinkholes, springs, caves, and streams that go underground." },
  { front: "Cave pearl nucleus", back: "A tiny particle such as sand can be coated by mineral layers in a shallow cave pool." },
  { front: "Coralloid", back: "A broad family of knobby, nodular, or coral-like mineral deposits; cave popcorn is one example." },
  { front: "Cave shield", back: "Two parallel plates of calcite separated by a narrow crack." },
  { front: "Anthodite", back: "A long, quill-like cave crystal composed mainly of aragonite." },
  { front: "Frostwork", back: "Delicate, branching clusters of needle-shaped aragonite crystals." },
  { front: "Moonmilk", back: "A soft-looking, pale deposit made of microscopic mineral crystals; scientists still discuss how it forms." },
  { front: "Gypsum flower", back: "A gypsum crystal formation left as mineral-bearing water evaporates in a dry cave area." },
  { front: "Rimstone", back: "A calcite ridge or dam that can form around the edge of a cave pool." },
  { front: "Travertine", back: "A name for calcite deposited in a cave." },
  { front: "Dormant formation", back: "A cave deposit that is not actively growing under current water conditions; a changed water path may make it wet again." },
  { front: "Uranium-thorium dating", back: "A method used to estimate the age of some cave deposits; size and visible growth rings alone can mislead." },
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
  { prompt: "A cave map shows a stream disappearing underground and reappearing at a spring. What broad process does this illustrate?", options: ["Water moving through a karst system", "A glacier carving a valley", "A volcano building a cone"], answer: 0, explain: "In karst landscapes, water can enter soluble rock through openings and later emerge at springs." },
  { prompt: "Two cave deposits receive similar amounts of calcite. Why might one look like it grew longer?", options: ["A hollow soda straw concentrates visible change along a narrow tube", "Large formations always grow fastest", "Cave water stops affecting mineral deposits"], answer: 0, explain: "A hollow straw can lengthen visibly while the same amount spread across a broad surface changes its size less noticeably." },
  { prompt: "A cave wall has delicate needle-like crystal clusters. Which source topic would help identify them?", options: ["Frostwork and aragonite", "Underground river sediment", "A cave entrance map"], answer: 0, explain: "The Great Basin National Park source describes frostwork as delicate branching clusters of aragonite crystals." },
  { prompt: "A cave contains a white, pasty deposit when wet that becomes powdery when dry. What should a learner consider?", options: ["It may be moonmilk, whose formation is still discussed", "It must be a stalagmite", "It is ordinary surface soil"], answer: 0, explain: "The Jewel Cave source describes moonmilk as tiny mineral crystals and notes that scientists debate how it forms." },
  { prompt: "A researcher sees a large formation and a tiny one. What is the safest conclusion about their relative ages?", options: ["Size alone cannot determine which is older", "The large one is always older", "The tiny one is always older"], answer: 0, explain: "Growth depends on local conditions, so a formation's size is not a reliable age guide." },
];

const lessonTopics = [
  { label: "01 · CAVE LANDSCAPES", title: "A cave is part of a larger water system", body: "Water moves through cracks and pores in soluble rocks such as limestone and dolomite. Over long periods, this can create caves, sinkholes, springs, and streams that disappear underground. A cave passage is connected to the landscape above it.", sources: [5, 6] },
  { label: "02 · ROCK CHANGE", title: "How water opens pathways through rock", body: "Rainwater can pick up carbon dioxide in soil and become weakly acidic. It can dissolve carbonate rock as it travels through openings. Flowing water also moves sediment and can physically wear rock away; cave passages develop over geologic time.", sources: [0, 5] },
  { label: "03 · MINERAL TRANSPORT", title: "Water carries minerals into caves", body: "Groundwater can carry dissolved minerals through rock. When cave water loses carbon dioxide or evaporates, minerals may come out of solution and remain on cave surfaces. The amount of mineral carried and the way water enters a room affect what develops.", sources: [2, 3, 5] },
  { label: "04 · FORMATION FAMILIES", title: "Water movement makes different shapes", body: "Dripping, splashing, seeping, and flowing water can produce different deposits. Beyond familiar dripstone, sources describe flowstone, curtains called draperies, hollow soda straws, cave pearls, and pool-edge rims. The shape reflects local water movement and cave surfaces.", sources: [1, 2, 4] },
  { label: "05 · RARE AND SMALL FORMS", title: "Caves hold many kinds of minerals", body: "The sources also describe shields, frostwork, anthodites, gypsum flowers, moonmilk, boxwork, and coralloids. Some are crystals, some are coatings, and some are built around tiny particles. Moonmilk's exact formation process remains under scientific discussion.", sources: [1, 2, 4] },
  { label: "06 · LOCAL CONDITIONS", title: "Growth is uneven and can pause", body: "Calcite amount, drip rate, evaporation, and the path water follows can vary from place to place. A dry formation may become active again if water changes course. Many Great Basin formations may have grown more during wetter periods than they do today.", sources: [2, 3] },
  { label: "07 · TIME AND EVIDENCE", title: "Appearance is not a reliable clock", body: "A hollow soda straw can lengthen more visibly than a broad deposit receiving a similar amount of calcite. Growth bands do not necessarily represent annual layers. Scientists have used uranium-thorium dating on some stalagmites, and current growth rates may differ from past rates.", sources: [2, 3] },
  { label: "08 · CAVE HISTORY", title: "Cave passages change over time", body: "The Mammoth Cave source describes passages later filled by river sediment. Water routes, cave levels, and mineral deposits all reflect changing geologic conditions. Looking at a cave means studying a long history of water, rock, and minerals together.", sources: [5] },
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
  const header = ["participant_id", "group", "familiarity_1_to_5", "pre_score_out_of_20", "post_score_out_of_20", "gain_percentage_points", "study_started_at", "completed_at"];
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
      preScore, postScore, gainPoints: Math.round((postScore - preScore) * 5),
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
        description="Answer all 20 questions based on what you know now. You’ll study cave formations for 10 minutes, then take a different 20-question quiz on the same source material. This is not graded."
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
          <div><span className={styles.eyebrow}>{session.group === "control" ? "CONTROL GROUP" : "STUDYSPARK GROUP"}</span><h1>{session.group === "control" ? "Study your way" : "Your StudySpark session"}</h1><p className={styles.lede}>{session.group === "control" ? "Use the source articles below and study however you prefer. The same 10-minute timer applies to both groups." : "StudySpark builds a broader topic plan from the shared source articles. The lesson plan is separate from the final-quiz question bank."}</p></div>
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
        description="Answer a different set of 20 questions about the same source material. Do not reopen the study materials."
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
          <Score label="Starting quiz" value={`${preScore}/20`} detail={`${preScore * 5}%`}/>
          <Score label="Final quiz" value={`${postScore}/20`} detail={`${postScore * 5}%`}/>
          <Score label="Change" value={`${postScore - preScore > 0 ? "+" : ""}${(postScore - preScore) * 5} pts`} detail="percentage points"/>
        </div>
        <div className={styles.completionNote}><strong>Group:</strong> {session.group === "studyspark" ? "StudySpark" : "Control"} <span>·</span> <strong>Prior familiarity:</strong> {session.familiarity ?? "Not recorded"}{session.familiarity ? "/5" : ""}</div>
        <div className={styles.actionRow}>
          <button type="button" className={styles.primaryButton} onClick={downloadCsv}><Download size={16}/> Export all saved results</button>
          <button type="button" className={styles.secondaryButton} onClick={restart}><RotateCcw size={15}/> Start a new participant</button>
        </div>
        <p className={styles.privacyNote}>No name or email is collected. Export the CSV before clearing this browser or using another device; this prototype does not sync participants’ results.</p>
      </section>}

      <footer className={styles.footer}>Cave formation study · 10-minute session · 20 questions before and after</footer>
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
        <span className={styles.eyebrow}>SOURCE-BASED TOPIC MAP · 8 TOPICS FROM 7 ARTICLES</span><h2>Explore cave geology beyond the quiz</h2>
        <p className={styles.lessonBoundary}>This lesson map is organized from the shared source articles. It covers more material than the assessment; quiz questions are kept in a separate question bank and do not determine the lesson topics.</p>
        <label className={styles.stylePicker}>Choose how you want it explained<select value={style} onChange={(event)=>setStyle(event.target.value as typeof style)}><option value="visual">Visual steps</option><option value="plain">Plain-language explanation</option><option value="example">Walk-through example</option></select></label>
        {style === "visual" && <div className={styles.flowSequence}><span>Rainwater</span><ArrowRight size={17}/><span>Absorbs soil CO₂</span><ArrowRight size={17}/><span>Weak carbonic acid</span><ArrowRight size={17}/><span>Dissolves rock</span></div>}
        {style === "plain" && <div className={styles.explanation}><strong>In plain language</strong><p>Rainwater picks up carbon dioxide in the soil. That makes it slightly acidic, so it can dissolve some rock as it moves underground. When the water reaches cave air, it can release carbon dioxide and leave calcite behind.</p></div>}
        {style === "example" && <div className={styles.explanation}><strong>Follow one drop</strong><p>Imagine a drop seeping through soil and cracked rock. It carries dissolved minerals into a cave. As it loses carbon dioxide, a little calcite remains on the ceiling, wall, or floor. Repeated drops slowly build a formation.</p></div>}
        <div className={styles.lessonGrid}>{lessonTopics.map((topic) => <article key={topic.title}>
          <span>{topic.label}</span><h3>{topic.title}</h3><p>{topic.body}</p>
          <div className={styles.lessonSources}>Sources: {topic.sources.map((sourceIndex) => <a href={sources[sourceIndex].url} target="_blank" rel="noreferrer" key={sourceIndex}>{sources[sourceIndex].title}</a>)}</div>
        </article>)}</div>
      </section>}
      {activeTab === "cards" && <section className={styles.lessonPanel}><span className={styles.eyebrow}>ACTIVE RECALL · {cardIndex + 1} OF {flashcards.length}</span><h2>Flashcards</h2><button type="button" className={styles.flashcard} onClick={()=>setCardRevealed(!cardRevealed)}><small>{cardRevealed ? "ANSWER" : "TAP TO REVEAL"}</small><strong>{cardRevealed ? flashcards[cardIndex].back : flashcards[cardIndex].front}</strong></button><div className={styles.cardControls}><button className={styles.secondaryButton} disabled={cardIndex===0} onClick={()=>{setCardIndex(cardIndex-1);setCardRevealed(false)}}><ChevronLeft size={15}/> Previous</button><button className={styles.secondaryButton} disabled={cardIndex===flashcards.length-1} onClick={()=>{setCardIndex(cardIndex+1);setCardRevealed(false)}}>Next <ChevronRight size={15}/></button></div></section>}
      {activeTab === "practice" && <section className={styles.lessonPanel}><span className={styles.eyebrow}>CHECK YOUR UNDERSTANDING · {practiceScore}/{practiceQuestions.length}</span><h2>Practice round</h2><div className={styles.practiceList}>{practiceQuestions.map((question,index)=><fieldset className={styles.practiceQuestion} key={question.prompt}><legend>{index+1}. {question.prompt}</legend><div>{question.options.map((option,optionIndex)=><label key={option} className={practiceAnswers[index]===optionIndex?styles.optionSelected:""}><input type="radio" name={`practice-${index}`} checked={practiceAnswers[index]===optionIndex} onChange={()=>{const next=[...practiceAnswers];next[index]=optionIndex;setPracticeAnswers(next)}}/><span>{option}</span></label>)}</div>{practiceAnswers[index]!==null&&<p className={styles.feedback}>{practiceAnswers[index]===question.answer?"Correct. ":"Review this: "}{question.explain}</p>}</fieldset>)}</div></section>}
    </div>
    <aside className={styles.sparkAside}><div className={styles.progressCard}><span className={styles.eyebrow}>SUGGESTED 10-MINUTE PLAN</span><strong><Sparkles size={17}/> Study the source topics</strong><div className={styles.studyPlan}><span><b>4 min</b> Explore the 8-topic lesson map</span><span><b>3 min</b> Review the source-based flashcards</span><span><b>3 min</b> Apply ideas to fresh examples</span></div><p>The lesson map and practice set are built from the shared sources and cover more than the final quiz. Switch tools or revisit any topic until time is up.</p></div><SourceList/></aside>
  </div>;
}

function Score({ label, value, detail }: { label:string;value:string;detail:string }) {
  return <div className={styles.scoreCard}><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>;
}
