/** Quién puede ver y contestar el inbox WhatsApp Cloud. Nadie más. */

const WHATSAPP_INBOX_STAFF = [
  {
    name: "José Ricardo Briseño Amieva",
    email: "brisenoamieva@gmail.com",
    userId: "73e9a159-e464-42b5-a29d-51c678e83813",
  },
  {
    name: "Gustavo Reyes",
    email: "gkperformancehub@gmail.com",
    userId: "4a6830ec-1c5b-4f57-a10e-dfa48acd6196",
  },
] as const;

export function canAccessWhatsAppInbox(user: {
  id?: string | null;
  email?: string | null;
}) {
  const email = user.email?.trim().toLowerCase();
  return WHATSAPP_INBOX_STAFF.some((person) => {
    if (person.userId && user.id && person.userId === user.id) return true;
    return Boolean(email) && person.email === email;
  });
}
