DAVID STUDY HUB — FIREBASE AUTH VERSION 3

WHAT IS INCLUDED
- The existing DAVID STUDY HUB design is retained.
- Student and teacher registration uses Firebase Authentication (email/password).
- Login uses Firebase Authentication.
- Registration sends an email verification link.
- A Firestore user profile is created in the "users" collection.
- Teacher profiles are marked pending_verification; choosing Teacher does not grant teaching permissions.
- Date of birth is checked in the form for teacher applicants but is NOT stored.

IMPORTANT SETUP STILL REQUIRED
1. In Firebase Console, open Build > Firestore Database.
2. Create a Firestore database. Choose production mode if asked.
3. Set the database location that best matches your users; location cannot easily be changed later.
4. After creating it, we must add secure Firestore rules before opening the website to users.
5. Confirm Authentication > Sign-in method > Email/Password is enabled.
6. In Firebase Authentication settings, configure your authorized domains after deployment (for example, your Netlify domain).

HOW TO TEST
- Deploy the contents of this folder to your website host (Netlify).
- Do not test module-based Firebase imports by opening index.html as a local file. Use a local web server or deploy to Netlify.
- Register a test account with an email address you can access.
- Open the email verification link.
- Log in after verifying the email.

SECURITY NOTES
- Firebase web config is client-side configuration; it is not a service-account secret.
- Never put service-account private keys or email-provider secrets in app.js.
- Firestore security rules are essential. Do not publish this version to real users until we add and test those rules.
- A client-side age check is not proof of age. Teacher access must remain locked until a trusted provider and server-side verification workflow are integrated.
- This version does not yet provide study groups, file uploads, tests, assignments, chat, email notifications, or teacher approval tools.

NEXT STEP
Create the Firestore database in Firebase Console. Then tell me when it is ready so I can guide you through the security rules.


MANUAL TEST FEATURE (VERSION 4)
- Teachers can create tests by subject, topic, difficulty, duration and questions.
- Each question can be multiple-choice or written response.
- Students can view published tests, answer questions and submit attempts.
- No AI provider or AI API key is required.
- Correct answers/marking guides are stored separately from the student-visible test document.

IMPORTANT SECURITY / CURRENT LIMITATIONS
- Only teacher profiles approved by a trusted administrator with accountStatus="active" and teacherVerificationStatus="verified" can publish tests.
- Teacher approval must be done through a trusted, controlled admin process after appropriate verification. Never let users edit their own role or verification status.
- This version stores answer keys separately. It does not yet calculate or publish final scores; secure automatic marking and teacher grading workflow are a later step.
- The existing Firestore rules must be replaced with the updated rules in FIRESTORE-RULES.txt before this feature can work.
- Do not loosen rules to public read/write. Read FIRESTORE-RULES.txt and follow the guided setup with the project owner before publishing.
