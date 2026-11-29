# AYJNISHD(D) Clinical Supervision Workflow

This document details the standard operating procedure (SOP) implemented within the VaaniCare SLT application for Speech-Language Therapy clinical services at AYJNISHD(D).

## The 5-Stage Clinical Cycle

```
[ Case Allocation ] ──> [ Therapy Plan Formulation ] ──> [ Supervisor Review & Approval ]
                                                                     │
[ Clinical Rating & Discharge/Continuation ] <── [ Progress Report ] <── [ 10 Therapy Sessions ]
```

### Stage 1: Case Allocation
1. The supervising SLP receives diagnostic intake files from outpatient departments.
2. The case is assigned to a designated student clinician with provisional diagnosis and severity score.

### Stage 2: Goal Formulation & Therapy Planning
1. The student clinician assesses baseline phoneme accuracy or language comprehension.
2. A formal Therapy Plan is drawn with:
   - Long-term goals & Short-term measurable targets.
   - Frequency (sessions/week) and duration.
   - Structured hierarchy of cues (verbal, visual, tactile).
3. The plan is submitted digitally for supervisor vetting.

### Stage 3: Supervisor Review
1. The supervisor evaluates the proposed targets against standardized development milestones.
2. Feedback is delivered directly via the plan review module:
   - **Approved**: Case transitions to `active_therapy`.
   - **Revision Requested**: Case returns to clinician with corrective notes.

### Stage 4: Session Execution & Data Logging
1. Clinicians conduct individual 45-minute sessions.
2. Empirical trial accuracy is logged after each session.
3. Clinical evidence (worksheet exercises, speech audio recordings) is captured and persisted.
4. An automated milestone detector monitors session accumulation toward the mandatory 10-session milestone.

### Stage 5: 10-Session Progress Evaluation & Clinical Rating
1. Post-10 sessions, a mandatory Progress Report is drafted highlighting goal mastery.
2. The supervisor reviews session trends and issues ratings across 4 core competencies:
   - **Therapy Planning (1-5)**
   - **Session Execution (1-5)**
   - **Documentation & Data Quality (1-5)**
   - **Patient & Family Rapport (1-5)**
3. An outcome decision is made:
   - **Continue**: Sets new 10-session target (+10 sessions).
   - **Improved**: Case successfully discharged.
   - **Discontinued**: Patient discontinued due to medical or attendance reasons.
