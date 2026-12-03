import Link from "next/link";
import { TemplateUpload } from "@/components/organiser/TemplateUpload";
import { listTemplates } from "@/lib/data";

export const metadata = { title: "Templates" };

export default async function TemplatesPage() {
  const templates = await listTemplates();

  return (
    <>
      <div className="o-head">
        <div>
          <h1>Certificate templates</h1>
          <p>Upload your own design, then place the participant name, event, dates, ID, verification hash and QR code on it.</p>
        </div>
      </div>

      <div className="o-split o-split-even">
        <section className="o-card">
          <header className="o-card-head">
            <h2>Upload a design</h2>
            <p>Design the certificate anywhere (Figma, Canva, Illustrator) and leave space for the details. You&apos;ll position them next.</p>
          </header>
          <TemplateUpload />
        </section>

        <section className="o-card">
          <header className="o-card-head">
            <h2>How it works</h2>
          </header>
          <ol className="o-howto">
            <li>
              <strong>Upload</strong> your design as a high-resolution image.
            </li>
            <li>
              <strong>Drag the placeholders</strong> onto it, such as <code>{"{name}"}</code>, <code>{"{event}"}</code>,{" "}
              <code>{"{issue_date}"}</code>, <code>{"{id}"}</code>, <code>{"{hash}"}</code> and the QR code, and style each one.
            </li>
            <li>
              <strong>Choose the template</strong> on any event. Every certificate for it is generated from your design.
            </li>
          </ol>
          <p className="o-note">Without a template, events use the Studio1 design.</p>
        </section>
      </div>

      <h2 className="o-section-title">
        Your templates <span>{templates.length}</span>
      </h2>
      {templates.length ? (
        <section className="o-templates">
          {templates.map((t) => (
            <Link key={t.id} href={`/organiser/templates/${t.id}`} className="o-template-card">
              <span className="o-template-thumb" style={{ aspectRatio: `${t.width} / ${t.height}` }}>
                <img src={t.imageUrl} alt="" loading="lazy" />
              </span>
              <strong>{t.name}</strong>
              <small>
                {t.fields.length} placeholders · {t.events ? `used by ${t.events} ${t.events === 1 ? "event" : "events"}` : "not used yet"}
              </small>
            </Link>
          ))}
        </section>
      ) : (
        <p className="o-card o-empty">No templates yet. Upload your first design above.</p>
      )}
    </>
  );
}
