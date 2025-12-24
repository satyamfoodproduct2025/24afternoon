// Library Work Automate - Frontend Application
// Supabase-backed Library Management System

const API_BASE = '/api';

// State Management
const state = {
  currentUser: null,
  userType: null,
  currentView: 'login'
};

// API Helper Functions
async function apiCall(endpoint, method = 'GET', data = null) {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' }
  };
  
  if (data) {
    options.body = JSON.stringify(data);
  }
  
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, options);
    const result = await response.json();
    
    if (!response.ok) {
      throw new Error(result.error || 'Request failed');
    }
    
    return result;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

// Geolocation Helper
function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported'));
      return;
    }
    
    navigator.geolocation.getCurrentPosition(
      position => resolve({
        lat: position.coords.latitude,
        lng: position.coords.longitude
      }),
      error => reject(error),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}

// View Management
function showView(viewName) {
  state.currentView = viewName;
  const root = document.getElementById('root');
  
  switch(viewName) {
    case 'login':
      root.innerHTML = renderLoginView();
      attachLoginHandlers();
      break;
    case 'ownerDashboard':
      root.innerHTML = renderOwnerDashboard();
      attachOwnerDashboardHandlers();
      break;
    case 'studentDashboard':
      root.innerHTML = renderStudentDashboard();
      attachStudentDashboardHandlers();
      break;
    case 'settings':
      root.innerHTML = renderSettingsView();
      attachSettingsHandlers();
      break;
  }
}

// ============ VIEWS ============

function renderLoginView() {
  return `
    <div class="login-container">
      <div class="header-text">
        <h2>Library Work</h2>
        <h1>Automate</h1>
      </div>
      <div class="tab-buttons">
        <button class="tab-button active" id="owner-tab">Owner Login</button>
        <button class="tab-button" id="student-tab">Student Login</button>
      </div>
      <form id="loginForm">
        <input type="hidden" id="loginType" value="owner">
        <div class="input-group">
          <i class="fas fa-mobile-alt"></i>
          <input type="text" id="mobile" placeholder="Mobile Number" required>
        </div>
        <div class="input-group">
          <i class="fas fa-lock"></i>
          <input type="password" id="password" placeholder="Password" required>
        </div>
        <button type="submit" class="login-btn-final">OWNER LOGIN</button>
        <p id="errorMsg" class="error-message hidden"></p>
      </form>
    </div>
  `;
}

function renderOwnerDashboard() {
  return `
    <div class="main-panel">
      <div class="welcome-header">
        <h2>Welcome</h2>
        <p>Library Work Automate Dashboard</p>
      </div>
      <div class="button-grid">
        <button class="dashboard-btn" id="settingsBtn" style="background: linear-gradient(135deg, #009688, #00bcd4);">
          <i class="fas fa-cog"></i>
          QR & Location Setup
        </button>
        <button class="dashboard-btn" id="viewStudentsBtn" style="background: linear-gradient(135deg, #007bff, #00bcd4);">
          <i class="fas fa-users"></i>
          View All Students
        </button>
        <button class="dashboard-btn" id="attendanceBtn">
          <i class="fas fa-calendar-check"></i>
          Attendance Log
        </button>
      </div>
      <button class="logout-btn" id="logoutBtn">LOGOUT</button>
    </div>
  `;
}

function renderStudentDashboard() {
  return `
    <div class="main-panel">
      <div class="welcome-header">
        <h2>Welcome Student</h2>
        <p>${state.currentUser?.full_name || 'Student'}</p>
      </div>
      <div class="button-grid">
        <button class="dashboard-btn" id="markAttendanceBtn" style="background: linear-gradient(135deg, #17a2b8, #00bcd4);">
          <i class="fas fa-camera"></i>
          Mark Attendance
        </button>
        <button class="dashboard-btn" id="viewHistoryBtn" style="background: linear-gradient(135deg, #ff9800, #ffc107);">
          <i class="fas fa-history"></i>
          My Attendance History
        </button>
      </div>
      <button class="logout-btn" id="studentLogoutBtn">LOGOUT</button>
    </div>
  `;
}

function renderSettingsView() {
  return `
    <div class="main-panel">
      <div class="welcome-header">
        <h2>QR & GPS Settings</h2>
        <p>Setup Library Location and QR Code</p>
      </div>
      
      <div id="settingsContent">
        <div style="text-align: center; margin: 20px 0;">
          <button class="dashboard-btn" id="setLocationBtn" style="width: 80%; background: linear-gradient(135deg, #009688, #4caf50);">
            <i class="fas fa-map-marker-alt"></i>
            Set GPS Location (Current Position)
          </button>
        </div>
        
        <div style="text-align: center; margin: 20px 0;">
          <button class="dashboard-btn" id="generateQRBtn" style="width: 80%; background: linear-gradient(135deg, var(--gradient-start), #00bcd4);">
            <i class="fas fa-qrcode"></i>
            Generate & Show QR Code
          </button>
        </div>
        
        <div id="qrCodeDisplay" class="hidden">
          <img id="qrCodeImage" src="" alt="QR Code">
          <p id="qrCodeText"></p>
        </div>
        
        <div id="locationInfo" class="hidden" style="text-align: center; margin: 20px 0; padding: 20px; background: rgba(255,255,255,0.1); border-radius: 10px;">
          <h3 style="color: var(--gradient-end);">Current Location Settings</h3>
          <p><strong>Latitude:</strong> <span id="currentLat">-</span></p>
          <p><strong>Longitude:</strong> <span id="currentLng">-</span></p>
          <p><strong>Range:</strong> <span id="currentRange">20</span> meters</p>
        </div>
      </div>
      
      <div class="action-buttons-footer" style="justify-content: flex-start; margin-top: 30px;">
        <button class="back-btn" id="backToDashboardBtn"><i class="fas fa-arrow-left"></i> Back to Dashboard</button>
      </div>
    </div>
  `;
}

// ============ EVENT HANDLERS ============

function attachLoginHandlers() {
  const ownerTab = document.getElementById('owner-tab');
  const studentTab = document.getElementById('student-tab');
  const loginForm = document.getElementById('loginForm');
  const loginType = document.getElementById('loginType');
  const submitBtn = document.querySelector('.login-btn-final');
  const errorMsg = document.getElementById('errorMsg');
  
  ownerTab.addEventListener('click', () => {
    ownerTab.classList.add('active');
    studentTab.classList.remove('active');
    loginType.value = 'owner';
    submitBtn.textContent = 'OWNER LOGIN';
    errorMsg.classList.add('hidden');
  });
  
  studentTab.addEventListener('click', () => {
    studentTab.classList.add('active');
    ownerTab.classList.remove('active');
    loginType.value = 'student';
    submitBtn.textContent = 'STUDENT LOGIN';
    errorMsg.classList.add('hidden');
  });
  
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const mobile = document.getElementById('mobile').value.trim();
    const password = document.getElementById('password').value.trim();
    const type = loginType.value;
    
    try {
      const result = await apiCall('/auth/login', 'POST', { mobile, password, type });
      
      if (result.success) {
        state.userType = result.type;
        state.currentUser = result.student || { mobile };
        
        if (result.type === 'owner') {
          showView('ownerDashboard');
        } else {
          showView('studentDashboard');
        }
      }
    } catch (error) {
      errorMsg.textContent = error.message || 'Login failed!';
      errorMsg.classList.remove('hidden');
    }
  });
}

function attachOwnerDashboardHandlers() {
  document.getElementById('settingsBtn').addEventListener('click', () => {
    showView('settings');
    loadSettings();
  });
  
  document.getElementById('viewStudentsBtn').addEventListener('click', async () => {
    try {
      const students = await apiCall('/students');
      alert(`Total Students: ${students.length}\n\nFeature coming soon: Full student list view`);
    } catch (error) {
      alert('Error loading students: ' + error.message);
    }
  });
  
  document.getElementById('attendanceBtn').addEventListener('click', () => {
    alert('Attendance log feature coming soon!');
  });
  
  document.getElementById('logoutBtn').addEventListener('click', () => {
    state.currentUser = null;
    state.userType = null;
    showView('login');
  });
}

function attachStudentDashboardHandlers() {
  document.getElementById('markAttendanceBtn').addEventListener('click', markAttendance);
  
  document.getElementById('viewHistoryBtn').addEventListener('click', () => {
    alert('Attendance history feature coming soon!');
  });
  
  document.getElementById('studentLogoutBtn').addEventListener('click', () => {
    state.currentUser = null;
    state.userType = null;
    showView('login');
  });
}

function attachSettingsHandlers() {
  document.getElementById('setLocationBtn').addEventListener('click', setLibraryLocation);
  document.getElementById('generateQRBtn').addEventListener('click', generateQRCode);
  document.getElementById('backToDashboardBtn').addEventListener('click', () => {
    showView('ownerDashboard');
  });
}

// ============ FEATURE FUNCTIONS ============

async function loadSettings() {
  try {
    const settings = await apiCall('/settings');
    
    if (settings.location_set === 'true') {
      document.getElementById('locationInfo').classList.remove('hidden');
      document.getElementById('currentLat').textContent = settings.gps_latitude;
      document.getElementById('currentLng').textContent = settings.gps_longitude;
      document.getElementById('currentRange').textContent = settings.gps_range;
    }
  } catch (error) {
    console.error('Error loading settings:', error);
  }
}

async function setLibraryLocation() {
  try {
    const locationInfo = document.getElementById('locationInfo');
    const isLocationSet = !locationInfo.classList.contains('hidden');
    
    let password = null;
    if (isLocationSet) {
      password = prompt('Location already set. Enter owner password to change:');
      if (!password) return;
    }
    
    const position = await getCurrentPosition();
    
    const result = await apiCall('/settings/location', 'POST', {
      lat: position.lat,
      lng: position.lng,
      password
    });
    
    if (result.success) {
      alert(`Location Set Successfully!\nLatitude: ${position.lat.toFixed(6)}\nLongitude: ${position.lng.toFixed(6)}\nRange: 20 meters`);
      loadSettings();
    }
  } catch (error) {
    if (error.message.includes('denied')) {
      alert('GPS permission denied! Please enable location access.');
    } else {
      alert('Error setting location: ' + error.message);
    }
  }
}

async function generateQRCode() {
  try {
    const result = await apiCall('/qrcode');
    
    const qrDisplay = document.getElementById('qrCodeDisplay');
    const qrImage = document.getElementById('qrCodeImage');
    const qrText = document.getElementById('qrCodeText');
    
    qrImage.src = result.qrCode;
    qrText.textContent = `QR Code Text: ${result.qrText}`;
    qrDisplay.classList.remove('hidden');
    
    alert('QR Code generated! Students can scan this to mark attendance.');
  } catch (error) {
    alert('Error generating QR code: ' + error.message);
  }
}

async function markAttendance() {
  try {
    // Step 1: Get GPS Location
    alert('Step 1: Getting your GPS location...');
    const position = await getCurrentPosition();
    
    // Step 2: Scan QR Code
    const qrCode = prompt('Step 2: Scan/Enter the QR code from library:\n(For demo, enter: LibraryWorkAutomate_StaticQR_v1)');
    
    if (!qrCode) {
      alert('Attendance cancelled.');
      return;
    }
    
    // Step 3: Submit attendance
    const result = await apiCall('/attendance/mark', 'POST', {
      mobile: state.currentUser.mobile_number,
      lat: position.lat,
      lng: position.lng,
      qrCode
    });
    
    if (result.success) {
      alert(`✅ ATTENDANCE MARKED SUCCESSFULLY!\n\nTime: ${result.time}\nDistance from Library: ${result.distance}m\n\nThank you!`);
    }
  } catch (error) {
    if (error.message.includes('denied')) {
      alert('❌ GPS Permission Denied!\n\nPlease enable location access to mark attendance.');
    } else {
      alert(`❌ Attendance Failed!\n\n${error.message}`);
    }
  }
}

// ============ INITIALIZATION ============

document.addEventListener('DOMContentLoaded', () => {
  showView('login');
});
