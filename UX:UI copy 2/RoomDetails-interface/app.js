const isLoggedIn = sessionStorage.getItem("isLoggedIn") === "true";
if (!isLoggedIn) {
  window.location.href = "../forms-interface/login-forms/login.html";
}

const modal = document.getElementById("roomModal");
const modalTitle = document.getElementById("modalTitle");
const modalHero = modal.querySelector(".modal-hero");
const modalThumbs = modal.querySelectorAll(".modal-thumbs img");
const bookBtn = modal.querySelector(".book-btn");
const RESERVATION_FORM_URL = "../forms-interface/reservationForm/reservation.html";
const RESERVATIONS_KEY = "transientReservation";
const LEGACY_RESERVATIONS_KEY = "Reservations";
const ACCOUNT_PROFILES_KEY = "accountProfiles";

const tabs = document.querySelectorAll(".tab");
const browseCards = document.getElementById("browseCards");
const browseDetails = document.getElementById("browseDetails");
const myReservationsSection = document.getElementById("myReservationsSection");
const myAccountSection = document.getElementById("myAccountSection");
const reservationList = document.getElementById("reservationList");
const accountCard = document.getElementById("accountCard");
const toastStack = document.getElementById("toastStack");

const roomSearch = document.getElementById("roomSearch");
const availabilityFilter = document.getElementById("availabilityFilter");
const sortRooms = document.getElementById("sortRooms");
const availabilityGrid = document.getElementById("availabilityGrid");
const availabilityMonth = document.getElementById("availabilityMonth");
const availabilityPrev = document.getElementById("availabilityPrev");
const availabilityNext = document.getElementById("availabilityNext");

let availabilityDate = new Date();

function showToast(message, type = "info") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastStack.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add("show"));

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 220);
  }, 2600);
}

function parseRoomPrice(card) {
  const priceText = card.querySelector(".cta-price")?.textContent || "";
  const match = priceText.match(/[\d,]+(?:\.\d+)?/);
  return match ? Number(match[0].replace(/,/g, "")) : 0;
}

function applyRoomFilters() {
  const query = (roomSearch?.value || "").trim().toLowerCase();
  const availability = availabilityFilter?.value || "all";
  const sortValue = sortRooms?.value || "default";

  const cards = Array.from(browseCards.querySelectorAll(".card"));

  cards.forEach((card) => {
    const title = card.querySelector(".card-title")?.textContent.toLowerCase() || "";
    const meta = card.querySelector(".meta")?.textContent.toLowerCase() || "";
    const chipText = Array.from(card.querySelectorAll(".chip")).map((x) => x.textContent.toLowerCase()).join(" ");
    const status = card.querySelector(".status")?.classList.contains("available") ? "available" : "booked";

    const matchesQuery = !query || `${title} ${meta} ${chipText}`.includes(query);
    const matchesAvailability = availability === "all" || status === availability;

    card.classList.toggle("hidden", !(matchesQuery && matchesAvailability));
  });

  if (sortValue !== "default") {
    const visibleCards = cards.filter((card) => !card.classList.contains("hidden"));
    visibleCards.sort((a, b) => {
      const aPrice = parseRoomPrice(a);
      const bPrice = parseRoomPrice(b);
      return sortValue === "price-asc" ? aPrice - bPrice : bPrice - aPrice;
    });
    visibleCards.forEach((card) => browseCards.appendChild(card));
  }
}

function renderAvailabilityCalendar() {
  if (!availabilityGrid || !availabilityMonth) {
    return;
  }

  const year = availabilityDate.getFullYear();
  const month = availabilityDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startWeekday = firstDay.getDay();
  const totalDays = lastDay.getDate();

  const bookedDays = new Set([2, 7, 12, 19, 27]);

  availabilityMonth.textContent = firstDay.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const dayLabels = ["S", "M", "T", "W", "T", "F", "S"];
  let html = dayLabels.map((label) => `<div class="day-label">${label}</div>`).join("");

  for (let i = 0; i < startWeekday; i += 1) {
    html += '<div class="day-cell muted"></div>';
  }

  for (let day = 1; day <= totalDays; day += 1) {
    const cls = bookedDays.has(day) ? "booked" : "available";
    html += `<button type="button" class="day-cell ${cls}" aria-label="${cls} day ${day}">${day}</button>`;
  }

  availabilityGrid.innerHTML = html;
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value || "N/A";
  }
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function formatTime(value) {
  if (!value || !value.includes(":")) {
    return value || "N/A";
  }
  const [hours, minutes] = value.split(":");
  const hour = Number.parseInt(hours, 10);
  if (Number.isNaN(hour)) {
    return value;
  }
  const ampm = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minutes} ${ampm}`;
}

function formatStatusLabel(status) {
  const value = (status || "confirmed").toLowerCase();
  return value.charAt(0).toUpperCase() + value.slice(1);
}

async function encryptProfilePhone(text) {
  const salted = `${text}-samsons-local`;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salted));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function getStoredReservations() {
  return JSON.parse(localStorage.getItem(RESERVATIONS_KEY) || localStorage.getItem(LEGACY_RESERVATIONS_KEY) || "[]");
}

function saveReservations(reservations) {
  localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(reservations));
  if (localStorage.getItem(LEGACY_RESERVATIONS_KEY)) {
    localStorage.setItem(LEGACY_RESERVATIONS_KEY, JSON.stringify(reservations));
  }
}

function getAccountProfile(email) {
  const profiles = JSON.parse(localStorage.getItem(ACCOUNT_PROFILES_KEY) || "{}");
  return profiles[email] || null;
}

function setAccountProfile(oldEmail, profile) {
  const profiles = JSON.parse(localStorage.getItem(ACCOUNT_PROFILES_KEY) || "{}");
  if (oldEmail && oldEmail !== profile.email) {
    delete profiles[oldEmail];
  }
  profiles[profile.email] = profile;
  localStorage.setItem(ACCOUNT_PROFILES_KEY, JSON.stringify(profiles));
}

function setFieldError(input, message) {
  const errorNode = document.getElementById(`${input.id}Error`);
  if (!errorNode) {
    return;
  }
  errorNode.textContent = message || "";
  input.classList.toggle("field-invalid", Boolean(message));
}

// Render saved reservations for the signed-in user inside the My Reservations tab.
function renderMyReservations() {
  const currentUserEmail = (sessionStorage.getItem("currentUserEmail") || "").toLowerCase();
  const currentUserRole = sessionStorage.getItem("userRole") || "user";
  const stored = getStoredReservations();

  const visibleReservations = currentUserRole === "admin"
    ? stored
    : stored.filter((item) => (item.createdBy || item.email || "").toLowerCase() === currentUserEmail);

  if (!visibleReservations.length) {
    reservationList.innerHTML = `
      <article class="reservation-empty">
        <h3>No reservations yet</h3>
        <p>Complete the reservation form and your saved data will appear here.</p>
      </article>
    `;
    return;
  }

  reservationList.innerHTML = visibleReservations
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .map((item) => {
      const status = (item.status || "confirmed").toLowerCase();
      return `
        <article class="reservation-card">
          <div class="reservation-head">
            <h3>${item.name || "Guest"}</h3>
            <span class="reservation-status ${status}">${formatStatusLabel(item.status)}</span>
          </div>
          <div class="reservation-meta">
            <div class="reservation-row"><span class="reservation-label">Date</span><span class="reservation-value">${formatDate(item.date)}</span></div>
            <div class="reservation-row"><span class="reservation-label">Time</span><span class="reservation-value">${formatTime(item.time)}</span></div>
            <div class="reservation-row"><span class="reservation-label">Guests</span><span class="reservation-value">${item.guests || "N/A"}</span></div>
            <div class="reservation-row"><span class="reservation-label">Email</span><span class="reservation-value">${item.email || "N/A"}</span></div>
            <div class="reservation-row"><span class="reservation-label">Phone</span><span class="reservation-value">${item.phone || "N/A"}</span></div>
          </div>
          <button class="reservation-cancel" type="button" data-id="${item.id}">Cancel reservation</button>
        </article>
      `;
    })
    .join("");

  document.querySelectorAll(".reservation-cancel").forEach((button) => {
    button.addEventListener("click", () => {
      const id = Number.parseInt(button.dataset.id || "", 10);
      cancelReservationById(id);
    });
  });
}

function cancelReservationById(id) {
  if (Number.isNaN(id)) {
    return;
  }

  const stored = getStoredReservations();
  const target = stored.find((item) => Number(item.id) === id);

  if (!target) {
    return;
  }

  if ((target.status || "").toLowerCase() === "cancelled") {
    showToast("Reservation already cancelled.", "warn");
    return;
  }

  const shouldTerminate = confirm("Do you want to cancel this reservation?");
  if (!shouldTerminate) {
    return;
  }

  const updated = stored.map((item) => Number(item.id) === id
    ? { ...item, status: "cancelled", cancelledAt: new Date().toISOString() }
    : item
  );

  saveReservations(updated);
  renderMyReservations();
  showToast("Reservation cancelled.", "success");
}

function renderMyAccount() {
  const currentUserEmail = (sessionStorage.getItem("currentUserEmail") || "").toLowerCase();
  const currentUserName = sessionStorage.getItem("currentUserName") || "";
  const currentUserRole = sessionStorage.getItem("userRole") || "user";
  const profile = getAccountProfile(currentUserEmail);

  accountCard.innerHTML = `
    <article class="reservation-card">
      <div class="reservation-head">
        <h3>My Account</h3>
        <span class="reservation-status confirmed">Active</span>
      </div>
      <form id="accountForm" class="account-form" novalidate>
        <label class="account-field">
          <span>Full name</span>
          <input id="accountName" type="text" value="${profile?.fullName || currentUserName}" minlength="2" maxlength="80" required />
          <small class="field-error" id="accountNameError"></small>
        </label>
        <label class="account-field">
          <span>Email</span>
          <input id="accountEmail" type="email" value="${profile?.email || currentUserEmail}" required />
          <small class="field-error" id="accountEmailError"></small>
        </label>
        <label class="account-field">
          <span>Phone</span>
          <input id="accountPhone" type="tel" value="${profile?.phone || ""}" placeholder="09XXXXXXXXX" pattern="^09\\d{9}$" required />
          <small class="field-error" id="accountPhoneError"></small>
        </label>
        <label class="account-field account-readonly">
          <span>Role</span>
          <input type="text" value="${currentUserRole}" readonly />
        </label>
        <button class="account-save" type="submit">Save account details</button>
      </form>
    </article>
  `;

  const accountForm = document.getElementById("accountForm");
  accountForm.addEventListener("submit", handleAccountSave);
}

async function handleAccountSave(event) {
  event.preventDefault();

  const oldEmail = (sessionStorage.getItem("currentUserEmail") || "").toLowerCase();
  const fullNameInput = document.getElementById("accountName");
  const emailInput = document.getElementById("accountEmail");
  const phoneInput = document.getElementById("accountPhone");

  const fullName = fullNameInput.value.trim();
  const email = emailInput.value.trim().toLowerCase();
  const phone = phoneInput.value.trim();

  setFieldError(fullNameInput, "");
  setFieldError(emailInput, "");
  setFieldError(phoneInput, "");

  let valid = true;

  if (fullName.length < 2) {
    setFieldError(fullNameInput, "Enter at least 2 characters.");
    valid = false;
  }

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailValid) {
    setFieldError(emailInput, "Enter a valid email address.");
    valid = false;
  }

  const phoneValid = /^09\d{9}$/.test(phone);
  if (!phoneValid) {
    setFieldError(phoneInput, "Use 09XXXXXXXXX format.");
    valid = false;
  }

  if (!valid) {
    showToast("Please fix the highlighted fields.", "warn");
    return;
  }

  const users = JSON.parse(localStorage.getItem("users") || "[]");
  const duplicateUser = users.find((u) => u.email === email && u.email !== oldEmail);
  if (duplicateUser) {
    setFieldError(emailInput, "This email is already used.");
    showToast("Email already exists.", "error");
    return;
  }

  const encryptedPhone = await encryptProfilePhone(phone);
  const updatedUsers = users.map((user) => {
    if (user.email === oldEmail) {
      return {
        ...user,
        fullName,
        email,
        phoneEncrypted: encryptedPhone
      };
    }
    return user;
  });

  if (updatedUsers.length) {
    localStorage.setItem("users", JSON.stringify(updatedUsers));
  }

  const reservations = getStoredReservations();
  const updatedReservations = reservations.map((item) => {
    const ownerEmail = (item.createdBy || item.email || "").toLowerCase();
    if (ownerEmail === oldEmail) {
      return {
        ...item,
        name: fullName,
        email,
        phone,
        createdBy: email
      };
    }
    return item;
  });
  saveReservations(updatedReservations);

  setAccountProfile(oldEmail, {
    fullName,
    email,
    phone,
    role: sessionStorage.getItem("userRole") || "user"
  });

  sessionStorage.setItem("currentUserName", fullName);
  sessionStorage.setItem("currentUserEmail", email);

  showToast("Account details updated.", "success");
  renderMyAccount();
}

function switchTab(mode) {
  tabs.forEach((tab) => {
    const isActive = tab.dataset.tab === mode;
    tab.classList.toggle("active", isActive);
  });

  const showReservations = mode === "reservations";
  const showAccount = mode === "account";

  browseCards.classList.toggle("hidden", showReservations || showAccount);
  browseDetails.classList.toggle("hidden", showReservations || showAccount);
  document.getElementById("browseControls").classList.toggle("hidden", showReservations || showAccount);
  myReservationsSection.classList.toggle("hidden", !showReservations);
  myAccountSection.classList.toggle("hidden", !showAccount);

  if (showReservations) {
    renderMyReservations();
  }

  if (showAccount) {
    renderMyAccount();
  }
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => switchTab(tab.dataset.tab));
});

roomSearch?.addEventListener("input", applyRoomFilters);
availabilityFilter?.addEventListener("change", applyRoomFilters);
sortRooms?.addEventListener("change", applyRoomFilters);

availabilityPrev?.addEventListener("click", () => {
  availabilityDate = new Date(availabilityDate.getFullYear(), availabilityDate.getMonth() - 1, 1);
  renderAvailabilityCalendar();
});

availabilityNext?.addEventListener("click", () => {
  availabilityDate = new Date(availabilityDate.getFullYear(), availabilityDate.getMonth() + 1, 1);
  renderAvailabilityCalendar();
});

if (bookBtn) {
  // Send the user to the reservation form and carry the selected room name.
  bookBtn.addEventListener("click", () => {
    sessionStorage.setItem("selectedRoomName", modalTitle.textContent || "Studio Unit");
    window.location.href = RESERVATION_FORM_URL;
  });
}

// Open the room modal with details from the selected room card.
document.querySelectorAll(".cta").forEach((button) => {
  button.addEventListener("click", () => {
    const room = button.dataset.room || "Studio Unit";
    const hero = button.dataset.hero || "images/studio-1.jpg";
    modalTitle.textContent = room;
    modalHero.src = hero;
    modalThumbs[0].src = hero;
    modal.setAttribute("aria-hidden", "false");
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
  });
});

// Close the modal when the user clicks the backdrop or close control.
modal.addEventListener("click", (event) => {
  if (event.target.dataset.close === "true") {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }
});

applyRoomFilters();
renderAvailabilityCalendar();
