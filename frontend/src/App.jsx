import { useEffect, useMemo, useState } from "react";
import { Edit, Save, X, Sparkles, Trash2, Plus } from "lucide-react";
import {
  createNote,
  deleteNote,
  getNotes,
  summarizeNote,
  updateNote,
} from "./api";

function normalizeSummary(value) {
  if (typeof value === "string") {
    return value;
  }
  if (value == null) {
    return "No summary returned";
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function renderTextWithLinksAndBold(text, keyPrefix) {
  const boldChunks = text.split(/(\*\*[^*]+\*\*)/g);
  const urlRegex = /https?:\/\/[^\s)]+/g;

  return boldChunks.map((chunk, index) => {
    const isBold = chunk.startsWith("**") && chunk.endsWith("**") && chunk.length > 4;
    const content = isBold ? chunk.slice(2, -2) : chunk;

    const parts = [];
    let last = 0;
    let match;

    while ((match = urlRegex.exec(content)) !== null) {
      const href = match[0];
      const start = match.index;
      if (start > last) {
        parts.push(content.slice(last, start));
      }
      parts.push(
        <a key={`${keyPrefix}-url-${index}-${start}`} href={href} target="_blank" rel="noreferrer noopener">
          {href}
        </a>
      );
      last = start + href.length;
    }

    if (last < content.length) {
      parts.push(content.slice(last));
    }

    const node = parts.length > 0 ? parts : [content];
    return isBold ? <strong key={`${keyPrefix}-bold-${index}`}>{node}</strong> : <span key={`${keyPrefix}-text-${index}`}>{node}</span>;
  });
}

function renderSummaryContent(rawSummary) {
  const summary = normalizeSummary(rawSummary);
  return summary.split("\n").map((line, i) => (
    <p key={`summary-line-${i}`} className="summary-line">
      {line.trim() ? renderTextWithLinksAndBold(line, `line-${i}`) : "\u00A0"}
    </p>
  ));
}

function App() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [summaryById, setSummaryById] = useState({});
  const [summarizingById, setSummarizingById] = useState({});

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const [editId, setEditId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  const noteCountLabel = useMemo(() => `${notes.length} notes`, [notes]);

  async function loadNotes() {
    setLoading(true);
    setError("");
    try {
      const data = await getNotes();
      setNotes(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotes();
  }, []);

  useEffect(() => {
    const handleMouseMove = (e) => {
      const x = (e.clientX / window.innerWidth) * 100;
      const y = (e.clientY / window.innerHeight) * 100;
      document.documentElement.style.setProperty('--cursor-x', `${x}%`);
      document.documentElement.style.setProperty('--cursor-y', `${y}%`);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError("");

    if (!title.trim() || !content.trim()) {
      setError("Title and content are required.");
      return;
    }

    try {
      await createNote({ title: title.trim(), content: content.trim() });
      setTitle("");
      setContent("");
      await loadNotes();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(note) {
    setEditId(note.id);
    setEditTitle(note.title);
    setEditContent(note.content);
  }

  function cancelEdit() {
    setEditId(null);
    setEditTitle("");
    setEditContent("");
  }

  async function saveEdit(id) {
    setBusyId(id);
    setError("");
    try {
      await updateNote(id, {
        title: editTitle.trim(),
        content: editContent.trim(),
      });
      cancelEdit();
      await loadNotes();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id) {
    setBusyId(id);
    setError("");
    try {
      await deleteNote(id);
      setSummaryById((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      await loadNotes();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleSummarize(id) {
    setBusyId(id);
    setError("");
    setSummarizingById((prev) => ({ ...prev, [id]: true }));
    try {
      const data = await summarizeNote(id);
      const summaryText = normalizeSummary(data?.summary);
      setSummaryById((prev) => ({ ...prev, [id]: summaryText }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSummarizingById((prev) => ({ ...prev, [id]: false }));
      setBusyId(null);
    }
  }

  return (
    <div className="page">
      <div className="grain" />
      <div className="glow glow-1" />
      <div className="glow glow-2" />

      <header className="hero">
        <div className="hero-search">
          <span className="hero-search-icon">⌕</span>
          <span>Ask your notes anything...</span>
        </div>

        <div className="hero-grid">
          <div className="hero-title-block">
            <p className="micro-label">AI KNOWLEDGE STUDIO</p>
            <h1>AI Smart Notes</h1>
            <p className="hero-sub">Your personal vault for writing, editing, and AI-powered summarization.</p>
            <span className="pill">{noteCountLabel}</span>
          </div>

          <div className="hero-info-card">
            <h3>What You Can Do</h3>
            <p>Create notes, manage them fast, and generate concise explainers with references.</p>
          </div>
        </div>
      </header>

      <main className="layout">
        <section className="panel create-panel glass-panel">
          <h2>Create Note</h2>
          <form onSubmit={handleCreate} className="stack">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              maxLength={120}
            />
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your note..."
              rows={6}
            />
            <button type="submit" className="btn-primary">
              <Plus size={18} />
              <span>Save Note</span>
            </button>
          </form>
          {error ? <p className="error">{error}</p> : null}
        </section>

        <section className="panel notes-panel glass-panel">
          <h2>Your Notes</h2>
          {loading ? <p>Loading notes...</p> : null}

          {!loading && notes.length === 0 ? <p>No notes yet. Add your first one.</p> : null}

          <div className="notes-grid">
            {notes.map((note) => {
              const isEditing = editId === note.id;
              return (
                <article key={note.id} className="note-card">
                  <div className="tape" />
                  <small>#{note.id}</small>

                  {isEditing ? (
                    <div className="stack">
                      <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="Title"
                      />
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        rows={5}
                      />
                    </div>
                  ) : (
                    <>
                      <h3>{note.title}</h3>
                      <p>{note.content}</p>
                    </>
                  )}

                  {summaryById[note.id] ? (
                    <div className="summary-box">
                      <h4>AI Summary</h4>
                      <div className="summary-rendered">{renderSummaryContent(summaryById[note.id])}</div>
                    </div>
                  ) : null}

                  {summarizingById[note.id] ? (
                    <div className="summary-loading" role="status" aria-live="polite">
                      <div className="summary-loading-bar" />
                      <small>Generating summary...</small>
                    </div>
                  ) : null}

                  <div className="actions">
                    {isEditing ? (
                      <>
                        <button
                          onClick={() => saveEdit(note.id)}
                          disabled={busyId === note.id}
                          className="btn-icon-primary"
                          title="Save"
                        >
                          <Save size={18} />
                        </button>
                        <button className="btn-icon-ghost" onClick={cancelEdit} type="button" title="Cancel">
                          <X size={18} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => startEdit(note)} type="button" className="btn-icon-primary" title="Edit">
                          <Edit size={18} />
                        </button>
                        <button
                          className="btn-icon-ghost"
                          onClick={() => handleSummarize(note.id)}
                          disabled={busyId === note.id}
                          type="button"
                          title="Summarize"
                        >
                          <Sparkles size={18} />
                        </button>
                        <button
                          className="btn-icon-danger"
                          onClick={() => handleDelete(note.id)}
                          disabled={busyId === note.id}
                          type="button"
                          title="Delete"
                        >
                          <Trash2 size={18} />
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
