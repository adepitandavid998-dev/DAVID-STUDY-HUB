DAVID STUDY HUB — VERSION 5 (INTEGRATED LEARNING FEATURES)

INCLUDED
- Firebase email/password registration and login with email verification.
- Student and teacher dashboards.
- Interactive feature cards and in-dashboard navigation.
- Share text notes and upload/download supported learning files (max 10 MB).
- Manual tests and quizzes (from Version 4), with answer keys stored separately.
- Assignments: approved teachers publish; students submit written work and optional files.
- Study groups: approved teachers create groups and receive an 8-character invite code; signed-in users join with the code.
- Group chat: messages are readable/writable only by group members.
- Announcements: approved teachers publish; signed-in users read.
- In-app notifications: a combined feed of recent published announcements, assignments and tests (not push notifications).

IMPORTANT TEACHER SAFETY
Teacher publishing, assignment creation, group creation and announcements remain locked until a trusted verification and approval process marks a teacher as active and verified. The website does not provide a self-approval switch. A date typed into a form is not proof of age. Do not change your own teacherVerificationStatus in Firestore.

DEPLOY
1. Download and extract this ZIP.
2. Upload the CONTENTS of the DAVID-STUDY-HUB folder to your hosting project's website root (the folder containing index.html, app.js and style.css). For Vercel, set the Root Directory to DAVID-STUDY-HUB if the repository keeps this folder nested.
3. Firebase Authentication must have Email/Password enabled and your Netlify domain authorized.
4. In Cloud Firestore > Rules, replace the entire Rules tab with FIRESTORE-RULES.txt from this ZIP and Publish.
5. In Firebase Console > Storage, enable/create the default Storage bucket if it is not already enabled. Open Storage > Rules, replace the rules with STORAGE-RULES.txt from this ZIP and Publish.
6. Reload the site and sign in.

STORAGE SETUP
File attachments require Firebase Storage. If Storage has not been enabled in the Firebase project, notes and submissions without attachments still work; file attachment upload will report a setup error until Storage is enabled and its rules are published. Keep the 10 MB limit.

INDEXES
Some ordered Firestore queries may prompt Firebase to create a composite index. If Firebase displays an index link, open it and create the suggested index, then reload.

LIMITATIONS / NEXT DEVELOPMENT
- This version does not include a trusted identity/age verification provider or administrator console. Teacher accounts therefore stay pending until that separate secure workflow is implemented.
- Assignment grading, automatic scoring for tests, direct email notifications, browser push notifications, moderation tools, and real-time live chat are not included yet. Group chat refreshes after each send and when the chat is opened. Notifications are an in-app updates feed; browser push notifications are not included.
- Invite codes are random 8-character codes. Share them only with intended group members.
- Firestore and Storage rules are security-sensitive. Do not replace them with public test mode or allow read/write for everyone.
- Test the features with separate student and approved-teacher accounts before opening broadly.

FILES
index.html — website structure
style.css — responsive styling
app.js — Firebase app logic
FIRESTORE-RULES.txt — Cloud Firestore security rules
STORAGE-RULES.txt — Firebase Storage security rules
README.txt — setup guide
