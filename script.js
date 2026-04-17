import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, doc, getDoc, updateDoc, writeBatch } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDh2oOoNFtPP3T3mQdMc1i3d9xl2pdECP8",
  authDomain: "dakahlia-payroll.firebaseapp.com",
  projectId: "dakahlia-payroll",
  storageBucket: "dakahlia-payroll.firebasestorage.app",
  messagingSenderId: "981623966511",
  appId: "1:981623966511:web:4deddbb89aba96cf372fda"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const mainBtn = document.getElementById('main-btn');
const toggleLink = document.getElementById('toggle-link');
const logoutBtn = document.getElementById('logout-btn');
const adminAccessBtn = document.getElementById('admin-access-btn');
const adminControls = document.getElementById('admin-controls');
const uploadBtn = document.getElementById('upload-btn');
const fileInput = document.getElementById('csv-file');
const uploadStatus = document.getElementById('upload-status');

// --- نظام الدخول ---
async function handleAuth() {
    const user = document.getElementById('username').value.trim();
    const pass = document.getElementById('password').value;
    const pin = document.getElementById('user-pin').value;
    
    if (!user || !pass) return alert("يرجى إدخال البيانات");

    try {
        const docRef = doc(db, "employees", user);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) return alert("عفواً، الرقم غير مسجل");

        const data = docSnap.data();
        if (mainBtn.innerText === "دخول") {
            if (data.isRegistered && data.password === pass) {
                showSalary(data);
            } else {
                alert("بيانات الدخول خطأ أو الحساب غير مفعل");
            }
        } else {
            if (data.isRegistered) return alert("الحساب مفعل مسبقاً");
            const code = prompt("كود التفعيل (2026):");
            if (code !== "2026") return alert("كود خطأ");
            await updateDoc(docRef, { password: pass, pin: pin, isRegistered: true });
            alert("تم التفعيل بنجاح!");
            location.reload();
        }
    } catch (e) { alert("خطأ في الاتصال بالسيرفر"); }
}

function showSalary(data) {
    document.getElementById('auth-section').style.display = 'none';
    document.getElementById('salary-section').style.display = 'block';
    document.getElementById('display-name').innerText = data.name;
    document.getElementById('total-val').innerText = (data.total || 0).toLocaleString() + " ج.م";
    document.getElementById('ins-val').innerText = "-" + (data.ins || 0).toLocaleString() + " ج.م";
    document.getElementById('med-val').innerText = "-" + (data.med || 0).toLocaleString() + " ج.م";
    document.getElementById('net-val').innerText = ((data.total || 0) - (data.ins || 0) - (data.med || 0)).toLocaleString() + " ج.م";
}

// --- نظام الـ Admin (الرفع التلقائي) ---
adminAccessBtn.addEventListener('click', () => {
    // الباسورد الجديد الذي طلبته
    if (prompt("كلمة مرور المسؤول:") === "Dakahlia Payroll IT Hussein") {
        adminControls.style.display = "block";
        adminAccessBtn.style.display = "none";
    }
});

uploadBtn.addEventListener('click', () => {
    const file = fileInput.files[0];
    if (!file) return alert("اختر ملف CSV أولاً");

    uploadStatus.innerText = "جاري التحديث...";
    Papa.parse(file, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: async function(results) {
            const batch = writeBatch(db);
            let count = 0;
            results.data.forEach(row => {
                if (row['رقم التليفون']) {
                    const phone = String(row['رقم التليفون']).trim();
                    const ref = doc(db, "employees", phone);
                    batch.set(ref, {
                        name: row['اسم الموظف'],
                        total: Number(row['الاجمالي للراتب']) || 0,
                        ins: Number(row['التأمينات']) || 0,
                        med: Number(row['التأمين الطبي']) || 0,
                    }, { merge: true });
                    count++;
                }
            });
            await batch.commit();
            uploadStatus.innerText = `✅ تم تحديث ${count} موظف!`;
            alert("تم التحديث بنجاح");
        }
    });
});

mainBtn.addEventListener('click', handleAuth);
toggleLink.addEventListener('click', () => {
    const pField = document.getElementById('user-pin');
    const title = document.getElementById('auth-title');
    if (mainBtn.innerText === "دخول") {
        mainBtn.innerText = "تسجيل الحساب"; title.innerText = "📝 حساب جديد"; pField.style.display = "block";
    } else {
        mainBtn.innerText = "دخول"; title.innerText = "🔐 دخول الموظفين"; pField.style.display = "none";
    }
});
logoutBtn.addEventListener('click', () => location.reload());