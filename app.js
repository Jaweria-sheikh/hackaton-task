import { initializeApp } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js";
import { 
  getAuth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";
import { 
  getDatabase, 
  ref, 
  set, 
  get, 
  child, 
  update, 
  push, 
  onValue 
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-database.js";

// Firebase Config
  const firebaseConfig = {
    apiKey: "AIzaSyC7TrAl2zeU7PLFFUOUhJCFG4Vm4v1027Q",
    authDomain: "hackaton-project-d9984.firebaseapp.com",
    databaseURL: "https://hackaton-project-d9984-default-rtdb.firebaseio.com",
    projectId: "hackaton-project-d9984",
    storageBucket: "hackaton-project-d9984.firebasestorage.app",
    messagingSenderId: "175276712571",
    appId: "1:175276712571:web:edf66c6ff8504a3359f8de",
    measurementId: "G-E67GF8EZC8"
  };

// Initialize Firebase App, Auth & Realtime Database
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

// Global Application State
let currentUser = null;
let currentUserRole = null; 
let customerAuthMode = 'login'; 
let providerAuthMode = 'login'; 
let providersData = {};
let selectedProviderId = null;
let currentRatingSelection = 5;

// Required Initial Seed Providers
const SEED_PROVIDERS = {
  "prov_1": {
    name: "Alex Miller",
    category: "Electrician",
    location: "Downtown",
    experience: 8,
    price: 55,
    rating: 4.9,
    reviewsCount: 34,
    avatar: "https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=150&auto=format&fit=crop&q=80"
  },
  "prov_2": {
    name: "Sarah Jenkins",
    category: "Plumber",
    location: "Westside",
    experience: 6,
    price: 60,
    rating: 4.8,
    reviewsCount: 29,
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80"
  },
  "prov_3": {
    name: "Clean & Shine Co.",
    category: "Home Cleaning",
    location: "Metro Region",
    experience: 5,
    price: 40,
    rating: 4.7,
    reviewsCount: 52,
    avatar: "https://images.unsplash.com/photo-1581579438747-1dc8d1e2729f?w=150&auto=format&fit=crop&q=80"
  },
  "prov_4": {
    name: "David Vance",
    category: "HVAC / AC Repair",
    location: "North Suburbs",
    experience: 10,
    price: 75,
    rating: 4.95,
    reviewsCount: 41,
    avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80"
  },
  "prov_5": {
    name: "Michael Chang",
    category: "Carpentry",
    location: "East District",
    experience: 7,
    price: 50,
    rating: 4.65,
    reviewsCount: 18,
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80"
  },
  "prov_6": {
    name: "Elena Rostova",
    category: "Appliance Repair",
    location: "South Bay",
    experience: 9,
    price: 65,
    rating: 4.85,
    reviewsCount: 38,
    avatar: "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=150&auto=format&fit=crop&q=80"
  }
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  seedDatabaseIfNeeded();
  setupAuthListener();
  listenToProviders();
  window.navigateTo('home');
});

// Light/Dark Theme Controller
function initTheme() {
  const savedTheme = localStorage.getItem('qs_theme') || 'dark';
  if (savedTheme === 'dark') {
    document.documentElement.classList.add('dark');
    updateThemeIcon(true);
  } else {
    document.documentElement.classList.remove('dark');
    updateThemeIcon(false);
  }
}

window.toggleTheme = function() {
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem('qs_theme', isDark ? 'dark' : 'light');
  updateThemeIcon(isDark);
};

function updateThemeIcon(isDark) {
  const icon = document.getElementById('theme-toggle-icon');
  if (!icon) return;
  icon.className = isDark ? 'fa-solid fa-sun text-amber-400 text-lg' : 'fa-solid fa-moon text-indigo-600 text-lg';
}

// Category Badge Helper
function getCategoryBadgeClass(category) {
  switch (category) {
    case 'Electrician': return 'badge-electrician';
    case 'Plumber': return 'badge-plumber';
    case 'Home Cleaning': return 'badge-cleaning';
    case 'HVAC / AC Repair': return 'badge-hvac';
    case 'Carpentry': return 'badge-carpentry';
    case 'Appliance Repair': return 'badge-appliance';
    default: return 'bg-indigo-600';
  }
}

// Toast System
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  const styles = {
    success: 'bg-emerald-500 text-white shadow-emerald-500/30',
    error: 'bg-rose-500 text-white shadow-rose-500/30',
    info: 'bg-indigo-600 text-white shadow-indigo-500/30'
  };
  
  toast.className = `px-5 py-3 rounded-2xl ${styles[type] || styles.info} shadow-xl text-sm font-bold flex items-center gap-3 pointer-events-auto toast-item`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// Client Router Navigation
window.navigateTo = function(viewId) {
  document.querySelectorAll('.view-section').forEach(el => el.classList.add('hidden'));
  const target = document.getElementById(`view-${viewId}`);
  if (target) {
    target.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

// Seed Database if empty
async function seedDatabaseIfNeeded() {
  try {
    const snapshot = await get(child(ref(db), 'providers'));
    if (!snapshot.exists()) {
      await set(ref(db, 'providers'), SEED_PROVIDERS);
    }
  } catch (err) {
    console.error("Firebase Seeding Error:", err);
  }
}

// Live Realtime Providers Synchronizer
function listenToProviders() {
  const providersRef = ref(db, 'providers');
  onValue(providersRef, (snapshot) => {
    providersData = snapshot.val() || {};
    renderProviders(providersData);
    if (selectedProviderId && providersData[selectedProviderId]) {
      renderProviderDetail(selectedProviderId);
    }
  });
}

// Filter and Search Engine
window.filterProviders = function() {
  const query = document.getElementById('search-input').value.toLowerCase();
  const category = document.getElementById('category-filter').value;

  const filtered = {};
  Object.keys(providersData).forEach(id => {
    const p = providersData[id];
    const matchesSearch = p.name.toLowerCase().includes(query) || p.category.toLowerCase().includes(query);
    const matchesCategory = category === 'All' || p.category === category;
    if (matchesSearch && matchesCategory) {
      filtered[id] = p;
    }
  });
  renderProviders(filtered);
};

function renderProviders(data) {
  const grid = document.getElementById('providers-grid');
  grid.innerHTML = '';

  const keys = Object.keys(data);
  if (keys.length === 0) {
    grid.innerHTML = `<div class="col-span-full py-12 text-center text-slate-400 font-semibold">No service providers match your search.</div>`;
    return;
  }

  keys.forEach(id => {
    const p = data[id];
    const badgeClass = getCategoryBadgeClass(p.category);
    const card = document.createElement('div');
    card.className = "group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 dark:hover:border-indigo-500 rounded-3xl p-6 transition-all duration-300 hover:shadow-2xl hover:shadow-indigo-500/10 flex flex-col justify-between";
    card.innerHTML = `
      <div>
        <div class="flex items-start justify-between gap-4 mb-4">
          <img src="${p.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'}" class="w-16 h-16 rounded-2xl object-cover border-2 border-indigo-500 shadow-md group-hover:scale-105 transition-transform duration-300"/>
          <span class="px-3 py-1 ${badgeClass} text-white text-xs font-black rounded-full shadow-md">${p.category}</span>
        </div>
        <h3 class="text-xl font-black text-slate-900 dark:text-white group-hover:text-indigo-500 transition-colors">${p.name}</h3>
        <p class="text-slate-500 dark:text-slate-400 text-sm mt-1 flex items-center gap-1.5 font-medium"><i class="fa-solid fa-location-dot text-indigo-500 text-xs"></i> ${p.location}</p>
        
        <div class="flex items-center gap-4 mt-5 text-xs text-slate-600 dark:text-slate-300 border-t border-b border-slate-100 dark:border-slate-800/80 py-3 font-semibold">
          <div><span class="text-slate-400">Exp:</span> <strong class="text-slate-900 dark:text-white">${p.experience} yrs</strong></div>
          <div><span class="text-slate-400">Rate:</span> <strong class="text-slate-900 dark:text-white">$${p.price}/hr</strong></div>
          <div class="ml-auto flex items-center gap-1 text-amber-500 font-black text-sm">
            <i class="fa-solid fa-star"></i> ${p.rating ? p.rating.toFixed(1) : 'New'}
          </div>
        </div>
      </div>

      <button onclick="openProviderDetail('${id}')" class="mt-6 w-full py-3.5 bg-slate-100 dark:bg-slate-800 hover:bg-gradient-to-r hover:from-indigo-600 hover:to-purple-600 hover:text-white text-slate-800 dark:text-slate-200 font-extrabold rounded-2xl text-sm transition-all duration-300 flex items-center justify-center gap-2 shadow-sm">
        Book Expert Service <i class="fa-solid fa-chevron-right text-xs"></i>
      </button>
    `;
    grid.appendChild(card);
  });
}

// Open Detailed Provider Card
window.openProviderDetail = function(id) {
  selectedProviderId = id;
  renderProviderDetail(id);
  navigateTo('provider-detail');
};

function renderProviderDetail(id) {
  const p = providersData[id];
  if (!p) return;

  const badgeClass = getCategoryBadgeClass(p.category);
  const detailCard = document.getElementById('provider-detail-card');
  detailCard.innerHTML = `
    <div class="text-center">
      <img src="${p.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'}" class="w-28 h-28 rounded-3xl object-cover mx-auto border-4 border-indigo-500 shadow-xl mb-3"/>
      <h2 class="text-2xl font-black text-slate-900 dark:text-white">${p.name}</h2>
      <span class="inline-block mt-1 px-3.5 py-1 ${badgeClass} text-white text-xs font-black rounded-full shadow-md">${p.category}</span>
    </div>

    <div class="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800 text-sm font-semibold">
      <div class="flex justify-between"><span class="text-slate-400">Location:</span><span class="text-slate-800 dark:text-white">${p.location}</span></div>
      <div class="flex justify-between"><span class="text-slate-400">Experience:</span><span class="text-slate-800 dark:text-white">${p.experience} Years</span></div>
      <div class="flex justify-between"><span class="text-slate-400">Hourly Rate:</span><span class="text-slate-800 dark:text-white">$${p.price}/hr</span></div>
      <div class="flex justify-between"><span class="text-slate-400">Rating:</span><span class="text-amber-500 font-black flex items-center gap-1"><i class="fa-solid fa-star"></i> ${p.rating ? p.rating.toFixed(1) : 'New'} (${p.reviewsCount || 0})</span></div>
    </div>
  `;

  document.getElementById('book-service-type').value = `${p.category} — ${p.name}`;
}

// Authentication Forms Toggle
window.setCustomerAuthMode = function(mode) {
  customerAuthMode = mode;
  document.getElementById('cust-tab-login').className = mode === 'login' ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400 pb-1 font-bold' : 'text-slate-400 hover:text-slate-600 dark:hover:text-white pb-1';
  document.getElementById('cust-tab-signup').className = mode === 'signup' ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400 pb-1 font-bold' : 'text-slate-400 hover:text-slate-600 dark:hover:text-white pb-1';
  document.getElementById('cust-signup-fields').classList.toggle('hidden', mode === 'login');
  document.getElementById('cust-submit-btn').innerText = mode === 'login' ? 'Sign In' : 'Create Account';
};

window.setProviderAuthMode = function(mode) {
  providerAuthMode = mode;
  document.getElementById('prov-tab-login').className = mode === 'login' ? 'text-pink-600 dark:text-pink-400 border-b-2 border-pink-600 dark:border-pink-400 pb-1 font-bold' : 'text-slate-400 hover:text-slate-600 dark:hover:text-white pb-1';
  document.getElementById('prov-tab-signup').className = mode === 'signup' ? 'text-pink-600 dark:text-pink-400 border-b-2 border-pink-600 dark:border-pink-400 pb-1 font-bold' : 'text-slate-400 hover:text-slate-600 dark:hover:text-white pb-1';
  document.getElementById('prov-signup-fields').classList.toggle('hidden', mode === 'login');
  document.getElementById('prov-submit-btn').innerText = mode === 'login' ? 'Sign In' : 'Register Provider';
};

window.handleCustomerAuth = async function(e) {
  e.preventDefault();
  const email = document.getElementById('cust-email').value;
  const password = document.getElementById('cust-password').value;

  try {
    if (customerAuthMode === 'signup') {
      const name = document.getElementById('cust-name').value;
      if (!name) return showToast('Please enter your full name', 'error');

      const userCred = await createUserWithEmailAndPassword(auth, email, password);
      const uid = userCred.user.uid;

      await set(ref(db, `users/${uid}`), { uid, email, name, role: 'customer' });
      showToast('Customer account registered successfully!', 'success');
    } else {
      await signInWithEmailAndPassword(auth, email, password);
      showToast('Welcome back!', 'success');
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.handleProviderAuth = async function(e) {
  e.preventDefault();
  const email = document.getElementById('prov-email').value;
  const password = document.getElementById('prov-password').value;

  try {
    if (providerAuthMode === 'signup') {
      const name = document.getElementById('prov-name').value;
      const category = document.getElementById('prov-category').value;
      const location = document.getElementById('prov-location').value || 'Downtown';
      const experience = document.getElementById('prov-experience').value || 3;
      const price = document.getElementById('prov-price').value || 50;

      if (!name) return showToast('Please enter your provider/business name', 'error');

      const userCred = await createUserWithEmailAndPassword(auth, email, password);
      const uid = userCred.user.uid;

      await set(ref(db, `users/${uid}`), { uid, email, name, role: 'provider' });

      await set(ref(db, `providers/${uid}`), {
        name,
        category,
        location,
        experience: Number(experience),
        price: Number(price),
        rating: 5.0,
        reviewsCount: 0,
        avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150"
      });

      showToast('Provider profile registered in Realtime Database!', 'success');
    } else {
      await signInWithEmailAndPassword(auth, email, password);
      showToast('Provider logged in successfully!', 'success');
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// Global Auth State Handler
function setupAuthListener() {
  onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    const navActions = document.getElementById('nav-actions');

    if (user) {
      const snapshot = await get(child(ref(db), `users/${user.uid}`));
      if (snapshot.exists()) {
        currentUserRole = snapshot.val().role;
      } else {
        currentUserRole = 'customer';
      }

      navActions.innerHTML = `
        <button onclick="navigateTo('${currentUserRole === 'provider' ? 'provider-dashboard' : 'customer-dashboard'}')" class="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-extrabold text-xs rounded-xl shadow-md transition flex items-center gap-2">
          <i class="fa-solid fa-gauge"></i> ${currentUserRole === 'provider' ? 'Provider Dashboard' : 'My Bookings'}
        </button>
        <button onclick="handleLogout()" class="px-3.5 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl transition">
          <i class="fa-solid fa-right-from-bracket"></i>
        </button>
      `;

      if (currentUserRole === 'customer') {
        listenToCustomerBookings(user.uid);
      } else if (currentUserRole === 'provider') {
        listenToProviderBookings(user.uid);
      }

    } else {
      currentUserRole = null;
      navActions.innerHTML = `
        <button onclick="navigateTo('customer-auth')" class="px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl transition">
          Customer Portal
        </button>
        <button onclick="navigateTo('provider-auth')" class="px-4 py-2 bg-gradient-to-r from-pink-600 to-purple-600 text-white font-extrabold text-xs rounded-xl shadow-md transition">
          Provider Portal
        </button>
      `;
    }
  });
}

window.handleLogout = async function() {
  await signOut(auth);
  showToast('Logged out successfully', 'info');
  navigateTo('home');
};

// Create Unique Service Booking
window.handleCreateBooking = async function(e) {
  e.preventDefault();
  if (!currentUser) {
    showToast('Please login as a customer to place a booking', 'error');
    navigateTo('customer-auth');
    return;
  }
  if (currentUserRole !== 'customer') {
    showToast('Only customers can book services', 'error');
    return;
  }

  const date = document.getElementById('book-date').value;
  const time = document.getElementById('book-time').value;
  const location = document.getElementById('book-location').value;
  const description = document.getElementById('book-description').value;

  if (!date || !time || !location || !description) {
    showToast('Please complete all required fields', 'error');
    return;
  }

  const provider = providersData[selectedProviderId];
  const newBookingRef = push(ref(db, 'bookings'));
  const bookingId = "BOOK-" + Math.floor(100000 + Math.random() * 900000);

  const bookingData = {
    id: bookingId,
    dbKey: newBookingRef.key,
    customerId: currentUser.uid,
    customerEmail: currentUser.email,
    providerId: selectedProviderId,
    providerName: provider.name,
    serviceCategory: provider.category,
    date,
    time,
    location,
    description,
    status: 'Pending',
    hasReviewed: false,
    createdAt: Date.now()
  };

  await set(newBookingRef, bookingData);
  showToast('Booking request submitted!', 'success');
  document.getElementById('booking-form').reset();
  navigateTo('customer-dashboard');
};

// Realtime Customer Dashboard
function listenToCustomerBookings(customerId) {
  const bookingsRef = ref(db, 'bookings');
  onValue(bookingsRef, (snapshot) => {
    const data = snapshot.val() || {};
    const container = document.getElementById('customer-bookings-container');
    container.innerHTML = '';

    const customerBookings = Object.values(data).filter(b => b.customerId === customerId);

    if (customerBookings.length === 0) {
      container.innerHTML = `<div class="py-12 text-center text-slate-400 font-semibold bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">No active bookings found.</div>`;
      return;
    }

    customerBookings.sort((a,b) => b.createdAt - a.createdAt).forEach(b => {
      const card = document.createElement('div');
      card.className = "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl";
      
      const statusColors = {
        Pending: 'bg-amber-500/10 text-amber-500 border-amber-500/30',
        Accepted: 'bg-blue-500/10 text-blue-500 border-blue-500/30',
        'In Progress': 'bg-indigo-500/10 text-indigo-500 border-indigo-500/30',
        Completed: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30',
        Rejected: 'bg-rose-500/10 text-rose-500 border-rose-500/30'
      };

      card.innerHTML = `
        <div class="space-y-1">
          <div class="flex items-center gap-3">
            <span class="text-xs font-mono font-bold text-slate-400">${b.id}</span>
            <span class="px-3 py-0.5 text-xs font-extrabold rounded-full border ${statusColors[b.status]}">${b.status}</span>
          </div>
          <h4 class="text-lg font-black text-slate-900 dark:text-white">${b.serviceCategory} — <span class="text-indigo-500">${b.providerName}</span></h4>
          <p class="text-xs text-slate-500 dark:text-slate-400"><i class="fa-regular fa-calendar text-indigo-500"></i> ${b.date} at ${b.time} | <i class="fa-solid fa-location-dot text-indigo-500"></i> ${b.location}</p>
          <p class="text-sm text-slate-700 dark:text-slate-300 mt-2 bg-slate-100 dark:bg-slate-950 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">${b.description}</p>
        </div>

        <div>
          ${b.status === 'Completed' && !b.hasReviewed ? `
            <button onclick="openReviewModal('${b.dbKey}', '${b.providerId}')" class="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-extrabold text-xs rounded-xl shadow-md transition">
              <i class="fa-solid fa-star"></i> Leave Review
            </button>
          ` : b.hasReviewed ? `
            <span class="text-xs text-emerald-500 font-extrabold flex items-center gap-1"><i class="fa-solid fa-circle-check"></i> Reviewed</span>
          ` : ''}
        </div>
      `;
      container.appendChild(card);
    });
  });
}

// Realtime Provider Dashboard
function listenToProviderBookings(providerId) {
  const bookingsRef = ref(db, 'bookings');
  onValue(bookingsRef, (snapshot) => {
    const data = snapshot.val() || {};
    const container = document.getElementById('provider-bookings-container');
    container.innerHTML = '';

    const providerBookings = Object.values(data).filter(b => b.providerId === providerId);

    if (providerBookings.length === 0) {
      container.innerHTML = `<div class="py-12 text-center text-slate-400 font-semibold bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">No incoming job requests.</div>`;
      return;
    }

    providerBookings.sort((a,b) => b.createdAt - a.createdAt).forEach(b => {
      const card = document.createElement('div');
      card.className = "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl";
      
      let actionButtons = '';
      if (b.status === 'Pending') {
        actionButtons = `
          <button onclick="updateBookingStatus('${b.dbKey}', 'Accepted')" class="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs rounded-xl transition">Accept Request</button>
          <button onclick="updateBookingStatus('${b.dbKey}', 'Rejected')" class="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-xs rounded-xl transition">Reject Request</button>
        `;
      } else if (b.status === 'Accepted') {
        actionButtons = `
          <button onclick="updateBookingStatus('${b.dbKey}', 'In Progress')" class="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl transition">Set to In Progress</button>
        `;
      } else if (b.status === 'In Progress') {
        actionButtons = `
          <button onclick="updateBookingStatus('${b.dbKey}', 'Completed')" class="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs rounded-xl transition">Mark as Completed</button>
        `;
      }

      card.innerHTML = `
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <span class="text-xs font-mono font-bold text-indigo-500">${b.id}</span>
            <h4 class="text-lg font-black text-slate-900 dark:text-white">Client: ${b.customerEmail}</h4>
          </div>
          <span class="px-3 py-1 text-xs font-black rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">${b.status}</span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300 font-semibold">
          <div><strong class="text-slate-400">Date:</strong> ${b.date} at ${b.time}</div>
          <div><strong class="text-slate-400">Location:</strong> ${b.location}</div>
        </div>

        <div class="bg-slate-100 dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
          <strong class="block text-slate-400 mb-1">Problem Description:</strong>
          ${b.description}
        </div>

        <div class="flex items-center gap-3 pt-2">
          ${actionButtons}
        </div>
      `;
      container.appendChild(card);
    });
  });
}

// Business Rules Guarding
window.updateBookingStatus = async function(dbKey, newStatus) {
  try {
    const bookingRef = ref(db, `bookings/${dbKey}`);
    const snapshot = await get(bookingRef);
    if (!snapshot.exists()) return;

    const b = snapshot.val();

    if (b.status === 'Rejected') {
      showToast('Rejected bookings cannot be modified', 'error');
      return;
    }
    if (b.status === 'Completed') {
      showToast('Completed bookings cannot be edited', 'error');
      return;
    }

    await update(bookingRef, { status: newStatus });
    showToast(`Status updated to ${newStatus}`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// Ratings & Feedback Handler
window.openReviewModal = function(dbKey, providerId) {
  document.getElementById('review-booking-id').value = dbKey;
  document.getElementById('review-provider-id').value = providerId;
  selectStar(5);
  document.getElementById('review-modal').classList.remove('hidden');
};

window.closeReviewModal = function() {
  document.getElementById('review-modal').classList.add('hidden');
};

window.selectStar = function(rating) {
  currentRatingSelection = rating;
  const stars = document.getElementById('star-rating-select').children;
  for (let i = 0; i < 5; i++) {
    stars[i].className = i < rating ? 'fa-star fa-solid text-amber-400' : 'fa-star fa-regular text-slate-300 dark:text-slate-700';
  }
};

window.submitReview = async function() {
  const dbKey = document.getElementById('review-booking-id').value;
  const providerId = document.getElementById('review-provider-id').value;
  const comment = document.getElementById('review-comment').value;

  if (!comment) return showToast('Please enter a review comment', 'error');

  try {
    await update(ref(db, `bookings/${dbKey}`), { hasReviewed: true });

    const providerRef = ref(db, `providers/${providerId}`);
    const snapshot = await get(providerRef);

    if (snapshot.exists()) {
      const p = snapshot.val();
      const currentRating = p.rating || 5.0;
      const count = p.reviewsCount || 0;

      const newCount = count + 1;
      const newAvgRating = ((currentRating * count) + currentRatingSelection) / newCount;

      await update(providerRef, {
        rating: newAvgRating,
        reviewsCount: newCount
      });
    }

    showToast('Review submitted successfully!', 'success');
    closeReviewModal();
  } catch (err) {
    showToast(err.message, 'error');
  }
};