import { useMemo, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { messageFrom } from "../lib/errors";
import { readAuthor, writeAuthor } from "../lib/identity";

type Clip = {
  _id: Id<"clips">;
  kind: "note" | "link";
  title: string;
  body: string;
  url?: string;
  excerpt: string;
  status: "ready" | "queued" | "scraping" | "failed";
  error?: string;
  pinned: boolean;
  authorName: string;
  createdAt: number;
  commentCount: number;
};

function formatTime(value: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(value);
}

function statusLabel(status: Clip["status"]): string {
  if (status === "queued") return "Waiting to read";
  if (status === "scraping") return "Reading the page";
  if (status === "failed") return "Could not read";
  return "Ready";
}

export function BoardPage() {
  const { slug } = useParams();
  const board = useQuery(api.boards.getBySlug, slug ? { slug } : "skip");
  const clips = useQuery(
    api.clips.listByBoard,
    board ? { boardId: board._id } : "skip",
  );

  const addNote = useMutation(api.clips.addNote);
  const addLink = useMutation(api.clips.addLink);
  const togglePin = useMutation(api.clips.togglePin);
  const removeClip = useMutation(api.clips.remove);
  const retryLink = useMutation(api.clips.retryLink);
  const addComment = useMutation(api.comments.add);

  const [author, setAuthor] = useState(readAuthor);
  const [mode, setMode] = useState<"link" | "note">("link");
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [openClipId, setOpenClipId] = useState<Id<"clips"> | null>(null);
  const [comment, setComment] = useState("");
  const [copied, setCopied] = useState(false);

  const openClip = useMemo(
    () => clips?.find((clip) => clip._id === openClipId) ?? null,
    [clips, openClipId],
  );
  const comments = useQuery(
    api.comments.listByClip,
    openClip ? { clipId: openClip._id } : "skip",
  );

  function rememberAuthor(): string {
    const saved = writeAuthor(author);
    setAuthor(saved);
    if (!saved) throw new Error("Add the name you want on your clips.");
    return saved;
  }

  async function onAdd(event: FormEvent) {
    event.preventDefault();
    if (!board) return;
    setBusy(true);
    setError(null);
    try {
      const authorName = rememberAuthor();
      if (mode === "link") {
        await addLink({ boardId: board._id, url, note, authorName });
        setUrl("");
        setNote("");
      } else {
        await addNote({ boardId: board._id, title, body, authorName });
        setTitle("");
        setBody("");
      }
    } catch (caught) {
      setError(messageFrom(caught, "Could not add that clip."));
    } finally {
      setBusy(false);
    }
  }

  async function onComment(event: FormEvent) {
    event.preventDefault();
    if (!openClip) return;
    setError(null);
    try {
      const authorName = rememberAuthor();
      await addComment({ clipId: openClip._id, body: comment, authorName });
      setComment("");
    } catch (caught) {
      setError(messageFrom(caught, "Could not add that comment."));
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setError("Copy the address bar to share this board.");
    }
  }

  if (!slug) {
    return (
      <main className="setup">
        <h1>Missing board</h1>
      </main>
    );
  }

  if (board === undefined) {
    return (
      <main className="setup">
        <p>Loading board…</p>
      </main>
    );
  }

  if (board === null) {
    return (
      <main className="setup">
        <h1>No board at this link</h1>
        <p>
          <Link to="/">Create a new board</Link>
        </p>
      </main>
    );
  }

  return (
    <main className="board">
      <section className="board-head">
        <div>
          <p className="eyebrow">Shared board</p>
          <h1>{board.title}</h1>
          <p className="lede">{board.purpose}</p>
        </div>
        <button type="button" className="secondary" onClick={copyLink}>
          {copied ? "Link copied" : "Copy board link"}
        </button>
      </section>

      <section className="composer panel">
        <div className="composer-top">
          <div className="tabs" role="tablist" aria-label="Clip type">
            <button
              type="button"
              className={mode === "link" ? "tab active" : "tab"}
              onClick={() => setMode("link")}
            >
              Clip a link
            </button>
            <button
              type="button"
              className={mode === "note" ? "tab active" : "tab"}
              onClick={() => setMode("note")}
            >
              Write a note
            </button>
          </div>
          <label className="author-field">
            Your name
            <input
              value={author}
              onChange={(event) => setAuthor(event.target.value)}
              onBlur={() => writeAuthor(author)}
              placeholder="Alex"
              maxLength={40}
            />
          </label>
        </div>

        <form className="stack" onSubmit={onAdd}>
          {mode === "link" ? (
            <>
              <label>
                Public URL
                <input
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://docs.convex.dev"
                  inputMode="url"
                  required
                />
              </label>
              <label>
                Why it matters
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Optional note for the group"
                  maxLength={1000}
                  rows={3}
                />
              </label>
            </>
          ) : (
            <>
              <label>
                Title
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={120}
                  required
                />
              </label>
              <label>
                Note
                <textarea
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  maxLength={4000}
                  rows={5}
                  required
                />
              </label>
            </>
          )}
          {error ? <p className="error">{error}</p> : null}
          <button type="submit" disabled={busy}>
            {busy ? "Saving…" : mode === "link" ? "Clip this page" : "Post note"}
          </button>
        </form>
      </section>

      <section className="clip-grid" aria-live="polite">
        {clips === undefined ? <p className="muted">Loading clips…</p> : null}
        {clips && clips.length === 0 ? (
          <p className="empty">This board is empty. Clip a page or leave the first note.</p>
        ) : null}
        {clips?.map((clip) => (
          <article key={clip._id} className={clip.pinned ? "clip pinned" : "clip"}>
            <div className="clip-meta">
              <span className={`status status-${clip.status}`}>{statusLabel(clip.status)}</span>
              {clip.pinned ? <span className="pin-label">Pinned</span> : null}
            </div>
            <h2>{clip.title}</h2>
            {clip.url ? (
              <a href={clip.url} target="_blank" rel="noreferrer noopener">
                {clip.url}
              </a>
            ) : null}
            {clip.body ? <p className="clip-note">{clip.body}</p> : null}
            {clip.excerpt ? <p className="excerpt">{clip.excerpt}</p> : null}
            {clip.status === "failed" && clip.error ? (
              <p className="error">{clip.error}</p>
            ) : null}
            <p className="byline">
              {clip.authorName} · {formatTime(clip.createdAt)} · {clip.commentCount}{" "}
              {clip.commentCount === 1 ? "comment" : "comments"}
            </p>
            <div className="clip-actions">
              <button type="button" className="secondary" onClick={() => setOpenClipId(clip._id)}>
                Open
              </button>
              <button type="button" className="secondary" onClick={() => togglePin({ clipId: clip._id })}>
                {clip.pinned ? "Unpin" : "Pin"}
              </button>
              {clip.status === "failed" ? (
                <button type="button" className="secondary" onClick={() => retryLink({ clipId: clip._id })}>
                  Retry
                </button>
              ) : null}
              <button
                type="button"
                className="danger"
                onClick={() => {
                  if (openClipId === clip._id) setOpenClipId(null);
                  void removeClip({ clipId: clip._id });
                }}
              >
                Remove
              </button>
            </div>
          </article>
        ))}
      </section>

      {openClip ? (
        <aside className="drawer" aria-label="Clip details">
          <div className="drawer-head">
            <h2>{openClip.title}</h2>
            <button type="button" className="secondary" onClick={() => setOpenClipId(null)}>
              Close
            </button>
          </div>
          {openClip.url ? (
            <a href={openClip.url} target="_blank" rel="noreferrer noopener">
              Open the original page
            </a>
          ) : null}
          {openClip.body ? <p className="clip-note">{openClip.body}</p> : null}
          {openClip.excerpt ? <pre className="full-excerpt">{openClip.excerpt}</pre> : null}
          <h3>Comments</h3>
          {comments === undefined ? <p className="muted">Loading comments…</p> : null}
          {comments && comments.length === 0 ? (
            <p className="muted">No comments yet.</p>
          ) : null}
          <ul className="comments">
            {comments?.map((item) => (
              <li key={item._id}>
                <strong>{item.authorName}</strong>
                <span>{formatTime(item.createdAt)}</span>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
          <form className="stack" onSubmit={onComment}>
            <label>
              Add a comment
              <textarea
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                maxLength={1000}
                rows={3}
                required
              />
            </label>
            <button type="submit">Post comment</button>
          </form>
        </aside>
      ) : null}
    </main>
  );
}
