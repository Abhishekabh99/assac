const storageKey = "aiWorkshopRegistrations";
const form = document.getElementById("registration-form");
const statusEl = document.getElementById("form-status");
const tableBody = document.getElementById("registrations-body");
const adminToggle = document.getElementById("admin-toggle");
const adminContent = document.getElementById("admin-content");
const exportBtn = document.getElementById("export-csv");
const clearBtn = document.getElementById("clear-all");

const errorElements = {
  fullName: document.getElementById("fullName-error"),
  designation: document.getElementById("designation-error"),
  phone: document.getElementById("phone-error"),
  confirmation: document.getElementById("confirmation-error"),
};

const fields = {
  fullName: document.getElementById("fullName"),
  designation: document.getElementById("designation"),
  phone: document.getElementById("phone"),
  confirmation: document.getElementById("confirmation"),
};

function loadRegistrations() {
  const saved = localStorage.getItem(storageKey);
  if (!saved) return [];
  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Unable to parse saved registrations", err);
    return [];
  }
}

function saveRegistrations(list) {
  localStorage.setItem(storageKey, JSON.stringify(list));
}

function clearErrors() {
  Object.values(errorElements).forEach((el) => (el.textContent = ""));
  Object.values(fields).forEach((field) => field.classList.remove("error-state"));
  statusEl.textContent = "";
}

function normalizePhone(value) {
  const digits = value.replace(/[^0-9]/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(-10);
  }
  if (digits.length === 10) return digits;
  return digits;
}

function validateForm() {
  clearErrors();
  let isValid = true;

  if (!fields.fullName.value.trim()) {
    errorElements.fullName.textContent = "Full Name is required.";
    fields.fullName.classList.add("error-state");
    isValid = false;
  }

  if (!fields.designation.value.trim()) {
    errorElements.designation.textContent = "Designation is required.";
    fields.designation.classList.add("error-state");
    isValid = false;
  }

  const normalizedPhone = normalizePhone(fields.phone.value.trim());
  const phonePattern = /^[6-9][0-9]{9}$/;
  if (!phonePattern.test(normalizedPhone)) {
    errorElements.phone.textContent = "Enter a valid Indian mobile number (10 digits, starts with 6-9).";
    fields.phone.classList.add("error-state");
    isValid = false;
  }

  if (!fields.confirmation.checked) {
    errorElements.confirmation.textContent = "Please confirm your details.";
    isValid = false;
  }

  return { isValid, normalizedPhone };
}

function generateRegId() {
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `AIW-20260110-${randomPart}`;
}

function renderTable(registrations) {
  tableBody.innerHTML = "";

  if (!registrations.length) {
    const row = document.createElement("tr");
    row.className = "empty-row";
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.textContent = "No registrations yet.";
    row.appendChild(cell);
    tableBody.appendChild(row);
    return;
  }

  registrations
    .slice()
    .reverse()
    .forEach((entry) => {
      const row = document.createElement("tr");
      const date = new Date(entry.timestamp);
      row.innerHTML = `
        <td>${entry.fullName}</td>
        <td>${entry.designation}</td>
        <td>${entry.phone}</td>
        <td>${date.toLocaleString()}</td>
        <td>${entry.registrationId}</td>
      `;
      tableBody.appendChild(row);
    });
}

function exportCSV(registrations) {
  if (!registrations.length) return;
  const headers = ["Name", "Designation", "Phone", "Time", "Reg ID"];
  const rows = registrations.map((r) => [
    r.fullName,
    r.designation,
    r.phone,
    new Date(r.timestamp).toISOString(),
    r.registrationId,
  ]);
  const csv = [headers, ...rows]
    .map((cols) =>
      cols
        .map((val) => `"${String(val).replace(/"/g, '""')}"`)
        .join(",")
    )
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "ai-workshop-registrations.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const { isValid, normalizedPhone } = validateForm();
  if (!isValid) return;

  const registrations = loadRegistrations();
  const registrationId = generateRegId();
  const entry = {
    fullName: fields.fullName.value.trim(),
    designation: fields.designation.value.trim(),
    phone: normalizedPhone,
    timestamp: new Date().toISOString(),
    registrationId,
  };

  registrations.push(entry);
  saveRegistrations(registrations);
  renderTable(registrations);

  statusEl.textContent = `Success! Your registration ID is ${registrationId}.`;
  form.reset();
  fields.fullName.focus();
});

adminToggle.addEventListener("click", () => {
  const expanded = adminToggle.getAttribute("aria-expanded") === "true";
  adminToggle.setAttribute("aria-expanded", String(!expanded));
  adminContent.hidden = expanded;
});

exportBtn.addEventListener("click", () => {
  const registrations = loadRegistrations();
  if (!registrations.length) {
    statusEl.textContent = "No registrations to export.";
    return;
  }
  exportCSV(registrations);
  statusEl.textContent = "CSV exported.";
});

clearBtn.addEventListener("click", () => {
  const registrations = loadRegistrations();
  if (!registrations.length) {
    statusEl.textContent = "No registrations to clear.";
    return;
  }
  const confirmation = confirm("Are you sure you want to remove all saved registrations?");
  if (!confirmation) return;
  localStorage.removeItem(storageKey);
  renderTable([]);
  statusEl.textContent = "All registrations cleared.";
});

// Initialize table on load
renderTable(loadRegistrations());
