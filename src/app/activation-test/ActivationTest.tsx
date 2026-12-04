"use client";

import { useEffect, useMemo, useState } from "react";
import type { KeyboardEvent } from "react";
import { ArrowRight, BookOpen, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Download, ExternalLink, Lightbulb, RotateCcw, Sparkles, Target } from "lucide-react";
import styles from "./activation-test.module.css";

type Group = "control" | "studyspark";
type Stage = "pretest" | "choose-group" | "study" | "posttest" | "complete";
type Answer = number | null;
type Question = { prompt: string; options: string[]; answer: number; explain?: string };
type Session = {
  id: string; createdAt: number; stage: Stage; familiarity: number | null; group: Group | null;
  preAnswers: Answer[]; postAnswers: Answer[]; studyStartedAt: number | null; studyEndsAt: number | null; completedAt: number | null;
};
type SavedResult = {
  participantId: string; group: Group; familiarity: number | null; preScore: number; postScore: number;
  gainPoints: number; studyStartedAt: number; completedAt: number;
};
type PracticePrompt = { prompt: string; options: string[]; answer: number; explanation: string };

const SESSION_KEY = "studyspark-bayes-activation-session-v1";
const RESULTS_KEY = "studyspark-bayes-activation-results-v1";
const SESSION_LENGTH_MINUTES = 10;
const SESSION_LENGTH_MS = SESSION_LENGTH_MINUTES * 60 * 1000;
const letters = ["A", "B", "C", "D", "E"];

const sources = [
  { title: "Bayesian Statistics: A Diagnostic Test", publisher: "University of York · Bayesian lecture notes", url: "https://www-users.york.ac.uk/~bp787/Bayes_notes.html" },
  { title: "Binary Diagnostic Tests", publisher: "University of Zurich · Clinical Biostatistics", url: "https://biostat.pages.uzh.ch/sta404/clin-biostats/01-binDiag.html" },
  { title: "Understanding Medical Tests and Test Results", publisher: "Merck Manual Professional Edition", url: "https://www.merckmanuals.com/professional/special-subjects/clinical-decision-making/understanding-medical-tests-and-test-results" },
  { title: "Bayes’ Rule for Clinicians: An Introduction", publisher: "Journal of General Internal Medicine · Open access", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3153801/" },
  { title: "An Interactive Workshop on Diagnostic Testing and Bayes’ Theorem", publisher: "MedEdPORTAL · Open access clinical education", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6346275/" },
  { title: "The Diagnostic Process", publisher: "National Academies Press · NCBI Bookshelf", url: "https://www.ncbi.nlm.nih.gov/books/NBK338593/" },
  { title: "All Tests Are Imperfect: Bayesian Statistics", publisher: "Frontiers in Psychology · Open access", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7082531/" },
];

// These balanced forms assess the same source-based skills with different cases and values.
const preQuestions: Question[] = balanceChoices([
  { prompt: "A condition affects 2% of a population. A test is 90% sensitive and 95% specific. About what share of positive results are true positives?", options: ["26.9%", "27.0%", "64.7%", "90.0%", "95.0%"], answer: 0 },
  { prompt: "A test has 84% sensitivity. Which statement does that support?", options: ["84% of people who test positive have the condition", "84% of people without the condition test negative", "84% of people with the condition test positive", "16% of all positive results are false", "The test is correct for 84% of everyone tested"], answer: 2 },
  { prompt: "A test's specificity is 92%. What is its false-positive rate among people without the condition?", options: ["8%", "92%", "12%", "88%", "20%"], answer: 0 },
  { prompt: "A positive result has LR+ = 4. Pretest odds are 1:9. What are the post-test odds?", options: ["4:9", "1:36", "4:5", "1:5", "5:4"], answer: 0 },
  { prompt: "Prior probability is 20%. Convert it to prior odds (condition : no condition).", options: ["1:4", "1:5", "4:1", "1:2", "20:1"], answer: 0 },
  { prompt: "Post-test odds are 3:7. What is the corresponding probability?", options: ["30%", "42.9%", "3%", "70%", "75%"], answer: 0 },
  { prompt: "A rare condition has a positive test with 95% sensitivity and 95% specificity. Why can most positive results still be false positives?", options: ["Sensitivity is calculated only among people with the condition", "The low prevalence means many more unaffected people can generate false positives", "Specificity is the share of positive results that are true", "A high sensitivity guarantees a high probability after a positive", "The test result alone determines the posterior"], answer: 1 },
  { prompt: "A test has sensitivity 80% and specificity 90%. What is LR+?", options: ["8", "0.22", "0.89", "2", "10"], answer: 0 },
  { prompt: "A test has sensitivity 80% and specificity 90%. What is LR−?", options: ["0.20", "0.80", "2", "8", "0.22"], answer: 4 },
  { prompt: "A test has 70% sensitivity and 90% specificity. In 1,000 people with a 10% prevalence, how many true positives are expected?", options: ["70", "90", "100", "630", "700"], answer: 0 },
  { prompt: "Using the same cohort (1,000 people, 10% prevalence, 70% sensitivity, 90% specificity), how many false positives are expected?", options: ["10", "30", "70", "90", "100"], answer: 3 },
  { prompt: "With 70 true positives and 90 false positives, what is the positive predictive value?", options: ["43.8%", "70%", "77.8%", "90%", "22.2%"], answer: 0 },
  { prompt: "A negative result has LR− = 0.25. What does this mean?", options: ["Multiply prior odds by 0.25", "Divide prior odds by 0.25", "Subtract 0.25 from prior probability", "Set posterior probability to 25%", "One quarter of negative results are false"], answer: 0 },
  { prompt: "A 10% prior probability is updated by a positive likelihood ratio of 9. About what is the new probability?", options: ["50.0%", "47.4%", "90.0%", "9.0%", "81.8%"], answer: 0 },
  { prompt: "Two positive tests are applied in sequence. Multiplying both likelihood ratios is justified most directly when:", options: ["the tests have identical sensitivity", "both tests are positive", "the second test is more specific", "the results are conditionally independent given disease status", "the prevalence is above 50%"], answer: 3 },
  { prompt: "A test's PPV rises when prevalence rises, assuming sensitivity and specificity stay fixed. Why?", options: ["More tested people are true cases, increasing true positives relative to false positives", "Specificity automatically rises in high-prevalence groups", "The number of negative results decreases, which directly sets PPV", "The prior odds no longer matter after a positive", "The false-positive rate is divided by prevalence"], answer: 0 },
  { prompt: "Which quantity answers: 'Among everyone with a negative result, what proportion truly do not have the condition?'", options: ["Sensitivity", "Specificity", "Negative predictive value", "False-negative rate", "Negative likelihood ratio"], answer: 2 },
  { prompt: "A test has LR+ = 1. What does a positive result do to prior odds?", options: ["Doubles them", "Leaves them unchanged", "Sets them to 1:1", "Halves them", "Reverses them"], answer: 1 },
  { prompt: "A 2% prior probability corresponds to which prior odds?", options: ["1:49", "1:50", "2:49", "49:1", "1:2"], answer: 0 },
  { prompt: "A positive result moves a probability from 10% to 30%. Which statement is correct?", options: ["Risk increased by 20 percentage points and the posterior odds are about 3:7", "Risk increased by 20% and posterior odds are 30:10", "LR+ equals 3 because 30 divided by 10", "The test has 30% sensitivity", "The result proves the condition is present"], answer: 0 },
], [2, 4, 0, 3, 1, 1, 3, 4, 2, 0, 4, 0, 3, 1, 2, 0, 2, 4, 1, 3]);

const postQuestions: Question[] = balanceChoices([
  { prompt: "A condition affects 5% of a population. A test is 80% sensitive and 90% specific. About what share of positive results are true positives?", options: ["29.6%", "32.0%", "42.1%", "80.0%", "90.0%"], answer: 0 },
  { prompt: "A test is positive in 91% of people who have the condition. Which property is 91%?", options: ["Positive predictive value", "Specificity", "Sensitivity", "False-positive rate", "Positive likelihood ratio"], answer: 2 },
  { prompt: "A test's specificity is 88%. What is the false-positive rate among people without the condition?", options: ["12%", "88%", "12% of all positive results", "8%", "1.14%"], answer: 0 },
  { prompt: "A positive test has LR+ = 6. Prior odds are 1:4. What are the posterior odds?", options: ["6:4", "1:24", "6:1", "2:3", "1:2"], answer: 0 },
  { prompt: "Prior probability is 35%. What are the prior odds (condition : no condition), approximately?", options: ["7:13", "13:7", "35:65", "1:2", "7:20"], answer: 0 },
  { prompt: "Post-test odds are 2:3. What is the corresponding probability?", options: ["40%", "60%", "66.7%", "2%", "33.3%"], answer: 0 },
  { prompt: "A rare event is screened with a test that is fairly accurate. Why can a positive still be more likely false than true?", options: ["False positives among the much larger unaffected group can outnumber true positives", "Specificity tells the share of positives that are true", "A high sensitivity guarantees a high PPV", "The positive result erases the prior rate", "High specificity ensures most positive results are true"], answer: 0 },
  { prompt: "A test has sensitivity 90% and specificity 80%. What is LR+?", options: ["4.5", "0.125", "1.125", "2", "5"], answer: 0 },
  { prompt: "A test has sensitivity 90% and specificity 80%. What is LR−?", options: ["0.125", "0.20", "0.50", "4.5", "0.80"], answer: 0 },
  { prompt: "A test has 85% sensitivity and is used in 2,000 people, 5% of whom have the condition. How many true positives are expected?", options: ["85", "100", "170", "1,615", "1,900"], answer: 0 },
  { prompt: "In that same group, specificity is 95%. How many false positives are expected?", options: ["5", "50", "95", "100", "1,805"], answer: 2 },
  { prompt: "If there are 85 true positives and 95 false positives, what is PPV?", options: ["47.2%", "52.9%", "85%", "95%", "10%"], answer: 0 },
  { prompt: "A negative test has LR− = 0.4. How should prior odds be updated?", options: ["Multiply prior odds by 0.4", "Subtract 40 percentage points from prior probability", "Set posterior probability to 40%", "Multiply prior probability by 0.4 in every case", "Divide specificity by sensitivity"], answer: 0 },
  { prompt: "A 25% prior probability is followed by a positive result with LR+ = 4. About what is the posterior probability?", options: ["57.1%", "50.0%", "80.0%", "75.0%", "25.0%"], answer: 0 },
  { prompt: "When can you multiply likelihood ratios from multiple test results to update odds?", options: ["When results are conditionally independent given the condition status", "Whenever the tests use different equipment", "Only if the prior probability is 50%", "Only when both tests are negative", "When each test has the same PPV"], answer: 0 },
  { prompt: "If prevalence falls while sensitivity and specificity remain constant, what generally happens to PPV?", options: ["It falls because true positives become less common", "It rises because fewer people have the condition", "It stays constant because sensitivity and specificity are fixed", "It becomes equal to the false-positive rate", "It changes only if sensitivity also changes"], answer: 0 },
  { prompt: "Which measure answers: 'Among those who test positive, what proportion actually have the condition?'", options: ["Sensitivity", "Specificity", "Positive predictive value", "Negative predictive value", "False-negative rate"], answer: 2 },
  { prompt: "A result has LR− = 1. What does that negative result do to prior odds?", options: ["Leaves them unchanged", "Cuts them in half", "Raises them by one", "Changes them to 1:1", "Sets probability to 50%"], answer: 0 },
  { prompt: "A 4% prior probability corresponds to which prior odds?", options: ["1:24", "1:25", "4:96", "1:4", "24:1"], answer: 0 },
  { prompt: "After new evidence, probability changes from 40% to 60%. Which is the best interpretation?", options: ["It rose by 20 percentage points; posterior odds are 3:2", "It rose by 20%; posterior odds are 60:40", "The likelihood ratio is 1.5 because 60 divided by 40", "Sensitivity rose by 20 points", "The condition is now certain"], answer: 0 },
], [4, 0, 3, 1, 2, 3, 1, 0, 4, 2, 1, 4, 0, 2, 3, 4, 2, 1, 3, 0]);

function balanceChoices(questions: Question[], answerSlots: number[]): Question[] {
  return questions.map((question, index) => {
    const options = question.options.filter((_, optionIndex) => optionIndex !== question.answer);
    options.splice(answerSlots[index], 0, question.options[question.answer]);
    return { ...question, options, answer: answerSlots[index] };
  });
}

const flashcards = [
  { front: "Prior probability (pretest probability)", back: "The probability assigned before considering a new test result. It can reflect prevalence or case-specific evidence." },
  { front: "Prior odds", back: "Probability converted to odds: p ÷ (1 − p). A 20% probability is 0.20 ÷ 0.80 = 1:4." },
  { front: "Posterior probability", back: "The updated probability after new evidence has been taken into account." },
  { front: "Bayes’ rule in words", back: "Update an earlier probability by combining it with how likely the observed evidence is under competing explanations." },
  { front: "Sensitivity", back: "Among people who have the condition, the proportion who test positive: TP ÷ (TP + FN)." },
  { front: "Specificity", back: "Among people who do not have the condition, the proportion who test negative: TN ÷ (TN + FP)." },
  { front: "False-positive rate", back: "The proportion of people without the condition who test positive: 1 − specificity." },
  { front: "False-negative rate", back: "The proportion of people with the condition who test negative: 1 − sensitivity." },
  { front: "Positive predictive value (PPV)", back: "Among positive results, the proportion that are true positives: TP ÷ (TP + FP). It depends on prevalence." },
  { front: "Negative predictive value (NPV)", back: "Among negative results, the proportion that are true negatives: TN ÷ (TN + FN). It depends on prevalence." },
  { front: "LR+", back: "Sensitivity ÷ (1 − specificity). It tells how much a positive result multiplies the prior odds." },
  { front: "LR−", back: "(1 − sensitivity) ÷ specificity. It tells how much a negative result multiplies the prior odds." },
  { front: "Odds to probability", back: "Probability = odds ÷ (1 + odds). Posterior odds of 3:7 correspond to 3 ÷ 10 = 30%." },
  { front: "Base-rate neglect", back: "Ignoring how common an outcome was before the test. A strong-looking result may still leave a low probability if the event is rare." },
  { front: "Natural frequencies", back: "Translate percentages into counts (for example, per 1,000 people) to compare true positives and false positives directly." },
  { front: "Conditional independence", back: "Two results are conditionally independent if knowing one result does not change the probability of the other after the condition status is fixed." },
  { front: "Sequential evidence", back: "When evidence is conditionally independent, update odds by multiplying by each likelihood ratio in turn." },
  { front: "Likelihood ratio of 1", back: "The observed result is equally likely with or without the condition; it does not change the odds." },
  { front: "Prevalence and PPV", back: "With test sensitivity and specificity fixed, higher prevalence generally raises PPV; lower prevalence generally lowers it." },
  { front: "Accuracy is not predictive value", back: "Sensitivity and specificity condition on the true status; PPV and NPV condition on the observed test result." },
  { front: "Test thresholds", back: "A test is useful when its result could change a decision. A probability can remain uncertain even when testing is not useful for a particular decision." },
  { front: "Multiple tests", back: "Testing more conditions can create more false alarms. With independent tests, the chance of at least one false positive can accumulate." },
];

const lessonTopics = [
  { label: "01 · THE QUESTION", title: "What are you trying to estimate?", body: "A test result and a diagnosis are different events. Sensitivity asks how a test behaves among people with a condition. PPV asks how often a positive result means the condition is present. Bayes’ rule connects these directions by including the prior probability.", sources: [0, 3, 4] },
  { label: "02 · THE 2 × 2 TABLE", title: "Count outcomes before using formulas", body: "Sort people by actual status and test result: true positive (TP), false positive (FP), false negative (FN), and true negative (TN). Sensitivity is TP/(TP+FN); specificity is TN/(TN+FP). PPV is TP/(TP+FP); NPV is TN/(TN+FN). Notice which denominator answers each question.", sources: [2, 4] },
  { label: "03 · BASE RATES", title: "Why prevalence changes the meaning of a positive", body: "Imagine 10,000 people. If an event is rare, the unaffected group can be much larger than the affected group. Even a modest false-positive rate across that large group may outnumber true positives. Convert the rates into expected counts instead of treating a test’s headline accuracy as the chance a positive is true.", sources: [0, 3, 5, 6] },
  { label: "04 · ODDS AND LIKELIHOODS", title: "Update odds, then convert back", body: "Convert probability p to odds p/(1−p). For a positive result, multiply prior odds by LR+ = sensitivity/(1−specificity). For a negative result, multiply by LR− = (1−sensitivity)/specificity. Convert posterior odds o back to probability with o/(1+o). A likelihood ratio of 1 leaves odds unchanged.", sources: [1, 2] },
  { label: "05 · A WORKED EXAMPLE", title: "Follow the same case two ways", body: "Suppose prevalence is 1%, sensitivity is 95%, and specificity is 98%. Per 10,000 people: about 95 true positives and 198 false positives, so PPV is 95/(95+198) ≈ 32%. In odds form: prior odds are 1:99; LR+ is 0.95/0.02 = 47.5; posterior odds are 47.5:99, or about 32%. The two methods agree.", sources: [0, 2, 3] },
  { label: "06 · EVIDENCE IN SERIES", title: "When can evidence be multiplied?", body: "Sequential likelihood ratios can be multiplied only when the relevant results are conditionally independent given the true status. Repeating the same test may violate this assumption because the errors can be related. Always ask what makes the observations independent before multiplying.", sources: [2, 3] },
  { label: "07 · DECISIONS", title: "Probability is not the same as a decision", body: "A probability estimate does not by itself say whether to test or act. Decisions also depend on consequences, benefits, harms, and thresholds. A test is useful when its possible results could move the estimate across a decision threshold. This is a reasoning lesson, not personal medical guidance.", sources: [2, 4] },
  { label: "08 · MANY TESTS", title: "A panel creates more chances for a false alarm", body: "If each of several independent tests has a 5% false-positive rate for an unaffected person, the chance of at least one false positive across 12 tests is 1−0.95¹², about 46%. A surprising positive in a large panel needs context and follow-up rather than automatic certainty.", sources: [2] },
];

function makeSession(): Session {
  return {
    id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `pilot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(), stage: "pretest", familiarity: null, group: null,
    preAnswers: Array(preQuestions.length).fill(null), postAnswers: Array(postQuestions.length).fill(null),
    studyStartedAt: null, studyEndsAt: null, completedAt: null,
  };
}

function score(questions: Question[], answers: Answer[]) {
  return questions.reduce((total, question, index) => total + (answers[index] === question.answer ? 1 : 0), 0);
}

function readResults(): SavedResult[] {
  try { const saved: unknown = JSON.parse(window.localStorage.getItem(RESULTS_KEY) || "[]"); return Array.isArray(saved) ? saved as SavedResult[] : []; }
  catch { return []; }
}

function downloadCsv() {
  const results = readResults();
  const header = ["participant_id", "group", "familiarity_1_to_5", "pre_score_out_of_20", "post_score_out_of_20", "gain_percentage_points", "study_started_at", "completed_at"];
  const rows = results.map((result) => [result.participantId, result.group, result.familiarity ?? "", result.preScore, result.postScore, result.gainPoints, new Date(result.studyStartedAt).toISOString(), new Date(result.completedAt).toISOString()]);
  const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = "studyspark-bayesian-activation-results.csv"; anchor.click(); URL.revokeObjectURL(url);
}

function shuffle<T>(items: T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [next[i], next[j]] = [next[j], next[i]]; }
  return next;
}

function formatPercent(value: number) { return `${value.toFixed(1)}%`; }
function makePracticeQuestion(): PracticePrompt {
  const mode = Math.floor(Math.random() * 5);
  let prompt = ""; let explanation = ""; let correct = 0; let alternatives: number[] = [];
  if (mode === 0) {
    const prevalence = [0.02, 0.03, 0.04, 0.05, 0.08, 0.1, 0.12, 0.15, 0.2][Math.floor(Math.random() * 9)];
    const sensitivity = [0.78, 0.82, 0.86, 0.9, 0.92, 0.95][Math.floor(Math.random() * 6)];
    const specificity = [0.88, 0.9, 0.92, 0.94, 0.96, 0.98][Math.floor(Math.random() * 6)];
    const tp = prevalence * sensitivity; const fp = (1 - prevalence) * (1 - specificity); const fn = prevalence * (1 - sensitivity); const tn = (1 - prevalence) * specificity;
    correct = 100 * tp / (tp + fp);
    alternatives = [100 * sensitivity, 100 * tp, 100 * fp / (tp + fp), 100 * tp / (tp + (1 - prevalence) * specificity)];
    prompt = `A screening program tests 10,000 people. Prevalence is ${(prevalence * 100).toFixed(0)}%, sensitivity is ${(sensitivity * 100).toFixed(0)}%, and specificity is ${(specificity * 100).toFixed(0)}%. Given a positive result, what is the approximate probability the person has the condition?`;
    explanation = `Expected true positives: 10,000 × ${(prevalence * 100).toFixed(0)}% × ${(sensitivity * 100).toFixed(0)}% = ${Math.round(10000 * tp)}. Expected false positives: 10,000 × ${(100 - prevalence * 100).toFixed(0)}% × ${(100 - specificity * 100).toFixed(0)}% = ${Math.round(10000 * fp)}. PPV = TP/(TP+FP) ≈ ${formatPercent(correct)}.`;
  } else if (mode === 1) {
    const prevalence = [0.05, 0.08, 0.1, 0.15, 0.2, 0.25][Math.floor(Math.random() * 6)];
    const sensitivity = [0.75, 0.8, 0.85, 0.9, 0.95][Math.floor(Math.random() * 5)];
    const specificity = [0.82, 0.86, 0.9, 0.94, 0.96][Math.floor(Math.random() * 5)];
    const fn = prevalence * (1 - sensitivity); const tn = (1 - prevalence) * specificity; const fp = (1 - prevalence) * (1 - specificity);
    correct = 100 * tn / (tn + fn);
    alternatives = [100 * specificity, 100 * tn, 100 * fn / (tn + fn), 100 * tn / (tn + prevalence * sensitivity)];
    prompt = `In a population where prevalence is ${(prevalence * 100).toFixed(0)}%, a test has ${(sensitivity * 100).toFixed(0)}% sensitivity and ${(specificity * 100).toFixed(0)}% specificity. If someone tests negative, approximately what is the probability they do not have the condition?`;
    explanation = `Among the population, true negatives are ${(100 * tn).toFixed(1)} per 100 people and false negatives are ${(100 * fn).toFixed(1)} per 100. NPV = TN/(TN+FN) ≈ ${formatPercent(correct)}.`;
  } else if (mode === 2) {
    const sensitivity = [0.72, 0.78, 0.8, 0.84, 0.9, 0.92][Math.floor(Math.random() * 6)];
    const specificity = [0.82, 0.86, 0.9, 0.92, 0.94, 0.96][Math.floor(Math.random() * 6)];
    const positive = Math.random() > 0.5;
    correct = positive ? sensitivity / (1 - specificity) : (1 - sensitivity) / specificity;
    alternatives = positive ? [(1 - sensitivity) / specificity, sensitivity / specificity, (1 - specificity) / sensitivity, sensitivity * specificity] : [sensitivity / (1 - specificity), (1 - sensitivity) / (1 - specificity), specificity / (1 - sensitivity), sensitivity * specificity];
    prompt = `A test has ${(sensitivity * 100).toFixed(0)}% sensitivity and ${(specificity * 100).toFixed(0)}% specificity. What is the ${positive ? "positive" : "negative"} likelihood ratio, rounded to two decimals?`;
    explanation = positive ? `LR+ = sensitivity ÷ false-positive rate = ${sensitivity.toFixed(2)} ÷ ${(1 - specificity).toFixed(2)} = ${correct.toFixed(2)}.` : `LR− = false-negative rate ÷ specificity = ${(1 - sensitivity).toFixed(2)} ÷ ${specificity.toFixed(2)} = ${correct.toFixed(2)}.`;
  } else if (mode === 3) {
    const prior = [0.08, 0.12, 0.16, 0.2, 0.25, 0.3, 0.4][Math.floor(Math.random() * 7)];
    const lr = [2.5, 3, 4, 5, 6, 8][Math.floor(Math.random() * 6)];
    const priorOdds = prior / (1 - prior); const posteriorOdds = priorOdds * lr; correct = 100 * posteriorOdds / (1 + posteriorOdds);
    alternatives = [100 * prior * lr, 100 * (prior * lr) / (1 + prior), 100 * (prior / (1 - prior + lr)), 100 * (prior * lr) / (1 - prior + prior * lr)];
    prompt = `A case has a ${Math.round(prior * 100)}% prior probability. A new positive finding has LR+ = ${lr}. Using odds form, what is the posterior probability, approximately?`;
    explanation = `Prior odds = ${prior.toFixed(2)} ÷ ${(1 - prior).toFixed(2)} = ${priorOdds.toFixed(3)}. Posterior odds = ${priorOdds.toFixed(3)} × ${lr} = ${posteriorOdds.toFixed(3)}. Convert back: odds/(1+odds) ≈ ${formatPercent(correct)}.`;
  } else {
    const prior = [0.05, 0.08, 0.1, 0.15, 0.2, 0.25][Math.floor(Math.random() * 6)];
    const lr1 = [2.5, 3, 4, 5][Math.floor(Math.random() * 4)]; const lr2 = [1.5, 2, 2.5, 3][Math.floor(Math.random() * 4)];
    const priorOdds = prior / (1 - prior); const combinedOdds = priorOdds * lr1 * lr2; correct = 100 * combinedOdds / (1 + combinedOdds);
    alternatives = [100 * (prior * lr1 * lr2), 100 * ((prior * lr1) / (1 + prior * lr1)), 100 * ((priorOdds * lr1) / (1 + priorOdds * lr1)), 100 * (priorOdds * (lr1 + lr2) / (1 + priorOdds * (lr1 + lr2)))];
    prompt = `A prior probability is ${Math.round(prior * 100)}%. Two positive findings have likelihood ratios ${lr1} and ${lr2}. Assume conditional independence. What is the posterior probability, approximately?`;
    explanation = `Prior odds = ${priorOdds.toFixed(3)}. Multiply by both LRs: ${priorOdds.toFixed(3)} × ${lr1} × ${lr2} = ${combinedOdds.toFixed(3)} posterior odds. Convert to probability: ${combinedOdds.toFixed(3)} ÷ (1 + ${combinedOdds.toFixed(3)}) ≈ ${formatPercent(correct)}.`;
  }

  // Keep five numerically distinct, near-miss choices; regenerate only if rounding collides.
  const digits = mode === 2 ? 2 : 1;
  const candidates = [correct, ...alternatives]
    .filter((value) => Number.isFinite(value) && value > 0 && (mode === 2 || value < 100))
    .map((value) => Number(value.toFixed(digits)));
  const unique = [...new Set(candidates)];
  for (let bump = 1; unique.length < 5 && bump < 100; bump += 1) {
    const delta = mode === 2 ? bump * 0.17 : bump * 1.7;
    const candidate = Number((correct + (bump % 2 === 0 ? delta : -delta)).toFixed(digits));
    if (candidate > 0 && (mode === 2 || candidate < 100) && !unique.includes(candidate)) unique.push(candidate);
  }
  const chosen = unique.slice(0, 5);
  const ordered = shuffle(chosen);
  const answer = ordered.findIndex((value) => value === candidates[0]);
  const format = (value: number) => mode === 2 ? value.toFixed(2) : formatPercent(value);
  return { prompt, options: ordered.map(format), answer, explanation };
}

export default function ActivationTest() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [sparkTab, setSparkTab] = useState<"learn" | "cards" | "practice">("learn");
  const [cardIndex, setCardIndex] = useState(0);
  const [cardRevealed, setCardRevealed] = useState(false);
  const [practiceQuestion, setPracticeQuestion] = useState<PracticePrompt | null>(null);
  const [practiceAnswer, setPracticeAnswer] = useState<Answer>(null);
  const [practiceCount, setPracticeCount] = useState(0);
  const [practiceCorrect, setPracticeCorrect] = useState(0);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SESSION_KEY);
      if (raw) { const parsed = JSON.parse(raw) as Session; if (parsed && ["pretest", "choose-group", "study", "posttest", "complete"].includes(parsed.stage)) { setSession(parsed); setReady(true); return; } }
    } catch { /* Start fresh if browser data is invalid. */ }
    setSession(makeSession()); setReady(true);
  }, []);
  useEffect(() => { if (ready && session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session)); }, [ready, session]);
  useEffect(() => {
    if (!session || session.stage !== "study" || !session.studyEndsAt) return;
    const tick = () => { const current = Date.now(); setNow(current); if (current >= session.studyEndsAt!) setSession((previous) => previous && previous.stage === "study" ? { ...previous, stage: "posttest" } : previous); };
    tick(); const interval = window.setInterval(tick, 1000); return () => window.clearInterval(interval);
  }, [session?.stage, session?.studyEndsAt]);
  useEffect(() => {
    if (!session || session.stage !== "complete" || !session.group || !session.studyStartedAt || !session.completedAt) return;
    const results = readResults(); if (results.some((result) => result.participantId === session.id)) return;
    const preScore = score(preQuestions, session.preAnswers); const postScore = score(postQuestions, session.postAnswers);
    window.localStorage.setItem(RESULTS_KEY, JSON.stringify([...results, { participantId: session.id, group: session.group, familiarity: session.familiarity, preScore, postScore, gainPoints: Math.round((postScore - preScore) * 5), studyStartedAt: session.studyStartedAt, completedAt: session.completedAt }]));
  }, [session]);
  useEffect(() => { if (sparkTab === "practice" && !practiceQuestion) setPracticeQuestion(makePracticeQuestion()); }, [sparkTab, practiceQuestion]);

  const remainingSeconds = useMemo(() => session?.studyEndsAt ? Math.max(0, Math.ceil((session.studyEndsAt - now) / 1000)) : 0, [now, session?.studyEndsAt]);
  const preScore = session ? score(preQuestions, session.preAnswers) : 0; const postScore = session ? score(postQuestions, session.postAnswers) : 0;
  function updateAnswer(index: number, answer: number) {
    setSession((previous) => { if (!previous) return previous; const key = previous.stage === "pretest" ? "preAnswers" : "postAnswers"; const answers = [...previous[key]]; answers[index] = answer; return { ...previous, [key]: answers }; });
  }
  function submitQuiz() {
    setSession((previous) => { if (!previous) return previous; if (previous.stage === "pretest") return { ...previous, stage: "choose-group" }; if (previous.stage === "posttest") return { ...previous, stage: "complete", completedAt: Date.now() }; return previous; });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function startStudy() {
    const startedAt = Date.now(); setSession((previous) => previous && previous.group ? { ...previous, stage: "study", studyStartedAt: startedAt, studyEndsAt: startedAt + SESSION_LENGTH_MS } : previous);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function nextPractice() { setPracticeQuestion(makePracticeQuestion()); setPracticeAnswer(null); setPracticeCount((count) => count + 1); }
  function choosePracticeAnswer(index: number) {
    if (practiceAnswer !== null) return; setPracticeAnswer(index);
    if (practiceQuestion && index === practiceQuestion.answer) setPracticeCorrect((count) => count + 1);
  }
  function restart() {
    setSession(makeSession()); setSparkTab("learn"); setCardIndex(0); setCardRevealed(false); setPracticeQuestion(null); setPracticeAnswer(null); setPracticeCount(0); setPracticeCorrect(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (!ready || !session) return <main className={styles.page}><div className={styles.loading}>Preparing your study test…</div></main>;
  return <main className={styles.page}><div className={styles.shell}>
    <header className={styles.header}><a className={styles.brand} href="/" aria-label="StudySpark home"><span className={styles.brandMark}><Sparkles size={19}/></span>StudySpark<span className={styles.brandDot}>.</span></a><span className={styles.pilotBadge}><span/> PILOT STUDY</span></header>
    <div className={styles.topline}><span>LEARNING EXPERIMENT</span><span>Anonymous participant · {session.id.slice(0, 8)}</span></div>
    <div className={styles.progressTrack} aria-label={`Step ${stageNumber(session.stage)} of 4`}><span style={{ width: `${stageNumber(session.stage) * 25}%` }}/></div>

    {session.stage === "pretest" && <QuizScreen title="Starting quiz" description="Bayesian reasoning with diagnostic tests. Answer all 20 challenging questions based on what you know now. You’ll have 10 minutes to study, then take a different 20-question quiz on the same source material. This is not graded. Each question has five plausible answer choices." questions={preQuestions} answers={session.preAnswers} familiarity={session.familiarity} onFamiliarity={(value) => setSession((previous) => previous ? { ...previous, familiarity: value } : previous)} onAnswer={updateAnswer} onSubmit={submitQuiz} submitLabel="Submit starting quiz"/ >}

    {session.stage === "choose-group" && <section className={styles.card}>
      <span className={styles.eyebrow}><CheckCircle2 size={15}/> STARTING QUIZ SAVED</span><h1>Choose your study group</h1><p className={styles.lede}>Your answers are saved. Select the group you’re participating in, then start the 10-minute study period.</p>
      <div className={styles.groupGrid}>
        <button type="button" className={`${styles.groupCard} ${session.group === "control" ? styles.selected : ""}`} onClick={() => setSession((previous) => previous ? { ...previous, group: "control" } : previous)}><span className={styles.groupIcon}><BookOpen size={20}/></span><strong>Control group</strong><span>Study on your own using the university, clinical education, and medical reference sources.</span></button>
        <button type="button" className={`${styles.groupCard} ${session.group === "studyspark" ? styles.selected : ""}`} onClick={() => setSession((previous) => previous ? { ...previous, group: "studyspark" } : previous)}><span className={styles.groupIcon}><Sparkles size={20}/></span><strong>StudySpark group</strong><span>Study using StudySpark’s source-based lesson, active-recall cards, and unlimited adaptive practice.</span></button>
      </div>
      <div className={styles.methodNote}><Lightbulb size={16}/><span>For a fair comparison, the facilitator should randomly assign groups before students select their assigned option. Self-selection can affect the results.</span></div>
      <button type="button" className={styles.primaryButton} disabled={!session.group} onClick={startStudy}>Start 10-minute study session <ArrowRight size={16}/></button>
    </section>}

    {session.stage === "study" && <section className={styles.card}>
      <div className={styles.studyHeader}><div><span className={styles.eyebrow}>{session.group === "control" ? "CONTROL GROUP" : "STUDYSPARK GROUP"}</span><h1>{session.group === "control" ? "Study your way" : "Your StudySpark session"}</h1><p className={styles.lede}>{session.group === "control" ? "Use the source articles below and study however you prefer. The same 10-minute timer applies to both groups." : "StudySpark organizes the shared sources into a broad lesson path. Its learning plan is built from the source material and is separate from the final-quiz question bank."}</p></div><Timer seconds={remainingSeconds}/></div>
      {session.group === "control" ? <ControlStudy/> : <StudySparkStudy activeTab={sparkTab} setActiveTab={setSparkTab} cardIndex={cardIndex} setCardIndex={setCardIndex} cardRevealed={cardRevealed} setCardRevealed={setCardRevealed} practiceQuestion={practiceQuestion} practiceAnswer={practiceAnswer} practiceCount={practiceCount} practiceCorrect={practiceCorrect} onPracticeAnswer={choosePracticeAnswer} onNextPractice={nextPractice}/>}
    </section>}

    {session.stage === "posttest" && <QuizScreen title="Final quiz" description="Answer a different set of 20 challenging questions about the same source material. Do not reopen the study materials." questions={postQuestions} answers={session.postAnswers} familiarity={session.familiarity} onAnswer={updateAnswer} onSubmit={submitQuiz} submitLabel="Finish final quiz"/>}

    {session.stage === "complete" && <section className={styles.card}><span className={styles.eyebrow}><CheckCircle2 size={15}/> SESSION COMPLETE</span><h1>Thanks for taking part</h1><p className={styles.lede}>Your scores are saved anonymously in this browser. They are not uploaded to a shared database.</p>
      <div className={styles.scoreGrid}><Score label="Starting quiz" value={`${preScore}/20`} detail={`${preScore * 5}%`}/><Score label="Final quiz" value={`${postScore}/20`} detail={`${postScore * 5}%`}/><Score label="Change" value={`${postScore - preScore > 0 ? "+" : ""}${(postScore - preScore) * 5} pts`} detail="percentage points"/></div>
      <div className={styles.completionNote}><strong>Group:</strong> {session.group === "studyspark" ? "StudySpark" : "Control"} <span>·</span> <strong>Prior familiarity:</strong> {session.familiarity ?? "Not recorded"}{session.familiarity ? "/5" : ""}</div>
      <div className={styles.actionRow}><button type="button" className={styles.primaryButton} onClick={downloadCsv}><Download size={16}/> Export all saved results</button><button type="button" className={styles.secondaryButton} onClick={restart}><RotateCcw size={15}/> Start a new participant</button></div>
      <p className={styles.privacyNote}>No name or email is collected. Export the CSV before clearing this browser or using another device; this prototype does not sync participants’ results.</p>
    </section>}
    <footer className={styles.footer}>Bayesian reasoning activation study · 10-minute session · 20 questions before and after</footer>
  </div></main>;
}

function stageNumber(stage: Stage) { if (stage === "pretest") return 1; if (stage === "choose-group") return 2; if (stage === "study") return 3; return 4; }

function QuizScreen({ title, description, questions, answers, familiarity, onFamiliarity, onAnswer, onSubmit, submitLabel }: {
  title: string; description: string; questions: Question[]; answers: Answer[]; familiarity: number | null; onFamiliarity?: (value: number) => void;
  onAnswer: (index: number, answer: number) => void; onSubmit: () => void; submitLabel: string;
}) {
  const answered = answers.filter((answer) => answer !== null).length; const readyToSubmit = answered === questions.length && (onFamiliarity ? familiarity !== null : true);
  return <section className={styles.card}><span className={styles.eyebrow}><Target size={15}/> {title.toUpperCase()}</span><h1>{title}</h1><p className={styles.lede}>{description}</p>
    {onFamiliarity && <fieldset className={styles.familiarity}><legend>Before today, how familiar were you with Bayesian reasoning and diagnostic tests?</legend><div>{[1,2,3,4,5].map((value) => <label key={value} className={familiarity === value ? styles.ratingSelected : ""}><input type="radio" name="familiarity" checked={familiarity === value} onChange={() => onFamiliarity(value)}/><span>{value}</span></label>)}</div><small>1 = not familiar · 5 = very familiar</small></fieldset>}
    <div className={styles.questions}>{questions.map((question, index) => <fieldset className={styles.question} key={`${title}-${index}`}><legend><span className={styles.questionNumber}>{String(index + 1).padStart(2, "0")}</span>{question.prompt}</legend><div className={styles.options}>{question.options.map((option, optionIndex) => <label key={option} className={answers[index] === optionIndex ? styles.optionSelected : ""}><input type="radio" name={`${title}-${index}`} checked={answers[index] === optionIndex} onChange={() => onAnswer(index, optionIndex)}/><span className={styles.optionLetter}>{letters[optionIndex]}</span><span>{option}</span></label>)}</div></fieldset>)}</div>
    <div className={styles.quizFooter}><span>{answered} of {questions.length} answered</span><button type="button" className={styles.primaryButton} disabled={!readyToSubmit} onClick={onSubmit}>{submitLabel} <ArrowRight size={16}/></button></div>
  </section>;
}

function Timer({ seconds }: { seconds: number }) { const minutes = Math.floor(seconds / 60).toString().padStart(2, "0"); const rest = (seconds % 60).toString().padStart(2, "0"); return <div className={styles.timer} aria-live="polite"><Clock3 size={17}/><span>{minutes}:{rest}</span><small>remaining</small></div>; }

function SourceList() { return <div className={styles.sourceBox}><div className={styles.sourceHeading}><BookOpen size={17}/><div><strong>Study sources</strong><small>All 7 sources are available to both groups.</small></div></div>{sources.map((source) => <a href={source.url} target="_blank" rel="noreferrer" key={source.url}>{source.title}<span>{source.publisher}<ExternalLink size={13}/></span></a>)}</div>; }

function ControlStudy() {
  return <div className={styles.controlLayout}><div className={styles.controlInstructions}><span className={styles.eyebrow}>YOUR {SESSION_LENGTH_MINUTES} MINUTES</span><h2>Read, take notes, and review however you prefer.</h2><p>Open any of the source articles. You can switch between them, take notes on your own, and use any study method you normally use. When the timer reaches zero, the final quiz will open.</p><div className={styles.controlSteps}><span><Check size={15}/> Same topic and source content as StudySpark</span><span><Check size={15}/> No help or feedback during the final quiz</span></div></div><SourceList/></div>;
}

function StudySparkStudy({ activeTab, setActiveTab, cardIndex, setCardIndex, cardRevealed, setCardRevealed, practiceQuestion, practiceAnswer, practiceCount, practiceCorrect, onPracticeAnswer, onNextPractice }: {
  activeTab: "learn" | "cards" | "practice"; setActiveTab: (tab: "learn" | "cards" | "practice") => void; cardIndex: number; setCardIndex: (value: number) => void;
  cardRevealed: boolean; setCardRevealed: (value: boolean) => void; practiceQuestion: PracticePrompt | null; practiceAnswer: Answer; practiceCount: number; practiceCorrect: number;
  onPracticeAnswer: (index: number) => void; onNextPractice: () => void;
}) {
  function moveCard(next: number) { setCardIndex((next + flashcards.length) % flashcards.length); setCardRevealed(false); }
  function handleCardKey(event: KeyboardEvent<HTMLButtonElement>) { if (event.key === "ArrowRight") { event.preventDefault(); moveCard(cardIndex + 1); } if (event.key === "ArrowLeft") { event.preventDefault(); moveCard(cardIndex - 1); } }
  return <div className={styles.sparkLayout}><div className={styles.sparkMain}>
    <nav className={styles.studyTabs} aria-label="Study tools"><button className={activeTab === "learn" ? styles.tabActive : ""} onClick={() => setActiveTab("learn")}><BookOpen size={15}/> Learn</button><button className={activeTab === "cards" ? styles.tabActive : ""} onClick={() => setActiveTab("cards")}><Target size={15}/> Flashcards</button><button className={activeTab === "practice" ? styles.tabActive : ""} onClick={() => setActiveTab("practice")}><CheckCircle2 size={15}/> Practice</button></nav>
    {activeTab === "learn" && <section className={styles.lessonPanel}><span className={styles.eyebrow}>SOURCE-BASED LEARNING PATH · 8 TOPICS FROM 7 ARTICLES</span><h2>Understand the reasoning behind test results</h2><p className={styles.lessonBoundary}>This learning path is organized from the shared source articles. It teaches concepts, methods, applications, and limitations beyond the assessment. The final-quiz question bank does not determine the lesson plan.</p>
      <div className={styles.flowSequence}><span>Prior probability</span><ArrowRight size={17}/><span>Test evidence</span><ArrowRight size={17}/><span>Likelihood ratio</span><ArrowRight size={17}/><span>Updated odds</span><ArrowRight size={17}/><span>Posterior probability</span></div>
      <p className={styles.lessonBoundary}>Open a topic to explore it. Use the map as a guide, then spend most of your session solving fresh examples.</p>
      <div className={styles.lessonGrid}>{lessonTopics.map((topic) => <details className={styles.lessonTopic} key={topic.title}><summary><span>{topic.label}</span><strong>{topic.title}</strong></summary><p>{topic.body}</p><div className={styles.lessonSources}>Sources: {topic.sources.map((sourceIndex) => <a href={sources[sourceIndex].url} target="_blank" rel="noreferrer" key={sourceIndex}>{sources[sourceIndex].title}</a>)}</div></details>)}</div>
    </section>}
    {activeTab === "cards" && <section className={styles.lessonPanel}><span className={styles.eyebrow}>ACTIVE RECALL · {cardIndex + 1} OF {flashcards.length}</span><h2>Flashcards</h2><p className={styles.lessonBoundary}>Try to explain the term before revealing the answer. Use the buttons or your keyboard arrows to move through the cards.</p><button type="button" className={styles.flashcard} onClick={() => setCardRevealed(!cardRevealed)} onKeyDown={handleCardKey}><small>{cardRevealed ? "ANSWER · CLICK TO HIDE" : "PROMPT · CLICK TO REVEAL"}</small><strong>{cardRevealed ? flashcards[cardIndex].back : flashcards[cardIndex].front}</strong></button><div className={styles.cardControls}><button className={styles.secondaryButton} onClick={() => moveCard(cardIndex - 1)}><ChevronLeft size={15}/> Previous</button><button className={styles.secondaryButton} onClick={() => moveCard(cardIndex + 1)}>Next <ChevronRight size={15}/></button></div></section>}
    {activeTab === "practice" && <section className={styles.lessonPanel}><span className={styles.eyebrow}>FRESH CHALLENGES · {practiceCount} COMPLETED · {practiceCorrect} CORRECT</span><h2>Unlimited applied practice</h2><p className={styles.lessonBoundary}>Each round generates a new scenario and values. Work through the calculation before selecting an answer; all five choices are close numerical alternatives. Keep going for as many rounds as you want.</p>
      {practiceQuestion && <fieldset className={styles.practiceQuestion}><legend>{practiceQuestion.prompt}</legend><div>{practiceQuestion.options.map((option, optionIndex) => <label key={`${practiceCount}-${optionIndex}`} className={practiceAnswer !== null && optionIndex === practiceQuestion.answer ? styles.practiceCorrect : practiceAnswer === optionIndex ? styles.optionSelected : ""}><input type="radio" name={`generated-practice-${practiceCount}`} checked={practiceAnswer === optionIndex} onChange={() => onPracticeAnswer(optionIndex)}/><span className={styles.optionLetter}>{letters[optionIndex]}</span><span>{option}</span></label>)}</div>{practiceAnswer !== null && <p className={styles.feedback}><strong>{practiceAnswer === practiceQuestion.answer ? "Correct. " : `Not quite. The answer is ${letters[practiceQuestion.answer]}. `}</strong>{practiceQuestion.explanation}</p>}</fieldset>}
      <div className={styles.practiceActions}><button type="button" className={styles.primaryButton} disabled={!practiceQuestion || practiceAnswer === null} onClick={onNextPractice}>Generate another challenge <ArrowRight size={16}/></button><span>New values and a new scenario each round</span></div>
    </section>}
  </div><aside className={styles.sparkAside}><div className={styles.progressCard}><span className={styles.eyebrow}>SUGGESTED 10-MINUTE PLAN</span><strong><Sparkles size={17}/> Build the concepts, then apply them</strong><div className={styles.studyPlan}><span><b>3 min</b> Map the 8 source-based concepts</span><span><b>2 min</b> Recall definitions with flashcards</span><span><b>5 min</b> Solve fresh practice scenarios</span></div><p>The lesson covers broader concepts and decision limits from all 7 sources. The generated practice uses randomized values and is separate from the final assessment bank.</p></div><SourceList/></aside></div>;
}

function Score({ label, value, detail }: { label: string; value: string; detail: string }) { return <div className={styles.scoreCard}><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>; }
