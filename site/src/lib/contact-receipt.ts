// Datos del último mensaje de contacto, para mostrarlos en /contacto/gracias.
// Viven sólo en la pestaña del visitante (sessionStorage): nunca van en la URL.

export type ContactReceiptData = {
  name: string;
  email: string;
  phone: string;
  eventType: string;
  eventDate: string;
  city: string;
  message: string;
};

const KEY = "elsaurbina:contacto";
let memory: string | null = null; // respaldo si el navegador bloquea sessionStorage

export function saveReceipt(receipt: ContactReceiptData) {
  memory = JSON.stringify(receipt);
  try {
    sessionStorage.setItem(KEY, memory);
  } catch {
    /* queda en memoria */
  }
}

/** JSON del último envío, o null si no hay. Devuelve texto para que sea estable en useSyncExternalStore. */
export function readReceipt(): string | null {
  if (memory) return memory;
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}
