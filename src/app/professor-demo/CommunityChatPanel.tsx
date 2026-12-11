"use client";

import { useState, type FormEvent } from "react";
import { CalendarDays, Check, CircleHelp, MessageCircle, Send, Users, X } from "lucide-react";

type CommunityTab = "peers" | "professor" | "study-nights";

type ChatMessage = {
  id: number;
  author: string;
  initials: string;
  time: string;
  text: string;
  role?: "professor";
};

type Meetup = { id: number; title: string; time: string; place: string; going: number };

const startingPeerMessages: ChatMessage[] = [
  { id: 1, author: "Maya R.", initials: "M", time: "9:14 AM", text: "For present value, do we divide by 1 + the rate because we’re reversing the growth?" },
  { id: 2, author: "Jordan K.", initials: "J", time: "9:17 AM", text: "That’s how I think about it. You’re finding the amount that would grow into the future value." },
  { id: 3, author: "Eli T.", initials: "E", time: "9:21 AM", text: "The worked example in the lesson helped me: $100 ÷ 1.10 = $90.91 today." },
];

const startingQuestions: ChatMessage[] = [
  { id: 11, author: "Avery S.", initials: "A", time: "8:42 AM", text: "When do we use the annual rate versus a monthly rate?", },
  { id: 12, author: "Prof. Lewis", initials: "PL", time: "8:56 AM", role: "professor", text: "Match the rate to the period. If the cash flow is monthly, convert the annual rate to a monthly rate before discounting." },
  { id: 13, author: "Chris M.", initials: "C", time: "9:03 AM", text: "Could we get one more example where the cash flow is more than one year away?" },
];

const initialMeetups: Meetup[] = [
  { id: 21, title: "Exam 1 review · present value & interest", time: "Thu, Dec 17 · 7:00 PM", place: "McIntyre Library · Room 203", going: 5 },
  { id: 22, title: "Quick problem set study session", time: "Sat, Dec 19 · 2:30 PM", place: "Online · class study room", going: 3 },
];

export default function CommunityChatPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<CommunityTab>("peers");
  const [peerMessages, setPeerMessages] = useState(startingPeerMessages);
  const [questions, setQuestions] = useState(startingQuestions);
  const [meetups, setMeetups] = useState(initialMeetups);
  const [going, setGoing] = useState<number[]>([21]);
  const [draft, setDraft] = useState("");
  const [showMeetupForm, setShowMeetupForm] = useState(false);
  const [meetupTitle, setMeetupTitle] = useState("");
  const [meetupTime, setMeetupTime] = useState("");
  const [meetupPlace, setMeetupPlace] = useState("");
  const [notice, setNotice] = useState("");

  if (!open) return null;

  function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const message: ChatMessage = { id: Date.now(), author: "You", initials: "Y", time: "Just now", text };
    if (tab === "peers") setPeerMessages((messages) => [...messages, message]);
    else setQuestions((messages) => [...messages, message]);
    setDraft("");
    setNotice(tab === "peers" ? "Message shared with your classmates." : "Question posted for the class and professor to see.");
  }

  function submitMeetup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!meetupTitle.trim() || !meetupTime) return;
    const time = new Date(meetupTime).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    const meetup = { id: Date.now(), title: meetupTitle.trim(), time, place: meetupPlace.trim() || "Location to be decided", going: 1 };
    setMeetups((items) => [meetup, ...items]);
    setGoing((items) => [...items, meetup.id]);
    setMeetupTitle("");
    setMeetupTime("");
    setMeetupPlace("");
    setShowMeetupForm(false);
    setNotice("Study night added to the class calendar.");
  }

  const messages = tab === "peers" ? peerMessages : questions;

  return (
    <aside className="community-chat-panel" role="dialog" aria-label="Class community chat" aria-modal="false">
      <header className="community-chat-header">
        <div className="community-chat-title-icon"><Users size={17}/></div>
        <div className="community-chat-title"><span>FIN101 · CLASS COMMUNITY</span><strong>Study together</strong></div>
        <span className="community-live-indicator"><i/> LIVE</span>
        <button className="community-chat-close" onClick={onClose} aria-label="Close class community"><X size={17}/></button>
      </header>

      <nav className="community-chat-tabs" aria-label="Community sections">
        <button className={tab === "peers" ? "active" : ""} onClick={() => { setTab("peers"); setNotice(""); }}><MessageCircle size={14}/> Peer chat</button>
        <button className={tab === "professor" ? "active" : ""} onClick={() => { setTab("professor"); setNotice(""); }}><CircleHelp size={14}/> Ask professor</button>
        <button className={tab === "study-nights" ? "active" : ""} onClick={() => { setTab("study-nights"); setNotice(""); }}><CalendarDays size={14}/> Study nights</button>
      </nav>

      {tab === "study-nights" ? <section className="community-meetup-list" aria-label="Class study nights">
        <div className="community-chat-section-intro"><strong>Make a plan to study together</strong><span>Classmates can see the time and join in.</span></div>
        {meetups.map((meetup) => <article className="community-meetup-card" key={meetup.id}><div className="community-meetup-date-icon"><CalendarDays size={17}/></div><div className="community-meetup-details"><strong>{meetup.title}</strong><span>{meetup.time}</span><small>{meetup.place}</small><div><span>{meetup.going} going</span><button className={going.includes(meetup.id) ? "joined" : ""} onClick={() => { setGoing((items) => items.includes(meetup.id) ? items.filter((id) => id !== meetup.id) : [...items, meetup.id]); setMeetups((items) => items.map((item) => item.id === meetup.id ? { ...item, going: Math.max(0, item.going + (going.includes(meetup.id) ? -1 : 1)) } : item)); }}>{going.includes(meetup.id) ? <><Check size={12}/> Going</> : "Join"}</button></div></div></article>)}
        {showMeetupForm ? <form className="community-meetup-form" onSubmit={submitMeetup}><div className="community-form-title"><strong>Plan a study night</strong><button type="button" aria-label="Close study night form" onClick={() => setShowMeetupForm(false)}><X size={14}/></button></div><label>What are you studying?<input value={meetupTitle} onChange={(event) => setMeetupTitle(event.target.value)} placeholder="Exam review, chapter 4…" maxLength={90} required/></label><label>When?<input type="datetime-local" value={meetupTime} onChange={(event) => setMeetupTime(event.target.value)} required/></label><label>Where?<input value={meetupPlace} onChange={(event) => setMeetupPlace(event.target.value)} placeholder="Library, room, or meeting link" maxLength={120}/></label><button className="community-primary-action" type="submit"><CalendarDays size={14}/> Share study night</button></form> : <button className="community-create-meetup" onClick={() => setShowMeetupForm(true)}><CalendarDays size={15}/> Plan a study night</button>}
      </section> : <>
        <div className="community-chat-feed" aria-live="polite">
          {tab === "professor" && <div className="community-public-note"><Users size={13}/><span>Questions and professor replies are visible to the whole class.</span></div>}
          {messages.map((message) => <article className={`community-chat-message ${message.author === "You" ? "own-message" : ""} ${message.role === "professor" ? "professor-message" : ""}`} key={message.id}><span className={`community-avatar ${message.role === "professor" ? "professor-avatar" : ""}`}>{message.initials}</span><div className="community-message-body"><div className="community-message-meta"><strong>{message.author}{message.role === "professor" && <i>PROFESSOR</i>}</strong><time>{message.time}</time></div><p>{message.text}</p></div></article>)}
          <div className="community-feed-presence"><span><i/><i/><i/></span> 8 classmates are here</div>
        </div>
        <form className="community-chat-compose" onSubmit={submitMessage}><label className="sr-only" htmlFor="community-chat-draft">{tab === "peers" ? "Message classmates" : "Ask the professor"}</label><textarea id="community-chat-draft" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={tab === "peers" ? "Ask classmates a question…" : "Ask a question for the professor…"} rows={2} maxLength={600}/><button type="submit" aria-label={tab === "peers" ? "Send class message" : "Post professor question"} disabled={!draft.trim()}><Send size={16}/></button><small>{tab === "peers" ? "Keep it course-related and supportive." : "Your question is public to this class."}</small></form>
      </>}
      {notice && <p className="community-chat-notice" role="status">{notice}</p>}
      <footer className="community-chat-footer">Demo community · messages are examples and aren’t sent to classmates.</footer>
    </aside>
  );
}
