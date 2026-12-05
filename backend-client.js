import { firebaseConfig, AI_API_URL } from "./firebase-config.js";

const statusEl = document.getElementById("aiConnectionStatus");
const $ = s => document.querySelector(s);

let auth, db, currentUser = null;

async function initFirebase() {
  try {
    const base = "https://www.gstatic." + "com/firebasejs/12.6.0/";
    const { initializeApp } = await import(base + "firebase-app.js");
    const { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } = await import(base + "firebase-auth.js");
    const { getFirestore, doc, getDoc, setDoc } = await import(base + "firebase-firestore.js");

    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);

    $("#loginBtn")?.addEventListener("click", async () => {
      if (currentUser) {
        if (confirm("লগআউট করতে চাও?")) await signOut(auth);
        return;
      }
      try {
        await signInWithPopup(auth, new GoogleAuthProvider());
      } catch (e) {
        alert("Login সমস্যা: " + e.message);
      }
    });

    window.saveCloud = async function () {
      if (!currentUser || !db) return;
      try {
        await setDoc(doc(db, "users", currentUser.uid, "private", "studyData"), {
          tasks: localStorage.getItem("adm_v3_tasks") || "[]",
          notes: localStorage.getItem("adm_v3_notes") || "[]",
          syllabus: localStorage.getItem("adm_v3_syllabus") || "[]",
          updatedAt: Date.now()
        });
      } catch (e) { console.warn(e); }
    };

    async function loadCloud() {
      try {
        const ref = doc(db, "users", currentUser.uid, "private", "studyData");
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const d = snap.data();
          for (const k of ["tasks", "notes", "syllabus"]) {
            if (typeof d[k] === "string") localStorage.setItem("adm_v3_" + k, d[k]);
          }
          if (window.renderAll) window.renderAll();
        } else await window.saveCloud();
      } catch (e) { console.warn(e); }
    }

    onAuthStateChanged(auth, async user => {
      currentUser = user;
      const b = $("#loginBtn");
      if (b) b.textContent = user ? "✓ " + (user.displayName?.split(" ")[0] || "Account") : "G Login";
      if (user) {
        if (statusEl) statusEl.textContent = "Cloud Sync ও AI চালু — " + user.email;
        await loadCloud();
      } else if (statusEl) {
        statusEl.textContent = "Cloud Sync ও AI ব্যবহারের জন্য G Login করো।";
      }
    });
  } catch (err) {
    if (statusEl) statusEl.textContent = "Error: " + err.message;
  }
}

initFirebase();

async function api(data) {
  if (!currentUser) throw new Error("আগে G Login করো।");
  const t = await currentUser.getIdToken();
  const r = await fetch(AI_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": "Bearer " + t },
    body: JSON.stringify(data)
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || "AI request failed");
  return d;
}

$("#chatForm")?.addEventListener("submit", async e => {
  e.preventDefault();
  const q = $("#chatQuestion").value.trim();
  if (!q) return;
  const box = $("#chatMessages");
  box.insertAdjacentHTML("beforeend", `<div class="msg user">${q}</div><div class="msg bot">উত্তর তৈরি হচ্ছে…</div>`);
  const reply = box.lastElementChild;
  $("#chatQuestion").value = "";
  try {
    reply.textContent = (await api({ action: "chat", question: q })).answer;
  } catch (err) {
    reply.textContent = "সমস্যা: " + err.message;
  }
});

async function youtube(task) {
  const url = $("#youtubeUrl")?.value.trim(), out = $("#ytOutput");
  if (!url) { out.textContent = "আগে YouTube লিংক দাও।"; return; }
  out.textContent = "ভিডিও বিশ্লেষণ হচ্ছে…";
  try {
    out.textContent = (await api({ action: "youtube", url, task, question: $("#ytQuestion")?.value || "" })).answer;
  } catch (e) {
    out.textContent = "সমস্যা: " + e.message;
  }
}

$("#ytNotes")?.addEventListener("click", () => youtube("study-kit"));
$("#ytQuiz")?.addEventListener("click", () => youtube("quiz"));
$("#ytAsk")?.addEventListener("click", () => youtube("ask"));
    
