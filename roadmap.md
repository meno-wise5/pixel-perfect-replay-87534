# Supabase connection

# Periods Calendar and shared navigation

- [x] Rename calendar navigation and heading; replace mode options with Log a Period; remove pain/symptom controls without changing saved fields or storage.
- [x] Show shared history Back and dashboard link on every page; retain Vaginal Dryness recommendation unchanged.
- [x] All 213 tests pass; isolated desktop/phone checks verify range logging, preserved history, dashboard navigation and history Back with no overflow or runtime errors. Public dashboard access correctly requests sign-in.
- [ ] Live signed-in calendar save/reload verification — blocked by external unmanaged Supabase with no available test session.

# Remove redundant sections

- [x] Remove dashboard-only symptom trends and Nutrition Food & Water interface; retain cards, Preferences, Plan History and all saved-data integrations.
- [x] Eleven nutrition regression tests pass; isolated desktop/phone checks confirm retained cards, tab switching and no horizontal overflow; preview builds cleanly.

# Wellness and symptom quests

- [x] Add five wellness and ten symptom quests using shared cards and unchanged completion storage; connect sidebar/dashboard access.
- [x] All 208 tests pass; isolated desktop/phone checks confirm equal cards and completion display without confirmation prompts.
- [ ] Live signed-in quest save/reload verification — blocked: external unmanaged Supabase has no available test session.

# Separate AI processing agreement button

- [x] Separate checkbox selection from saving agreement; add explicit save and withdrawal buttons without changing consent storage or n8n.
- [x] All six consent control regression tests pass and preview build is clean; live external-account verification remains unavailable without a test session.

# Wellness consent verification mismatch

- [x] Inspect saved consent, real authenticated preview responses, column types, primary key and owner policies.
- [x] Locate rejection: server logs show three n8n 403 responses; the authenticated preview and owner-scoped database read confirm granted=true, version 2026-11-20.v1 and timestamp 2026-11-20T19:03:54.409493Z. Authenticated SELECT/INSERT/UPDATE grants and owner RLS are intact.
- [ ] Inspect the existing n8n Wellness Summary workflow and correct only the exact consent-check mismatch — blocked: n8n access declined; requested a redacted workflow export instead.
- [ ] Test the corrected workflow with the authenticated user — blocked: no workflow access or external Supabase test session. No real grant/withdrawal changes made to the user's consent.
- [x] All 18 focused regression tests pass: grant, withdrawal, exact webhook metadata, version mismatch and fresh stored-consent verification. These use mocked sessions/storage, not live n8n or authenticated end-to-end execution.

# Final Wellness Summary refinements

- [x] Inspect actual summary constraints; add private versioned consent persistence without changing existing ownership policies.
- [x] Refine description, consent grant/withdraw controls, saved-summary previews and View Summary; generation checks saved consent and confirms an evaluated stored row before success.
- [x] Make doctor_summary_id nullable and optional as approved; preserve column, FK, authentication, RLS and same-owner validation for any supplied doctor reference and every report; require current stored consent for new summary inserts.
- [x] Run regression tests and isolated phone/desktop consent and View Summary checks; verify real signed-out redirection, nullable column and unchanged owner RLS. No real signed-in generation claimed.
- [ ] Verify n8n independently checks wellness_ai_consents, reads five saved tables and private reports, extracts/evaluates and saves without doctor inputs — blocked: no accessible n8n connection.
- [ ] Live signed-in end-to-end testing — external unmanaged Supabase has no available test session.

# Unified Daily Check-ins

- [x] Combine date, journey stage, unchanged ten-photo multi-selection, severity, notes and symptom saving with mood/sleep/energy questions on one page.
- [x] Consolidate sidebar and legacy page access; preserve saved data, history and existing delivery workflows; test partial-save retries and desktop/mobile layout with isolated records. Live external-account saves remain unverified because no test session is available.

# Private Health Records

- [x] Inspect seven existing tables and no buckets; create private 10 MB health-reports storage, metadata and owner policies without changing existing tables.
- [x] Connect report upload, list, editable category/date, 60-second private view/download and deletion, including metadata-failure cleanup.
- [x] Add approved private Doctor-Visit Summary storage and save future successful responses; create Wellness Summary storage with same-owner reference validation and unique owner/request IDs.
- [x] Add saved Wellness Summary history; the Prepare Your Summary section shows only the Generate Wellness Summary button (record pickers, comments and consent removed from the page on request).
- [x] Connect the existing test Wellness Summary webhook; generation now requires saved consent and verifies an evaluated stored summary before success. Workflow-side extraction and saving remain unverified above.
- [x] Run all 177 tests; confirm private bucket, installed ownership policies and unique request constraint; browser verifies both new pages redirect signed-out users on phone/desktop. Latest build clean.
- [ ] Live authenticated upload/metadata/retrieve/delete, cross-account isolation, Wellness Summary insertion/read and duplicate-request prevention checks — blocked by external unmanaged Supabase with no available test session.

# My Meno Journey refinements

- [x] Replace Journey illustrations with six vibrant lifestyle photographs in two columns; preserve detail views, heading, sidebar and saved-data integrations.
- [x] Verify six loaded photographs, three equal-sized rows, all detail views and overview navigation at 1280px, 390px and 320px using isolated sample records; all 168 tests pass. Live external-account data remains unverified.

- [x] Replace Journey sections with six original illustrated entry cards and on-click detail views, preserving saved-data access and chart controls.
- [x] Check all six detail views, overview Back/focus action, equal card sizes, image loading and chart filters at desktop, 390px and 320px phone widths using isolated records; 168 tests pass. Real external-account verification remains unavailable.

- [x] Reorganise only the journey page into six equal sections; preserve sidebar, profiles, saved records and workflows.
- [x] Verify charts, filters, navigation, empty period state and phone/desktop layout using isolated records; all 168 tests pass. Live external-account data checks remain unavailable.

- [x] Inspect the existing database tables and access policies.
- [x] Confirm severity scale, sign-in method, and scope for missing check-in/quest screens.
- [x] Create only the missing tables, timestamps, grants, and owner-only policies.
- [x] Replace the demo session with Supabase authentication and profiles.
- [x] Persist and retrieve the signed-in user's symptom entries.
- [x] Add and connect daily check-ins and wellness quests.
- [x] Make My Meno Journey display actual saved data.
- [x] Preserve and regression-test the n8n delivery/findings flow and neutral wording.
- [x] Test account isolation, saving, retrieval, editing, deletion, reloads, mobile layout, and sign-out.

# Playful symptom logging

- [x] Add shared symptom icons and interactive selection without points or streaks.
- [x] Show a gentle, reduced-motion-safe celebration after a successful save.
- [x] Verify submission behavior with tests and desktop/mobile layouts in an isolated visual check; authenticated database end-to-end checks are unavailable for external unmanaged Supabase.

# Additional symptoms

- [x] Add the five requested symptoms to the shared choices and icon mapping.
- [x] Keep history, daily check-in icons, summaries, and trends using the shared symptom choices.
- [x] Verify all five additions through the real save and n8n validators/handlers with mocked services; 41 tests pass and isolated desktop/mobile selection and chart checks pass. Live authenticated saving/n8n delivery remains unverified because external Supabase provides no test session.

# Period tracker

- [x] Add private daily period records and protected save/read/delete functions.
- [x] Add monthly calendar, daily editor, history, and cycle calculations with uncertain estimates.
- [x] Verify all 71 tests and isolated desktop/mobile add/edit/delete checks; live authenticated saving remains unverified because external Supabase provides no test session.

# Diet planner and food tracker

- [x] Simplify Food Wellness to four sections, three health condition choices and a default five-meal structure; 138 tests and isolated desktop/phone submission checks pass. Tables and workflows unchanged; live signed-in storage remains unverified because external Supabase provides no test session.
- [x] Implement and connect the five-step questionnaire to existing nutrition tables; validate consent and arrays and test handlers and isolated save/edit/delete UI without n8n or schema changes. Live signed-in storage testing is unavailable for external unmanaged Supabase.

- [x] Replace the temporary questionnaire with five-step saved preferences and review, using supplied labels.
- [x] Add temporary food diary, hydration settings/logs, and optional symptom day tags.
- [x] Verify validation, saving handlers, and desktop/mobile screens with mocks and isolated browser checks; live signed-in storage remains unverified.
- [x] Add a "Generate plan" button that sends request_type=nutrition_plan to the main n8n webhook with the session owner's saved preference record, waits for the row n8n writes, and displays plan_content and source_references.
- [ ] n8n side: branch on request_type=nutrition_plan, verify the user, read the workbook, and insert the plan row with its own key (blocked on the workbook and the n8n workflow edit).
- [ ] Confirm the n8n nutrition contract: the app sends no request_id, no Authorization bearer and no apikey header today, so decide whether the workflow needs an idempotency id or a shared secret before it is wired (blocked on the n8n workflow).
- [ ] Connect verified food search, meal generation, substitutions and meal plans when the user supplies the n8n workflow and approved workbook (blocked on those inputs).
- [x] Add the new five-step nutrition questionnaire, optional measurements, consent and privacy controls.
- [x] Show revised nutrition SQL with food arrays, retained plan history, restricted plan writes, and confirmed timestamp function; user approved execution after verification.
- [x] Expand the verification report with timestamp compatibility, exact migration scope, and execution status.
- [x] Create owner-only nutrition_preferences and nutrition_plans without changing existing tables; verify installed RLS, grants, constraints, enabled triggers and indexes. Actual signed-in row updates remain untested; app connection is a separate pending task.
- [x] Connect preference save/read/edit/delete and read-only previous plan metadata; keep manual diary temporary.
- [ ] Add daily/weekly/recipe/shopping-list views when an approved plan contract and workbook are supplied (blocked on those inputs).
- [x] Verify nutrition rules, protected handlers, existing symptom tests and mobile layouts; 51 tests passed. Live authenticated storage tests are blocked by unavailable external Supabase sessions.
- [ ] Connect dedicated nutrition webhook and exact workbook mappings (blocked on webhook contract and approved workbook).
- [ ] Map state to region/region_id from exact Region_Map sheet (blocked: Food_Database.xlsx not received in uploads)
- [ ] Live signed-in nutrition preference save/reload/edit/delete/isolation test (blocked: external Supabase gives no test session)

# Doctor-Visit Summary

- [x] Dashboard card, page with start/end dates (default last 30 days), loading state, summary with date range and generated time, Copy and Download as PDF.
- [x] Call the menowise-doctor-visit-summary webhook with the user's token; handle ok/limited/401/400/403/5xx/timeout.
- [ ] Saved past summaries, optional discussion note, consent step (from the first brief) — waiting on whether n8n stores summaries and accepts a note.

# Ask Meno question-only payload

- [x] Remove event name and account ID from the n8n request so only the question text is sent; sign-in requirement, answer cleaning and urgent-care notice unchanged.

# AI assistant answer library

- [x] Show two suggested questions instead of four and let answers display in full instead of inside a fixed-height box.
- [x] Strip research IDs, "Sources:" ID lines and markdown markers from answers before display; 158 tests and isolated desktop/phone checks pass. Live signed-in delivery remains unverified because external Supabase provides no test session.

# Ask Meno placement

- [x] Move Ask Meno off the cards: a bold, prominent coloured bar fixed at the bottom on phone and desktop, with content padding so no card is ever covered; verified at both widths.
- [x] Shrink it back to the previous small floating pill (not full width), with the icon in a bold visible colour and moving eyes; keep it clear of cards at both widths.

# Sidebar refinement

- [x] Hide Back and Back to dashboard on dashboard and home/welcome pages; seven navigation tests pass and phone/desktop browser checks verify both are absent there while previous-page Back and dashboard links still work on other pages with simulated sign-in.

- [x] Make Back history-only, add a separate dashboard link and sidebar Home; four tests pass and phone/desktop visual checks confirm check-in → track via Back, dashboard navigation and Home → welcome with simulated sign-in. Live external-account checks remain unavailable.

- [x] Make the character's inner face white while retaining the outer plum colour, teal leaf and moving eyes; visually checked sidebar and chat on phone/desktop.

- [x] Refine the white/plum companion surround, remove chat suggestions, fix dropdown toggling and add previous-page navigation throughout the app; verified across all public and signed-in pages on phone/desktop with isolated auth mocks. Live account/AI checks remain unavailable.

- [x] Group existing destinations into three expandable categories without changing the dashboard or services.
- [x] Preserve Ask Meno character, white launcher and profile; add a compact phone navigation drawer.
- [x] Verify all dropdowns, seven destination links, history/gallery access, launcher and sign-out using isolated browser mocks on desktop/phone; 161 tests pass. Real external Supabase sign-in and live AI replies remain unverified.
