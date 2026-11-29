# VaaniCare SLT - Architecture & System Design

## 1. Domain & Clinical Context
Developed for **Ali Yavar Jung National Institute of Speech and Hearing Disabilities (Divyangjan) - AYJNISHD(D)** under the Ministry of Social Justice and Empowerment.

The system addresses the high case load by digitizing the complete Speech-Language Therapy clinical supervision lifecycle:
- **Case Allocation**: Supervisors allocate cases to student clinicians (BASLP/MASLP).
- **Therapy Planning**: Formulating measurable long-term & short-term speech targets with baselines and hierarchy of cues.
- **Supervisor Review**: Formally reviewing and approving plans prior to therapy initiation.
- **Session Logging**: Documenting activities, response accuracy, and audio speech trials.
- **10-Session Milestone Evaluation**: Mandatory progress report evaluation and multi-dimensional clinical rating.

## 2. Technical Stack
- **Framework**: React Native with Expo SDK 58 (TypeScript strict mode)
- **Navigation**: React Navigation 7 (NativeStack + BottomTabs)
- **State & Persistence**: React Context API + `@react-native-async-storage/async-storage`
- **Hardware Integration**: `expo-av` (Speech Audio Recording & Playback), `expo-image-picker` & `expo-file-system` (Worksheet Photography)
- **Notifications**: `expo-notifications` with foreground suppression and deep linking
- **Document Export**: `expo-print` and `expo-sharing`
