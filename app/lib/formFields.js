/**
 * Form-field configuration: defaults, validation, normalization.
 *
 * NOTE: this is a plain (non-".server") module on purpose. It contains only
 * pure logic — no database access, no secrets — so it can be safely imported
 * by BOTH the server (loader/action) and the browser (the builder UI). If we
 * named it ".server.js", the bundler would strip it from the client and the
 * builder page would crash at render.
 */

// Field types the builder supports.
export const FIELD_TYPES = [
  "text",
  "email",
  "tel",
  "textarea",
  "select",
  "radio",
  "checkbox",
];

export const CHOICE_TYPES = ["select", "radio", "checkbox"];

// Valid HTML name / storage key: letters, digits, _ and -, not starting with a digit.
const NAME_RE = /^[a-zA-Z_][a-zA-Z0-9_-]*$/;

function randomId() {
  return "f_" + Math.random().toString(36).slice(2, 9);
}

// Build a normalized field object with all keys present.
function field(partial) {
  return {
    id: partial.id || partial.name || randomId(),
    type: FIELD_TYPES.includes(partial.type) ? partial.type : "text",
    name: partial.name || "",
    label: partial.label || "",
    required: Boolean(partial.required),
    placeholder: partial.placeholder || "",
    cssClass: partial.cssClass || "",
    options: Array.isArray(partial.options) ? partial.options : [],
  };
}

/**
 * The default form for shops that haven't customized yet: Name, Email, Message.
 * Every field is fully editable — none are locked. The reply-to address is
 * taken from the first field of type "email" at submit time.
 */
export function defaultFields() {
  return [
    field({ type: "text", name: "name", label: "Name" }),
    field({ type: "email", name: "email", label: "Email", required: true }),
    field({ type: "textarea", name: "message", label: "Message" }),
  ];
}

// Turn an arbitrary label into a safe field name.
export function slugifyName(value) {
  const slug = String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return NAME_RE.test(slug) ? slug : "field_" + randomId();
}

function sanitizeOptions(options) {
  return options
    .map((o) => ({
      label: String(o?.label ?? "").trim(),
      value: String(o?.value ?? o?.label ?? "").trim(),
    }))
    .filter((o) => o.label !== "" || o.value !== "");
}

/**
 * Normalize + validate a raw field array (e.g. from the admin builder).
 * - whitelists types
 * - ensures valid, unique field names (slugifies as needed)
 * - sanitizes choice-field options
 * Always returns a safe, complete array.
 */
export function normalizeFields(raw) {
  const input = Array.isArray(raw) ? raw : [];
  const used = new Set();
  const out = [];

  for (const item of input) {
    const f = field(item);

    let name = NAME_RE.test(f.name) ? f.name : slugifyName(f.label || f.name);
    while (used.has(name)) name = name + "_2";
    used.add(name);
    f.name = name;
    f.id = f.id || name;

    f.options = CHOICE_TYPES.includes(f.type) ? sanitizeOptions(f.options) : [];

    out.push(f);
  }

  return out;
}

/** Parse the stored JSON string into a field array, falling back to defaults. */
export function parseFields(stored) {
  if (!stored) return defaultFields();
  try {
    const parsed = JSON.parse(stored);
    const normalized = normalizeFields(parsed);
    return normalized.length ? normalized : defaultFields();
  } catch {
    return defaultFields();
  }
}

/** Serialize a field array to a JSON string for storage. */
export function serializeFields(fields) {
  return JSON.stringify(normalizeFields(fields));
}
