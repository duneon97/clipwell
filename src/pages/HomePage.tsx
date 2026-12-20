import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { messageFrom } from "../lib/errors";

export function HomePage() {
  const boards = useQuery(api.boards.list);
  const createBoard = useMutation(api.boards.create);
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [purpose, setPurpose] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const created = await createBoard({ title, purpose });
      navigate(`/b/${created.slug}`);
    } catch (caught) {
      setError(messageFrom(caught, "Could not create that board."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="home">
      <section className="hero-panel">
        <p className="eyebrow">Build Break week 1</p>
        <h1>Clip a page. Leave the note beside it.</h1>
        <p className="lede">
          Clipwell is a shared board for a small group. Paste a public URL and
          Firecrawl pulls the page title and readable text. Anyone with the board
          link can add notes, pin clips, and comment.
        </p>
      </section>

      <section className="panel">
        <h2>New board</h2>
        <form className="stack" onSubmit={onSubmit}>
          <label>
            Title
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Launch reading"
              maxLength={80}
              required
            />
          </label>
          <label>
            What is this board for?
            <input
              value={purpose}
              onChange={(event) => setPurpose(event.target.value)}
              placeholder="Pages we want to discuss before Friday"
              maxLength={180}
              required
            />
          </label>
          {error ? <p className="error">{error}</p> : null}
          <button type="submit" disabled={saving}>
            {saving ? "Creating…" : "Create board"}
          </button>
        </form>
      </section>

      <section className="panel">
        <h2>Recent boards</h2>
        {boards === undefined ? <p className="muted">Loading boards…</p> : null}
        {boards && boards.length === 0 ? (
          <p className="muted">No boards yet. Create one and share the link.</p>
        ) : null}
        <ul className="board-list">
          {boards?.map((board) => (
            <li key={board._id}>
              <Link to={`/b/${board.slug}`}>
                <strong>{board.title}</strong>
                <span>{board.purpose}</span>
                <em>
                  {board.clipCount} {board.clipCount === 1 ? "clip" : "clips"}
                </em>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
