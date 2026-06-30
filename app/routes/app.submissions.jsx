import { useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { listSubmissions } from "../lib/submissions.server";

/**
 * LOADER — list this shop's contact submissions, newest first.
 * Each row's `data` column is a JSON string of all answered fields; we parse
 * it here so the component can render whatever fields the merchant configured.
 */
export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  const rows = await listSubmissions(session.shop);

  const submissions = rows.map((r) => {
    let answers = {};
    try {
      answers = JSON.parse(r.data || "{}");
    } catch {
      answers = {};
    }
    return {
      id: r.id,
      email: r.email,
      createdAt: r.createdAt,
      replied: r.replied,
      replyError: r.replyError,
      answers,
    };
  });

  return { submissions };
};

function formatValue(value) {
  if (Array.isArray(value)) return value.join(", ");
  return value == null || value === "" ? "—" : String(value);
}

export default function SubmissionsPage() {
  const { submissions } = useLoaderData();

  return (
    <s-page heading="Contact submissions">
      <s-section>
        {submissions.length === 0 ? (
          <s-paragraph>
            No submissions yet. Add the “Contact form” block to a page in your
            theme and submit a test message.
          </s-paragraph>
        ) : (
          <s-stack direction="block" gap="base">
            {submissions.map((s) => (
              <s-box
                key={s.id}
                padding="base"
                borderWidth="base"
                borderRadius="base"
              >
                <s-stack direction="block" gap="small-200">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                    }}
                  >
                    <s-text>
                      <strong>{s.email || "(no email)"}</strong>
                    </s-text>
                    <s-text tone="subdued">
                      {new Date(s.createdAt).toLocaleString()}{" "}
                      {s.replied
                        ? "· ✅ replied"
                        : s.replyError
                          ? "· ⚠️ " + s.replyError
                          : ""}
                    </s-text>
                  </div>

                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <tbody>
                      {Object.entries(s.answers).map(([key, value]) => (
                        <tr key={key}>
                          <td
                            style={{
                              padding: "4px 8px",
                              verticalAlign: "top",
                              color: "#616161",
                              whiteSpace: "nowrap",
                              width: "1%",
                            }}
                          >
                            {key}
                          </td>
                          <td style={{ padding: "4px 8px" }}>
                            {formatValue(value)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </s-stack>
              </s-box>
            ))}
          </s-stack>
        )}
      </s-section>
    </s-page>
  );
}

export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};
