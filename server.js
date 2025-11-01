require('dotenv').config();
const express = require('express');
const multer = require('multer');
const QRCode = require('qrcode');
const cors = require('cors');
const mongoose = require('mongoose');
const cloudinary = require('cloudinary').v2;




// ---- Cloudinary init ----
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ---- MongoDB init ----
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch((err) => console.error('❌ MongoDB error:', err.message));

// ---- Schema ----
const Person = mongoose.model(
  'Person',
  new mongoose.Schema({
    first: String,
    last: String,
    title: String,
    employee_id: String,
    phone: String,
    email: String,
    photo: String,
    created_at: { type: Date, default: Date.now },
  })
);

// ---- Express setup ----
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const upload = multer({ storage: multer.memoryStorage() });

// serve static files from public/
app.use(express.static('public'));

// ---- Routes ----
app.get('/', (req, res) => res.redirect('/admin.html'));
app.get('/admin.html', (_, res) => res.type('html').send(adminHTML()));
app.get('/profile.html', (_, res) => res.type('html').send(profileHTML()));

// ---- API ----

// Create
// Create
app.post('/api/people', upload.single('photo'), async (req, res) => {
  try {
    const data = req.body;
    let photoUrl = '';

    // ✅ Proper Cloudinary upload using a stream
    if (req.file) {
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'idcards' },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        stream.end(req.file.buffer);
      });
      photoUrl = result.secure_url;
    }

    const person = await Person.create({ ...data, photo: photoUrl });
    res.json(person);
  } catch (e) {
    console.error('Upload error:', e);
    res.status(500).json({ error: e.message });
  }
});

// Update
app.put('/api/people/:id', upload.single('photo'), async (req, res) => {
  try {
    const updates = { ...req.body };

    // ✅ Upload new photo if included
    if (req.file) {
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'idcards' },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        stream.end(req.file.buffer);
      });
      updates.photo = result.secure_url;
    }

    const person = await Person.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!person) return res.status(404).json({ error: 'Not found' });
    res.json(person);
  } catch (e) {
    console.error('Update error:', e);
    res.status(500).json({ error: e.message });
  }
});

// Delete
app.delete('/api/people/:id', async (req, res) => {
  try {
    const person = await Person.findByIdAndDelete(req.params.id);
    if (!person) return res.status(404).json({ error: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// List
app.get('/api/people', async (_, res) => res.json(await Person.find().sort({ created_at: -1 })));

// Get single
app.get('/api/people/:id', async (req, res) => {
  const person = await Person.findById(req.params.id);
  if (!person) return res.status(404).json({ error: 'Not found' });
  res.json(person);
});

// QR
app.get('/qr/:id', async (req, res) => {
  const id = req.params.id;
  const url = `${req.protocol}://${req.get('host')}/profile.html?id=${id}`;
  const qr = await QRCode.toBuffer(url, { width: 400 });
  res.type('png').send(qr);
});

// ---- Server ----
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running: http://localhost:${PORT}`));

// ---- HTML ----
// ---- inside server.js ----

function adminHTML() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta charset="utf-8">
  <link rel="icon" type="image/x-icon" href="/favicon.ico" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="apple-touch-icon" href="/logoJobwaytech.jpg" />
  <title>Jobway Tech - Admin Panel</title>
  <style>
    :root {
      --blue: #007bff;
      --light-blue: #e9f2ff;
      --gray: #6c757d;
      --white: #ffffff;
      --danger: #dc3545;
      --warning: #ffc107;
      --info: #17a2b8;
      --success: #28a745;
    }

    * {
      box-sizing: border-box;
    }

    body {
      font-family: "Segoe UI", Roboto, Arial, sans-serif;
      background: #f5f7fb;
      margin: 0;
      color: #333;
    }

    .navbar {
      background: var(--blue);
      color: var(--white);
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 14px 24px;
      box-shadow: 0 2px 6px rgba(0,0,0,0.15);
    }

    .navbar h2 {
      margin: 0;
      font-size: 22px;
      font-weight: 600;
      letter-spacing: 0.3px;
    }

    .navbar button {
      background: var(--white);
      color: var(--blue);
      border: none;
      padding: 8px 14px;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 500;
      transition: 0.3s;
    }
    .navbar button:hover {
      background: #dce8ff;
    }

    .container {
      max-width: 900px;
      margin: 30px auto;
      background: var(--white);
      border-radius: 10px;
      box-shadow: 0 3px 10px rgba(0,0,0,0.1);
      padding: 25px 30px;
    }

    form {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 12px 16px;
      margin-bottom: 30px;
    }

    input, button.primary {
      padding: 10px;
      border-radius: 6px;
      border: 1px solid #ccc;
      font-size: 14px;
      width: 100%;
    }

    input:focus {
      border-color: var(--blue);
      outline: none;
      box-shadow: 0 0 4px rgba(0,123,255,0.3);
    }

    button.primary {
      grid-column: span 2;
      background: var(--blue);
      color: var(--white);
      border: none;
      cursor: pointer;
      font-weight: 600;
      transition: 0.3s;
    }
    button.primary:hover {
      background: #0056b3;
    }

    .people {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 18px;
    }

    .card {
      background: var(--white);
      border-radius: 10px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.08);
      text-align: center;
      padding: 15px;
      transition: 0.3s;
    }

    .card:hover {
      transform: translateY(-5px);
      box-shadow: 0 5px 15px rgba(0,0,0,0.1);
    }

    .photo {
      width: 120px;
      height: 120px;
      object-fit: cover;
      border-radius: 50%;
      border: 3px solid var(--blue);
      margin-bottom: 10px;
    }

    .card h4 {
      margin: 8px 0 5px;
      color: #333;
      font-weight: 600;
    }

    .qr {
      width: 100px;
      height: 100px;
      margin-top: 5px;
      border-radius: 8px;
      border: 1px solid #eee;
    }

    .btn-group {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 10px;
    }

    .btn-group button {
      padding: 6px 10px;
      border-radius: 6px;
      font-size: 13px;
      border: none;
      cursor: pointer;
      transition: 0.25s;
    }

    .view-btn { background: var(--info); color: white; }
    .edit-btn { background: var(--warning); color: #333; }
    .delete-btn { background: var(--danger); color: white; }

    .view-btn:hover { background: #138496; }
    .edit-btn:hover { background: #e0a800; }
    .delete-btn:hover { background: #c82333; }

    #loginBox {
      text-align: center;
      margin-top: 100px;
    }

    #loginBox input {
      padding: 10px;
      width: 250px;
      border-radius: 6px;
      border: 1px solid #ccc;
    }

    #loginBox button {
      margin-top: 10px;
      padding: 8px 16px;
      background: var(--blue);
      color: var(--white);
      border: none;
      border-radius: 6px;
      cursor: pointer;
      transition: 0.3s;
    }

    #loginBox button:hover {
      background: #0056b3;
    }

  </style>
</head>
<body>
  <div id="app"></div>

  <script>
    const PASSWORD = "${process.env.ADMIN_PASSWORD}";

    if (!localStorage.admin) {
      document.getElementById("app").innerHTML = \`
        <div id='loginBox'>
          <h2>🔐 Admin Login</h2>
          <input id='pwd' type='password' placeholder='Enter password'>
          <br>
          <button id='loginBtn'>Login</button>
        </div>\`;
      document.getElementById("loginBtn").addEventListener("click", login);
    } else {
      loadAdmin();
    }

    function login() {
      const v = document.getElementById("pwd").value;
      if (v === PASSWORD) {
        localStorage.admin = true;
        loadAdmin();
      } else {
        alert("❌ Wrong password");
      }
    }

    function logout() {
      localStorage.removeItem("admin");
      location.reload();
    }

    async function getPeople() {
      return fetch("/api/people").then(r => r.json());
    }

    async function render() {
      const div = document.getElementById("people");
      const data = await getPeople();
      div.innerHTML = "";

      data.forEach(p => {
        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = \`
          <img src='\${p.photo || "https://via.placeholder.com/150"}' class='photo'>
          <h4>\${p.first} \${p.last}</h4>
          <img src='/qr/\${p._id}' class='qr'>
          <div class='btn-group'>
            <button class='view-btn' onclick="viewPerson('\${p._id}')">View</button>
            <button class='edit-btn' onclick="editPerson('\${p._id}')">Edit</button>
            <button class='delete-btn' onclick="deletePerson('\${p._id}')">Delete</button>
          </div>\`;
        div.append(card);
      });
    }

    function loadAdmin() {
      document.getElementById("app").innerHTML = \`
        <div class='navbar'>
          <h2>🧑‍💼 Jobway Tech - Admin Panel</h2>
          <button onclick='logout()'>Logout</button>
        </div>
        <div class='container'>
          <form id='form'>
            <input name='first' placeholder='First Name' required>
            <input name='last' placeholder='Last Name' required>
            <input name='title' placeholder='Title'>
            <input name='employee_id' placeholder='Employee ID'>
            <input name='phone' placeholder='Phone'>
            <input name='email' placeholder='Email'>
            <input type='file' name='photo' accept='image/*'>
            <button class='primary'>➕ Add Person</button>
          </form>
          <div id='people' class='people'></div>
        </div>\`;
      document.getElementById("form").onsubmit = submitForm;
      render();
    }

    async function submitForm(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const editingId = e.target.dataset.editing;

      if (editingId) {
        await fetch("/api/people/" + editingId, { method: "PUT", body: fd });
        alert("✅ Employee updated successfully!");
        delete e.target.dataset.editing;
        e.target.classList.remove("editing");
        e.target.querySelector(".primary").textContent = "➕ Add Person";
        const cancelBtn = document.querySelector(".cancel-edit");
        if (cancelBtn) cancelBtn.remove();
      } else {
        await fetch("/api/people", { method: "POST", body: fd });
        alert("✅ Employee added successfully!");
      }

      e.target.reset();
      render();
    }

    async function deletePerson(id) {
      if (!confirm("🗑️ Delete this record?")) return;
      await fetch("/api/people/" + id, { method: "DELETE" });
      render();
    }

    function viewPerson(id) {
      window.open("/profile.html?id=" + id, "_blank");
    }

    async function editPerson(id) {
      const p = await fetch("/api/people/" + id).then(r => r.json());
      const form = document.getElementById("form");

      form.first.value = p.first || "";
      form.last.value = p.last || "";
      form.title.value = p.title || "";
      form.employee_id.value = p.employee_id || "";
      form.phone.value = p.phone || "";
      form.email.value = p.email || "";

      form.dataset.editing = id;
      form.classList.add("editing");
      form.querySelector(".primary").textContent = "✏️ Update Person";

      if (!document.querySelector(".cancel-edit")) {
        const cancelBtn = document.createElement("button");
        cancelBtn.textContent = "❌ Cancel Edit";
        cancelBtn.type = "button";
        cancelBtn.className = "cancel-edit";
        cancelBtn.onclick = () => cancelEdit();
        form.append(cancelBtn);
      }

      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function cancelEdit() {
      const form = document.getElementById("form");
      delete form.dataset.editing;
      form.reset();
      form.classList.remove("editing");
      form.querySelector(".primary").textContent = "➕ Add Person";
      const cancelBtn = document.querySelector(".cancel-edit");
      if (cancelBtn) cancelBtn.remove();
    }
  </script>
</body>
</html>`;
}

function profileHTML() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <link rel="icon" type="image/x-icon" href="/favicon.ico" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="apple-touch-icon" href="/logoJobwaytech.jpg" />
  <title>Job way Tech Consultant & Training - ID</title>

  <style>
    :root { --primary: #007bff; --shadow: rgba(0,0,0,0.15); }
    * { box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg,#e3f2fd,#ffffff);
      display:flex;align-items:center;justify-content:center;
      min-height:100vh;margin:0;padding:16px;perspective:1000px;
    }
    .card {
      background:#fff;border-radius:16px;box-shadow:0 12px 30px var(--shadow);
      max-width:380px;width:100%;overflow:hidden;text-align:center;border-top:6px solid var(--primary);
      transform-style:preserve-3d;animation:cardLift 1s ease forwards;transition:all .4s;
    }
    .card:hover { transform:translateY(-6px) rotateX(3deg); box-shadow:0 18px 45px rgba(0,123,255,0.25); }
    .logo { background:var(--primary); color:#fff; padding:14px 0; font-weight:600; font-size:18px; }
    .photo { width:130px;height:130px;border-radius:50%;object-fit:cover;border:4px solid var(--primary);
      margin-top:18px; box-shadow:0 0 18px rgba(0,123,255,0.25); animation:pulseGlow 2.5s infinite ease-in-out; }
    h2{ margin:12px 0 4px; font-size:22px; color:#333; animation:fadeInUp .6s .4s both; }
    .role{ color:var(--primary); font-weight:500; font-size:15px; margin-bottom:14px; }
    .details { text-align:left; padding:0 24px; animation:fadeInUp .6s .6s both; }
    .info-row { display:flex; justify-content:space-between; align-items:center; padding:10px 0;
      font-size:15px; border-bottom:1px solid #eee; }
    .info-row:last-child{ border-bottom:none; }
    .info-label { color:var(--primary); font-weight:600; }
    .info-value { text-align:right; color:#333; max-width:65%; word-break:break-word; }
    .qr { margin-top:18px; width:140px;height:140px;border-radius:12px;border:1px solid #ddd;background:#fafafa;
      padding:8px; opacity:0; animation:qrFadeIn 1.2s 1s forwards; box-shadow:0 0 8px rgba(0,123,255,0.15); }
    .download { display:inline-block;margin:18px 0 20px;background:var(--primary);color:#fff;padding:10px 22px;border-radius:8px;
      text-decoration:none;font-weight:500; transition:all .3s; animation:fadeInUp .6s 1s both; }
    .download:hover{ background:#0056b3; transform:scale(1.05); box-shadow:0 0 15px rgba(0,123,255,0.4); }
    footer{ font-size:12px;color:#999;padding-bottom:12px; animation:fadeIn 1.2s 1.2s both; }

    /* animations */
    @keyframes cardLift { from{opacity:0;transform:rotateX(15deg) translateY(40px);} to{opacity:1;transform:rotateX(0) translateY(0);} }
    @keyframes fadeInUp { from{opacity:0;transform:translateY(20px);} to{opacity:1;transform:translateY(0);} }
    @keyframes fadeIn { from{opacity:0;} to{opacity:1;} }
    @keyframes pulseGlow { 0%,100%{box-shadow:0 0 12px rgba(0,123,255,0.25);} 50%{box-shadow:0 0 25px rgba(0,123,255,0.6);} }
    @keyframes qrFadeIn { from{opacity:0;transform:scale(.9);} to{opacity:1;transform:scale(1);} }

    /* responsive */
    @media (max-width:480px){
      .card{ max-width:95%; border-radius:14px; }
      .photo{ width:110px;height:110px; }
      h2{ font-size:20px; }
      .role{ font-size:14px; }
      .info-row{ font-size:13.5px; }
      .qr{ width:120px; height:120px; }
      .download{ padding:8px 18px; font-size:14px; }
    }
  </style>
</head>
<body>
  <div class="card" id="profileCard">
    <div class="logo">Jobway Tech Consultant & Training</div>
    <div style="padding:20px;">Loading...</div>
  </div>

  <script>
    (async () => {
      const id = new URLSearchParams(location.search).get('id');
      if (!id) { document.body.innerHTML = '<p>No profile found</p>'; return; }
      const r = await fetch('/api/people/' + id);
      if (!r.ok) { document.body.innerHTML = '<p>Profile not found</p>'; return; }
      const p = await r.json();

      document.getElementById('profileCard').innerHTML = \`
        <div class="logo">Jobway Tech Consultant & Training</div>
        <img class="photo" src="\${p.photo || '/logoJobwaytech.jpg'}" alt="Photo">
        <h2>\${p.first} \${p.last}</h2>
        <div class="role">\${p.title || 'Employee'}</div>

        <div class="details">
          <div class="info-row">
            <span class="info-label">Employee ID</span>
            <span class="info-value">\${p.employee_id || '-'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Phone</span>
            <span class="info-value">\${p.phone || '-'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Email</span>
            <span class="info-value">\${p.email || '-'}</span>
          </div>
        </div>

        <img class="qr" src="/qr/\${id}" alt="QR Code">
        <br>
        <a class="download" href="/qr/\${id}" download="qr_\${id}.png">⬇ Download QR</a>
        <footer>© Jobway Tech Consultant & Training 2025</footer>
      \`;
    })();
  </script>
</body>
</html>`;
}
