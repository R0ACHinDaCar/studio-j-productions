"use client";

import { useEffect, useRef, useState } from "react";
import { maxCoverBytes, maxCoverSide } from "@/lib/cover";
import { projectCoverHref, type Project } from "@/lib/studio";

const maxSourceBytes = 24 * 1024 * 1024;

async function resizePhoto(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    !file.size ||
    file.size > maxSourceBytes
  )
    throw Error("Choose a JPG, PNG or WebP photo up to 24 MB.");
  const image = new Image();
  const src = URL.createObjectURL(file);
  try {
    image.src = src;
    await image.decode();
    const scale = Math.min(
      1,
      maxCoverSide / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw Error();
    context.fillStyle = "#f6f4ed";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.86, 0.72, 0.55, 0.36]) {
      const result = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality),
      );
      if (result && result.size <= maxCoverBytes)
        return new File([result], "cover.jpg", { type: "image/jpeg" });
    }
    throw Error();
  } catch {
    throw Error(
      "This photo couldn’t be prepared. Try a smaller JPG, PNG or WebP.",
    );
  } finally {
    URL.revokeObjectURL(src);
  }
}

export function CoverField({
  project,
  onChange,
}: {
  project?: Project;
  onChange: (file: File | null, preparing: boolean) => void;
}) {
  const [selected, setSelected] = useState<File | null>(null);
  const [remove, setRemove] = useState(false);
  const [preview, setPreview] = useState("");
  const [feedback, setFeedback] = useState("");
  const serial = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const current = project ? projectCoverHref(project) : null;
  useEffect(() => {
    if (!selected) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(selected);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [selected]);
  useEffect(
    () => () => {
      serial.current++;
    },
    [],
  );
  const src = preview || (!remove && current);
  return (
    <div className="field project-cover-field">
      <label htmlFor="project-cover-input">Cover photo</label>
      {src && (
        <img
          className="cover-preview"
          src={src}
          alt="Project cover preview"
          referrerPolicy="no-referrer"
        />
      )}
      <input
        id="project-cover-input"
        type="file"
        ref={input}
        accept="image/jpeg,image/png,image/webp"
        aria-describedby="cover-help"
        onChange={async (e) => {
          const element = e.currentTarget;
          const file = element.files?.[0];
          const job = ++serial.current;
          element.setCustomValidity("");
          setSelected(null);
          setRemove(false);
          onChange(null, !!file);
          if (!file) {
            setFeedback("");
            return;
          }
          setFeedback("Preparing photo…");
          try {
            const photo = await resizePhoto(file);
            if (job !== serial.current) return;
            setSelected(photo);
            onChange(photo, false);
            setFeedback("");
          } catch (error) {
            if (job !== serial.current) return;
            const message =
              error instanceof Error ? error.message : "Choose another photo.";
            element.setCustomValidity(message);
            setFeedback(message);
            onChange(null, false);
          }
        }}
      />
      <small id="cover-help">JPG, PNG or WebP up to 24 MB.</small>
      {feedback && <small role="status">{feedback}</small>}
      {(selected || feedback) && (
        <button
          className="quiet-button"
          type="button"
          onClick={() => {
            serial.current++;
            if (input.current) {
              input.current.value = "";
              input.current.setCustomValidity("");
            }
            setSelected(null);
            setFeedback("");
            onChange(null, false);
          }}
        >
          Cancel photo selection
        </button>
      )}
      {current && !selected && !feedback && (
        <label className="share-option">
          <input
            type="checkbox"
            name="removeCover"
            checked={remove}
            onChange={(e) => setRemove(e.target.checked)}
          />{" "}
          Remove current photo
        </label>
      )}
    </div>
  );
}
