import type { Project } from "@/lib/studio";

export function DeliveryFields({ project }: { project?: Project }) {
  return (
    <>
      <div className="two-fields">
        <label className="field">
          Photo delivery link
          <input
            name="photos"
            type="url"
            maxLength={2000}
            defaultValue={project?.photo_link ?? ""}
          />
        </label>
        <label className="field">
          Video delivery link
          <input
            name="video"
            type="url"
            maxLength={2000}
            defaultValue={project?.video_link ?? ""}
          />
        </label>
      </div>
      <details open={project?.nas_link ? true : undefined}>
        <summary>Use a combined project folder</summary>
        <label className="field">
          Project files link
          <input
            name="files"
            type="url"
            maxLength={2000}
            defaultValue={project?.nas_link ?? ""}
          />
        </label>
      </details>
    </>
  );
}
