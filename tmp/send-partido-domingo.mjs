/**
 * Hábito domingo: plantilla partido_domingo → step=rendimiento.
 * Uso:
 *   node tmp/send-partido-domingo.mjs dry-run
 *   node tmp/send-partido-domingo.mjs test
 *   node tmp/send-partido-domingo.mjs all [limit]
 */
import fs from "fs";
import { createClient } from "@supabase/supabase-js";

const mode = String(process.argv[2] || "dry-run").toLowerCase();
const LIMIT = process.argv[3] ? Math.max(1, Number(process.argv[3]) || 0) : null;
const SEND_GAP_MS = 700;
const TEMPLATE = "partido_domingo";
const LANG = "es_MX";
const TEST_PHONE = "524421556155";
const registryPath = "tmp/partido-domingo-send-registry.json";

const env = Object.fromEntries(
  fs
    .readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [
        l.slice(0, i).trim(),
        l.slice(i + 1).trim().replace(/^["']|["']$/g, ""),
      ];
    }),
);

const token = env.WHATSAPP_CLOUD_TOKEN;
const phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID;
const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

function last10(v) {
  const d = String(v || "").replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : "";
}
function toE164(v) {
  const d = String(v || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.length === 10) return `52${d}`;
  if (d.startsWith("52")) return d;
  return d;
}
function firstName(full) {
  const raw = String(full || "").trim();
  if (!raw || raw.includes("@")) return "Hola";
  const part = raw.split(/\s+/)[0];
  if (!part || part.length < 2) return "Hola";
  return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
}
function shortPlayer(full) {
  const parts = String(full || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "tu jugador";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1]}`;
}
function rendimientoLink(code) {
  const next = `/fut/tutor?claim_code=${code}&step=rendimiento`;
  return `https://www.mificha.mx/fut/entrar?next=${encodeURIComponent(next)}&utm_source=habit&utm_medium=whatsapp&utm_campaign=partido_domingo`;
}
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const roster = JSON.parse(
  await (await admin.storage.from("mificha-ops").download("families/roster.json")).data.text(),
);
const codesMap = JSON.parse(
  await (await admin.storage.from("mificha-ops").download("visorias/public-codes.json")).data.text(),
);
const regs = [];
for (let from = 0; ; from += 1000) {
  const { data, error } = await admin
    .from("visoria_registrations")
    .select("id, guardian_name, guardian_phone")
    .range(from, from + 999);
  if (error) throw new Error(error.message);
  regs.push(...(data || []));
  if (!data || data.length < 1000) break;
}
const regById = new Map(regs.map((r) => [r.id, r]));
const codeToRegId = new Map(
  Object.entries(codesMap).map(([id, code]) => [String(code).toUpperCase(), id]),
);

const claimed = roster.filter(
  (c) =>
    c.guardian_user_id &&
    !String(c.guardian_user_id).startsWith("pending:") &&
    !c.merged_into_child_id &&
    c.public_code,
);

const byPhone = new Map();
for (const c of claimed) {
  const code = String(c.public_code).toUpperCase();
  const reg = regById.get(codeToRegId.get(code) || "") || null;
  const phoneRaw = c.guardian_phone || reg?.guardian_phone || "";
  const phone10 = last10(phoneRaw);
  if (!phone10) continue;
  if (!byPhone.has(phone10)) {
    byPhone.set(phone10, {
      phone_e164: toE164(phoneRaw),
      guardian_first: firstName(reg?.guardian_name || ""),
      player_short: shortPlayer(c.player_name),
      code,
      link: rendimientoLink(code),
    });
  }
}

let audience = [...byPhone.values()].sort((a, b) =>
  a.phone_e164.localeCompare(b.phone_e164),
);
if (LIMIT != null) audience = audience.slice(0, LIMIT);

console.log(
  JSON.stringify(
    {
      mode,
      template: TEMPLATE,
      unique_phones: audience.length,
      sample: audience.slice(0, 3),
    },
    null,
    2,
  ),
);

if (mode === "dry-run") process.exit(0);

if (!token || !phoneNumberId) {
  console.error("Faltan WHATSAPP_CLOUD_TOKEN o WHATSAPP_PHONE_NUMBER_ID");
  process.exit(1);
}

async function sendOne(row) {
  const body = {
    messaging_product: "whatsapp",
    to: row.phone_e164,
    type: "template",
    template: {
      name: TEMPLATE,
      language: { code: LANG },
      components: [
        {
          type: "body",
          parameters: [
            { type: "text", text: row.guardian_first },
            { type: "text", text: row.player_short },
            { type: "text", text: row.link },
          ],
        },
      ],
    },
  };
  const res = await fetch(
    `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );
  const json = await res.json();
  return {
    ok: res.ok,
    status: res.status,
    message_id: json.messages?.[0]?.id || null,
    error: json.error?.message || null,
  };
}

let registry = {
  campaign: "partido_domingo",
  started_at: new Date().toISOString(),
  sends: [],
};
if (fs.existsSync(registryPath)) {
  registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));
}
const already = new Set(
  (registry.sends || []).filter((s) => s.ok).map((s) => s.phone_e164),
);

const queue =
  mode === "test"
    ? [
        {
          phone_e164: TEST_PHONE,
          guardian_first: "Ricardo",
          player_short: "Diego",
          code: "MF-TEST",
          link: rendimientoLink("MF-TEST"),
        },
      ]
    : audience.filter((a) => !already.has(a.phone_e164));

let ok = 0;
let fail = 0;
for (let i = 0; i < queue.length; i++) {
  const row = queue[i];
  const result = await sendOne(row);
  registry.sends.push({ at: new Date().toISOString(), ...row, ...result });
  if (result.ok) ok += 1;
  else fail += 1;
  if ((i + 1) % 20 === 0 || i === queue.length - 1) {
    fs.writeFileSync(registryPath, JSON.stringify(registry, null, 2), "utf8");
    console.log(JSON.stringify({ progress: `${i + 1}/${queue.length}`, ok, fail, last: result }));
  }
  if (i < queue.length - 1) await sleep(SEND_GAP_MS);
}

registry.finished_at = new Date().toISOString();
registry.summary = { attempted: queue.length, ok, fail };
fs.writeFileSync(registryPath, JSON.stringify(registry, null, 2), "utf8");
console.log(JSON.stringify({ done: true, ...registry.summary }, null, 2));
