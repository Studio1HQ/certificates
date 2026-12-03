import { Brand } from "@/components/Brand";
import { Issuer } from "@/components/Issuer";

export default function Page() {
  return (
    <main className="page">
      <h1 className="title-lockup">
        <Brand label="Studio1 Certification" />
      </h1>
      <Issuer />
    </main>
  );
}
