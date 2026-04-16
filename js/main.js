// ── DATA ──────────────────────────────────────────────
const LS_KEY = "contacthub_contacts";
let contacts = JSON.parse(localStorage.getItem(LS_KEY)) || [];
let currentFilter = "all";
let editingId = null;
let deletingId = null;

const bsContactModal = new bootstrap.Modal(
  document.getElementById("contactModal"),
);
const bsDeleteModal = new bootstrap.Modal(
  document.getElementById("deleteModal"),
);

// Avatar colors palette
const avatarColors = [
  "#0f4c75",
  "#1b6ca8",
  "#e84393",
  "#0e9f6e",
  "#d97706",
  "#7c3aed",
  "#dc2626",
  "#0891b2",
  "#16a34a",
  "#9d174d",
];

function getAvatarColor(name) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return avatarColors[Math.abs(h) % avatarColors.length];
}

function getInitials(name) {
  const parts = name.trim().split(" ");
  return (parts[0][0] + (parts[1] ? parts[1][0] : "")).toUpperCase();
}

// ── SAVE / LOAD ───────────────────────────────────────
function save() {
  localStorage.setItem(LS_KEY, JSON.stringify(contacts));
}

// ── RENDER ────────────────────────────────────────────
function render() {
  const query = document
    .getElementById("search-input")
    .value.toLowerCase()
    .trim();
  const grid = document.getElementById("contacts-grid");

  let list = [...contacts];

  if (currentFilter === "favorites") list = list.filter((c) => c.favorite);

  if (query) {
    list = list.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.phone.toLowerCase().includes(query) ||
        c.email.toLowerCase().includes(query),
    );
  }

  // Stats
  document.getElementById("total-count").textContent = contacts.length;
  document.getElementById("fav-count").textContent = contacts.filter(
    (c) => c.favorite,
  ).length;

  if (list.length === 0) {
    grid.innerHTML = `<div class="empty-state">
      <i class="bi bi-person-x"></i>
      <p>${query ? "No contacts match your search." : currentFilter === "favorites" ? "No favorites yet. Click ⭐ on a contact." : "No contacts yet. Add your first one!"}</p>
    </div>`;
    return;
  }

  grid.innerHTML = list
    .map(
      (c) => `
    <div class="contact-card" id="card-${c.id}">
      <div class="card-top">
        <div class="avatar" style="background:${getAvatarColor(c.name)}">${getInitials(c.name)}</div>
        <div class="card-name-wrap">
          <p class="card-name">${escHtml(c.name)}</p>
          <p class="card-job">${c.job ? escHtml(c.job) : '<span style="color:#bbb">No job title</span>'}</p>
        </div>
        <button class="btn-fav" onclick="toggleFav('${c.id}')" title="${c.favorite ? "Remove from favorites" : "Add to favorites"}">
          <i class="bi ${c.favorite ? "bi-star-fill" : "bi-star"}"></i>
        </button>
      </div>
      <div class="card-details">
        <div class="card-detail-row">
          <i class="bi bi-telephone-fill"></i>
          <a href="tel:${escHtml(c.phone)}">${escHtml(c.phone)}</a>
        </div>
        <div class="card-detail-row">
          <i class="bi bi-envelope-fill"></i>
          <a href="mailto:${escHtml(c.email)}">${escHtml(c.email)}</a>
        </div>
      </div>
      <div class="card-actions">
        <a href="tel:${escHtml(c.phone)}" title="Call">
          <i class="bi bi-telephone-fill"></i>
        </a>
        <a href="mailto:${escHtml(c.email)}" title="Email">
          <i class="bi bi-envelope-fill"></i>
        </a>
        <button class="btn-edit" onclick="openEditModal('${c.id}')" title="Edit">
          <i class="bi bi-pencil-fill"></i>
        </button>
        <button class="btn-delete" onclick="openDeleteModal('${c.id}')" title="Delete">
          <i class="bi bi-trash3-fill"></i>
        </button>
      </div>
    </div>
  `,
    )
    .join("");
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ── FILTER ────────────────────────────────────────────
function setFilter(filter, btn) {
  currentFilter = filter;
  document.querySelectorAll(".ch-filter-btn").forEach((b) => {
    b.classList.remove("active", "fav-active");
  });
  if (filter === "favorites") btn.classList.add("fav-active");
  else btn.classList.add("active");
  render();
}

document.getElementById("search-input").addEventListener("input", render);

// ── ADD MODAL ─────────────────────────────────────────
function openAddModal() {
  editingId = null;
  document.getElementById("modal-title").textContent = "Add Contact";
  document.getElementById("modal-save-btn").innerHTML =
    '<i class="bi bi-plus-lg me-1"></i> Add Contact';
  clearForm();
  bsContactModal.show();
}

// ── EDIT MODAL ────────────────────────────────────────
function openEditModal(id) {
  const c = contacts.find((x) => x.id === id);
  if (!c) return;
  editingId = id;
  document.getElementById("modal-title").textContent = "Edit Contact";
  document.getElementById("modal-save-btn").innerHTML =
    '<i class="bi bi-check-lg me-1"></i> Save Changes';
  document.getElementById("f-name").value = c.name;
  document.getElementById("f-phone").value = c.phone;
  document.getElementById("f-email").value = c.email;
  document.getElementById("f-job").value = c.job || "";
  clearErrors();
  bsContactModal.show();
}

// ── SAVE (ADD or EDIT) ────────────────────────────────
function saveContact() {
  if (!validateForm()) return;

  const name = document.getElementById("f-name").value.trim();
  const phone = document.getElementById("f-phone").value.trim();
  const email = document.getElementById("f-email").value.trim();
  const job = document.getElementById("f-job").value.trim();

  if (editingId) {
    const idx = contacts.findIndex((c) => c.id === editingId);
    if (idx > -1) {
      contacts[idx] = { ...contacts[idx], name, phone, email, job };
      showToast(
        "Contact updated successfully.",
        "success",
        "bi-check-circle-fill",
      );
    }
  } else {
    contacts.push({
      id: "c_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      name,
      phone,
      email,
      job,
      favorite: false,
      createdAt: Date.now(),
    });
    showToast("Contact added successfully.", "success", "bi-person-plus-fill");
  }

  save();
  render();
  bsContactModal.hide();
  clearForm();
}

// ── DELETE ────────────────────────────────────────────
function openDeleteModal(id) {
  const c = contacts.find((x) => x.id === id);
  if (!c) return;
  deletingId = id;
  document.getElementById("delete-name").textContent = c.name;
  bsDeleteModal.show();
}
function confirmDelete() {
  contacts = contacts.filter((c) => c.id !== deletingId);
  save();
  render();
  bsDeleteModal.hide();
  showToast("Contact deleted.", "danger", "bi-trash3-fill");
  deletingId = null;
}

// ── FAVORITES ─────────────────────────────────────────
function toggleFav(id) {
  const idx = contacts.findIndex((c) => c.id === id);
  if (idx === -1) return;
  contacts[idx].favorite = !contacts[idx].favorite;
  save();
  render();
  showToast(
    contacts[idx].favorite ? "Added to favorites." : "Removed from favorites.",
    contacts[idx].favorite ? "success" : "warning",
    contacts[idx].favorite ? "bi-star-fill" : "bi-star",
  );
}

// ── VALIDATION ────────────────────────────────────────
function validateForm() {
  let valid = true;
  clearErrors();

  const name = document.getElementById("f-name").value.trim();
  const phone = document.getElementById("f-phone").value.trim();
  const email = document.getElementById("f-email").value.trim();

  if (name.length < 2) {
    setError("f-name", "err-name", "Name must be at least 2 characters.");
    valid = false;
  }

  const phoneRgx = /^\+?[\d\s\-().]{7,20}$/;
  if (!phoneRgx.test(phone)) {
    setError(
      "f-phone",
      "err-phone",
      "Please enter a valid phone number (7-20 digits).",
    );
    valid = false;
  }

  const emailRgx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRgx.test(email)) {
    setError("f-email", "err-email", "Please enter a valid email address.");
    valid = false;
  }

  // Duplicate check
  const dupPhone = contacts.find(
    (c) => c.phone === phone && c.id !== editingId,
  );
  const dupEmail = contacts.find(
    (c) => c.email === email && c.id !== editingId,
  );
  if (dupPhone) {
    setError("f-phone", "err-phone", "This phone number already exists.");
    valid = false;
  }
  if (dupEmail) {
    setError("f-email", "err-email", "This email address already exists.");
    valid = false;
  }

  return valid;
}

function setError(inputId, errId, msg) {
  document.getElementById(inputId).classList.add("is-invalid");
  const el = document.getElementById(errId);
  el.textContent = msg;
  el.style.display = "block";
}

function clearErrors() {
  ["f-name", "f-phone", "f-email"].forEach((id) => {
    const input = document.getElementById(id);
    if (input) input.classList.remove("is-invalid");
  });
  ["err-name", "err-phone", "err-email"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = "";
      el.style.display = "none";
    }
  });
}

function clearForm() {
  ["f-name", "f-phone", "f-email", "f-job"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  clearErrors();
}

// ── TOAST ─────────────────────────────────────────────
function showToast(msg, type = "success", icon = "bi-check-circle-fill") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `ch-toast ${type}`;
  toast.innerHTML = `<i class="bi ${icon}" style="font-size:16px;"></i> ${msg}`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.3s";
  }, 2600);
  setTimeout(() => toast.remove(), 3000);
}

// ── SEED DATA (first load) ─────────────────────────────
if (contacts.length === 0) {
  contacts = [
    {
      id: "c_seed1",
      name: "Ahmed Hassan",
      phone: "+20 100 123 4567",
      email: "ahmed.hassan@gmail.com",
      job: "Software Engineer",
      favorite: true,
      createdAt: Date.now() - 5000,
    },
    {
      id: "c_seed2",
      name: "Sara Mohamed",
      phone: "+20 111 987 6543",
      email: "sara.m@outlook.com",
      job: "UI/UX Designer",
      favorite: false,
      createdAt: Date.now() - 4000,
    },
    {
      id: "c_seed3",
      name: "Omar Ali",
      phone: "+20 122 555 0011",
      email: "omar.ali@company.com",
      job: "Project Manager",
      favorite: true,
      createdAt: Date.now() - 3000,
    },
    {
      id: "c_seed4",
      name: "Nour Ibrahim",
      phone: "+20 155 444 7788",
      email: "nour.i@mail.com",
      job: "Data Analyst",
      favorite: false,
      createdAt: Date.now() - 2000,
    },
    {
      id: "c_seed5",
      name: "Yasmine Khaled",
      phone: "+20 106 321 9900",
      email: "yasmine.k@gmail.com",
      job: "Marketing Lead",
      favorite: false,
      createdAt: Date.now() - 1000,
    },
  ];
  save();
}

// ── INIT ──────────────────────────────────────────────
render();
