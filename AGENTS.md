<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- App data and the mock session live in React context (`src/lib/store.tsx`); auth goes through the `AuthProvider` interface in `src/lib/auth.ts` so a real provider can replace the mock.
- Signed-in pages live under the `_authenticated` pathless layout, which redirects to the login at `/` without a session.
- Symptom delivery is coordinated in AppProvider, with shared indicators on history and dashboard; keep receipt state separate from symptom inputs so retries cannot create local duplicate entries. Edits resend real entries and are disabled during delivery to avoid stale receipts.
- n8n research summaries are rewritten by `neutralizeSummary` (src/lib/neutral.ts) in the server function before storage, so prescriptive, diagnostic or predictive wording from n8n never reaches the app; the findings card always shows a "not medical advice" line.
