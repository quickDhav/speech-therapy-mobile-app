# VaaniCare SLT - Speech Language Therapy Clinical Services

<div align="center">
  <img src="./assets/icon.png" width="96" height="96" alt="VaaniCare Logo" />
  <h3>Digital Clinical Supervision & Caseload Management Portal</h3>
  <p>Developed for <strong>Ali Yavar Jung National Institute of Speech and Hearing Disabilities (Divyangjan) - AYJNISHD(D)</strong></p>
  <p>Ministry of Social Justice and Empowerment, Government of India</p>
</div>

---

## 📌 Problem Statement & Context
Rehabilitation institutes handling speech-language pathology face high patient case loads, a high ratio of student therapists (BASLP/MASLP), and limited therapy supervisors. Conducting this supervision cycle manually delays service delivery and impairs clinical record-keeping.

**VaaniCare SLT** digitizes the entire continuum of care:
1. **Case Allocation**: Assigning speech-impaired pediatric and adult cases to student therapists.
2. **Therapy Planning**: Setting domain-specific measurable targets, baseline assessments, and intervention activities.
3. **Supervisor Plan Approval**: Clinical checking and iterative revision requests.
4. **Session Documentation**: Recording session notes, patient responses, evidence photos, and audio trials.
5. **10-Session Milestone Evaluation**: Compulsory progress reporting, multi-criteria clinical rating (Planning, Execution, Documentation, Rapport), and automated discharge/continuation decisions.
6. **Continuous Supervision**: Real-time asynchronous clinical messaging thread with offline synchronization.

---

## 📱 Feature Highlights

- **Role Switcher**: Seamlessly toggle between **Student Therapist** (`Priya Nair`) and **Supervisor** (`Dr. Arvind Menon`) perspectives with state persistence.
- **Dynamic Caseload Filtering & Search**: Instant filtering by clinical status (`Allocated`, `Plan Review`, `Active Therapy`, `Eval Due`, `Improved`, `Discontinued`).
- **Hardware Integration & Media Permissions**:
  - **Camera & Gallery**: Attach worksheet snapshots with permission checks (granted/denied/revoked) and local-to-persisted storage migration.
  - **Microphone Audio Trials**: Record live speech phoneme trials with in-app audio playback.
- **Real-Time Supervision Thread**: Chat interface with bubble formatting, keyboard avoiding layout, status indicators (`sending` ➔ `sent` ➔ `delivered` / `failed`), and manual retry capabilities.
- **Push & Local Notifications**: Clinical alerts for 10-session milestones and supervisor feedback with deep linking and foreground duplication suppression.
- **PDF Report Generation**: Instant export and system sharing of evaluated clinical progress reports.
- **Offline Resilience & Failure Simulation**: Offline toggle to test network error states, retry banners, and queued mutations.

---

## 🏗️ Project Architecture

```
Mobile application/
├── __tests__/                  # Automated Jest unit test suite
│   ├── services/               # Export & storage service tests
│   ├── utils/                  # Clinical metrics & calculations tests
│   └── queue/                  # Offline mutation queue tests
├── assets/                     # App icons, splash, and media assets
├── docs/                       # Architecture diagrams & rubric mapping
│   ├── ARCHITECTURE.md
│   ├── RUBRIC_ALIGNMENT.md
│   └── CLINICAL_WORKFLOW.md
├── src/
│   ├── components/             # Reusable UI components (ClinicalUI)
│   ├── context/                # ClinicalContext state management
│   ├── data/                   # Seed cases and initial caseload data
│   ├── navigation/             # RootNavigator & screen param types
│   ├── screens/                # Core clinical screens
│   ├── services/               # Audio, Media, Export, Queue, Storage, API
│   ├── theme/                  # Design tokens, colors, spacing, shadows
│   ├── types/                  # TypeScript data models
│   └── utils/                  # Clinical validation and math helpers
├── App.tsx                     # Main application entry point
├── app.json                    # Expo configuration and permissions
└── tsconfig.json               # TypeScript configuration
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Expo Go app on iOS/Android (or Xcode / Android Studio simulators)

### Installation
```bash
# Navigate to the project directory
cd "Mobile application"

# Install dependencies
npm install

# Run TypeScript checks
npx tsc --noEmit

# Run unit test suite
npx jest
```

### Running the App
```bash
# Start Expo development server
npx expo start
```
- Press `i` to launch in the iOS Simulator.
- Press `a` to launch in the Android Emulator.
- Press `w` to open in a web browser.
- Or scan the QR code with the **Expo Go** app on your physical device.

---

## 🧪 Testing & Verification

Run the automated test suite with:
```bash
npx jest
```

Continuous integration runs on every push via `.github/workflows/ci.yml`.

---

## 📄 License
Developed for academic and clinical research purposes under AYJNISHD(D) guidelines.
