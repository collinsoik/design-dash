"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CASE_STUDIES, DESIGN_PHASES, type DecisionPoint, type DesignsResponse, type GamePublic, type Submission } from "@design-dash/shared";
import { advanceGame, getDesigns, getGame } from "@/lib/api";

const COLORS = ["#F17B8D", "#F0C94B", "#4ACA9A", "#5B9BD5", "#A78BDA"];

export default function PresenterPage() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const [game, setGame] = useState<GamePublic | null>(null);
  const [results, setResults] = useState<DesignsResponse | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [slide, setSlide] = useState(0);
  const [error, setError] = useState("");
  const [closing, setClosing] = useState(false);
  const study = useMemo(() => CASE_STUDIES.find((item) => item.id === game?.caseStudyId) || null, [game?.caseStudyId]);
  const showingResults = Boolean(game && !["presenting", "submission"].includes(game.phase));

  useEffect(() => setToken(sessionStorage.getItem(`admin-${code}`)), [code]);
  const refresh = useCallback(async () => {
    try {
      const next = await getGame(code);
      setGame(next); setError("");
      if (!["presenting", "submission"].includes(next.phase)) setResults(await getDesigns(code));
    } catch (err: any) { setError(err.message || "Could not load this game"); }
  }, [code]);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    if (!game || showingResults) return;
    const timer = window.setInterval(refresh, 2000);
    return () => window.clearInterval(timer);
  }, [game?.phase, refresh, showingResults]);

  const goTo = useCallback((index: number) => {
    if (study) setSlide(Math.max(0, Math.min(study.decisions.length - 1, index)));
  }, [study]);
  useEffect(() => {
    if (!showingResults) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight" || event.key === " ") { event.preventDefault(); goTo(slide + 1); }
      if (event.key === "ArrowLeft") { event.preventDefault(); goTo(slide - 1); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [goTo, showingResults, slide]);

  async function closeSubmissions() {
    if (!token || !game?.submittedTeams.length || !window.confirm("Close submissions and present the results? Teams will not be able to submit after this.")) return;
    setClosing(true);
    try { setGame(await advanceGame(code, token)); setResults(await getDesigns(code)); }
    catch (err: any) { setError(err.message || "Could not close submissions"); }
    finally { setClosing(false); }
  }

  if (error && !game) return <Status message={error} action={() => router.push("/")} />;
  if (!game || !study) return <Status message="Loading game…" />;
  if (!showingResults) return (
    <main className="waiting-room"><div className="waiting-glow waiting-glow-one" /><div className="waiting-glow waiting-glow-two" />
      <section className="waiting-content"><p className="eyebrow">DesignDash · Presenter</p><h1>Join with code</h1>
        <div className="game-code" aria-label={`Game code ${code.split("").join(" ")}`}>{code}</div>
        <p className="waiting-instruction">Complete all five decisions, then enter this code when you submit.</p>
        <div className="submission-panel"><div className="submission-count"><strong>{game.submittedTeams.length}</strong><span>{game.submittedTeams.length === 1 ? "team ready" : "teams ready"}</span></div>
          <div className="team-list" aria-live="polite">{game.submittedTeams.length ? game.submittedTeams.map((name, index) => <span className="team-pill" style={{ animationDelay: `${index * 70}ms` }} key={name}>{name}</span>) : <span className="waiting-pulse">Waiting for the first team…</span>}</div></div>
        {game.phase === "presenting" && <p className="legacy-note">This older game is still in its legacy presenting phase.</p>}
        {!token && <p className="error-text">This browser does not have the presenter key for this game.</p>}{error && <p className="error-text">{error}</p>}
        <button className="present-button" disabled={!token || !game.submittedTeams.length || closing || game.phase !== "submission"} onClick={closeSubmissions}>{closing ? "Closing…" : "Close Submissions & Present"}</button>
      </section></main>
  );

  const decisions = [...study.decisions].sort((a, b) => a.order - b.order);
  const current = decisions[slide];
  return <main className="results-deck" style={{ "--slide-color": COLORS[slide] } as React.CSSProperties}>
    <header className="deck-header"><div><span className="eyebrow">Decision {slide + 1} of {decisions.length}</span><strong>{DESIGN_PHASES[current.round]?.name || `Round ${current.round + 1}`}</strong></div>
      <div className="deck-actions"><span>{results?.submissions.length || 0} teams</span><button onClick={() => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()}>Fullscreen</button></div></header>
    <section className="result-slide" key={current.id}><div className="slide-title"><span>{String(slide + 1).padStart(2, "0")}</span><h1>{current.scenarioText}</h1></div><DecisionResults decision={current} submissions={results?.submissions || []} /></section>
    <footer className="deck-footer"><button className="deck-button secondary" disabled={slide === 0} onClick={() => goTo(slide - 1)}>← Back</button>
      <nav className="progress-dots" aria-label="Result slides">{decisions.map((item, index) => <button key={item.id} className={index === slide ? "active" : ""} onClick={() => goTo(index)} aria-label={`Go to result ${index + 1}`} />)}</nav>
      {slide === decisions.length - 1 ? <button className="deck-button primary" onClick={() => router.push("/")}>Finish Presentation</button> : <button className="deck-button primary" onClick={() => goTo(slide + 1)}>Next →</button>}</footer>
  </main>;
}

function DecisionResults({ decision, submissions }: { decision: DecisionPoint; submissions: Submission[] }) {
  const total = submissions.length;
  if (decision.type !== "branching_path" || !decision.branches) return <p className="empty-results">No branching results are available.</p>;
  const valid = new Set(decision.branches.map((branch) => branch.id));
  const unanswered = submissions.filter((sub) => { const answer = sub.decisions.find((item) => item.decisionPointId === decision.id); return !answer?.branchId || !valid.has(answer.branchId); });
  const rows = [...decision.branches.map((branch) => ({ branch, label: branch.label, teams: submissions.filter((sub) => sub.decisions.find((item) => item.decisionPointId === decision.id)?.branchId === branch.id) })), ...(unanswered.length ? [{ branch: null, label: "Unanswered", teams: unanswered }] : [])];
  return <div className="result-grid">{rows.map((row, index) => { const pct = total ? Math.round(row.teams.length / total * 100) : 0; return <article className="result-row" key={row.label} style={{ animationDelay: `${index * 90}ms` }}>
    <div className="result-summary"><div><h2>{row.label}</h2><span>{row.teams.length} {row.teams.length === 1 ? "team" : "teams"}</span></div><strong>{pct}%</strong></div><div className="bar-track"><div className="bar-fill" style={{ "--bar-width": `${pct}%` } as React.CSSProperties} /></div>
    <div className="row-teams">{row.teams.map((team) => <span key={team.teamName}>{team.teamName}</span>)}</div>
    {row.branch && <div className="followups"><p>{row.branch.followUp.scenarioText}</p>{row.branch.followUp.choices.map((choice) => { const names = row.teams.filter((team) => team.decisions.find((item) => item.decisionPointId === decision.id)?.followUpChoiceId === choice.id).map((team) => team.teamName); const branchPct = row.teams.length ? Math.round(names.length / row.teams.length * 100) : 0; return <div className="followup" key={choice.id}><span>{choice.label}</span><div><i style={{ width: `${branchPct}%` }} /></div><b>{names.length} · {branchPct}%</b>{names.length > 0 && <small>{names.join(", ")}</small>}</div>; })}</div>}
  </article>; })}</div>;
}

function Status({ message, action }: { message: string; action?: () => void }) { return <main className="min-h-screen flex items-center justify-center"><div className="card-elevated text-center"><p>{message}</p>{action && <button className="btn-primary mt-4" onClick={action}>Back Home</button>}</div></main>; }
