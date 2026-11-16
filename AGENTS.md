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

- The user's external Supabase project permanently stores profiles, symptom entries, daily check-ins, and quest completions. Private reads/writes use protected TanStack server functions in `src/lib/data.functions.ts`; derive `userId` from `requireSupabaseAuth`, never from client input.
- Email/password auth lives at `/auth`, with public password recovery at `/reset-password`. Signed-in pages use the `_authenticated/route.tsx` gate; the single root auth-state listener keeps identity fresh and `src/start.ts` attaches bearer tokens to server functions.
- AppProvider coordinates saved data and symptom delivery, with shared indicators on history and dashboard; keep receipt state separate from symptom inputs so retries cannot create duplicate entries. Edits resend real entries and are disabled during delivery to avoid stale receipts.
- Daily check-ins, wellness quests, and My Meno Journey use the same saved-data provider and existing calm design; quests have no points, streaks, or gamification.
- n8n research summaries are rewritten by `neutralizeSummary` (src/lib/neutral.ts) in the server function before storage, so prescriptive, diagnostic or predictive wording from n8n never reaches the app; the findings card always shows a "not medical advice" line. Preserve the production event shape and Excel evidence workflow.
- Share symptom icon mapping in SymptomIcon; show SymptomSaved only after addEntry resolves, so visual acknowledgement never implies n8n delivery or an unsaved entry.
- Use the shared SYMPTOMS list for selection, tracking, and both persistence and n8n validators so new symptoms follow the same save/delivery flow.
- Period records use a separate owner-only table and protected functions with a user-session-cleared Query cache; keep period logging independent of the symptom/n8n evidence workflow. Cycle calculations use consecutive logged flow days and explicit start markers, with recent observed ranges for uncertain estimates rather than a fixed cycle assumption.
- Nutrition storage uses owner-only preferences and read/delete-only user access to plans; privileged plan generation and review must verify session ownership of the preference record before writing, never trust an input user ID. The workspace remains temporary until wired to protected functions and approved meal workflows; keep questionnaire labels separate from symptom-tracker labels.
