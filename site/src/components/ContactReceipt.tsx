"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { readReceipt, type ContactReceiptData } from "@/lib/contact-receipt";

const subscribe = () => () => {};

/** Datos que el visitante acaba de enviar. Sin envío previo regresa al formulario. */
export default function ContactReceipt() {
  const router = useRouter();
  // undefined: aún en el servidor o hidratando; null: no hay envío.
  const raw = useSyncExternalStore<string | null | undefined>(subscribe, readReceipt, () => undefined);

  useEffect(() => {
    if (raw === null) router.replace("/contacto");
    // "instant" evita el desplazamiento suave global: la confirmación se ve de inmediato.
    else if (raw) window.scrollTo({ top: 0, behavior: "instant" });
  }, [raw, router]);

  if (!raw) return null;
  const data = JSON.parse(raw) as ContactReceiptData;
  const rows = [
    ["Nombre", data.name],
    ["Correo", data.email],
    ["Teléfono", data.phone],
    ["Tipo de evento", data.eventType],
    // Mediodía local: evita que la zona horaria recorra la fecha un día.
    ["Fecha", data.eventDate && new Date(`${data.eventDate}T12:00:00`).toLocaleDateString("es-MX", { dateStyle: "long" })],
    ["Ciudad", data.city],
    ["Mensaje", data.message],
  ].filter(([, value]) => value);

  return (
    <dl className="divide-y divide-accent/15">
      {rows.map(([term, value]) => (
        <div key={term} className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <dt className="text-sm text-secondary-muted">{term}</dt>
          <dd className="min-w-0 whitespace-pre-line break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
