import Link from "next/link";
import { notFound } from "next/navigation";
import { TemplateEditor } from "@/components/organiser/TemplateEditor";
import { getTemplate } from "@/lib/data";

export const metadata = { title: "Edit template" };

export default async function TemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const template = await getTemplate(Number((await params).id));
  if (!template) notFound();

  return (
    <>
      <Link href="/organiser/templates" className="o-back">
        ← Templates
      </Link>
      <TemplateEditor template={template} />
    </>
  );
}
