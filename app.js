// DAVID STUDY HUB — Firebase Authentication + Firestore profile
// Firebase web config is public client configuration. Secure access with Firestore rules.
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendEmailVerification, signOut, onAuthStateChanged, updateProfile
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import {
  getFirestore, doc, setDoc, serverTimestamp, getDoc, collection, addDoc, getDocs, query, where, orderBy, limit
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-storage.js";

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
const storage = getStorage(app);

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
    setupWorkspaceForUser(user);
    if(currentProfile.role==="teacher"){
      teacherTestArea.hidden=false;studentTestArea.hidden=false;
      if(!approvedTeacher()){
        $("teacherTestArea").querySelector(".test-card").innerHTML="<h3>Teacher verification pending</h3><p class='test-help'>Your account cannot publish tests until a trusted verification and approval process marks it as verified. Student learning features remain available.</p>";
      }
      await loadTeacherTests();await loadAvailableTests();
    }else{
      teacherTestArea.hidden=true;studentTestArea.hidden=false;await loadAvailableTests();
    }
  }catch(error){console.error(error);testMessage("Could not load your study dashboard. Please check Firestore setup and rules.",true);}
}


// VERSION 5 INTERACTIVE FEATURES
let activeGroup = null;
let activeChatUnsubscribe = null;
const featureNames = {dashboard:"Study dashboard",notes:"Share notes",tests:"Tests & quizzes",assignments:"Assignments",groups:"Study groups",chat:"Group discussion",announcements:"Announcements",notifications:"Notifications"};
function featureNotice(id,text,isError=false){const el=$(id);if(el){el.textContent=text;el.style.color=isError?"#b42318":"";}}
function approvedTeacher(){return !!(currentProfile && currentProfile.role==="teacher" && currentProfile.accountStatus==="active" && currentProfile.teacherVerificationStatus==="verified");}
function openFeature(name){if(!auth.currentUser){showMessage("Please log in to use the study features.",true);document.getElementById("account").scrollIntoView({behavior:"smooth"});return;}
  testHub.hidden=true;$("workspace").hidden=false;document.querySelectorAll(".workspace-tab").forEach(b=>b.classList.toggle("active",b.dataset.panel===name));document.querySelectorAll(".workspace-panel").forEach(p=>p.hidden=p.id!==`panel-${name}`);$("workspaceTitle").textContent=featureNames[name]||"Study dashboard";$("workspace").scrollIntoView({behavior:"smooth",block:"start"});
  if(name==="notes")loadNotes();if(name==="assignments")loadAssignments();if(name==="groups")loadGroups();if(name==="announcements")loadAnnouncements();if(name==="notifications")loadNotifications();if(name==="tests"){testHub.hidden=false;testHub.scrollIntoView({behavior:"smooth",block:"start"});}
}
document.querySelectorAll(".feature-open").forEach(b=>b.addEventListener("click",()=>openFeature(b.dataset.feature)));
document.querySelectorAll(".workspace-tab,[data-panel]").forEach(b=>{if(b.classList.contains("workspace-tab")||b.closest(".dashboard-shortcuts"))b.addEventListener("click",()=>openFeature(b.dataset.panel));});
$("workspaceRefresh").addEventListener("click",()=>{const active=document.querySelector(".workspace-tab.active")?.dataset.panel||"dashboard";openFeature(active);});
$("openTests").addEventListener("click",()=>openFeature("tests"));
function formatDate(ts){try{return ts?.toDate?ts.toDate().toLocaleString():"Just now";}catch{return "";}}
function fileAllowed(file){if(!file)return true;const allowed=["application/pdf","text/plain","image/png","image/jpeg","image/webp","application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.ms-powerpoint","application/vnd.openxmlformats-officedocument.presentationml.presentation"];
 return file.size<=10*1024*1024 && (allowed.includes(file.type)||/\.(pdf|txt|png|jpe?g|webp|docx?|pptx?)$/i.test(file.name));}
function learningFileMime(file){
  if(file.type && file.type!=="application/octet-stream") return file.type;
  const ext=(file.name.split(".").pop()||"").toLowerCase();
  const types={pdf:"application/pdf",txt:"text/plain",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",doc:"application/msword",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",ppt:"application/vnd.ms-powerpoint",pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation"};
  return types[ext]||"";
}
async function uploadLearningFile(file,folder){if(!file)return null;if(!fileAllowed(file))throw new Error("Choose a supported file smaller than 10 MB.");const mime=learningFileMime(file);if(!mime)throw new Error("This file type is not supported.");const clean=file.name.replace(/[^a-zA-Z0-9._-]/g,"_");const path=`study-materials/${auth.currentUser.uid}/${folder}_${Date.now()}_${clean}`;const target=storageRef(storage,path);await uploadBytes(target,file,{contentType:mime});return {name:file.name,path,url:await getDownloadURL(target)};}
function makeFeedItem(title,body,meta,attachment){const el=document.createElement("article");el.className="feed-item";el.innerHTML=`<h4>${safeText(title)}</h4><p>${safeText(body||"")}</p><div class="feed-meta">${safeText(meta||"")}</div>${attachment?.url?`<a href="${safeText(attachment.url)}" target="_blank" rel="noopener">Open ${safeText(attachment.name||"attachment")}</a>`:""}`;return el;}
async function loadNotes(){const host=$("notesList");host.textContent="Loading notes…";try{const snap=await getDocs(query(collection(db,"notes"),orderBy("createdAt","desc"),limit(50)));host.innerHTML="";if(snap.empty){host.textContent="No notes have been shared yet.";return;}snap.forEach(d=>{const n=d.data();host.appendChild(makeFeedItem(n.title,`${n.subject||""}\n${n.body||""}`,`${n.authorName||"Member"} · ${formatDate(n.createdAt)}`,n.attachment));});}catch(e){console.error(e);host.textContent="Could not load notes. Check Firestore rules.";}}
$("noteForm").addEventListener("submit",async e=>{e.preventDefault();const btn=e.currentTarget.querySelector("button[type=submit]");btn.disabled=true;try{const file=$("noteFile").files[0];const attachment=await uploadLearningFile(file,"note");await addDoc(collection(db,"notes"),{title:$("noteTitle").value.trim(),subject:$("noteSubject").value.trim(),body:$("noteBody").value.trim(),attachment,authorUid:auth.currentUser.uid,authorName:currentProfile.fullName||"Member",createdAt:serverTimestamp()});e.currentTarget.reset();featureNotice("noteMessage","Your note has been shared.");await loadNotes();}catch(err){console.error(err);featureNotice("noteMessage",err.message||"Could not share note. Check Firestore and Storage setup.",true);}finally{btn.disabled=false;}});
async function loadAssignments(){const host=$("assignmentsList");host.textContent="Loading assignments…";try{const snap=await getDocs(query(collection(db,"assignments"),where("status","==","published"),orderBy("createdAt","desc"),limit(50)));host.innerHTML="";if(snap.empty){host.textContent="No assignments have been published yet.";return;}snap.forEach(d=>{const a=d.data();const item=makeFeedItem(`${a.subject} — ${a.title}`,a.instructions,`Due: ${a.dueDate||"Not specified"} · ${a.teacherName||"Teacher"}`);const actions=document.createElement("div");actions.className="feed-actions";const button=document.createElement("button");button.type="button";button.textContent="Submit work";button.addEventListener("click",()=>{activeAssignment={id:d.id,...a};$("submissionPanel").hidden=false;$("submissionFor").textContent=`Submitting for: ${a.title}`;$("submissionPanel").scrollIntoView({behavior:"smooth"});});actions.appendChild(button);item.appendChild(actions);host.appendChild(item);});}catch(e){console.error(e);host.textContent="Could not load assignments. Check Firestore rules.";}}
let activeAssignment=null;
$("assignmentForm").addEventListener("submit",async e=>{e.preventDefault();if(!approvedTeacher()){featureNotice("assignmentMessage","Teacher verification is still pending. Publishing is locked.",true);return;}const btn=e.currentTarget.querySelector("button");btn.disabled=true;try{await addDoc(collection(db,"assignments"),{title:$("assignmentTitle").value.trim(),subject:$("assignmentSubject").value.trim(),instructions:$("assignmentBody").value.trim(),dueDate:$("assignmentDue").value,creatorUid:auth.currentUser.uid,teacherName:currentProfile.fullName,status:"published",createdAt:serverTimestamp()});e.currentTarget.reset();featureNotice("assignmentMessage","Assignment published.");await loadAssignments();}catch(err){console.error(err);featureNotice("assignmentMessage",err.message||"Could not publish assignment.",true);}finally{btn.disabled=false;}});
$("submissionForm").addEventListener("submit",async e=>{e.preventDefault();if(!activeAssignment)return;const btn=e.currentTarget.querySelector("button");btn.disabled=true;try{const attachment=await uploadLearningFile($("submissionFile").files[0],"submission");await addDoc(collection(db,"assignmentSubmissions"),{assignmentId:activeAssignment.id,studentUid:auth.currentUser.uid,studentName:currentProfile.fullName||"Student",response:$("submissionText").value.trim(),attachment,status:"submitted",submittedAt:serverTimestamp()});e.currentTarget.reset();featureNotice("submissionMessage","Your work has been submitted.");}catch(err){console.error(err);featureNotice("submissionMessage",err.message||"Could not submit work.",true);}finally{btn.disabled=false;}});
function randomCode(){const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";let s="";for(let i=0;i<8;i++)s+=chars[Math.floor(Math.random()*chars.length)];return s;}
$("groupCreateForm").addEventListener("submit",async e=>{e.preventDefault();if(!approvedTeacher()){featureNotice("groupCreateMessage","Only verified and approved teachers can create groups.",true);return;}const btn=e.currentTarget.querySelector("button");btn.disabled=true;try{const code=randomCode();const group=await addDoc(collection(db,"studyGroups"),{name:$("groupName").value.trim(),subject:$("groupSubject").value.trim(),creatorUid:auth.currentUser.uid,creatorName:currentProfile.fullName,status:"active",createdAt:serverTimestamp()});await setDoc(doc(db,"groupInvites",code),{groupId:group.id,createdBy:auth.currentUser.uid,createdAt:serverTimestamp()});await setDoc(doc(db,"studyGroups",group.id,"members",auth.currentUser.uid),{uid:auth.currentUser.uid,displayName:currentProfile.fullName,role:"teacher",joinedAt:serverTimestamp()});e.currentTarget.reset();featureNotice("groupCreateMessage",`Group created. Invite code: ${code}`);await loadGroups();}catch(err){console.error(err);featureNotice("groupCreateMessage",err.message||"Could not create group.",true);}finally{btn.disabled=false;}});
$("joinGroupForm").addEventListener("submit",async e=>{e.preventDefault();const code=$("joinCode").value.trim().toUpperCase();try{const invite=await getDoc(doc(db,"groupInvites",code));if(!invite.exists())throw new Error("That invite code was not found.");const groupId=invite.data().groupId;const group=await getDoc(doc(db,"studyGroups",groupId));if(!group.exists()||group.data().status!=="active")throw new Error("This group is no longer available.");await setDoc(doc(db,"studyGroups",groupId,"members",auth.currentUser.uid),{uid:auth.currentUser.uid,displayName:currentProfile.fullName||"Member",role:currentProfile.role,joinedAt:serverTimestamp(),inviteCode:code});featureNotice("joinGroupMessage",`You joined ${group.data().name}.`);e.currentTarget.reset();await loadGroups();}catch(err){console.error(err);featureNotice("joinGroupMessage",err.message||"Could not join group.",true);}});
async function loadGroups(){const host=$("groupsList");host.textContent="Loading groups…";try{const snap=await getDocs(query(collection(db,"studyGroups"),where("status","==","active")));host.innerHTML="";let count=0;for(const d of snap.docs){const member=await getDoc(doc(db,"studyGroups",d.id,"members",auth.currentUser.uid));if(!member.exists())continue;count++;const g=d.data();const row=document.createElement("div");row.className="feed-item group-row";const info=document.createElement("div");info.innerHTML=`<h4>${safeText(g.name)}</h4><div class="feed-meta">${safeText(g.subject||"")}</div>`;const open=document.createElement("button");open.type="button";open.className="button secondary";open.textContent="Open chat";open.addEventListener("click",()=>{activeGroup={id:d.id,...g};openFeature("chat");loadGroupChat();});row.append(info,open);host.appendChild(row);}if(!count)host.textContent="You have not joined any study groups yet.";}catch(e){console.error(e);host.textContent="Could not load study groups. Check Firestore rules.";}}
async function loadGroupChat(){if(!activeGroup)return;$("chatHeading").textContent=activeGroup.name;$("chatHint").textContent=`${activeGroup.subject||"Study group"} · Keep messages respectful and focused on learning.`;const host=$("chatMessages");host.textContent="Loading messages…";try{const snap=await getDocs(query(collection(db,"studyGroups",activeGroup.id,"messages"),orderBy("createdAt","asc"),limit(100)));host.innerHTML="";snap.forEach(d=>{const m=d.data();const bubble=document.createElement("div");bubble.className="chat-bubble"+(m.senderUid===auth.currentUser.uid?" mine":"");bubble.innerHTML=`<small>${safeText(m.senderName||"Member")} · ${safeText(formatDate(m.createdAt))}</small>${safeText(m.text)}`;host.appendChild(bubble);});host.scrollTop=host.scrollHeight;}catch(e){console.error(e);host.textContent="Could not load group messages.";}}
$("chatForm").addEventListener("submit",async e=>{e.preventDefault();if(!activeGroup){featureNotice("chatMessage","Open a study group first.",true);return;}const textValue=$("chatInput").value.trim();if(!textValue)return;try{await addDoc(collection(db,"studyGroups",activeGroup.id,"messages"),{text:textValue,senderUid:auth.currentUser.uid,senderName:currentProfile.fullName||"Member",createdAt:serverTimestamp()});$("chatInput").value="";await loadGroupChat();}catch(err){console.error(err);featureNotice("chatMessage",err.message||"Could not send message.",true);}});
async function loadNotifications(){
  const host=$("notificationsList");host.textContent="Loading notifications…";
  try{
    const [announcementSnap,assignmentSnap,testSnap]=await Promise.all([
      getDocs(query(collection(db,"announcements"),where("status","==","published"),orderBy("createdAt","desc"),limit(15))),
      getDocs(query(collection(db,"assignments"),where("status","==","published"),orderBy("createdAt","desc"),limit(15))),
      getDocs(query(collection(db,"tests"),where("status","==","published"),limit(15)))
    ]);
    const updates=[];
    announcementSnap.forEach(d=>{const x=d.data();updates.push({kind:"Announcement",title:x.title||"New announcement",body:x.body||"",date:x.createdAt});});
    assignmentSnap.forEach(d=>{const x=d.data();updates.push({kind:"Assignment",title:x.title||"New assignment",body:`${x.subject||"Subject"} · Due: ${x.dueDate||"Not specified"}`,date:x.createdAt});});
    testSnap.forEach(d=>{const x=d.data();updates.push({kind:"New test",title:`${x.subject||"Subject"} — ${x.topic||"Test"}`,body:`${x.questionCount||0} questions · ${x.durationMinutes||0} minutes`,date:x.createdAt});});
    updates.sort((a,b)=>(b.date?.toMillis?.()||0)-(a.date?.toMillis?.()||0));
    host.innerHTML="";
    if(!updates.length){host.textContent="You’re all caught up. There are no new updates yet.";return;}
    updates.slice(0,30).forEach(x=>host.appendChild(makeFeedItem(`${x.kind}: ${x.title}`,x.body,formatDate(x.date))));
  }catch(error){console.error(error);host.textContent="Could not load notifications. Check Firestore rules and internet connection.";}
}
$("announcementForm").addEventListener("submit",async e=>{e.preventDefault();if(!approvedTeacher()){featureNotice("announcementMessage","Only verified and approved teachers can publish announcements.",true);return;}const btn=e.currentTarget.querySelector("button");btn.disabled=true;try{await addDoc(collection(db,"announcements"),{title:$("announcementTitle").value.trim(),body:$("announcementBody").value.trim(),creatorUid:auth.currentUser.uid,teacherName:currentProfile.fullName,status:"published",createdAt:serverTimestamp()});e.currentTarget.reset();featureNotice("announcementMessage","Announcement published.");await loadAnnouncements();}catch(err){console.error(err);featureNotice("announcementMessage",err.message||"Could not publish announcement.",true);}finally{btn.disabled=false;}});
async function loadAnnouncements(){const host=$("announcementsList");host.textContent="Loading announcements…";try{const snap=await getDocs(query(collection(db,"announcements"),where("status","==","published"),orderBy("createdAt","desc"),limit(30)));host.innerHTML="";if(snap.empty){host.textContent="There are no announcements yet.";return;}snap.forEach(d=>{const a=d.data();host.appendChild(makeFeedItem(a.title,a.body,`${a.teacherName||"Teacher"} · ${formatDate(a.createdAt)}`));});}catch(e){console.error(e);host.textContent="Could not load announcements. Check Firestore rules.";}}
function setupWorkspaceForUser(user){$("workspace").hidden=false;$("dashboardName").textContent=`Welcome, ${currentProfile.fullName||user.displayName||"learner"}!`;$("accountRoleStatus").textContent=currentProfile.role==="teacher"?(approvedTeacher()?"Verified teacher account — teaching tools are enabled.":"Teacher account pending verification. Student learning features remain available; teacher publishing tools are locked."):"Student account — you can access shared learning features.";const locked=!approvedTeacher();["assignmentForm","groupCreateForm","announcementForm"].forEach(id=>{const form=$(id);form.classList.toggle("teacher-locked",locked);[...form.elements].forEach(el=>{if(el.tagName!=="BUTTON")el.disabled=locked;});const btn=form.querySelector("button");if(btn)btn.disabled=locked;});$("workspace").hidden=false;}


onAuthStateChanged(auth, async (user) => {
  logoutButton.hidden = !user;
  if (user && !user.emailVerified) {
    currentProfile = null;
    testHub.hidden = true;
    $("workspace").hidden = true;
    teacherTestArea.hidden = true;
    studentTestArea.hidden = true;
    showMessage("Please verify your email using the link we sent before using the study hub.", true);
    await signOut(auth);
    return;
  }
  if (user) {
    await loadUserDashboard(user);
  } else {
    currentProfile = null;
    testHub.hidden = true;
    $("workspace").hidden = true;
    teacherTestArea.hidden = true;
    studentTestArea.hidden = true;
  }
});
