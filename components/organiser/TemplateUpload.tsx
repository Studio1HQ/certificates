"use client";

import { useActionState, useState } from "react";
import { uploadTemplate } from "@/app/organiser/actions";
import { Message, Submit } from "@/components/organiser/forms";

// Uploads a certificate design. The browser measures the image so placeholders can be positioned exactly.
export function TemplateUpload() {
  const [state, action] = useActionState(uploadTemplate, null);
  const [file, setFile] = useState<{ name: string; url: string; width: number; height: number } | null>(null);
  const [over, setOver] = useState(false);
  const [problem, setProblem] = useState("");

  function read(f: File | undefined) {
    setProblem("");
    if (!f) return setFile(null);
    if (!["image/png", "image/jpeg", "image/webp"].includes(f.type)) {
      setFile(null);
      return setProblem("Use a PNG, JPG or WebP image. Export PDFs as PNG first.");
    }
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => setFile({ name: f.name, url, width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => setProblem("That image couldn't be read.");
    img.src = url;
  }

  return (
    <form action={action} className="o-form">
      <label className="o-field">
        <span>Template name</span>
        <input className="o-input" name="name" placeholder="e.g. Hackathon 2027 · Winners" required />
      </label>

      <label
        className={`o-drop o-drop-tall${over ? " is-over" : ""}${file ? " has-file" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const input = e.currentTarget.querySelector("input");
          if (input && e.dataTransfer.files.length) {
            input.files = e.dataTransfer.files;
            read(e.dataTransfer.files[0]);
          }
        }}
      >
        <input type="file" name="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => read(e.target.files?.[0])} />
        {file ? (
          <>
            <img src={file.url} alt="" className="o-drop-thumb" />
            <strong>{file.name}</strong>
            <small>
              {file.width} × {file.height}px{file.width < 1600 ? " · use 1600px or wider for sharp prints" : " · ready to upload"}
            </small>
          </>
        ) : (
          <>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 15V4m0 0L8 8m4-4l4 4M5 14v3a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-3" />
            </svg>
            <strong>Drop your certificate design here</strong>
            <small>PNG, JPG or WebP · up to 8 MB · leave the name, date and ID areas blank</small>
          </>
        )}
      </label>

      <input type="hidden" name="width" value={file?.width ?? ""} />
      <input type="hidden" name="height" value={file?.height ?? ""} />

      {problem ? <p className="o-msg o-msg-error">{problem}</p> : null}
      <div className="o-form-foot">
        <Message state={state} />
        <Submit pending="Uploading…">Upload &amp; place fields</Submit>
      </div>
    </form>
  );
}
