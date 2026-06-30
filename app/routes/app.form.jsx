import { useState, useEffect } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { getSettings, saveFormFields } from "../lib/settings.server";
import {
  parseFields,
  serializeFields,
  FIELD_TYPES,
  CHOICE_TYPES,
} from "../lib/formFields";

export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  const settings = await getSettings(session.shop);
  return { fields: parseFields(settings.formFields) };
};

export const action = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  const form = await request.formData();
  const raw = form.get("formFields");

  let parsed = [];
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "Invalid form data" };
  }

  // serializeFields normalizes + sanitizes server-side before storing.
  await saveFormFields(session.shop, serializeFields(parsed));
  return { ok: true };
};

// --- small style helpers (native controls; Polaris-polish later) ---
const inputStyle = {
  width: "100%",
  padding: "6px 8px",
  border: "1px solid #c9cccf",
  borderRadius: "6px",
  boxSizing: "border-box",
};
const labelStyle = { fontSize: "12px", color: "#616161", marginBottom: "2px" };

// eslint-disable-next-line react/prop-types
function Labeled({ label, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
      <span style={labelStyle}>{label}</span>
      {children}
    </div>
  );
}

// Client-only unique id generator for React keys. These ids are NEVER read
// from storage — every field gets a fresh one on load and on creation — so two
// fields can never collide on `key`, which previously caused edits to one field
// to bleed into another.
let uidCounter = 0;
function nextUid() {
  uidCounter += 1;
  return "field_" + uidCounter;
}

function newField() {
  return {
    id: nextUid(),
    type: "text",
    name: "",
    label: "",
    required: false,
    placeholder: "",
    cssClass: "",
    options: [],
  };
}

export default function FormBuilderPage() {
  const { fields: initialFields } = useLoaderData();
  const fetcher = useFetcher();
  const shopify = useAppBridge();
  // Assign fresh client-only ids to the loaded fields so React keys are always
  // unique regardless of what's stored. The initializer runs once on mount.
  const [fields, setFields] = useState(() =>
    initialFields.map((f) => ({ ...f, id: nextUid() })),
  );

  const isSaving =
    ["loading", "submitting"].includes(fetcher.state) &&
    fetcher.formMethod === "POST";

  useEffect(() => {
    if (fetcher.data?.ok) shopify.toast.show("Form saved");
  }, [fetcher.data?.ok, shopify]);

  // Apply a function that returns a patch derived from the current field.
  const patchFieldFn = (id, fn) =>
    setFields((fs) => fs.map((f) => (f.id === id ? { ...f, ...fn(f) } : f)));

  // --- field mutators ---
  const patchField = (id, patch) =>
    setFields((fs) => fs.map((f) => (f.id === id ? { ...f, ...patch } : f)));

  const removeField = (id) => setFields((fs) => fs.filter((f) => f.id !== id));

  const moveField = (id, dir) =>
    setFields((fs) => {
      const i = fs.findIndex((f) => f.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= fs.length) return fs;
      const copy = [...fs];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });

  const addField = () => setFields((fs) => [...fs, newField()]);

  // --- option mutators (choice fields) ---
  const addOption = (id) =>
    patchFieldFn(id, (f) => ({
      options: [...f.options, { label: "", value: "" }],
    }));
  const patchOption = (id, idx, patch) =>
    patchFieldFn(id, (f) => ({
      options: f.options.map((o, k) => (k === idx ? { ...o, ...patch } : o)),
    }));
  const removeOption = (id, idx) =>
    patchFieldFn(id, (f) => ({
      options: f.options.filter((_, k) => k !== idx),
    }));

  const save = () =>
    fetcher.submit({ formFields: JSON.stringify(fields) }, { method: "post" });

  return (
    <s-page heading="Configure form">
      <s-section heading="Form fields">
        <s-paragraph>
          Build your contact form. Add any fields you like. The first field of
          type <strong>email</strong> is used as the auto-reply address, so keep
          at least one email field. Field <em>names</em> become the keys stored
          with each submission and the <code>{"{name}"}</code> placeholders you
          can use in the reply email.
        </s-paragraph>

        <s-stack direction="block" gap="base">
          {fields.map((f, index) => (
            <s-box
              key={f.id}
              padding="base"
              borderWidth="base"
              borderRadius="base"
            >
              <div
                style={{ display: "flex", flexDirection: "column", gap: "10px" }}
              >
                {/* Row 1: type / name / label / controls */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "140px 1fr 1fr auto",
                    gap: "10px",
                    alignItems: "end",
                  }}
                >
                  <Labeled label="Type">
                    <select
                      style={inputStyle}
                      value={f.type}
                      onChange={(e) =>
                        patchField(f.id, { type: e.target.value })
                      }
                    >
                      {FIELD_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </Labeled>

                  <Labeled label="Name (key)">
                    <input
                      style={inputStyle}
                      value={f.name}
                      placeholder="e.g. phone_number"
                      onChange={(e) =>
                        patchField(f.id, { name: e.target.value })
                      }
                    />
                  </Labeled>

                  <Labeled label="Label">
                    <input
                      style={inputStyle}
                      value={f.label}
                      onChange={(e) =>
                        patchField(f.id, { label: e.target.value })
                      }
                    />
                  </Labeled>

                  <div style={{ display: "flex", gap: "4px" }}>
                    <button
                      type="button"
                      onClick={() => moveField(f.id, -1)}
                      disabled={index === 0}
                      title="Move up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moveField(f.id, 1)}
                      disabled={index === fields.length - 1}
                      title="Move down"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => removeField(f.id)}
                      title="Remove"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {/* Row 2: placeholder / css class / required */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr auto",
                    gap: "10px",
                    alignItems: "end",
                  }}
                >
                  <Labeled label="Placeholder">
                    <input
                      style={inputStyle}
                      value={f.placeholder}
                      onChange={(e) =>
                        patchField(f.id, { placeholder: e.target.value })
                      }
                    />
                  </Labeled>
                  <Labeled label="CSS class">
                    <input
                      style={inputStyle}
                      value={f.cssClass}
                      placeholder="my-class another-class"
                      onChange={(e) =>
                        patchField(f.id, { cssClass: e.target.value })
                      }
                    />
                  </Labeled>
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={f.required}
                      onChange={(e) =>
                        patchField(f.id, { required: e.target.checked })
                      }
                    />
                    Required
                  </label>
                </div>

                {/* Options editor for choice fields */}
                {CHOICE_TYPES.includes(f.type) && (
                  <div
                    style={{ paddingLeft: "8px", borderLeft: "3px solid #eee" }}
                  >
                    <span style={labelStyle}>Options</span>
                    <s-stack direction="block" gap="small-200">
                      {f.options.map((o, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr auto",
                            gap: "8px",
                          }}
                        >
                          <input
                            style={inputStyle}
                            value={o.label}
                            placeholder="Label"
                            onChange={(e) =>
                              patchOption(f.id, idx, { label: e.target.value })
                            }
                          />
                          <input
                            style={inputStyle}
                            value={o.value}
                            placeholder="Value (optional)"
                            onChange={(e) =>
                              patchOption(f.id, idx, { value: e.target.value })
                            }
                          />
                          <button
                            type="button"
                            onClick={() => removeOption(f.id, idx)}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </s-stack>
                    <div style={{ marginTop: "6px" }}>
                      <button type="button" onClick={() => addOption(f.id)}>
                        + Add option
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </s-box>
          ))}
        </s-stack>

        <div style={{ marginTop: "12px" }}>
          <s-button onClick={addField}>+ Add field</s-button>
        </div>
      </s-section>

      <s-button
        slot="primary-action"
        variant="primary"
        {...(isSaving ? { loading: true } : {})}
        onClick={save}
      >
        Save
      </s-button>
    </s-page>
  );
}

export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};
