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
- Both quest routes use QuestActivities and shared quest catalogs/validation with existing owner-scoped completion storage; filter completion lists by catalog to keep activities separate without new tables or workflows.
- Journey period charts read the existing protected period function with the period calendar's query key and reuse cycleSummary; this preserves session-cleared caching and avoids invented cycle data or duplicate storage.
- Journey uses six photographic entry buttons and mounts only the selected detail section with a local overview Back action; this keeps personal records off the gallery without changing shared navigation or saved-data integrations. Group saved symptoms and history together; unavailable activity records must not be invented or inferred from unrelated logs.
- n8n research summaries are rewritten by `neutralizeSummary` (src/lib/neutral.ts) in the server function before storage, so prescriptive, diagnostic or predictive wording from n8n never reaches the app; the findings card always shows a "not medical advice" line. Preserve the production event shape and Excel evidence workflow.
- Share symptom icon mapping in SymptomIcon; show SymptomSaved only after addEntry resolves, so visual acknowledgement never implies n8n delivery or an unsaved entry.
- Use the shared SYMPTOMS list for selection, tracking, and both persistence and n8n validators so new symptoms follow the same save/delivery flow.
- Period records use a separate owner-only table and protected functions with a user-session-cleared Query cache; keep period logging independent of the symptom/n8n evidence workflow. Cycle calculations use consecutive logged flow days and explicit start markers, with recent observed ranges for uncertain estimates rather than a fixed cycle assumption.
- Nutrition preferences use a shared client/server Zod schema and protected functions deriving ownership from the session; plan history is read through protected functions, and generation goes only through the protected requestNutritionPlan server function (n8n nutrition planner), which checks the preference exists for the session user. Keep tracker logs temporary, questionnaire labels separate from symptom labels, and region blank until verified workbook mapping is supplied. Future privileged plan generation/review must verify preference ownership before writing, never trust an input user ID.

- Food Wellness uses four questionnaire sections and a five-meal default; preserve hidden legacy food, activity, preparation-time, budget and goal values on edits and supply valid legacy defaults for new records so the unchanged storage schema and n8n contract remain compatible.
- Share grouped sidebar navigation between desktop and the mobile drawer; keep unavailable dashboard features non-navigable. Daily Check-ins at /track unifies symptom selection, gallery information and wellness questions; legacy /check-in and /symptoms redirect there, while history remains separate.
- Reuse SymptomChoices for logging and history edits to preserve photos/icons; multi-selection saves through addEntry once per symptom and removes successful choices before retries to prevent duplicates after partial failures.
- Scope the balanced SymptomChoices presentation to Daily Check-ins through its optional balanced prop so history editing keeps its existing layout.
- Render shared BackButton on every page with history-only Back, disabled without prior history, and a separate dashboard Link; this preserves browser navigation without silent fallback redirects. The shared sidebar Home Link opens the signed-in welcome page.
- Period logging uses one range-entry action and calendar-selected daily editing; retain hidden pain and symptom values on edits so simplified controls never erase saved details.
- Health Reports use private owner-folder storage and protected server functions with signature/type/size validation and failed-metadata cleanup; signed links last 60 seconds so medical files never require public access.
- Successful doctor-summary responses are saved to doctor_visit_summaries without changing the n8n contract; wellness_summaries allows a null doctor reference, validates the owner of any supplied reference and every report, requires saved current consent on insert and preserves unique owner/request IDs and immutable content to prevent cross-user writes.
- Wellness Summary uses a separate protected wellness-records query without fetching doctor summaries; consent is persisted in wellness_ai_consents with database timestamps and version checks, and generation succeeds only after an owner/request-scoped evaluated summary reads back from storage, preventing false save acknowledgements.
