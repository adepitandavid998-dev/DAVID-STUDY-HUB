// DAVID STUDY HUB — Firebase Authentication + Firestore profile
// Firebase web config is public client configuration. Secure access with Firestore rules.
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendEmailVerification, signOut, onAuthStateChanged, updateProfile
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import {
  getFirestore, doc, setDoc, serverTimestamp, getDoc, collection, addDoc, getDocs, query, where, orderBy
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAB8Nb5is9VvgjjVrYJnrgQGaT-Ygdc7sU",
  authDomain: "david-study-web.firebaseapp.com",
  projectId: "david-study-web",
  storageBucket: "david-study-web.firebasestorage.app",
  messagingSenderId: "186954483674",
  appId: "1:186954483674:web:d0e84181810e8c9db462e3",
  measurementId: "G-5Z2Y9YTTGT"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = (id) => document.getElementById(id);
const menuButton = $("menuButton");
const navigation = $("navigation");
const role = $("role");
const teacherInfo = $("teacherInfo");
const dobWrap = $("dobWrap");
const dob = $("dob");
const registerForm = $("registerForm");
const loginForm = $("loginForm");
const message = $("formMessage");
const logoutButton = $("logoutButton");
const tabs = [...document.querySelectorAll(".tab")];

$("year").textContent = new Date().getFullYear();
if (menuButton && navigation) menuButton.addEventListener("click", () => navigation.classList.toggle("open"));

function showMessage(text, isError = false) {
  message.textContent = text;
  message.style.color = isError ? "#b42318" : "";
}
function switchTab(which) {
  tabs.forEach(tab => tab.classList.toggle("active", tab.dataset.tab === which));
  registerForm.hidden = which !== "register";
  loginForm.hidden = which !== "login";
  showMessage("");
}
tabs.forEach(tab => tab.addEventListener("click", () => switchTab(tab.dataset.tab)));

function updateRoleFields() {
  const isTeacher = role.value === "teacher";
  teacherInfo.hidden = !isTeacher;
  dobWrap.hidden = !isTeacher;
  dob.required = isTeacher;
}
role.addEventListener("change", updateRoleFields);
updateRoleFields();

function isAtLeast18(dateValue) {
  if (!dateValue) return false;
  const birth = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return false;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if (today.getMonth() < birth.getMonth() ||
      (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age--;
  return age >= 18;
}

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const fullName = $("fullName").value.trim();
  const email = $("email").value.trim();
  const password = $("password").value;
  const selectedRole = role.value;

  if (selectedRole === "teacher" && !isAtLeast18(dob.value)) {
    showMessage("Teacher applicants must be at least 18. The date check is only an initial form check; official verification is still required.", true);
    return;
  }

  const submitButton = registerForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  showMessage("Creating your account…");
  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName: fullName });

    // DOB is deliberately not stored. Teacher status stays pending until a trusted
    // server-side identity/age verification process approves it.
    const profile = {
      uid: credential.user.uid,
      fullName,
      email,
      role: selectedRole,
      accountStatus: selectedRole === "teacher" ? "pending_verification" : "active",
      teacherVerificationStatus: selectedRole === "teacher" ? "pending" : "not_applicable",
      createdAt: serverTimestamp()
    };
    await setDoc(doc(db, "users", credential.user.uid), profile);
    await sendEmailVerification(credential.user);

    if (selectedRole === "teacher") {
      showMessage("Account created. Please verify your email using the link we sent. Your teacher account is pending identity and age verification; teaching tools are not enabled yet.");
    } else {
      showMessage("Student account created! Please check your email and tap the verification link before signing in.");
    }
    registerForm.reset();
    role.value = "student";
    updateRoleFields();
  } catch (error) {
    console.error(error);
    const friendly = {
      "auth/email-already-in-use": "That email already has an account. Please log in instead.",
      "auth/invalid-email": "Please enter a valid email address.",
      "auth/weak-password": "Choose a stronger password with at least 8 characters.",
      "auth/network-request-failed": "Network problem. Check your internet connection and try again.",
      "permission-denied": "Firebase blocked the profile save. Firestore may not be set up yet, or its security rules need configuring."
    };
    showMessage(friendly[error.code] || error.message || "We couldn't create the account. Please try again.", true);
  } finally {
    submitButton.disabled = false;
  }
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = loginForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  showMessage("Signing you in…");
  try {
    const credential = await signInWithEmailAndPassword(
      auth, $("loginEmail").value.trim(), $("loginPassword").value
    );
    if (!credential.user.emailVerified) {
      await sendEmailVerification(credential.user);
      showMessage("You're signed in, but your email is not verified yet. We've sent another verification link. Open it, then log in again.");
      await signOut(auth);
      return;
    }
    showMessage(`Welcome back, ${credential.user.displayName || "learner"}! Authentication is working.`);
  } catch (error) {
    console.error(error);
    const friendly = {
      "auth/invalid-credential": "Email or password is incorrect.",
      "auth/user-not-found": "No account was found for that email.",
      "auth/wrong-password": "Email or password is incorrect.",
      "auth/too-many-requests": "Too many attempts. Please wait and try again."
    };
    showMessage(friendly[error.code] || error.message || "Login failed. Please try again.", true);
  } finally {
    submitButton.disabled = false;
  }
});

logoutButton.addEventListener("click", async () => {
  try {
    await signOut(auth);
    showMessage("You have logged out.");
  } catch (error) {
    showMessage(error.message, true);
  }
});



// MANUAL TEST SYSTEM — no AI API key required.
const testHub = $("testHub");
const teacherTestArea = $("teacherTestArea");
const studentTestArea = $("studentTestArea");
const questionEditor = $("questionEditor");
let currentProfile = null;
let currentTestQuestions = [];

function testMessage(text, error = false) {
  $("testHubMessage").textContent = text;
  $("testHubMessage").style.color = error ? "#b42318" : "";
}
function createQuestionCard(number) {
  const card = document.createElement("div");
  card.className = "question-editor-card";
  card.innerHTML = `
    <div class="question-editor-title"><span>Question ${number}</span><button type="button" class="remove-question">Remove</button></div>
    <label>Question text</label>
    <textarea class="question-text" maxlength="1000" placeholder="Write your question here" required></textarea>
    <label class="question-type">Question type</label>
    <select class="question-kind"><option value="mcq">Multiple choice</option><option value="written">Written answer</option></select>
    <div class="option-grid">
      ${[0,1,2,3].map((n)=>`<div class="option-row"><input type="radio" name="correct-${number}" value="${n}" ${n===0?'checked':''} aria-label="Mark option ${n+1} correct"><input type="text" class="question-option" placeholder="Option ${n+1}" maxlength="300"></div>`).join("")}
    </div>
    <label>Correct answer (kept private from students)</label>
    <input class="correct-written" type="text" maxlength="500" placeholder="Correct answer or marking guide" />
  `;
  const kind=card.querySelector(".question-kind");
  const options=card.querySelector(".option-grid");
  const correct=card.querySelector(".correct-written");
  function toggle(){options.hidden=kind.value!=="mcq";correct.placeholder=kind.value==="mcq"?"Optional explanation / marking note":"Expected answer or marking guide";correct.required=kind.value==="written";}
  kind.addEventListener("change",toggle);toggle();
  card.querySelector(".remove-question").addEventListener("click",()=>{card.remove();renumberQuestions();});
  return card;
}
function renumberQuestions(){
  [...questionEditor.children].forEach((card,i)=>{
    card.querySelector(".question-editor-title span").textContent=`Question ${i+1}`;
    card.querySelectorAll('input[type="radio"]').forEach(r=>r.name=`correct-${i+1}`);
  });
}
function addQuestion(){questionEditor.appendChild(createQuestionCard(questionEditor.children.length+1));}
$("addQuestion").addEventListener("click",addQuestion);
addQuestion();

function collectQuestions(){
  const cards=[...questionEditor.children];
  if(!cards.length) throw new Error("Add at least one question.");
  return cards.map((card)=>{
    const text=card.querySelector(".question-text").value.trim();
    const kind=card.querySelector(".question-kind").value;
    if(!text) throw new Error("Every question needs question text.");
    if(kind==="mcq"){
      const options=[...card.querySelectorAll(".question-option")].map(x=>x.value.trim());
      if(options.some(x=>!x)) throw new Error("Fill in all four options for each multiple-choice question.");
      const correctIndex=Number(card.querySelector('input[type="radio"]:checked')?.value ?? 0);
      return {type:"mcq",text,options,correctIndex,markingNote:card.querySelector(".correct-written").value.trim()};
    }
    const answer=card.querySelector(".correct-written").value.trim();
    if(!answer) throw new Error("Add an expected answer or marking guide for each written question.");
    return {type:"written",text,markingGuide:answer};
  });
}

async function publishManualTest(event){
  event.preventDefault();
  if(!auth.currentUser || !currentProfile){testMessage("Please log in first.",true);return;}
  if(currentProfile.role!=="teacher" || currentProfile.accountStatus!=="active" || currentProfile.teacherVerificationStatus!=="verified"){
    testMessage("Only verified and approved teacher accounts can publish tests. Teacher accounts remain locked until trusted verification is completed.",true);return;
  }
  const button=$("publishTestButton");button.disabled=true;
  try{
    const questions=collectQuestions();
    const subject=$("testSubject").value;
    const topic=$("testTopic").value.trim();
    const durationMinutes=Number($("testDuration").value);
    if(!subject || !topic || !Number.isInteger(durationMinutes) || durationMinutes<1 || durationMinutes>180) throw new Error("Check the subject, topic and test duration.");
    const publicQuestions=questions.map(({type,text,options})=>type==="mcq"?{type,text,options}:{type,text});
    const testRef=await addDoc(collection(db,"tests"),{
      subject,topic,difficulty:$("testLevel").value,durationMinutes,
      questionCount:questions.length,questions:publicQuestions,
      creatorUid:auth.currentUser.uid,creatorName:currentProfile.fullName,
      status:"published",createdAt:serverTimestamp()
    });
    // Answer key is stored separately and is never readable by student accounts.
    const answerKey=questions.map(q=>q.type==="mcq"
      ? {type:"mcq",correctIndex:q.correctIndex,markingNote:q.markingNote}
      : {type:"written",markingGuide:q.markingGuide});
    await setDoc(doc(db,"testAnswerKeys",testRef.id),{
      testId:testRef.id,creatorUid:auth.currentUser.uid,answers:answerKey,createdAt:serverTimestamp()
    });
    $("createTestForm").reset();questionEditor.innerHTML="";addQuestion();
    $("testCreateMessage").textContent="Test published successfully.";
    await loadTeacherTests();
  }catch(error){console.error(error);$("testCreateMessage").textContent=error.message||"Could not publish the test.";$("testCreateMessage").style.color="#b42318";}
  finally{button.disabled=false;}
}
$("createTestForm").addEventListener("submit",publishManualTest);

function safeText(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function loadTeacherTests(){
  const host=$("teacherTests");host.innerHTML="Loading…";
  try{
    const q=query(collection(db,"tests"),where("creatorUid","==",auth.currentUser.uid),where("status","==","published"));
    const snap=await getDocs(q);
    host.innerHTML="";
    if(snap.empty){host.textContent="You have not published any tests yet.";return;}
    snap.forEach(d=>{const t=d.data();const item=document.createElement("div");item.className="test-list-item";item.innerHTML=`<div><b>${safeText(t.subject)} — ${safeText(t.topic)}</b><small>${safeText(t.difficulty)} · ${t.questionCount} questions · ${t.durationMinutes} minutes</small></div><span class="test-status">Published</span>`;host.appendChild(item);});
  }catch(error){console.error(error);host.textContent="Could not load your tests. Check Firestore rules.";}
}
async function loadAvailableTests(){
  const host=$("availableTests");host.innerHTML="Loading tests…";
  try{
    const q=query(collection(db,"tests"),where("status","==","published"));
    const snap=await getDocs(q);host.innerHTML="";
    if(snap.empty){host.textContent="No tests have been published yet.";return;}
    snap.forEach(d=>{
      const t=d.data();const item=document.createElement("div");item.className="test-list-item";
      item.innerHTML=`<div><b>${safeText(t.subject)} — ${safeText(t.topic)}</b><small>${safeText(t.difficulty)} · ${t.questionCount} questions · ${t.durationMinutes} minutes</small></div><button class="button primary" type="button">Take test</button>`;
      item.querySelector("button").addEventListener("click",()=>showTest(d.id,t));host.appendChild(item);
    });
  }catch(error){console.error(error);host.textContent="Could not load tests. Please check your internet connection and Firestore rules.";}
}
function showTest(testId,test){
  const panel=$("takeTestPanel");panel.hidden=false;
  const questions=Array.isArray(test.questions)?test.questions:[];
  panel.innerHTML=`<h3>${safeText(test.subject)} — ${safeText(test.topic)}</h3><p class="test-help">${safeText(test.difficulty)} · ${questions.length} questions · ${test.durationMinutes} minutes</p><p id="testTimer" class="test-timer">Time limit: ${test.durationMinutes} minutes</p><form id="answerTestForm"></form>`;
  const form=panel.querySelector("form");
  questions.forEach((q,i)=>{
    const block=document.createElement("div");block.className="test-question";
    let answerMarkup=q.type==="mcq"
      ? (q.options||[]).map((option,j)=>`<label class="test-answer-option"><input type="radio" name="answer-${i}" value="${j}"> ${safeText(option)}</label>`).join("")
      : `<textarea class="answer-area" name="answer-${i}" placeholder="Write your answer"></textarea>`;
    block.innerHTML=`<h4>${i+1}. ${safeText(q.text)}</h4>${answerMarkup}`;
    form.appendChild(block);
  });
  const submit=document.createElement("button");submit.type="submit";submit.className="button primary submit-button";submit.textContent="Submit answers";form.appendChild(submit);
  let seconds=Math.max(1,Number(test.durationMinutes)||1)*60;
  const timer=panel.querySelector("#testTimer");
  const interval=setInterval(()=>{seconds--;timer.textContent=`Time remaining: ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,"0")}`;if(seconds<=0){clearInterval(interval);form.requestSubmit();}},1000);
  form.addEventListener("submit",async(e)=>{
    e.preventDefault();clearInterval(interval);submit.disabled=true;
    try{
      const answers=questions.map((q,i)=>{
        if(q.type==="mcq") return {type:"mcq",selectedIndex:Number(form.querySelector(`input[name="answer-${i}"]:checked`)?.value ?? -1)};
        return {type:"written",response:form.querySelector(`[name="answer-${i}"]`)?.value.trim()||""};
      });
      await addDoc(collection(db,"testAttempts"),{
        testId,studentUid:auth.currentUser.uid,studentName:currentProfile?.fullName||auth.currentUser.displayName||"",
        answers,submittedAt:serverTimestamp(),status:"submitted"
      });
      panel.innerHTML="<h3>Answers submitted</h3><p>Your answers have been saved. Your teacher can review written responses and results.</p>";
    }catch(error){console.error(error);testMessage("Submission failed. Please try again.",true);submit.disabled=false;}
  },{once:true});
}
$("refreshTests").addEventListener("click",()=>currentProfile?.role==="teacher"?loadTeacherTests():loadAvailableTests());

async function loadUserDashboard(user){
  try{
    const profileSnap=await getDoc(doc(db,"users",user.uid));
    if(!profileSnap.exists()){testMessage("Your account profile was not found.");return;}
    currentProfile=profileSnap.data();
    testHub.hidden=false;
    $("dashboardWelcome").textContent=`Welcome, ${currentProfile.fullName||user.displayName||"learner"}.`;
    if(currentProfile.role==="teacher"){
      teacherTestArea.hidden=false;studentTestArea.hidden=true;
      if(currentProfile.accountStatus==="active" && currentProfile.teacherVerificationStatus==="verified"){
        $("teacherTestArea").querySelector(".test-help").textContent="Write your own questions. No AI service or API key is needed.";
      }else{
        $("teacherTestArea").querySelector(".test-card").innerHTML="<h3>Teacher verification pending</h3><p class='test-help'>Your account cannot publish tests until a trusted verification and approval process marks it as verified. You can still use student learning features if enabled for your account.</p>";
      }
      await loadTeacherTests();
    }else{
      teacherTestArea.hidden=true;studentTestArea.hidden=false;await loadAvailableTests();
    }
  }catch(error){console.error(error);testMessage("Could not load your study dashboard. Please check Firestore setup and rules.",true);}
}

onAuthStateChanged(auth, async (user) => {
  logoutButton.hidden = !user;
  if (user) {
    await loadUserDashboard(user);
  } else {
    currentProfile = null;
    testHub.hidden = true;
    teacherTestArea.hidden = true;
    studentTestArea.hidden = true;
  }
});
