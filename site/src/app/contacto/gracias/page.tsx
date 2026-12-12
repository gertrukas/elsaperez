import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import ContactReceipt from "@/components/ContactReceipt";

export const metadata: Metadata = {
  title: "Recibimos tu mensaje",
  alternates: { canonical: "/contacto/gracias" },
  robots: { index: false, follow: true },
};

/** Confirmación del formulario de contacto con los datos enviados. */
export default function GraciasPage() {
  return (
    <section className="section">
      <div className="container-site">
        <div className="mx-auto max-w-2xl">
          <div className="text-center">
            <CheckCircle2 className="mx-auto size-12 text-accent" aria-hidden />
            <h1 className="mt-4 font-display text-4xl font-semibold text-secondary md:text-5xl">Recibimos tu mensaje</h1>
            <p className="mt-4 text-secondary-muted">
              ¡Gracias por escribir! Te responderemos muy pronto para platicar sobre tu evento.
            </p>
          </div>
          <div className="card mt-8 p-6 sm:p-8">
            <h2 className="mb-3 font-display text-2xl font-semibold">Lo que nos enviaste</h2>
            <ContactReceipt />
          </div>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/" className="btn-primary">Volver al inicio</Link>
            <Link href="/contacto" className="btn-outline">Enviar otro mensaje</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
