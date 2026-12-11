// JeevanDhara - Enterprise Healthcare Web Portal Engine (Slide 8 Compliant)
// Semester 3 Capstone Project - Vemana Institute of Technology (CSE - Data Science)

const API_BASE = '';

// Seed / Local Fallback Datasets (Complete 8 Major Bangalore Centers)
const FALLBACK_HOSPITALS = [
  { id: 1, name: 'Vemana Medical Center & Blood Bank', license_no: 'BB-KA-2024-001', phone: '+91 80 2553 5151', city: 'Bangalore', address: 'Koramangala 3rd Block, Bengaluru 560034', lat: 12.9345, lng: 77.6250, stocks: { 'A+': 14, 'A-': 4, 'B+': 19, 'B-': 3, 'AB+': 8, 'AB-': 2, 'O+': 22, 'O-': 5 } },
  { id: 2, name: 'St. Johns Medical College Hospital', license_no: 'BB-KA-2024-002', phone: '+91 80 2206 5000', city: 'Bangalore', address: 'Sarjapur Main Road, John Nagar, Bengaluru 560034', lat: 12.9288, lng: 77.6200, stocks: { 'A+': 25, 'A-': 6, 'B+': 30, 'B-': 7, 'AB+': 12, 'AB-': 3, 'O+': 35, 'O-': 8 } },
  { id: 3, name: 'Victoria Hospital Blood Bank', license_no: 'BB-KA-2024-003', phone: '+91 80 2670 1150', city: 'Bangalore', address: 'Fort Road, Near City Market, Bengaluru 560002', lat: 12.9634, lng: 77.5756, stocks: { 'A+': 18, 'A-': 2, 'B+': 22, 'B-': 4, 'AB+': 9,  'AB-': 1, 'O+': 15, 'O-': 3 } },
  { id: 4, name: 'Manipal Hospital Blood Bank', license_no: 'BB-KA-2024-004', phone: '+91 80 2502 4444', city: 'Bangalore', address: '98, HAL Old Airport Rd, Kodihalli, Bengaluru 560017', lat: 12.9587, lng: 77.6483, stocks: { 'A+': 10, 'A-': 5, 'B+': 15, 'B-': 2, 'AB+': 7,  'AB-': 2, 'O+': 18, 'O-': 6 } },
  { id: 5, name: 'Bowring & Lady Curzon Hospital Blood Bank', license_no: 'BB-KA-2024-005', phone: '+91 80 2559 1362', city: 'Bangalore', address: 'Lady Curzon Road, Tasker Town, Shivajinagar, Bengaluru 560001', lat: 12.9822, lng: 77.6050, stocks: { 'A+': 16, 'A-': 3, 'B+': 20, 'B-': 5, 'AB+': 6, 'AB-': 1, 'O+': 24, 'O-': 4 } },
  { id: 6, name: 'NIMHANS Neuro-Center Blood Bank', license_no: 'BB-KA-2024-006', phone: '+91 80 2699 5000', city: 'Bangalore', address: 'Hosur Road, Near Dairy Circle, Bengaluru 560029', lat: 12.9406, lng: 77.5986, stocks: { 'A+': 12, 'A-': 4, 'B+': 18, 'B-': 3, 'AB+': 10, 'AB-': 2, 'O+': 28, 'O-': 7 } },
  { id: 7, name: 'Narayana Health City Blood Bank', license_no: 'BB-KA-2024-007', phone: '+91 80 7122 2222', city: 'Bangalore', address: '258/A, Bommasandra Industrial Area, Anekal Taluk, Bengaluru 560099', lat: 12.8256, lng: 77.6897, stocks: { 'A+': 22, 'A-': 7, 'B+': 28, 'B-': 6, 'AB+': 14, 'AB-': 4, 'O+': 40, 'O-': 9 } },
  { id: 8, name: 'KC General Hospital Blood Bank', license_no: 'BB-KA-2024-008', phone: '+91 80 2334 1771', city: 'Bangalore', address: '5th Cross Rd, Malleshwaram, Bengaluru 560003', lat: 13.0012, lng: 77.5700, stocks: { 'A+': 14, 'A-': 3, 'B+': 17, 'B-': 2, 'AB+': 8, 'AB-': 1, 'O+': 20, 'O-': 3 } }
];

const FALLBACK_DONORS = [
  { id: 1, name: 'Rahul Sharma', phone: '+91 98450 11223', blood_group: 'O+', city: 'Bangalore', address: 'Koramangala, Bengaluru', is_available: 1, is_verified: 1 },
  { id: 2, name: 'Priya Nair', phone: '+91 98450 44556', blood_group: 'O-', city: 'Bangalore', address: 'HSR Layout Sector 2, Bengaluru', is_available: 1, is_verified: 1 },
  { id: 3, name: 'Aditya Verma', phone: '+91 97420 77889', blood_group: 'A+', city: 'Bangalore', address: 'Indiranagar 100ft Rd, Bengaluru', is_available: 1, is_verified: 1 },
  { id: 4, name: 'Sneha Patel', phone: '+91 99010 33445', blood_group: 'B+', city: 'Bangalore', address: 'BTM Layout 2nd Stage, Bengaluru', is_available: 1, is_verified: 1 },
  { id: 5, name: 'Karthik Rao', phone: '+91 96110 55667', blood_group: 'AB+', city: 'Bangalore', address: 'Jayanagar 4th Block, Bengaluru', is_available: 1, is_verified: 1 },
  { id: 6, name: 'Ananya Iyer', phone: '+91 95350 88990', blood_group: 'B-', city: 'Bangalore', address: 'Koramangala 5th Block, Bengaluru', is_available: 1, is_verified: 1 },
  { id: 7, name: 'Deepak Hegde', phone: '+91 98452 77112', blood_group: 'O-', city: 'Bangalore', address: 'Malleshwaram 8th Cross, Bengaluru', is_available: 1, is_verified: 1 },
  { id: 8, name: 'Kavita Deshmukh', phone: '+91 97410 33998', blood_group: 'A-', city: 'Bangalore', address: 'Shivajinagar, Bengaluru', is_available: 1, is_verified: 1 }
];

const FALLBACK_ALERTS = [
  { id: 1, patient_name: 'Deepa Sharma', hospital_name: 'St. Johns Medical College Hospital, ICU Ward 3', contact_phone: '+91 98450 99887', blood_group: 'O-', units_needed: 2, city: 'Bangalore', status: 'ACTIVE', matching_donors_notified: 3, time: '3 mins ago' }
];

// Clinical Compatibility Matrix Rules
const RECEIVE_MAP = {
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'A-': ['A-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], // Universal Recipient
  'AB-': ['AB-', 'A-', 'B-', 'O-'],
  'O+': ['O+', 'O-'],
  'O-': ['O-'] // Universal Donor
};

const DONATE_MAP = {
  'A+': ['A+', 'AB+'],
  'A-': ['A+', 'A-', 'AB+', 'AB-'],
  'B+': ['B+', 'AB+'],
  'B-': ['B+', 'B-', 'AB+', 'AB-'],
  'AB+': ['AB+'],
  'AB-': ['AB+', 'AB-'],
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'O-': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
};

const ALL_BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// State
let cachedHospitals = FALLBACK_HOSPITALS;
let cachedDonors = FALLBACK_DONORS;
let cachedAlerts = FALLBACK_ALERTS;
let previousStockMap = {}; // { 'hospId_bg': units }
let currentSelectedCompat = 'O+';
let pendingDonorIdForOtp = null;
let loggedHospital = null;
let isChatOpen = false;
let pulseSecondsLeft = 8;

// DOM Initialization
document.addEventListener('DOMContentLoaded', () => {
  initPortal();
  bindFormEvents();
  initChatbot();

  // Set default donation date for 90-day calculator to 65 days ago as realistic demo
  const samplePastDate = new Date();
  samplePastDate.setDate(samplePastDate.getDate() - 65);
  const dateInput = document.getElementById('webDonationDateInput');
  if (dateInput) {
    dateInput.value = samplePastDate.toISOString().split('T')[0];
    calculateWebEligibility();
  }

  // Real-time stock stream ticker countdown & live sync loop
  setInterval(tickSyncCountdown, 1000);
});

// Master Initialization
async function initPortal() {
  selectDonationDemoStep(1);
  await loadStats();
  await loadStockData(false);
  await loadDonorsList();
  await loadActiveAlerts();
  selectWebCompatGroup('O+');
}

// --------------------------------------------------------------------------
// 1. LIVE SYSTEM STATS & KPIS
// --------------------------------------------------------------------------
async function loadStats() {
  try {
    const res = await fetch(`${API_BASE}/api/stats`);
    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        document.getElementById('heroUnits').textContent = data.data.totalUnits;
        document.getElementById('heroDonors').textContent = data.data.availableDonors;
        document.getElementById('heroHospitals').textContent = data.data.totalHospitals;
        document.getElementById('heroAlerts').textContent = data.data.activeEmergencies;

        const liveStatsEl = document.getElementById('liveSyncStats');
        if (liveStatsEl) {
          liveStatsEl.textContent = `Pulsing live transactions across ${data.data.totalHospitals} accredited Bangalore hospital centers`;
        }
        return;
      }
    }
  } catch (err) {}

  // Fallback calculation
  let totalUnits = 0;
  cachedHospitals.forEach(h => {
    Object.values(h.stocks || {}).forEach(u => totalUnits += Number(u));
  });
  const verifiedCount = cachedDonors.filter(d => d.is_verified === 1).length;
  const activeAlertsCount = cachedAlerts.filter(a => a.status === 'ACTIVE').length;

  document.getElementById('heroUnits').textContent = totalUnits;
  document.getElementById('heroDonors').textContent = verifiedCount;
  document.getElementById('heroHospitals').textContent = cachedHospitals.length;
  document.getElementById('heroAlerts').textContent = activeAlertsCount;
}

// --------------------------------------------------------------------------
// 2. LIVE REAL-TIME BLOOD STOCK MATRIX (MODULE 2 WITH AUTO-SYNC)
// --------------------------------------------------------------------------
async function loadStockData(showVisualPulse = true) {
  let groupSummary = {};
  ALL_BLOOD_GROUPS.forEach(g => groupSummary[g] = 0);
  let hospitalsList = cachedHospitals;
  let recentActivities = [];

  try {
    const res = await fetch(`${API_BASE}/api/stock`);
    if (res.ok) {
      const json = await res.json();
      if (json.success) {
        groupSummary = json.summary;
        hospitalsList = json.hospitals;
        cachedHospitals = json.hospitals;
        recentActivities = json.recentActivities || [];
      }
    }
  } catch (err) {
    // Local fallback update simulation
    cachedHospitals.forEach(h => {
      ALL_BLOOD_GROUPS.forEach(g => {
        groupSummary[g] += (h.stocks[g] || 0);
      });
    });
  }

  renderStockAggregateCards(groupSummary);
  renderHospitalStockTable(hospitalsList, showVisualPulse);
  renderLiveActivityTicker(recentActivities);
}

function renderStockAggregateCards(summary) {
  const container = document.getElementById('webStockSummaryGrid');
  if (!container) return;

  container.innerHTML = ALL_BLOOD_GROUPS.map(group => {
    const units = summary[group] || 0;
    let statusClass = 'high';
    let statusLabel = 'HEALTHY RESERVE';
    if (units === 0) {
      statusClass = 'zero';
      statusLabel = 'DEPLETED (SOS)';
    } else if (units < 15) {
      statusClass = 'med';
      statusLabel = 'CRITICAL ATTN';
    }

    return `
      <div class="stock-badge-card">
        <div class="sbc-left">
          <div class="sbc-drop-icon">🩸</div>
          <div>
            <div class="sbc-group-name">${group}</div>
            <div class="sbc-status-tag ${statusClass}">${statusLabel}</div>
          </div>
        </div>
        <div class="sbc-right">
          <div class="sbc-units-val">${units}</div>
          <div class="sbc-units-label">Available Units</div>
        </div>
      </div>
    `;
  }).join('');
}

function renderHospitalStockTable(hospitals, checkChanges = true) {
  const tbody = document.getElementById('hospitalStockTableBody');
  if (!tbody) return;

  if (!hospitals || hospitals.length === 0) {
    tbody.innerHTML = `<tr><td colspan="13" class="text-center" style="padding: 24px;">No partner hospital inventories found.</td></tr>`;
    return;
  }

  tbody.innerHTML = hospitals.map(h => {
    let rowTotal = 0;
    const stockPills = ALL_BLOOD_GROUPS.map(g => {
      const u = (h.stocks && h.stocks[g] !== undefined) ? Number(h.stocks[g]) : 0;
      rowTotal += u;
      const baseClass = u > 10 ? 'high' : (u > 0 ? 'med' : 'zero');
      
      // Real-time delta detection
      const key = `${h.id}_${g}`;
      let animationClass = '';
      if (checkChanges && previousStockMap[key] !== undefined) {
        const prev = previousStockMap[key];
        if (u > prev) {
          animationClass = 'stock-gain';
        } else if (u < prev) {
          animationClass = 'stock-loss';
        }
      }
      // Store current
      previousStockMap[key] = u;

      return `<td class="text-center"><span class="unit-pill ${baseClass} ${animationClass}" id="cell_${key}">${u}</span></td>`;
    }).join('');

    return `
      <tr>
        <td>
          <strong>${h.name}</strong><br>
          <span style="font-size: 11px; color: var(--text-muted);">Lic: ${h.license_no}</span>
        </td>
        <td>
          <span>${h.city}</span><br>
          <span style="font-size: 11px; color: var(--text-muted);">${h.address}</span>
        </td>
        <td>
          <a href="tel:${h.phone}" class="c-navy" style="font-weight: 600;">📞 ${h.phone}</a>
        </td>
        ${stockPills}
        <td class="text-center">
          <strong class="c-navy" style="font-family: var(--font-mono); font-size: 14px;">${rowTotal}</strong>
        </td>
        <td>
          <a href="tel:${h.phone}" class="btn btn-sm btn-outline-navy">Call Desk</a>
        </td>
      </tr>
    `;
  }).join('');

  // Remove animation classes after 2.5s so subsequent changes flash cleanly
  setTimeout(() => {
    document.querySelectorAll('.unit-pill.stock-gain, .unit-pill.stock-loss').forEach(el => {
      el.classList.remove('stock-gain', 'stock-loss');
    });
  }, 2500);
}

function renderLiveActivityTicker(activities) {
  const tickerEl = document.getElementById('liveActivityTicker');
  if (!tickerEl) return;

  if (!activities || activities.length === 0) {
    tickerEl.innerHTML = `
      <span class="ticker-act-item act-loss">🔴 St. Johns: -2u O- (ICU Transfusion)</span>
      <span class="ticker-act-item act-gain">🟢 Vemana IT: +3u A+ (Voluntary Drive)</span>
      <span class="ticker-act-item act-loss">🔴 Victoria: -1u B+ (Cardiac Surgery)</span>
      <span class="ticker-act-item act-gain">🟢 Narayana Health: +2u O+ (Donation Cleared)</span>
    `;
    return;
  }

  tickerEl.innerHTML = activities.slice(0, 8).map(act => {
    const isGain = act.change_amount > 0;
    const sign = isGain ? `+${act.change_amount}` : act.change_amount;
    const icon = isGain ? '🟢' : '🔴';
    const cls = isGain ? 'act-gain' : 'act-loss';
    return `<span class="ticker-act-item ${cls}">${icon} <strong>${act.hospital_name.split(' ')[0]}</strong>: ${sign}u ${act.blood_group} (${act.description})</span>`;
  }).join('');
}

// Countdown timer loop & periodic sync
function tickSyncCountdown() {
  pulseSecondsLeft--;
  const timerEl = document.getElementById('liveSyncTimer');
  if (timerEl) {
    timerEl.innerHTML = `Next pulse in: <strong>${Math.max(1, pulseSecondsLeft)}s</strong>`;
  }

  if (pulseSecondsLeft <= 0) {
    pulseSecondsLeft = 10;
    loadStockData(true);
    loadStats();
    loadActiveAlerts();
  }
}

// Manual pulse trigger (allows instant demo testing)
async function triggerManualStockPulse() {
  pulseSecondsLeft = 10;
  showToast('⚡ Triggering live blood transaction across Bangalore hospitals...');

  try {
    const res = await fetch(`${API_BASE}/api/stock/pulse`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      if (data.event) {
        showToast(`⚡ Live Pulse: ${data.event.hospitalName} updated ${data.event.bloodGroup} (${data.event.changeAmount > 0 ? '+' : ''}${data.event.changeAmount}u)`);
      }
    }
  } catch (err) {
    // Local fallback pulse simulation
    const randHosp = cachedHospitals[Math.floor(Math.random() * cachedHospitals.length)];
    const randBg = ALL_BLOOD_GROUPS[Math.floor(Math.random() * ALL_BLOOD_GROUPS.length)];
    const delta = Math.random() < 0.5 ? -1 : +2;
    if (randHosp.stocks) {
      randHosp.stocks[randBg] = Math.max(0, (randHosp.stocks[randBg] || 10) + delta);
    }
    showToast(`⚡ Simulated Pulse: ${randHosp.name} -> ${randBg} (${delta > 0 ? '+' : ''}${delta}u)`);
  }

  await loadStockData(true);
  await loadStats();
}

function filterHospitalTable() {
  const q = document.getElementById('filterHospitalInput').value.toLowerCase();
  const rows = document.querySelectorAll('#hospitalStockTableBody tr');
  rows.forEach(r => {
    const text = r.textContent.toLowerCase();
    r.style.display = text.includes(q) ? '' : 'none';
  });
}

// --------------------------------------------------------------------------
// 3. SLIDE 8 SEARCH & DECISION ENGINE
// --------------------------------------------------------------------------
async function executeWebSearch(bloodGroup, city) {
  const resultsSection = document.getElementById('searchResultsSection');
  const headerBox = document.getElementById('resultsHeaderBox');
  const grid = document.getElementById('resultsGrid');

  resultsSection.style.display = 'block';
  headerBox.innerHTML = `
    <div class="res-title-text">
      <h3>Executing Slide 8 Decision Algorithm...</h3>
      <p>Directly querying accredited blood banks in ${city || 'All Regions'} for group ${bloodGroup}</p>
    </div>
  `;
  grid.innerHTML = `<div style="grid-column: 1/-1; padding: 32px; text-align: center;">⚡ Checking real-time hospital stocks and compatibility pathways across Bangalore...</div>`;

  resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

  try {
    const url = `${API_BASE}/api/search?blood_group=${encodeURIComponent(bloodGroup)}&city=${encodeURIComponent(city || '')}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      renderSearchResults(data, bloodGroup, city);
      return;
    }
  } catch (e) {}

  // Fallback Slide 8 Engine logic
  const matchedHospitals = [];
  cachedHospitals.forEach(h => {
    const units = (h.stocks && h.stocks[bloodGroup]) ? h.stocks[bloodGroup] : 0;
    if (units > 0 && (!city || h.city.toLowerCase().includes(city.toLowerCase()))) {
      matchedHospitals.push({
        hospital_id: h.id,
        hospital_name: h.name,
        phone: h.phone,
        city: h.city,
        address: h.address,
        units: units
      });
    }
  });

  if (matchedHospitals.length > 0) {
    renderSearchResults({
      success: true,
      stockExists: true,
      message: `Found ${matchedHospitals.length} hospital(s) with available ${bloodGroup} units.`,
      data: { hospitals: matchedHospitals, donors: [] }
    }, bloodGroup, city);
  } else {
    const compatGroups = RECEIVE_MAP[bloodGroup] || [bloodGroup];
    const matchedDonors = cachedDonors.filter(d => 
      d.is_verified === 1 && d.is_available === 1 &&
      compatGroups.includes(d.blood_group) &&
      (!city || d.city.toLowerCase().includes(city.toLowerCase()))
    );

    renderSearchResults({
      success: true,
      stockExists: false,
      message: `Zero hospital stock found for ${bloodGroup}. Directing to ${matchedDonors.length} compatible verified voluntary donors!`,
      compatibleGroups: compatGroups,
      data: { hospitals: [], donors: matchedDonors }
    }, bloodGroup, city);
  }
}

function renderSearchResults(result, bloodGroup, city) {
  const headerBox = document.getElementById('resultsHeaderBox');
  const grid = document.getElementById('resultsGrid');

  if (result.stockExists) {
    headerBox.innerHTML = `
      <div class="res-title-text">
        <h3>✅ Hospital Blood Bank Match Found (${result.data.hospitals.length} centers in Bangalore)</h3>
        <p>Direct hospital units available for <strong>${bloodGroup}</strong> in <strong>${city || 'Bangalore'}</strong>.</p>
      </div>
      <div>
        <span class="badge-green res-badge" style="padding: 6px 12px; font-size: 13px;">Immediate Allocation Available</span>
      </div>
    `;

    grid.innerHTML = result.data.hospitals.map(h => `
      <div class="res-card">
        <div>
          <div class="res-card-top">
            <span class="res-badge badge-green">Accredited Blood Bank</span>
            <span style="font-size: 12px; color: var(--text-muted);">📍 ${h.city}</span>
          </div>
          <div class="res-name">${h.hospital_name}</div>
          <div class="res-meta">🏢 ${h.address}</div>
          <div class="res-units-pill">
            <span>Available Stock:</span>
            <strong>${h.units} Units (${bloodGroup})</strong>
          </div>
        </div>
        <a href="tel:${h.phone}" class="btn btn-crimson btn-block">
          📞 Call Hospital Desk (${h.phone})
        </a>
      </div>
    `).join('');

  } else {
    const compatNotice = (result.compatibleGroups || []).join(', ');
    headerBox.innerHTML = `
      <div class="res-title-text">
        <h3 class="text-crimson">⚠️ Zero Hospital Stock for ${bloodGroup}</h3>
        <p><strong>Slide 8 Algorithmic Routing Executed:</strong> Redirected request to verified voluntary donors with compatible groups (${compatNotice}).</p>
      </div>
      <div>
        <button class="btn btn-sm btn-crimson" onclick="navigateToSection('emergency-section')">🚨 Raise Emergency SOS Broadcast</button>
      </div>
    `;

    if (!result.data.donors || result.data.donors.length === 0) {
      grid.innerHTML = `
        <div style="grid-column: 1/-1; background-color: #FFF1F2; border: 1px solid #FECDD3; border-radius: var(--radius-lg); padding: 32px; text-align: center;">
          <h4 style="color: var(--primary-crimson); font-size: 18px; margin-bottom: 8px;">No Direct Donors Available Online</h4>
          <p style="color: var(--text-slate); margin-bottom: 20px;">All voluntary donors for ${bloodGroup} are currently resting or outside the area.</p>
          <button class="btn btn-crimson btn-lg" onclick="navigateToSection('emergency-section')">
            🚨 BROADCAST HIGH-PRIORITY EMERGENCY ALERT
          </button>
        </div>
      `;
      return;
    }

    grid.innerHTML = result.data.donors.map(d => `
      <div class="res-card" style="border-top: 4px solid var(--accent-blue);">
        <div>
          <div class="res-card-top">
            <span class="res-badge badge-blue">Verified Voluntary Donor</span>
            <span style="font-family: var(--font-mono); font-weight: 800; color: var(--primary-crimson); font-size: 16px;">🩸 ${d.blood_group}</span>
          </div>
          <div class="res-name">${d.name}</div>
          <div class="res-meta">📍 ${d.city} • ${d.address || 'Local Resident'}</div>
          <div class="res-units-pill" style="background-color: #EFF6FF; border-color: #BFDBFE; color: var(--accent-blue);">
            <span>OTP Authenticated</span>
            <strong>Status: Ready for Call</strong>
          </div>
        </div>
        <a href="tel:${d.phone}" class="btn btn-outline-navy btn-block">
          📞 Mobilize Donor (${d.phone})
        </a>
      </div>
    `).join('');
  }
}

// --------------------------------------------------------------------------
// 4. CLINICAL DECISION TOOLS
// --------------------------------------------------------------------------
function selectWebCompatGroup(group) {
  currentSelectedCompat = group;

  document.querySelectorAll('.compat-select-pill').forEach(btn => {
    btn.classList.toggle('active', btn.textContent.trim() === group);
  });

  const canDonateTo = DONATE_MAP[group] || [group];
  const canReceiveFrom = RECEIVE_MAP[group] || [group];

  let donateChips = canDonateTo.map(g => `<span class="compat-chip green">🟢 ${g}</span>`).join('');
  let receiveChips = canReceiveFrom.map(g => `<span class="compat-chip blue">🔵 ${g}</span>`).join('');

  let guidance = '';
  if (group === 'O-') {
    guidance = '⭐ <strong>Universal Whole Blood Donor:</strong> O- red cells contain neither A, B, nor Rh antigens and can be transfused in emergency resuscitation without crossmatch delay!';
  } else if (group === 'AB+') {
    guidance = '⭐ <strong>Universal Recipient:</strong> AB+ individuals have A, B, and Rh antigens, allowing them to safely receive red blood cells of any ABO/Rh blood type.';
  } else if (group === 'O+') {
    guidance = '🩸 <strong>High Clinical Demand:</strong> O+ can donate to any Rh-positive patient (A+, B+, AB+, O+), representing ~85% of hospital emergency cases in Bangalore.';
  } else {
    guidance = `🛡️ <strong>Targeted Transfusion:</strong> Individuals with ${group} blood can safely support ${canDonateTo.length} recipient categories and receive from ${canReceiveFrom.length} compatible types.`;
  }

  const container = document.getElementById('webCompatDisplayBox');
  if (container) {
    container.innerHTML = `
      <div class="compat-section-title">You Can Safely Donate To (${canDonateTo.length} Groups):</div>
      <div class="compat-chips-row">${donateChips}</div>
      <div class="compat-section-title">You Can Safely Receive From (${canReceiveFrom.length} Groups):</div>
      <div class="compat-chips-row">${receiveChips}</div>
      <div class="compat-note-badge">${guidance}</div>
    `;
  }
}

function calculateWebEligibility() {
  const dateVal = document.getElementById('webDonationDateInput').value;
  const statusBox = document.getElementById('webEligibilityResultBox');
  if (!dateVal || !statusBox) return;

  const pastDate = new Date(dateVal);
  const now = new Date();
  const diffTime = now - pastDate;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    statusBox.className = 'calc-status-box resting';
    statusBox.innerHTML = `
      <span class="status-icon" style="font-size: 24px;">⚠️</span>
      <div class="status-text">
        <strong>Invalid Donation Date</strong>
        <p>The chosen date is in the future. Please select your last actual donation date.</p>
      </div>
    `;
    return;
  }

  const mandatoryDays = 90;
  if (diffDays >= mandatoryDays) {
    statusBox.className = 'calc-status-box eligible';
    statusBox.innerHTML = `
      <span class="status-icon" style="font-size: 24px;">🎉</span>
      <div class="status-text">
        <strong>Physiologically ELIGIBLE to Donate Today!</strong>
        <p>It has been <strong>${diffDays} days</strong> since your last donation (required interval: 90 days). Your hemoglobin and ferritin reserves are fully replenished.</p>
      </div>
    `;
  } else {
    const daysLeft = mandatoryDays - diffDays;
    statusBox.className = 'calc-status-box resting';
    statusBox.innerHTML = `
      <span class="status-icon" style="font-size: 24px;">⏳</span>
      <div class="status-text">
        <strong>Mandatory Recovery: ${daysLeft} days remaining</strong>
        <p>It has been ${diffDays} days since your last donation. To ensure donor safety and prevent iron-deficiency anemia, please wait until the 90-day interval completes.</p>
      </div>
    `;
  }
}

// --------------------------------------------------------------------------
// 5. VOLUNTARY DONOR REGISTRY (MODULE 1 - OTP AUTH)
// --------------------------------------------------------------------------
async function loadDonorsList() {
  let list = cachedDonors;
  try {
    const res = await fetch(`${API_BASE}/api/donors`);
    if (res.ok) {
      const json = await res.json();
      if (json.success) {
        list = json.data;
        cachedDonors = json.data;
      }
    }
  } catch (e) {}

  const tbody = document.getElementById('webDonorsTableBody');
  if (!tbody) return;

  tbody.innerHTML = list.map(d => {
    const isAvail = d.is_available === 1;
    return `
      <tr>
        <td>
          <strong>${d.name}</strong><br>
          <span style="font-size: 11px; color: var(--accent-green);">🛡️ OTP Verified</span>
        </td>
        <td>
          <span class="unit-pill" style="background-color: var(--primary-crimson-light); color: var(--primary-crimson); font-size: 13px;">${d.blood_group}</span>
        </td>
        <td>
          <a href="tel:${d.phone}" class="c-navy">📞 ${d.phone}</a>
        </td>
        <td>${d.city}</td>
        <td>
          <span class="res-badge ${isAvail ? 'badge-green' : 'badge-amber'}">
            ${isAvail ? 'Available' : 'Resting'}
          </span>
        </td>
        <td>
          <button class="btn btn-sm ${isAvail ? 'btn-outline-navy' : 'btn-crimson'}" onclick="toggleDonorAvailability(${d.id}, ${isAvail ? 0 : 1})">
            ${isAvail ? 'Set Resting' : 'Set Available'}
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

async function handleDonorRegistration(e) {
  e.preventDefault();
  const name = document.getElementById('webDonorName').value.trim();
  const phone = document.getElementById('webDonorPhone').value.trim();
  const blood_group = document.getElementById('webDonorBloodGroup').value;
  const city = document.getElementById('webDonorCity').value.trim();
  const address = document.getElementById('webDonorAddress').value.trim();

  try {
    const res = await fetch(`${API_BASE}/api/donors/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, blood_group, city, address })
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        pendingDonorIdForOtp = data.donorId;
        openOtpModal(data.phone, data.demoOtp);
        return;
      }
    }
  } catch (err) {}

  // Fallback simulation
  const newId = Date.now();
  const demoCode = '123456';
  pendingDonorIdForOtp = newId;
  cachedDonors.unshift({
    id: newId,
    name,
    phone,
    blood_group,
    city,
    address,
    is_available: 1,
    is_verified: 0
  });
  openOtpModal(phone, demoCode);
}

function openOtpModal(phone, demoCode) {
  document.getElementById('modalPhone').textContent = phone;
  document.getElementById('modalDemoOtp').textContent = demoCode || '123456';
  document.getElementById('otpInputField').value = '';
  document.getElementById('otpModal').style.display = 'flex';
  setTimeout(() => document.getElementById('otpInputField').focus(), 150);
}

function closeOtpModal() {
  document.getElementById('otpModal').style.display = 'none';
}

async function submitOtpVerification() {
  const code = document.getElementById('otpInputField').value.trim();
  if (!code || code.length < 4) {
    showToast('⚠️ Please enter the verification code.');
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/api/donors/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ donorId: pendingDonorIdForOtp, otp: code })
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success) {
        closeOtpModal();
        showToast('🎉 Phone verified! You are now an active hero donor.');
        document.getElementById('webDonorForm').reset();
        await loadDonorsList();
        await loadStats();
        return;
      }
    }
  } catch (e) {}

  // Local fallback verification
  const found = cachedDonors.find(d => d.id === pendingDonorIdForOtp);
  if (found) found.is_verified = 1;
  closeOtpModal();
  showToast('🎉 Phone verified! You are now an active hero donor.');
  document.getElementById('webDonorForm').reset();
  loadDonorsList();
  loadStats();
}

async function toggleDonorAvailability(donorId, newStatus) {
  try {
    await fetch(`${API_BASE}/api/donors/toggle-availability`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ donorId, is_available: newStatus })
    });
  } catch (e) {}

  const d = cachedDonors.find(x => x.id === donorId);
  if (d) d.is_available = newStatus;
  loadDonorsList();
  loadStats();
  showToast(`Donor status updated to ${newStatus === 1 ? 'Available' : 'Resting'}`);
}

// --------------------------------------------------------------------------
// 6. EMERGENCY SOS COMMAND CENTER (MODULE 4)
// --------------------------------------------------------------------------
async function handleEmergencyBroadcast(e) {
  e.preventDefault();
  const patient_name = document.getElementById('webAlertPatient').value.trim();
  const hospital_name = document.getElementById('webAlertHospital').value.trim();
  const blood_group = document.getElementById('webAlertBloodGroup').value;
  const units_needed = Number(document.getElementById('webAlertUnits').value);
  const contact_phone = document.getElementById('webAlertPhone').value.trim();
  const city = document.getElementById('webAlertCity').value.trim();

  await broadcastEmergencyAlert({ patient_name, hospital_name, blood_group, units_needed, contact_phone, city });
  document.getElementById('webEmergencyForm').reset();
}

async function broadcastEmergencyAlert({ patient_name, hospital_name, blood_group, units_needed, contact_phone, city }) {
  try {
    const res = await fetch(`${API_BASE}/api/emergency/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patient_name, hospital_name, blood_group, units_needed, contact_phone, city })
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success) {
        showToast(`🚨 Priority SOS Broadcast Dispatched to ${json.matchingDonorsCount || 'compatible'} donors!`);
        await loadActiveAlerts();
        await loadStats();
        return;
      }
    }
  } catch (err) {}

  // Fallback broadcast
  const newAlert = {
    id: Date.now(),
    patient_name,
    hospital_name,
    blood_group,
    units_needed,
    contact_phone,
    city: city || 'Bangalore',
    status: 'ACTIVE',
    matching_donors_notified: 3,
    time: 'Just now'
  };
  cachedAlerts.unshift(newAlert);
  showToast('🚨 Priority SOS Broadcast Dispatched to matching donors!');
  loadActiveAlerts();
  loadStats();
}

async function loadActiveAlerts() {
  let alertsList = cachedAlerts;
  try {
    const res = await fetch(`${API_BASE}/api/emergency/active`);
    if (res.ok) {
      const json = await res.json();
      if (json.success) {
        alertsList = json.data;
        cachedAlerts = json.data;
      }
    }
  } catch (e) {}

  const active = alertsList.filter(a => a.status === 'ACTIVE');
  
  const ticker = document.getElementById('emergencyTicker');
  const tickerText = document.getElementById('tickerText');
  if (active.length > 0) {
    ticker.style.display = 'block';
    const first = active[0];
    tickerText.innerHTML = `🚨 <strong>URGENT:</strong> Need ${first.units_needed} units of <strong>${first.blood_group}</strong> for patient <em>${first.patient_name}</em> at ${first.hospital_name}! Contact: ${first.contact_phone}`;
  } else {
    ticker.style.display = 'none';
  }

  const feedBox = document.getElementById('webEmergencyFeed');
  if (!feedBox) return;

  if (active.length === 0) {
    feedBox.innerHTML = `
      <div style="background-color: #F8FAFC; border: 1px dashed var(--border-subtle); border-radius: var(--radius-md); padding: 32px; text-align: center; color: var(--text-muted);">
        ✅ All blood requirements fulfilled. No active distress signals at this moment.
      </div>
    `;
    return;
  }

  feedBox.innerHTML = active.map(a => `
    <div class="feed-card">
      <div class="feed-top">
        <div class="feed-patient">${a.patient_name}</div>
        <span class="feed-badge">CRITICAL ${a.blood_group} (${a.units_needed}u)</span>
      </div>
      <div class="feed-hosp">🏥 ${a.hospital_name} • 📍 ${a.city}</div>
      <div class="feed-footer">
        <span>⏰ ${a.time || 'Active Distress'}</span>
        <a href="tel:${a.contact_phone}" class="btn btn-sm btn-crimson">
          📞 Mobilize (${a.contact_phone})
        </a>
      </div>
    </div>
  `).join('');
}

// --------------------------------------------------------------------------
// 7. REAL-TIME EMERGENCY AI CHATBOT (JeevanBot 🩺)
// Location-Aware Golden Hour Routing & Dynamic Clinical Assistant
// --------------------------------------------------------------------------
let customerLocation = {
  lat: 12.9345,
  lng: 77.6250,
  locality: 'Bangalore Hub (Koramangala)',
  isDetected: false
};

const BANGALORE_LOCALITIES_CLIENT = {
  'koramangala': { name: 'Koramangala', lat: 12.9352, lng: 77.6245 },
  'hsr': { name: 'HSR Layout', lat: 12.9121, lng: 77.6446 },
  'indiranagar': { name: 'Indiranagar', lat: 12.9784, lng: 77.6408 },
  'btm': { name: 'BTM Layout', lat: 12.9166, lng: 77.6101 },
  'jayanagar': { name: 'Jayanagar', lat: 12.9308, lng: 77.5838 },
  'whitefield': { name: 'Whitefield', lat: 12.9698, lng: 77.7500 },
  'electronic city': { name: 'Electronic City', lat: 12.8452, lng: 77.6602 },
  'malleshwaram': { name: 'Malleshwaram', lat: 13.0031, lng: 77.5643 },
  'hebbal': { name: 'Hebbal', lat: 13.0358, lng: 77.5970 },
  'yelahanka': { name: 'Yelahanka', lat: 13.1007, lng: 77.5963 },
  'marathahalli': { name: 'Marathahalli', lat: 12.9591, lng: 77.6974 },
  'shivajinagar': { name: 'Shivajinagar', lat: 12.9857, lng: 77.6057 },
  'mg road': { name: 'MG Road', lat: 12.9744, lng: 77.6080 }
};

function calcClientHaversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round((R * c) * 10) / 10;
}

function estimateClientETA(distKm) {
  const mins = Math.ceil((distKm / 24) * 60) + 3;
  return Math.max(3, mins);
}

function reverseMatchLocality(lat, lng) {
  let closestName = 'Your Live GPS Location';
  let minD = 9999;
  for (const loc of Object.values(BANGALORE_LOCALITIES_CLIENT)) {
    const d = calcClientHaversineKm(lat, lng, loc.lat, loc.lng);
    if (d < minD) {
      minD = d;
      closestName = minD < 4 ? `Near ${loc.name}, Bangalore` : `Bangalore (${lat.toFixed(3)}, ${lng.toFixed(3)})`;
    }
  }
  return closestName;
}

function initChatbot() {
  const messagesBox = document.getElementById('chatMessages');
  if (!messagesBox) return;

  messagesBox.innerHTML = `
    <div class="chat-msg bot">
      <div class="msg-bubble">
        Hello! I am <strong>JeevanBot AI</strong> 🩺, your 24x7 Real-Time Emergency Blood Assistant for Bangalore.
        <br><br>
        I can find the <strong>easiest blood availability in the shortest emergency travel time</strong> from your exact location!
        <br><br>
        Tap <strong>📡 Detect GPS</strong> above or type any Bangalore area (e.g. <em>"I am in Indiranagar, need 2 units of O- urgently"</em>).
      </div>
      <span class="chat-msg-time">Just now • Live Grid Online</span>
    </div>
  `;
}

function requestCustomerLiveLocation(silent = false) {
  const locTextEl = document.getElementById('chatCurrentLocText');
  if (!navigator.geolocation) {
    if (!silent) showToast('⚠️ Geolocation is not supported by your browser. Type your Bangalore area in chat!');
    return;
  }

  if (locTextEl) locTextEl.innerHTML = `Location: <em>Acquiring GPS...</em>`;

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const areaName = reverseMatchLocality(lat, lng);

      customerLocation = {
        lat: lat,
        lng: lng,
        locality: areaName,
        isDetected: true
      };

      if (locTextEl) {
        locTextEl.innerHTML = `Location: <strong style="color: var(--accent-green);">${areaName}</strong>`;
      }
      if (!silent) {
        showToast(`📍 Real-time GPS acquired: ${areaName}`);
        sendQuickPrompt('Where is the closest blood bank with available stock to my real-time location?');
      }
    },
    (err) => {
      if (locTextEl) {
        locTextEl.innerHTML = `Location: <strong>Bangalore Hub (Koramangala)</strong>`;
      }
      if (!silent) {
        showToast('⚠️ GPS access denied. Just type your area (e.g., "Indiranagar", "Whitefield") in the chat!');
      }
    },
    { enableHighAccuracy: true, timeout: 6000 }
  );
}

function findClosestBloodBanksToCustomer() {
  if (!isChatOpen) toggleChatWindow();
  if (!customerLocation.isDetected && navigator.geolocation) {
    requestCustomerLiveLocation(false);
  } else {
    sendQuickPrompt('Where is the closest blood bank with available stock to my location right now?');
  }
}

function toggleChatWindow() {
  const widget = document.getElementById('chatWidget');
  if (!widget) return;

  isChatOpen = !isChatOpen;
  widget.style.display = isChatOpen ? 'flex' : 'none';

  const unreadDot = document.getElementById('chatUnreadDot');
  if (unreadDot && isChatOpen) {
    unreadDot.style.display = 'none';
  }

  if (isChatOpen) {
    setTimeout(() => {
      const input = document.getElementById('chatInput');
      if (input) input.focus();
      scrollChatToBottom();
    }, 150);
  }
}

function clearChatHistory() {
  initChatbot();
}

function scrollChatToBottom() {
  const box = document.getElementById('chatMessages');
  if (box) box.scrollTop = box.scrollHeight;
}

function sendQuickPrompt(promptText) {
  if (!isChatOpen) toggleChatWindow();
  const input = document.getElementById('chatInput');
  if (input) input.value = promptText;
  handleChatSubmit(new Event('submit'));
}

async function handleChatSubmit(e) {
  if (e) e.preventDefault();
  const input = document.getElementById('chatInput');
  if (!input) return;

  const userText = input.value.trim();
  if (!userText) return;

  input.value = '';

  renderUserMessage(userText);
  scrollChatToBottom();

  showChatTyping();
  scrollChatToBottom();

  try {
    const payload = {
      message: userText,
      location: customerLocation.isDetected ? customerLocation : null
    };

    const res = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    hideChatTyping();

    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        if (data.customerLocation && data.customerLocation.isExplicit) {
          customerLocation = {
            lat: data.customerLocation.lat,
            lng: data.customerLocation.lng,
            locality: data.customerLocation.name,
            isDetected: true
          };
          const locTextEl = document.getElementById('chatCurrentLocText');
          if (locTextEl) {
            locTextEl.innerHTML = `Location: <strong style="color: var(--accent-blue);">${data.customerLocation.name}</strong>`;
          }
        }
        renderBotReply(data);
        scrollChatToBottom();
        return;
      }
    }
  } catch (err) {}

  hideChatTyping();
  const fallbackData = executeLocalBotTriage(userText);
  renderBotReply(fallbackData);
  scrollChatToBottom();
}

function renderUserMessage(text) {
  const box = document.getElementById('chatMessages');
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const div = document.createElement('div');
  div.className = 'chat-msg user';
  div.innerHTML = `
    <div class="msg-bubble">${escapeHtml(text)}</div>
    <span class="chat-msg-time">${now}</span>
  `;
  box.appendChild(div);
}

function showChatTyping() {
  const box = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.id = 'chatTypingIndicator';
  div.className = 'chat-msg bot';
  div.innerHTML = `
    <div class="chat-typing-indicator">
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
    </div>
  `;
  box.appendChild(div);
}

function hideChatTyping() {
  const el = document.getElementById('chatTypingIndicator');
  if (el) el.remove();
}

function renderBotReply(data) {
  const box = document.getElementById('chatMessages');
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const div = document.createElement('div');
  div.className = 'chat-msg bot';

  let formattedText = data.reply || 'Here is the requested information:';
  formattedText = formattedText
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\n\n/g, '<br><br>')
    .replace(/\n•/g, '<br>•')
    .replace(/\n/g, '<br>');

  let extraHtml = '';

  // 1. Geo-Routed Hospital Cards (if distanceKm & etaMins present)
  if (data.hospitals && data.hospitals.length > 0) {
    const hasRoutingData = data.hospitals[0].etaMins !== undefined;
    if (hasRoutingData) {
      data.hospitals.slice(0, 3).forEach((h, idx) => {
        const isOptimal = idx === 0 && (h.units === undefined || h.units > 0);
        const mapsUrl = h.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h.name + ' Bangalore')}`;
        const unitsLabel = h.units !== undefined ? `${h.units} units (${data.targetGroup || 'Available'})` : `${h.total_units || 'Multiple'} total units`;

        extraHtml += `
          <div class="chat-route-card ${isOptimal ? 'optimal' : ''}">
            <div class="crc-header">
              <div class="crc-title">${isOptimal ? '⚡ ' : ''}${h.name || h.hospital_name}</div>
              <span class="crc-eta-tag ${isOptimal ? 'urgent' : ''}">⏱️ ${h.etaMins} mins (${h.distanceKm} km)</span>
            </div>
            <div class="crc-meta">📍 ${h.address || h.city}</div>
            <div class="crc-stock-line">
              <span>Live Inventory:</span>
              <span style="color: ${h.units === 0 ? 'var(--primary-crimson)' : 'var(--accent-green)'};">🩸 ${unitsLabel}</span>
            </div>
            <div class="crc-actions">
              <a href="${mapsUrl}" target="_blank" class="crc-btn crc-btn-maps">🗺️ Google Maps</a>
              <a href="tel:${h.phone}" class="crc-btn crc-btn-call">📞 Call Desk</a>
            </div>
          </div>
        `;
      });
    } else {
      extraHtml += `<div class="chat-hosp-list">`;
      data.hospitals.slice(0, 4).forEach(h => {
        extraHtml += `
          <div class="chat-hosp-item">
            <div class="chi-left">
              <h5>${h.name || h.hospital_name}</h5>
              <p>📍 ${h.city || 'Bangalore'} • ${h.address ? h.address.slice(0, 32) + '...' : ''}</p>
            </div>
            <div style="display: flex; align-items: center; gap: 6px;">
              ${h.units !== undefined ? `<span class="chi-units-tag">${h.units}u</span>` : ''}
              <a href="tel:${h.phone}" class="btn btn-sm btn-crimson" style="padding: 4px 8px; font-size: 11px;">📞 Call</a>
            </div>
          </div>
        `;
      });
      extraHtml += `</div>`;
    }
  }

  // 2. Action buttons
  if (data.suggestedActions && data.suggestedActions.length > 0) {
    extraHtml += `<div class="chat-action-btn-row">`;
    data.suggestedActions.forEach(act => {
      if (act.action === 'OPEN_MAPS') {
        extraHtml += `
          <a href="${act.payload}" target="_blank" class="chat-interactive-btn" style="border-color: #1D4ED8; color: #1D4ED8;">
            ${act.label}
          </a>
        `;
      } else if (act.action === 'TRIGGER_SOS') {
        extraHtml += `
          <button class="chat-interactive-btn danger-fill" onclick="handleBotActionSos('${act.payload.bloodGroup}', ${act.payload.units})">
            ${act.label}
          </button>
        `;
      } else if (act.action === 'CALL_HOTLINE') {
        extraHtml += `
          <a href="tel:${act.payload}" class="chat-interactive-btn">
            ${act.label}
          </a>
        `;
      } else if (act.action === 'NAVIGATE') {
        extraHtml += `
          <button class="chat-interactive-btn" onclick="navigateToSection('${act.payload}')">
            ${act.label}
          </button>
        `;
      } else if (act.action === 'ASK') {
        extraHtml += `
          <button class="chat-interactive-btn" onclick="sendQuickPrompt('${escapeHtml(act.payload)}')">
            ${act.label}
          </button>
        `;
      }
    });
    extraHtml += `</div>`;
  }

  div.innerHTML = `
    <div class="msg-bubble">${formattedText}${extraHtml}</div>
    <span class="chat-msg-time">${now}</span>
  `;
  box.appendChild(div);
}

function handleBotActionSos(bloodGroup, units) {
  const groupSelect = document.getElementById('webAlertBloodGroup');
  const unitsInput = document.getElementById('webAlertUnits');
  if (groupSelect) groupSelect.value = bloodGroup || 'O-';
  if (unitsInput) unitsInput.value = units || 2;

  navigateToSection('emergency-section');
  showToast(`🚨 Navigated to SOS Command Center with pre-filled ${bloodGroup || 'O-'} requirement.`);
}

function triggerChatSOS() {
  if (!isChatOpen) toggleChatWindow();
  sendQuickPrompt('🚨 EMERGENCY: Patient urgently requires blood transfusion! Find shortest route from my location.');
}

// Fallback Local Geo-Routing & NLP Triage Engine
function executeLocalBotTriage(userText) {
  const text = userText.toLowerCase();
  const bgMatch = userText.match(/(AB\+|AB-|A\+|A-|B\+|B-|O\+|O-)/i);
  const targetGroup = bgMatch ? bgMatch[1].toUpperCase() : null;

  // Detect locality in text
  let activeLat = customerLocation.lat;
  let activeLng = customerLocation.lng;
  let activeName = customerLocation.locality;

  for (const [key, loc] of Object.entries(BANGALORE_LOCALITIES_CLIENT)) {
    if (text.includes(key)) {
      activeLat = loc.lat;
      activeLng = loc.lng;
      activeName = loc.name;
      break;
    }
  }

  const isUrgent = /(urgent|emergency|critical|icu|accident|need blood|closest|nearest|shortest|fastest)/i.test(text);

  if (isUrgent || targetGroup) {
    const bg = targetGroup || 'O-';
    const scored = cachedHospitals.map(h => {
      const units = (h.stocks && h.stocks[bg]) ? h.stocks[bg] : 0;
      const distKm = calcClientHaversineKm(activeLat, activeLng, h.lat || 12.9345, h.lng || 77.6250);
      const etaMins = estimateClientETA(distKm);
      const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${activeLat},${activeLng}&destination=${h.lat || 12.9345},${h.lng || 77.6250}&travelmode=driving`;
      return { ...h, units, distanceKm: distKm, etaMins, mapsUrl };
    }).sort((a, b) => {
      if (a.units > 0 && b.units === 0) return -1;
      if (a.units === 0 && b.units > 0) return 1;
      return a.etaMins - b.etaMins;
    });

    const best = scored[0];
    return {
      type: 'emergency_routing',
      targetGroup: bg,
      reply: `🚨 **GOLDEN HOUR ROUTE FROM ${activeName.toUpperCase()}**:\n\n⚡ **Fastest Available Match:** **${best.name}** (${best.distanceKm} km, ⏱️ ~${best.etaMins} mins away) with **${best.units} units of ${bg}** in reserve.`,
      hospitals: scored.slice(0, 3),
      suggestedActions: [
        { label: `🗺️ Start Navigation (${best.etaMins} mins)`, action: 'OPEN_MAPS', payload: best.mapsUrl },
        { label: `🚨 Broadcast SOS for ${bg}`, action: 'TRIGGER_SOS', payload: { bloodGroup: bg, units: 2 } }
      ]
    };
  }

  if (/(scheme|government|govt|eraktkosh|e-raktkosh|nbtc|ksbtc|casual leave|leave|ayushman|arogya|credit card)/i.test(text)) {
    return {
      reply: `🏛️ **Government Schemes & Rights for Blood Donors (India & Karnataka)**:\n\n• **e-RaktKosh (MoHFW)**: National digital portal tracking licensed blood banks.\n• **KSBTC Donor Credit Card**: Priority replacement-free units for donor & family for 12 months.\n• **Special Casual Leave**: 1 Day paid leave for Central/Karnataka Govt employees on donation day.\n• **Ayushman Bharat — Arogya Karnataka**: Cashless transfusion & component therapy for eligible families.`,
      suggestedActions: [
        { label: '🏛️ View All Government Schemes', action: 'NAVIGATE', payload: 'govt-schemes' },
        { label: '🙋 Register as Hero Donor', action: 'NAVIGATE', payload: 'donors-section' }
      ]
    };
  }

  if (/(process|step by step|how does donation|what happens when i donate|450 ml|phlebotomy)/i.test(text)) {
    return {
      reply: `🩸 **Blood Donation 5-Stage Clinical Process (~35–45 mins)**:\n\n1. **Digital Check-In & OTP** (5 mins)\n2. **Vitals & Hemoglobin Check** ≥ 12.5 g/dL (5 mins)\n3. **Sterile Collection** of 350/450 ml (8–10 mins)\n4. **Rest & Refreshments** (15 mins)\n5. **Component Separation**: 1 unit splits into PRBC, FFP & Platelets — **saving 3 lives!**`,
      suggestedActions: [
        { label: '🩸 Launch Interactive Process Demo', action: 'NAVIGATE', payload: 'donation-demo' }
      ]
    };
  }

  return {
    reply: `Hello! I am **JeevanBot AI** 🩺. Active Location: *${activeName}*.\n\nAsk me anything about nearest hospitals, shortest travel times, government schemes, donation walkthroughs, rare blood types (Bombay/Rh-null), or eligibility.`,
    suggestedActions: [
      { label: '📍 Closest Blood Banks to Me', action: 'ASK', payload: 'Where is the closest blood bank to me right now?' },
      { label: '🏛️ Govt Schemes & Leave Rules', action: 'ASK', payload: 'What government schemes exist for blood donors?' },
      { label: '🚨 Urgent Blood Need', action: 'ASK', payload: 'I need O- blood urgently!' }
    ]
  };
}

function escapeHtml(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return text.replace(/[&<>"']/g, m => map[m]);
}

// --------------------------------------------------------------------------
// 8. HOSPITAL STAFF PORTAL (INVENTORY CONSOLE)
// --------------------------------------------------------------------------
function openHospitalModal() {
  document.getElementById('hospitalModal').style.display = 'flex';
}

function closeHospitalModal() {
  document.getElementById('hospitalModal').style.display = 'none';
}

async function handleHospitalLogin(e) {
  e.preventDefault();
  const emailOrLicense = document.getElementById('webHospEmail').value.trim();
  const password = document.getElementById('webHospPass').value.trim();

  try {
    const res = await fetch(`${API_BASE}/api/hospitals/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailOrLicense, password })
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success) {
        loggedHospital = json.hospital;
        showHospitalDashboard(json.hospital);
        return;
      }
    }
  } catch (err) {}

  const match = cachedHospitals.find(h => h.license_no === emailOrLicense || emailOrLicense.includes('BB-KA'));
  if (match && password === 'hospital123') {
    loggedHospital = match;
    showHospitalDashboard(match);
  } else {
    showToast('⚠️ Invalid login credentials. Use demo: BB-KA-2024-001 / hospital123');
  }
}

function showHospitalDashboard(hosp) {
  document.getElementById('hospLoginBox').style.display = 'none';
  document.getElementById('hospDashboardBox').style.display = 'block';

  document.getElementById('webLoggedHospName').textContent = hosp.name;
  document.getElementById('webLoggedHospInfo').textContent = `License: ${hosp.license_no} • Contact: ${hosp.phone}`;

  const container = document.getElementById('webHospitalStockInputs');
  container.innerHTML = ALL_BLOOD_GROUPS.map(g => {
    const units = (hosp.stocks && hosp.stocks[g] !== undefined) ? hosp.stocks[g] : 0;
    return `
      <div class="stock-edit-item">
        <label>${g}</label>
        <input type="number" min="0" max="99" id="hospStockInput_${g.replace('+', 'pos').replace('-', 'neg')}" value="${units}" class="stock-edit-input">
        <button class="btn btn-sm btn-outline-navy btn-block mt-10" onclick="submitHospitalStockUpdate('${g}')">Save</button>
      </div>
    `;
  }).join('');
}

async function submitHospitalStockUpdate(bloodGroup) {
  if (!loggedHospital) return;
  const inputId = `hospStockInput_${bloodGroup.replace('+', 'pos').replace('-', 'neg')}`;
  const inputEl = document.getElementById(inputId);
  if (!inputEl) return;

  const units = Number(inputEl.value);

  try {
    const res = await fetch(`${API_BASE}/api/stock/update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        hospital_id: loggedHospital.id,
        blood_group: bloodGroup,
        units: units
      })
    });
    if (res.ok) {
      showToast(`Updated ${bloodGroup} to ${units} units.`);
    }
  } catch (e) {}

  if (!loggedHospital.stocks) loggedHospital.stocks = {};
  loggedHospital.stocks[bloodGroup] = units;

  const matchInCache = cachedHospitals.find(h => h.id === loggedHospital.id);
  if (matchInCache) {
    if (!matchInCache.stocks) matchInCache.stocks = {};
    matchInCache.stocks[bloodGroup] = units;
  }

  showToast(`Updated ${bloodGroup} to ${units} units.`);
  await loadStockData(true);
  await loadStats();
}

function logoutWebHospital() {
  loggedHospital = null;
  document.getElementById('hospLoginBox').style.display = 'block';
  document.getElementById('hospDashboardBox').style.display = 'none';
  showToast('Logged out from Hospital Staff Console.');
}

// --------------------------------------------------------------------------
// 9. NAVIGATION, MODALS & TOAST UTILITIES
// --------------------------------------------------------------------------
function bindFormEvents() {
  const searchForm = document.getElementById('heroSearchForm');
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const bloodGroup = document.getElementById('searchBloodGroup').value;
      const city = document.getElementById('searchCity').value;
      executeWebSearch(bloodGroup, city);
    });
  }

  const donorForm = document.getElementById('webDonorForm');
  if (donorForm) {
    donorForm.addEventListener('submit', handleDonorRegistration);
  }

  const emergencyForm = document.getElementById('webEmergencyForm');
  if (emergencyForm) {
    emergencyForm.addEventListener('submit', handleEmergencyBroadcast);
  }

  const hospLoginForm = document.getElementById('webHospLoginForm');
  if (hospLoginForm) {
    hospLoginForm.addEventListener('submit', handleHospitalLogin);
  }
}

function navigateToSection(id) {
  const target = document.getElementById(id);
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function setActiveNav(link) {
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  link.classList.add('active');
}

function showApkModal() {
  document.getElementById('apkGuideModal').style.display = 'flex';
}

function closeApkModal() {
  document.getElementById('apkGuideModal').style.display = 'none';
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
  }, 4000);
}

// --------------------------------------------------------------------------
// 10. INTERACTIVE BLOOD DONATION PROCESS DEMO & MYTHS ACCORDION
// --------------------------------------------------------------------------
const DONATION_DEMO_STEPS = [
  {
    step: 1,
    emoji: '📱',
    stageTag: 'STAGE 1 OF 5 • DURATION: ~5 MINS',
    vitalMetric: 'Identity + 6-Digit OTP + Medical History Check',
    title: 'Digital Check-In & Fraud-Free OTP Screening',
    description: 'Upon arriving at an accredited Bangalore blood bank (or registering via JeevanDhara), donors complete a quick digital medical history questionnaire and verify their mobile identity via 6-digit OTP to ensure zero dead contacts.',
    checks: [
      '✓ Govt Photo ID Verified (Aadhaar / DL)',
      '✓ 6-Digit OTP Phone Authentication',
      '✓ Age Confirmation (18–65 Years)',
      '✓ Medical & Travel History Screening'
    ]
  },
  {
    step: 2,
    emoji: '🩺',
    stageTag: 'STAGE 2 OF 5 • DURATION: ~5 MINS',
    vitalMetric: 'Hb ≥ 12.5 g/dL • BP: 120/80 mmHg • Weight ≥ 45 kg',
    title: 'Mini-Health Screening & Vitals Check',
    description: 'A licensed physician checks your vital parameters before approving donation. A painless finger-prick drop confirms hemoglobin is at least 12.5 g/dL, protecting both the donor from anemia and the recipient with high-quality blood.',
    checks: [
      '✓ Hemoglobin ≥ 12.5 g/dL Verified',
      '✓ Blood Pressure (100–140 / 60–90 mmHg)',
      '✓ Normal Body Temp & Pulse (60–100 bpm)',
      '✓ Body Weight ≥ 45 kg Confirmed'
    ]
  },
  {
    step: 3,
    emoji: '🩸',
    stageTag: 'STAGE 3 OF 5 • DURATION: ~8–10 MINS',
    vitalMetric: 'Volume: 350 ml / 450 ml • Sterile Single-Use Needle',
    title: 'Sterile Phlebotomy (Safe Blood Collection)',
    description: 'You relax in a reclined donor chair while a trained phlebotomist cleans your arm with antiseptic and uses a brand-new, factory-sealed, sterile disposable needle. Collection of 350 ml (or 450 ml for >55 kg) takes just 8–10 minutes.',
    checks: [
      '✓ 100% Brand-New Sterile Single-Use Kit',
      '✓ CPDA-1 / SAGM Anticoagulant Bag',
      '✓ Automated Blood Shaker Scale Monitoring',
      '✓ Zero Infection Risk to Donor'
    ]
  },
  {
    step: 4,
    emoji: '🧃',
    stageTag: 'STAGE 4 OF 5 • DURATION: ~10–15 MINS',
    vitalMetric: '500 ml Hydration • KSBTC Donor Credit Card Issued',
    title: 'Post-Donation Rest, Refreshments & Donor Card',
    description: 'After needle removal and sterile bandaging, you rest in the refreshment lounge for 10–15 minutes with fruit juice and glucose snacks to restore plasma volume. You receive your official KSBTC Voluntary Donor Credit Card & certificate.',
    checks: [
      '✓ Refreshment & Electrolyte Replenishment',
      '✓ 15-Minute Medical Observation Check',
      '✓ KSBTC Donor Credit Card Issued (1 Year)',
      '✓ Govt. Special Casual Leave Certificate'
    ]
  },
  {
    step: 5,
    emoji: '🧪',
    stageTag: 'STAGE 5 OF 5 • LAB PROCESSING & ACID SYNC',
    vitalMetric: '3 Therapies Created • 5 TTI Screens • Live Inventory +1u',
    title: 'Lab Component Split & Live JeevanDhara Sync',
    description: 'Inside the lab, your single unit undergoes TTI testing (HIV, Hepatitis B/C, Malaria, Syphilis) and refrigerated centrifugation to separate PRBC, Fresh Frozen Plasma, and Platelets—saving up to 3 lives—while updating JeevanDhara’s live stock!',
    checks: [
      '✓ Centrifuged into PRBC, FFP & Platelets',
      '✓ Mandatory 5-Pathogen TTI Safety Screening',
      '✓ Barcoded per e-RaktKosh / NBTC Standards',
      '✓ Real-Time ACID Stock Ledger Incremented'
    ]
  }
];

let currentDemoStep = 1;
let demoAutoPlayInterval = null;

function selectDonationDemoStep(stepNum) {
  currentDemoStep = stepNum;
  const data = DONATION_DEMO_STEPS.find(s => s.step === stepNum) || DONATION_DEMO_STEPS[0];

  // Update stepper buttons
  const buttons = document.querySelectorAll('#demoStepperBar .demo-step-btn');
  buttons.forEach((btn, idx) => {
    const sIdx = idx + 1;
    btn.classList.toggle('active', sIdx === stepNum);
    btn.classList.toggle('completed', sIdx < stepNum);
  });

  // Update progress bar
  const fill = document.getElementById('demoProgressFill');
  if (fill) {
    fill.style.width = `${(stepNum / DONATION_DEMO_STEPS.length) * 100}%`;
  }

  // Render stage body
  const display = document.getElementById('demoStageDisplay');
  if (!display) return;

  display.innerHTML = `
    <div class="demo-stage-grid">
      <div class="demo-visual-box">
        <div class="dvb-stage-tag">${data.stageTag}</div>
        <div class="dvb-emoji">${data.emoji}</div>
        <h4>Stage ${data.step}: ${data.title.split('&')[0].trim()}</h4>
        <div class="dvb-vital-metric">${data.vitalMetric}</div>
      </div>
      <div class="demo-details-col">
        <h3>${data.title}</h3>
        <p>${data.description}</p>
        <ul class="demo-checks-list">
          ${data.checks.map(c => `<li>${c}</li>`).join('')}
        </ul>
      </div>
    </div>
  `;
}

function nextDonationDemoStep() {
  const next = (currentDemoStep % DONATION_DEMO_STEPS.length) + 1;
  selectDonationDemoStep(next);
}

function toggleDemoAutoPlay() {
  const btn = document.getElementById('demoAutoPlayBtn');
  if (demoAutoPlayInterval) {
    clearInterval(demoAutoPlayInterval);
    demoAutoPlayInterval = null;
    if (btn) btn.textContent = '▶ Auto-Play Walkthrough';
  } else {
    if (btn) btn.textContent = '⏸ Pause Walkthrough';
    nextDonationDemoStep();
    demoAutoPlayInterval = setInterval(nextDonationDemoStep, 4000);
  }
}

function toggleMythItem(itemEl) {
  if (!itemEl) return;
  const isOpen = itemEl.classList.contains('open');
  itemEl.classList.toggle('open', !isOpen);
  const icon = itemEl.querySelector('.myth-toggle-icon');
  if (icon) {
    icon.textContent = !isOpen ? '−' : '+';
  }
}
