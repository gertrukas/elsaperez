"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { EVENT_TYPES } from "@/content/data";
import { caretAfterFormat, formatPhone, phoneDigits } from "@/lib/phone";
import { getRecaptchaToken, loadRecaptcha } from "@/lib/recaptcha-client";
import { cn } from "@/lib/utils";

type FieldErrors = Partial<Record<"name" | "email" | "phone" | "eventType" | "eventDate" | "city" | "message", string[]>>;

const initial = { name: "", email: "", phone: "", eventType: "", eventDate: "", city: "", message: "", website: "" };

/** Confirmación de envío: sube la página al inicio y muestra los datos enviados. */
function SentDialog({ data, onClose }: { data: typeof initial; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    // Sin foco previo, al cerrar el navegador no regresa la página hasta el formulario.
    (document.activeElement as HTMLElement | null)?.blur();
    dialog.showModal();
    // El foco inicial cae en "Cerrar"; en pantallas chicas eso ocultaría el título.
    dialog.scrollTop = 0;
    window.scrollTo({ top: 0 });
  }, []);

  const rows = [
    ["Nombre", data.name.trim()],
    ["Correo", data.email.trim()],
    ["Teléfono", data.phone],
    ["Tipo de evento", data.eventType],
    // Mediodía local: evita que la zona horaria recorra la fecha un día.
    ["Fecha", data.eventDate && new Date(`${data.eventDate}T12:00:00`).toLocaleDateString("es-MX", { dateStyle: "long" })],
    ["Ciudad", data.city.trim()],
    ["Mensaje", data.message.trim()],
  ].filter(([, value]) => value);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="sent-title"
      className="card m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto bg-ink p-6 text-secondary backdrop:bg-black/75 sm:p-8"
    >
      <div className="text-center">
        <CheckCircle2 className="mx-auto size-12 text-accent" aria-hidden />
        <h2 id="sent-title" className="mt-4 font-display text-3xl font-semibold">¡Gracias por escribir!</h2>
        <p className="mt-3 text-secondary-muted">
          Recibimos tu mensaje. Te responderemos muy pronto para platicar sobre tu evento.
        </p>
      </div>
      <dl className="mt-6 divide-y divide-accent/15 border-y border-accent/15 text-sm">
        {rows.map(([term, value]) => (
          <div key={term} className="grid gap-1 py-3 sm:grid-cols-[8rem_1fr] sm:gap-4">
            <dt className="text-secondary-muted">{term}</dt>
            <dd className="whitespace-pre-line break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <button type="button" onClick={() => ref.current?.close()} className="btn-primary mx-auto mt-6 flex">
        Cerrar
      </button>
    </dialog>
  );
}

export default function ContactForm({ recaptchaSiteKey }: { recaptchaSiteKey: string }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [sent, setSent] = useState<typeof initial | null>(null);
  const [message, setMessage] = useState("");
  const phoneRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadRecaptcha(recaptchaSiteKey).catch(() => {});
  }, [recaptchaSiteKey]);

  const set = (key: keyof typeof initial) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    if (errors[key as keyof FieldErrors]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  // Formatea el teléfono al escribir o pegar (442 123 4567) y conserva el cursor.
  const onPhone = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const caret = input.selectionStart ?? input.value.length;
    const digitsBefore = phoneDigits(input.value.slice(0, caret)).length;
    const formatted = formatPhone(input.value);
    setValues((v) => ({ ...v, phone: formatted }));
    if (errors.phone) setErrors((er) => ({ ...er, phone: undefined }));
    requestAnimationFrame(() => {
      const pos = caretAfterFormat(formatted, digitsBefore);
      phoneRef.current?.setSelectionRange(pos, pos);
    });
  };

  const validate = (): FieldErrors => {
    const er: FieldErrors = {};
    if (values.name.trim().length < 2) er.name = ["Escribe tu nombre"];
    if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) er.email = ["Escribe un correo válido"];
    if (phoneDigits(values.phone).length !== 10) er.phone = ["Escribe un teléfono a 10 dígitos"];
    if (!values.eventType) er.eventType = ["Elige el tipo de evento"];
    if (values.message.trim().length < 10) er.message = ["Cuéntanos un poco más (mínimo 10 caracteres)"];
    return er;
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) {
      setStatus("error");
      setMessage("Revisa los campos marcados");
      return;
    }
    setStatus("sending");
    setMessage("");
    try {
      const recaptcha = await getRecaptchaToken(recaptchaSiteKey, "contacto");
      const res = await fetch("/api/contacto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, phone: phoneDigits(values.phone), recaptcha }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; fieldErrors?: FieldErrors };
      if (!res.ok) {
        setErrors(data.fieldErrors ?? {});
        setStatus("error");
        setMessage(data.message ?? "No pudimos enviar tu mensaje. Inténtalo de nuevo.");
        return;
      }
      setStatus("idle");
      setSent(values);
      setValues(initial);
    } catch {
      setStatus("error");
      setMessage("No pudimos enviar tu mensaje. Revisa tu conexión e inténtalo de nuevo.");
    }
  };

  const err = (k: keyof FieldErrors) => errors[k]?.[0];
  const label = "mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-secondary-soft";

  return (
    <>
    {sent && <SentDialog data={sent} onClose={() => setSent(null)} />}
    <form onSubmit={onSubmit} noValidate className="card relative grid gap-5 p-6 sm:grid-cols-2 sm:p-8" aria-describedby="form-status">
      {/* Honeypot: invisible para personas. */}
      <div className="absolute -left-[9999px] size-px overflow-hidden" aria-hidden>
        <label htmlFor="website">Sitio web</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" value={values.website} onChange={set("website")} />
      </div>

      <div className="sm:col-span-2">
        <label htmlFor="name" className={label}>Nombre completo</label>
        <input id="name" name="name" autoComplete="name" className="field" value={values.name} onChange={set("name")} maxLength={120} aria-invalid={!!err("name")} aria-describedby={err("name") ? "name-error" : undefined} placeholder="¿Cómo te llamas?" />
        {err("name") && <p id="name-error" className="mt-1.5 text-sm text-red-400">{err("name")}</p>}
      </div>

      <div>
        <label htmlFor="email" className={label}>Correo electrónico</label>
        <input id="email" name="email" type="email" autoComplete="email" inputMode="email" className="field" value={values.email} onChange={set("email")} maxLength={160} aria-invalid={!!err("email")} aria-describedby={err("email") ? "email-error" : undefined} placeholder="tucorreo@ejemplo.com" />
        {err("email") && <p id="email-error" className="mt-1.5 text-sm text-red-400">{err("email")}</p>}
      </div>

      <div>
        <label htmlFor="phone" className={label}>Teléfono</label>
        <input ref={phoneRef} id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" className="field" value={values.phone} onChange={onPhone} maxLength={20} aria-invalid={!!err("phone")} aria-describedby={err("phone") ? "phone-error" : undefined} placeholder="442 000 0000" />
        {err("phone") && <p id="phone-error" className="mt-1.5 text-sm text-red-400">{err("phone")}</p>}
      </div>

      <div>
        <label htmlFor="eventType" className={label}>Tipo de evento</label>
        <select id="eventType" name="eventType" className="field appearance-none" value={values.eventType} onChange={set("eventType")} aria-invalid={!!err("eventType")} aria-describedby={err("eventType") ? "eventType-error" : undefined}>
          <option value="" disabled>Elige una opción</option>
          {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        {err("eventType") && <p id="eventType-error" className="mt-1.5 text-sm text-red-400">{err("eventType")}</p>}
      </div>

      <div>
        <label htmlFor="eventDate" className={label}>Fecha del evento <span className="normal-case tracking-normal text-secondary-muted">(opcional)</span></label>
        <input id="eventDate" name="eventDate" type="date" className="field [color-scheme:dark]" value={values.eventDate} onChange={set("eventDate")} />
      </div>

      <div className="sm:col-span-2">
        <label htmlFor="city" className={label}>Ciudad del evento <span className="normal-case tracking-normal text-secondary-muted">(opcional)</span></label>
        <input id="city" name="city" autoComplete="address-level2" className="field" value={values.city} onChange={set("city")} maxLength={120} placeholder="Ciudad de México" />
      </div>

      <div className="sm:col-span-2">
        <label htmlFor="message" className={label}>Mensaje</label>
        <textarea id="message" name="message" rows={5} className="field resize-y" value={values.message} onChange={set("message")} maxLength={3000} aria-invalid={!!err("message")} aria-describedby={err("message") ? "message-error" : undefined} placeholder="Cuéntanos sobre tu evento, el formato que te interesa (mariachi, orquesta, jazz…) y el número de invitados." />
        {err("message") && <p id="message-error" className="mt-1.5 text-sm text-red-400">{err("message")}</p>}
      </div>

      <div className="flex flex-col gap-4 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-secondary-muted">
          Al enviar aceptas el <Link href="/aviso-privacidad" className="text-accent underline underline-offset-2">aviso de privacidad</Link>.
        </p>
        <button type="submit" className="btn-primary shrink-0" disabled={status === "sending"}>
          {status === "sending" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
          {status === "sending" ? "Enviando…" : "Enviar mensaje"}
        </button>
      </div>

      <p id="form-status" role="alert" className={cn("text-sm sm:col-span-2", status === "error" ? "text-red-400" : "sr-only")}>
        {message}
      </p>
    </form>
    </>
  );
}
