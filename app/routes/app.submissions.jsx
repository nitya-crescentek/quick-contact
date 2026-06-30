import { useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { listSubmissions } from "../lib/submissions.server";

/**
 * LOADER — list this shop's contact submissions, newest first.
 */
export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  const submissions = await listSubmissions(session.shop);
  return { submissions };
};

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
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid #ddd" }}>
                <th style={{ padding: "8px" }}>Date</th>
                <th style={{ padding: "8px" }}>Name</th>
                <th style={{ padding: "8px" }}>Email</th>
                <th style={{ padding: "8px" }}>Message</th>
                <th style={{ padding: "8px" }}>Replied</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map((s) => (
                <tr key={s.id} style={{ borderBottom: "1px solid #f0f0f0" }}>
                  <td style={{ padding: "8px", whiteSpace: "nowrap" }}>
                    {new Date(s.createdAt).toLocaleString()}
                  </td>
                  <td style={{ padding: "8px" }}>{s.name || "—"}</td>
                  <td style={{ padding: "8px" }}>{s.email}</td>
                  <td style={{ padding: "8px" }}>{s.message || "—"}</td>
                  <td style={{ padding: "8px" }}>
                    {s.replied ? (
                      "✅"
                    ) : s.replyError ? (
                      <span title={s.replyError} style={{ color: "#b22" }}>
                        ⚠️ {s.replyError}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </s-section>
    </s-page>
  );
}

export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};
