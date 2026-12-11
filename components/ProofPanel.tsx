"use client";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  archivedProofNotes,
  beginProofUpload,
  publishProof,
  readProof,
  writeProofNote,
} from "@/app/proof-actions";
import {
  proofByteLimit,
  type Proof,
  type ProofNote,
  type ProofTarget,
} from "@/lib/proofs";

const time = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
};

async function durationOf(file: File): Promise<number> {
  if (
    file.size <= 0 ||
    file.size > proofByteLimit ||
    !/\.mp4$/i.test(file.name)
  )
    throw Error("Choose an MP4 up to 50 MB.");
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(
        () =>
          reject(Error("Couldn’t read this MP4. Export a 720p H.264 copy.")),
        10000,
      );
      video.onloadedmetadata = () => {
        clearTimeout(timeout);
        resolve();
      };
      video.onerror = () => {
        clearTimeout(timeout);
        reject(Error("Choose a browser-playable H.264 MP4."));
      };
      video.preload = "metadata";
      video.src = url;
    });
    const size = Math.min(video.videoHeight, video.videoWidth);
    if (!size || size > 720)
      throw Error(
        "Choose a 720p or smaller proof. Keep the 4K original on your NAS.",
      );
    if (
      !Number.isFinite(video.duration) ||
      video.duration <= 0 ||
      video.duration > 21600
    )
      throw Error("This MP4 needs a readable duration under six hours.");
    return Math.max(1, Math.round(video.duration * 1000));
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

function upload(file: File, url: string, onProgress: (pct: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("apikey", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.timeout = 10 * 60 * 1000;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable)
        onProgress(Math.round((e.loaded * 100) / e.total));
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(
            Error(
              "Upload failed. Check your connection and available storage.",
            ),
          );
    xhr.onerror = xhr.ontimeout = () =>
      reject(
        Error("The upload was interrupted. Select the file to try again."),
      );
    const body = new FormData();
    body.append("cacheControl", "0");
    body.append(
      "",
      file.type === "video/mp4"
        ? file
        : new File([file], file.name, { type: "video/mp4" }),
    );
    xhr.send(body);
  });
}

export function ProofPanel({
  projectId,
  guestToken,
  studio = false,
}: ProofTarget & { studio?: boolean }) {
  const [proof, setProof] = useState<Proof | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [draft, setDraft] = useState<ProofNote | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [archive, setArchive] = useState<
    { created: string; notes: ProofNote[] }[] | null
  >(null);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const lastPosition = useRef<{ version: string; seconds: number } | null>(
    null,
  );
  useLayoutEffect(() => {
    const player = video.current;
    const version = proof?.version;
    // Activity hides a visited project without discarding its draft.
    return () => {
      if (!player || !version) return;
      if (player.readyState >= 1)
        lastPosition.current = { version, seconds: player.currentTime };
      if (!player.paused) player.pause();
    };
  }, [proof?.version]);
  const file = useRef<HTMLInputElement>(null);
  const proofVersion = useRef<string | undefined>(undefined);
  const latestRead = useRef(0);
  const target = useCallback(
    (): ProofTarget =>
      projectId ? { projectId } : { guestToken: guestToken! },
    [projectId, guestToken],
  );
  const refresh = useCallback(async () => {
    const request = ++latestRead.current;
    try {
      const result = await readProof(target());
      if (request !== latestRead.current) return;
      if (!result.ok) throw Error(result.message);
      setProof(result.value);
      setLoaded(true);
      setNotice("");
      if (proofVersion.current !== result.value?.version) setDraft(null);
      proofVersion.current = result.value?.version;
    } catch (error) {
      if (request !== latestRead.current) return;
      setNotice(
        error instanceof Error && !error.message.includes("Server Components")
          ? error.message
          : "Couldn’t open the proof. Please try again.",
      );
    }
  }, [target]);
  useEffect(() => {
    void refresh();
    return () => {
      latestRead.current += 1;
    };
  }, [refresh]);
  async function replace(selected: File) {
    if (!projectId || busy) return;
    setBusy(true);
    setNotice("");
    setConfirmRemove(false);
    try {
      const duration = await durationOf(selected);
      const begin = await beginProofUpload(projectId);
      if (!begin.ok) throw Error(begin.message);
      setProgress(0);
      await upload(selected, begin.value.signedUrl, setProgress);
      const result = await publishProof(
        projectId,
        proof?.version || null,
        begin.value.version,
        duration,
      );
      if (!result.ok) throw Error(result.message);
      setArchive(null);
      setArchiveOpen(false);
      setDraft(null);
      await refresh();
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Couldn’t upload your proof.",
      );
    } finally {
      setProgress(null);
      setBusy(false);
      if (file.current) file.current.value = "";
    }
  }
  async function remove() {
    if (!projectId || !proof || busy) return;
    setBusy(true);
    try {
      const result = await publishProof(projectId, proof.version, null, null);
      if (!result.ok) throw Error(result.message);
      setProof(null);
      setArchive(null);
      setArchiveOpen(false);
      setConfirmRemove(false);
      setNotice("");
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Couldn’t remove the proof.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function send() {
    if (!draft || !proof || busy || !draft.body.trim()) return;
    setBusy(true);
    try {
      const result = await writeProofNote(target(), proof.version, draft);
      if (!result.ok) throw Error(result.message);
      setProof({
        ...proof,
        notes: [
          ...proof.notes.filter((n) => n.id !== draft.id),
          { ...draft, body: draft.body.trim() },
        ].sort((a, b) => a.atMs - b.atMs),
      });
      setDraft(null);
      setNotice("Your note was saved.");
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Couldn’t save your note.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function toggleArchive() {
    if (archiveOpen) {
      setArchiveOpen(false);
      return;
    }
    if (!projectId) return;
    setArchiveOpen(true);
    if (!archive) {
      try {
        const result = await archivedProofNotes(projectId);
        if (!result.ok) throw Error(result.message);
        setArchive(result.value);
      } catch {
        setArchiveOpen(false);
        setNotice("Couldn’t load previous notes. Please try again.");
      }
    }
  }
  if (!studio && !proof && !notice) return null;
  return (
    <section
      className={"proof-panel" + (studio ? " proof-admin" : "")}
      aria-label="Review proof"
    >
      <div className="proof-heading">
        <h3>Review proof</h3>
        {proof && <span>Viewing copy</span>}
      </div>
      {proof && (
        <>
          <video
            ref={video}
            className="proof-video"
            controls
            playsInline
            preload="metadata"
            src={proof.url}
            onLoadedMetadata={(event) => {
              const saved = lastPosition.current;
              const player = event.currentTarget;
              if (saved?.version === proof.version && saved.seconds > 0)
                player.currentTime = Math.min(saved.seconds, proof.durationMs / 1000);
            }}
            onError={() =>
              setNotice(
                "Playback stopped. Reload the proof to refresh playback.",
              )
            }
          />
          {proof.notes.length > 0 && (
            <ol className="proof-notes" aria-label="Notes on this cut">
              {proof.notes.map((note) => (
                <li key={note.id}>
                  <button
                    className="proof-time"
                    aria-label={"Jump to " + time(note.atMs)}
                    onClick={() => {
                      if (video.current) {
                        video.current.currentTime = note.atMs / 1000;
                        video.current.pause();
                        video.current.focus();
                      }
                    }}
                  >
                    {time(note.atMs)}
                  </button>
                  <span>{note.body}</span>
                </li>
              ))}
            </ol>
          )}
          {!studio && !draft && (
            <button
              className="quiet-button"
              onClick={() => {
                video.current?.pause();
                setNotice("");
                setDraft({
                  id: crypto.randomUUID(),
                  atMs: Math.min(
                    proof.durationMs,
                    Math.round((video.current?.currentTime || 0) * 1000),
                  ),
                  body: "",
                });
              }}
            >
              Leave a note here
            </button>
          )}
          {draft && (
            <form
              className="proof-form"
              onSubmit={(e) => {
                e.preventDefault();
                void send();
              }}
            >
              <label>
                Note at {time(draft.atMs)}
                <textarea
                  autoFocus
                  maxLength={1000}
                  required
                  value={draft.body}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                  placeholder="What would you like Jake to know?"
                />
              </label>
              <div className="proof-actions">
                <button
                  className="button ink small"
                  disabled={busy || !draft.body.trim()}
                >
                  Save note
                </button>
                <button
                  className="quiet-button"
                  type="button"
                  disabled={busy}
                  onClick={() => setDraft(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </>
      )}
      {studio && (
        <>
          <p className="fine">
            Upload a 720p H.264 MP4 up to 50 MB. Deliver the 4K original through
            your project files link.
          </p>
          <div className="proof-actions">
            <input
              ref={file}
              type="file"
              accept="video/mp4,.mp4"
              hidden
              onChange={(e) => {
                const selected = e.currentTarget.files?.[0];
                if (selected) void replace(selected);
              }}
            />
            <button
              className="button outline small"
              disabled={busy || !loaded}
              onClick={() => file.current?.click()}
            >
              {busy && progress !== null
                ? "Uploading " + progress + "%"
                : proof
                  ? "Replace proof"
                  : "Upload proof"}
            </button>
            {proof && !confirmRemove && (
              <button
                className="quiet-button"
                disabled={busy}
                onClick={() => setConfirmRemove(true)}
              >
                Remove
              </button>
            )}
            {confirmRemove && (
              <>
                <span>Remove this viewing copy?</span>
                <button
                  className="quiet-button"
                  disabled={busy}
                  onClick={() => void remove()}
                >
                  Yes, remove
                </button>
                <button
                  className="quiet-button"
                  onClick={() => setConfirmRemove(false)}
                >
                  Cancel
                </button>
              </>
            )}
            <button
              className="quiet-button"
              aria-expanded={archiveOpen}
              onClick={() => void toggleArchive()}
            >
              Previous notes
            </button>
          </div>
          {progress !== null && (
            <progress aria-label="Proof upload" max={100} value={progress} />
          )}
          {archiveOpen && (
            <div className="proof-archive">
              {!archive
                ? "Loading notes…"
                : !archive.length
                  ? "No notes on earlier cuts."
                  : archive.map((cut, i) => (
                      <div key={i}>
                        <h4>
                          Cut uploaded{" "}
                          {new Date(cut.created).toLocaleDateString()}
                        </h4>
                        <ol className="proof-notes">
                          {cut.notes.map((n) => (
                            <li key={n.id}>
                              <time>{time(n.atMs)}</time>
                              <span>{n.body}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    ))}
            </div>
          )}
        </>
      )}
      {notice && (
        <div className="proof-feedback" role="status">
          {notice}{" "}
          {notice !== "Your note was saved." && (
            <button
              className="quiet-button"
              disabled={busy}
              onClick={() => void refresh()}
            >
              Reload proof
            </button>
          )}
        </div>
      )}
    </section>
  );
}
