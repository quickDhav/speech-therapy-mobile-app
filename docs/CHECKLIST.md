# Pre-Submission Verification Checklist

Use this checklist to verify that all clinical features and technical criteria are functioning properly before submitting.

## Clinical Workflow Verification
- [ ] **Case Allocation**: Can create new case from "Allocate" button in CaseListScreen.
- [ ] **Therapy Plan**: Can add domain goals, baselines, and submit for supervisor review.
- [ ] **Supervisor Plan Review**: Supervisor can approve or request revision with notes.
- [ ] **Session Logging**: Session count increments, goal checkboxes toggle, observations save.
- [ ] **Speech Audio Trials**: Can record speech trials with microphone and play them back.
- [ ] **Worksheet Photos**: Can pick/capture worksheet photos, preview them, and persist them.
- [ ] **10-Session Milestone**: Milestone banner triggers upon reaching 10 completed sessions.
- [ ] **Supervisor Rating**: Supervisor can score (1-5 across 4 competencies) and set outcome.
- [ ] **PDF Export**: Tapping the share icon on an evaluated report opens the native PDF share sheet.
- [ ] **Supervision Thread**: Can send feedback messages with visible `sending` -> `sent` -> `delivered`.
- [ ] **Offline Simulation**: Toggle offline switch in Dashboard to verify network error banner and retry buttons.

## Quality & Code Verification
- [ ] `npx tsc --noEmit` exits with 0 errors.
- [ ] `npx jest` passes all 5 test suites (11 tests).
- [ ] No raw text outside of `<Text>` components.
- [ ] All tappable controls use `<Pressable>`.
