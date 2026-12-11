const express = require('express');
const cors = require('cors');
const path = require('path');
const { db, initDatabase } = require('./database');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize SQLite database & tables
initDatabase();

// Blood Compatibility Matrix: Who can donate to whom?
const BLOOD_COMPATIBILITY = {
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'A-': ['A-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], // Universal Recipient
  'AB-': ['AB-', 'A-', 'B-', 'O-'],
  'O+': ['O+', 'O-'],
  'O-': ['O-'] // Universal Donor
};

const DONATE_TO_MAP = {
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

// -------------------------------------------------------------
// REAL-TIME DYNAMIC STOCK SIMULATOR ENGINE (Background Pulse)
// "Unlike saved Hospital Inventory Ledger, keep it updating"
// -------------------------------------------------------------
let simulationActive = true;
let lastSimulationEvent = null;

function runStockPulseSimulation() {
  if (!simulationActive) return;

  try {
    const hospitals = db.prepare('SELECT id, name FROM tbl_hospitals').all();
    if (!hospitals || hospitals.length === 0) return;

    // Pick a random hospital and blood group
    const targetHosp = hospitals[Math.floor(Math.random() * hospitals.length)];
    const targetGroup = ALL_BLOOD_GROUPS[Math.floor(Math.random() * ALL_BLOOD_GROUPS.length)];

    const currentStock = db.prepare(`
      SELECT units FROM tbl_blood_stock WHERE hospital_id = ? AND blood_group = ?
    `).get(targetHosp.id, targetGroup);

    const currentUnits = currentStock ? currentStock.units : 10;

    // 60% chance of emergency transfusion (decrement), 40% chance of donor replenishment (increment)
    const isTransfusion = Math.random() < 0.55 && currentUnits > 2;
    let changeAmount = 0;
    let activityType = '';
    let description = '';

    if (isTransfusion) {
      changeAmount = -(Math.floor(Math.random() * 2) + 1); // -1 or -2
      activityType = 'TRANSFUSION';
      const reasons = [
        'Emergency ICU transfusion dispatched',
        'Acute trauma surgery allocation',
        'Emergency obstetric transfusion',
        'Pediatric hematology requirement'
      ];
      description = `${reasons[Math.floor(Math.random() * reasons.length)]} (${Math.abs(changeAmount)}u ${targetGroup})`;
    } else {
      changeAmount = +(Math.floor(Math.random() * 2) + 1); // +1 or +2
      activityType = 'DONATION';
      const reasons = [
        'Voluntary blood donation processed & cleared',
        'Mobile blood camp unit intake',
        'Walk-in registered donor donation',
        'Inter-hospital reserve balance transfer'
      ];
      description = `${reasons[Math.floor(Math.random() * reasons.length)]} (+${changeAmount}u ${targetGroup})`;
    }

    const newUnits = Math.max(0, currentUnits + changeAmount);

    // Update stock in database (ACID compliant)
    db.prepare(`
      INSERT INTO tbl_blood_stock (hospital_id, blood_group, units, last_updated)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(hospital_id, blood_group) DO UPDATE SET
        units = excluded.units,
        last_updated = CURRENT_TIMESTAMP
    `).run(targetHosp.id, targetGroup, newUnits);

    // Insert into live activity log
    db.prepare(`
      INSERT INTO tbl_stock_activity (hospital_id, hospital_name, blood_group, change_amount, new_units, activity_type, description, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `).run(targetHosp.id, targetHosp.name, targetGroup, changeAmount, newUnits, activityType, description);

    // Prune old activity logs past 60 items
    db.prepare(`
      DELETE FROM tbl_stock_activity WHERE id NOT IN (
        SELECT id FROM tbl_stock_activity ORDER BY id DESC LIMIT 60
      )
    `).run();

    lastSimulationEvent = {
      hospitalId: targetHosp.id,
      hospitalName: targetHosp.name,
      bloodGroup: targetGroup,
      changeAmount,
      newUnits,
      activityType,
      description,
      timestamp: new Date().toISOString()
    };

    console.log(`[Live Stock Sync] ${targetHosp.name} -> ${targetGroup}: ${currentUnits} -> ${newUnits} (${changeAmount > 0 ? '+' : ''}${changeAmount}) | ${activityType}`);
  } catch (err) {
    console.error('[Live Stock Sync Error]', err.message);
  }
}

// Background auto-updater runs every 10 seconds to keep live inventory pulsing realistically
setInterval(runStockPulseSimulation, 10000);

// -------------------------------------------------------------
// MODULE 5: SYSTEM STATS & AUDIT METRICS
// -------------------------------------------------------------
app.get('/api/stats', (req, res) => {
  try {
    const totalDonors = db.prepare('SELECT COUNT(*) as c FROM tbl_donors WHERE is_verified = 1').get().c;
    const availableDonors = db.prepare('SELECT COUNT(*) as c FROM tbl_donors WHERE is_verified = 1 AND is_available = 1').get().c;
    const totalUnits = db.prepare('SELECT COALESCE(SUM(units), 0) as s FROM tbl_blood_stock').get().s;
    const activeEmergencies = db.prepare("SELECT COUNT(*) as c FROM tbl_emergency_alerts WHERE status = 'ACTIVE'").get().c;
    const totalHospitals = db.prepare('SELECT COUNT(*) as c FROM tbl_hospitals').get().c;

    res.json({
      success: true,
      data: {
        totalDonors,
        availableDonors,
        totalUnits,
        activeEmergencies,
        totalHospitals,
        liveSyncActive: simulationActive,
        lastPulse: lastSimulationEvent
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// -------------------------------------------------------------
// MODULE 2: INVENTORY & BLOOD STOCK WITH LIVE UPDATING
// -------------------------------------------------------------
app.get('/api/stock', (req, res) => {
  try {
    // 1. Aggregated totals per blood group
    const summaryRows = db.prepare(`
      SELECT blood_group, SUM(units) as total_units
      FROM tbl_blood_stock
      GROUP BY blood_group
    `).all();

    const groupSummary = {};
    ALL_BLOOD_GROUPS.forEach(bg => { groupSummary[bg] = 0; });
    summaryRows.forEach(row => {
      groupSummary[row.blood_group] = row.total_units || 0;
    });

    // 2. Hospital details with their individual stocks
    const hospitals = db.prepare(`
      SELECT id, name, license_no, email, phone, city, address
      FROM tbl_hospitals
      ORDER BY id ASC
    `).all();

    const hospitalDetails = hospitals.map(hosp => {
      const stocks = db.prepare(`
        SELECT blood_group, units, last_updated
        FROM tbl_blood_stock
        WHERE hospital_id = ?
      `).all(hosp.id);

      const stockMap = {};
      ALL_BLOOD_GROUPS.forEach(bg => { stockMap[bg] = 0; });
      stocks.forEach(s => {
        stockMap[s.blood_group] = s.units;
      });

      return {
        ...hosp,
        stocks: stockMap
      };
    });

    // 3. Most recent real-time stock activities
    const recentActivities = db.prepare(`
      SELECT * FROM tbl_stock_activity
      ORDER BY id DESC LIMIT 10
    `).all();

    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      summary: groupSummary,
      hospitals: hospitalDetails,
      recentActivities: recentActivities,
      lastEvent: lastSimulationEvent
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Real-time stock activity feed
app.get('/api/stock/activity', (req, res) => {
  try {
    const activities = db.prepare(`
      SELECT * FROM tbl_stock_activity
      ORDER BY id DESC LIMIT 20
    `).all();

    res.json({
      success: true,
      count: activities.length,
      data: activities
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Trigger a manual stock pulse event for demo presentation
app.post('/api/stock/pulse', (req, res) => {
  try {
    runStockPulseSimulation();
    res.json({
      success: true,
      message: 'Live stock transaction pulse executed successfully!',
      event: lastSimulationEvent
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Toggle simulation active state
app.post('/api/stock/toggle-simulation', (req, res) => {
  const { active } = req.body;
  if (active !== undefined) {
    simulationActive = Boolean(active);
  } else {
    simulationActive = !simulationActive;
  }
  res.json({ success: true, simulationActive });
});

// Hospital stock update (ACID Compliant)
app.post('/api/stock/update', (req, res) => {
  try {
    const { hospital_id, blood_group, units } = req.body;
    if (!hospital_id || !blood_group || units === undefined) {
      return res.status(400).json({ success: false, error: 'hospital_id, blood_group, and units are required' });
    }

    const cleanGroup = blood_group.trim().toUpperCase();
    const hosp = db.prepare('SELECT name FROM tbl_hospitals WHERE id = ?').get(Number(hospital_id));
    const hospName = hosp ? hosp.name : `Hospital #${hospital_id}`;

    const upsert = db.prepare(`
      INSERT INTO tbl_blood_stock (hospital_id, blood_group, units, last_updated)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(hospital_id, blood_group) DO UPDATE SET
        units = excluded.units,
        last_updated = CURRENT_TIMESTAMP
    `);

    upsert.run(Number(hospital_id), cleanGroup, Number(units));

    // Log this update in tbl_stock_activity
    db.prepare(`
      INSERT INTO tbl_stock_activity (hospital_id, hospital_name, blood_group, change_amount, new_units, activity_type, description)
      VALUES (?, ?, ?, 0, ?, 'STAFF_UPDATE', ?)
    `).run(Number(hospital_id), hospName, cleanGroup, Number(units), `Staff adjusted inventory directly`);

    console.log(`[Stock Sync] ${hospName} updated ${cleanGroup} to ${units} units.`);
    res.json({ success: true, message: 'Stock updated successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// -------------------------------------------------------------
// MODULE 3: SEARCH ENGINE & ALGORITHMIC EXECUTION PATH (Slide 8)
// -------------------------------------------------------------
app.get('/api/search', (req, res) => {
  try {
    const { blood_group, city } = req.query;

    if (!blood_group) {
      return res.status(400).json({ success: false, error: 'blood_group query parameter is required' });
    }

    const cleanGroup = blood_group.trim().toUpperCase();
    const cleanCity = city ? city.trim().toLowerCase() : '';

    // Step 1: Query Hospital Blood Stock
    let stockQuery = `
      SELECT h.id as hospital_id, h.name as hospital_name, h.phone, h.city, h.address,
             s.units, s.last_updated
      FROM tbl_blood_stock s
      JOIN tbl_hospitals h ON s.hospital_id = h.id
      WHERE s.blood_group = ? AND s.units > 0
    `;
    const params = [cleanGroup];

    if (cleanCity) {
      stockQuery += ' AND LOWER(h.city) LIKE ?';
      params.push(`%${cleanCity}%`);
    }

    stockQuery += ' ORDER BY s.units DESC';

    const hospitalResults = db.prepare(stockQuery).all(...params);

    // Algorithmic Decision Fork (Slide 8):
    if (hospitalResults.length > 0) {
      return res.json({
        success: true,
        stockExists: true,
        message: `Found ${hospitalResults.length} hospital(s) with available ${cleanGroup} units.`,
        data: {
          hospitals: hospitalResults,
          donors: []
        }
      });
    }

    // Fallback to Voluntary Donor Network
    const compatibleGroups = BLOOD_COMPATIBILITY[cleanGroup] || [cleanGroup];
    const placeholders = compatibleGroups.map(() => '?').join(',');

    let donorQuery = `
      SELECT id, name, phone, blood_group, city, address, last_donation_date
      FROM tbl_donors
      WHERE is_verified = 1 AND is_available = 1 AND blood_group IN (${placeholders})
    `;
    const donorParams = [...compatibleGroups];

    if (cleanCity) {
      donorQuery += ' AND LOWER(city) LIKE ?';
      donorParams.push(`%${cleanCity}%`);
    }

    const donorResults = db.prepare(donorQuery).all(...donorParams);

    return res.json({
      success: true,
      stockExists: false,
      message: `Zero hospital units for ${cleanGroup}. Directing to ${donorResults.length} compatible verified voluntary donors!`,
      compatibleGroups,
      data: {
        hospitals: [],
        donors: donorResults
      }
    });

  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// -------------------------------------------------------------
// MODULE 1: AUTH & DONOR/HOSPITAL PROFILES
// -------------------------------------------------------------
app.post('/api/donors/register', (req, res) => {
  try {
    const { name, phone, email, blood_group, city, address } = req.body;

    if (!name || !phone || !blood_group || !city) {
      return res.status(400).json({ success: false, error: 'Name, phone, blood group, and city are required.' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const existing = db.prepare('SELECT id, is_verified FROM tbl_donors WHERE phone = ?').get(phone.trim());

    let donorId;
    if (existing) {
      donorId = existing.id;
      db.prepare('UPDATE tbl_donors SET otp_code = ?, name = ?, blood_group = ?, city = ?, address = ? WHERE id = ?')
        .run(otp, name, blood_group, city, address || '', donorId);
    } else {
      const stmt = db.prepare(`
        INSERT INTO tbl_donors (name, phone, email, blood_group, city, address, is_available, is_verified, otp_code)
        VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?)
      `);
      const info = stmt.run(name, phone.trim(), email || '', blood_group, city, address || '', otp);
      donorId = info.lastInsertRowid;
    }

    console.log(`\n======================================================`);
    console.log(`[SMS GATEWAY SIMULATION] To: ${phone}`);
    console.log(`"Your JeevanDhara Donor Verification OTP is: ${otp}. Valid for 10 minutes."`);
    console.log(`======================================================\n`);

    res.json({
      success: true,
      message: 'OTP dispatched successfully via SMS Gateway.',
      donorId: donorId,
      phone: phone,
      demoOtp: otp
    });

  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/donors/verify-otp', (req, res) => {
  try {
    const { donorId, otp } = req.body;
    if (!donorId || !otp) {
      return res.status(400).json({ success: false, error: 'donorId and otp are required' });
    }

    const donor = db.prepare('SELECT id, otp_code, name, phone, blood_group FROM tbl_donors WHERE id = ?').get(Number(donorId));
    if (!donor) {
      return res.status(404).json({ success: false, error: 'Donor profile not found' });
    }

    if (donor.otp_code === otp.trim()) {
      db.prepare('UPDATE tbl_donors SET is_verified = 1, otp_code = NULL WHERE id = ?').run(donor.id);
      console.log(`[Auth Verified] Donor "${donor.name}" (${donor.phone}) verified successfully!`);
      res.json({
        success: true,
        message: 'Phone verified! You are now an active registered JeevanDhara hero donor.',
        donor: {
          id: donor.id,
          name: donor.name,
          blood_group: donor.blood_group
        }
      });
    } else {
      res.status(400).json({ success: false, error: 'Incorrect OTP. Please check and try again.' });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/donors/toggle-availability', (req, res) => {
  try {
    const { donorId, is_available } = req.body;
    db.prepare('UPDATE tbl_donors SET is_available = ? WHERE id = ?').run(is_available ? 1 : 0, Number(donorId));
    res.json({ success: true, message: `Availability status updated to ${is_available ? 'Available' : 'Resting'}` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/donors', (req, res) => {
  try {
    const { blood_group, city } = req.query;
    let query = 'SELECT id, name, phone, email, blood_group, city, address, is_available, last_donation_date, created_at FROM tbl_donors WHERE is_verified = 1';
    const params = [];

    if (blood_group) {
      query += ' AND blood_group = ?';
      params.push(blood_group.trim().toUpperCase());
    }
    if (city) {
      query += ' AND LOWER(city) LIKE ?';
      params.push(`%${city.trim().toLowerCase()}%`);
    }

    query += ' ORDER BY created_at DESC';

    const donors = db.prepare(query).all(...params);
    res.json({ success: true, count: donors.length, data: donors });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/hospitals/login', (req, res) => {
  try {
    const { emailOrLicense, password } = req.body;
    if (!emailOrLicense || !password) {
      return res.status(400).json({ success: false, error: 'Email/License and password required.' });
    }

    const hospital = db.prepare(`
      SELECT id, name, license_no, email, phone, city, address
      FROM tbl_hospitals
      WHERE (email = ? OR license_no = ?) AND password = ?
    `).get(emailOrLicense.trim(), emailOrLicense.trim(), password);

    if (hospital) {
      res.json({ success: true, message: 'Hospital login successful', hospital });
    } else {
      res.status(401).json({ success: false, error: 'Invalid credentials. Default test credentials: vemana@jeevandhara.org / hospital123' });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// -------------------------------------------------------------
// MODULE 4: EMERGENCY DISTRESS ALERTS & BROADCAST QUEUE (Slide 8)
// -------------------------------------------------------------
app.post('/api/emergency/create', (req, res) => {
  try {
    const { patient_name, hospital_name, contact_phone, blood_group, units_needed, city } = req.body;

    if (!patient_name || !hospital_name || !contact_phone || !blood_group || !units_needed) {
      return res.status(400).json({ success: false, error: 'All fields are required to raise an emergency alert.' });
    }

    const cleanGroup = blood_group.trim().toUpperCase();
    const cleanCity = (city || 'Bangalore').trim();

    // Find compatible voluntary donors
    const compatibleGroups = BLOOD_COMPATIBILITY[cleanGroup] || [cleanGroup];
    const placeholders = compatibleGroups.map(() => '?').join(',');

    const eligibleDonors = db.prepare(`
      SELECT id, name, phone, blood_group, city
      FROM tbl_donors
      WHERE is_verified = 1 AND is_available = 1 AND blood_group IN (${placeholders})
    `).all(...compatibleGroups);

    // Insert alert into tbl_emergency_alerts
    const insertAlert = db.prepare(`
      INSERT INTO tbl_emergency_alerts (patient_name, hospital_name, contact_phone, blood_group, units_needed, city, status, matching_donors_notified)
      VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE', ?)
    `);

    const result = insertAlert.run(patient_name, hospital_name, contact_phone, cleanGroup, Number(units_needed), cleanCity, eligibleDonors.length);

    console.log(`\n🚨 ================= EMERGENCY DISTRESS BROADCAST ================= 🚨`);
    console.log(`Alert #${result.lastInsertRowid}: ${units_needed} units of ${cleanGroup} needed for ${patient_name} at ${hospital_name}`);
    console.log(`Total group-compatible donors targeted: ${eligibleDonors.length}`);

    eligibleDonors.forEach((donor, idx) => {
      console.log(`  [BROADCAST ${idx + 1}/${eligibleDonors.length}] Sent SMS to ${donor.name} (${donor.phone}, ${donor.blood_group}): "EMERGENCY: Patient ${patient_name} urgently needs ${cleanGroup} blood at ${hospital_name}. Call ${contact_phone} to save a life!"`);
    });
    console.log(`🚨 ================================================================= 🚨\n`);

    res.json({
      success: true,
      alertId: result.lastInsertRowid,
      message: `Emergency broadcast dispatched! ${eligibleDonors.length} compatible verified donor(s) alerted.`,
      matchingDonorsCount: eligibleDonors.length,
      contactedDonors: eligibleDonors.map(d => ({ name: d.name, blood_group: d.blood_group, phone: d.phone }))
    });

  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/emergency/active', (req, res) => {
  try {
    const alerts = db.prepare(`
      SELECT * FROM tbl_emergency_alerts
      ORDER BY status ASC, created_at DESC
    `).all();
    res.json({ success: true, count: alerts.length, data: alerts });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/emergency/resolve/:id', (req, res) => {
  try {
    const alertId = Number(req.params.id);
    db.prepare("UPDATE tbl_emergency_alerts SET status = 'RESOLVED' WHERE id = ?").run(alertId);
    res.json({ success: true, message: `Emergency alert #${alertId} marked as RESOLVED.` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// -------------------------------------------------------------
// MODULE 6: REAL-TIME EMERGENCY AI CHATBOT (JeevanBot 🩺)
// Location-Aware Golden Hour Routing & Clinical Decision Engine
// -------------------------------------------------------------

// Bangalore Locality Geocoding Knowledge Base
const BANGALORE_LOCALITIES = {
  'koramangala': { name: 'Koramangala', lat: 12.9352, lng: 77.6245 },
  'hsr': { name: 'HSR Layout', lat: 12.9121, lng: 77.6446 },
  'hsr layout': { name: 'HSR Layout', lat: 12.9121, lng: 77.6446 },
  'indiranagar': { name: 'Indiranagar', lat: 12.9784, lng: 77.6408 },
  'btm': { name: 'BTM Layout', lat: 12.9166, lng: 77.6101 },
  'btm layout': { name: 'BTM Layout', lat: 12.9166, lng: 77.6101 },
  'jayanagar': { name: 'Jayanagar', lat: 12.9308, lng: 77.5838 },
  'jp nagar': { name: 'JP Nagar', lat: 12.9073, lng: 77.5855 },
  'whitefield': { name: 'Whitefield', lat: 12.9698, lng: 77.7500 },
  'electronic city': { name: 'Electronic City', lat: 12.8452, lng: 77.6602 },
  'ecity': { name: 'Electronic City', lat: 12.8452, lng: 77.6602 },
  'malleshwaram': { name: 'Malleshwaram', lat: 13.0031, lng: 77.5643 },
  'rajajinagar': { name: 'Rajajinagar', lat: 12.9915, lng: 77.5521 },
  'hebbal': { name: 'Hebbal', lat: 13.0358, lng: 77.5970 },
  'yelahanka': { name: 'Yelahanka', lat: 13.1007, lng: 77.5963 },
  'marathahalli': { name: 'Marathahalli', lat: 12.9591, lng: 77.6974 },
  'bellandur': { name: 'Bellandur', lat: 12.9304, lng: 77.6784 },
  'sarjapur': { name: 'Sarjapur Road', lat: 12.9110, lng: 77.6800 },
  'sarjapur road': { name: 'Sarjapur Road', lat: 12.9110, lng: 77.6800 },
  'bannerghatta': { name: 'Bannerghatta Road', lat: 12.8948, lng: 77.5982 },
  'bannerghatta road': { name: 'Bannerghatta Road', lat: 12.8948, lng: 77.5982 },
  'shivajinagar': { name: 'Shivajinagar', lat: 12.9857, lng: 77.6057 },
  'mg road': { name: 'MG Road', lat: 12.9744, lng: 77.6080 },
  'brigade road': { name: 'Brigade Road', lat: 12.9730, lng: 77.6070 },
  'majestic': { name: 'Majestic / Central Station', lat: 12.9767, lng: 77.5713 },
  'city market': { name: 'City Market / KR Market', lat: 12.9650, lng: 77.5750 },
  'banashankari': { name: 'Banashankari', lat: 12.9255, lng: 77.5468 },
  'yeshwanthpur': { name: 'Yeshwanthpur', lat: 13.0238, lng: 77.5529 },
  'domlur': { name: 'Domlur', lat: 12.9609, lng: 77.6387 },
  'kalyan nagar': { name: 'Kalyan Nagar', lat: 13.0180, lng: 77.6420 },
  'kammanahalli': { name: 'Kammanahalli', lat: 13.0090, lng: 77.6360 },
  'kengeri': { name: 'Kengeri', lat: 12.9177, lng: 77.4838 },
  'anekal': { name: 'Anekal', lat: 12.7107, lng: 77.6958 }
};

// Haversine formula for exact distance between two GPS coordinates (in km)
function calculateHaversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round((R * c) * 10) / 10;
}

// Emergency ETA in Bangalore traffic (average speed ~24 km/h with ambulance siren)
function estimateEmergencyETA(distanceKm) {
  const avgSpeed = 24; // km/h
  const travelMins = Math.ceil((distanceKm / avgSpeed) * 60);
  return Math.max(3, travelMins + 3); // minimum 3 mins + 3 mins dispatch buffer
}

app.post('/api/chat', (req, res) => {
  try {
    const { message, location, context } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, error: 'Message is required.' });
    }

    const text = message.trim().toLowerCase();

    // 1. EXTRACT REAL-TIME CUSTOMER LOCATION
    let customerLat = null;
    let customerLng = null;
    let customerLocalityName = null;

    // A. Direct GPS coordinates provided from browser Geolocation API
    if (location && location.lat && location.lng) {
      customerLat = Number(location.lat);
      customerLng = Number(location.lng);
      customerLocalityName = location.locality || 'Your Real-Time GPS Location';
    }

    // B. Detect locality mentioned in the text
    if (!customerLat) {
      for (const [key, loc] of Object.entries(BANGALORE_LOCALITIES)) {
        const regex = new RegExp(`\\b${key}\\b`, 'i');
        if (regex.test(text)) {
          customerLat = loc.lat;
          customerLng = loc.lng;
          customerLocalityName = loc.name;
          break;
        }
      }
    }

    // C. Default fallback to Bangalore Central Hub (Vemana IT Health Grid)
    const isLocationExplicit = Boolean(customerLat);
    if (!customerLat) {
      customerLat = 12.9345;
      customerLng = 77.6250;
      customerLocalityName = 'Bangalore Hub (Koramangala default)';
    }

    // 2. EXTRACT BLOOD GROUP & UNITS
    const bgMatch = message.match(/(AB\+|AB-|A\+|A-|B\+|B-|O\+|O-)/i);
    const requestedGroup = bgMatch ? bgMatch[1].toUpperCase() : null;

    const unitMatch = text.match(/(\d+)\s*(unit|units|bottle|bottles|packet|packets)?/);
    const unitsRequested = unitMatch ? parseInt(unitMatch[1]) : 2;

    // 3. EXTRACT INTENT / DOMAIN
    const isEmergency = /(urgent|emergency|critical|immediate|dying|accident|icu|need blood|require blood|distress|save life|fastest|quickest|shortest|asap)/i.test(text);
    const isProximityQuery = /(nearest|closest|around me|near me|from my location|shortest distance|where is the closest|how far)/i.test(text);
    const isStockQuery = /(stock|available|availability|how many units|inventory|how much)/i.test(text);
    const isCompatibilityQuery = /(compatib|who can receive|who can donate|universal donor|universal recipient|can i give to)/i.test(text);
    const isEligibilityQuery = /(eligib|interval|how often|tattoo|alcohol|beer|weight|hemoglobin|age|medicine|aspirin|antibiotic|diabetes|bp|blood pressure|pregnant)/i.test(text);
    const isRareBloodQuery = /(bombay|hh blood|rh-null|golden blood|rare blood)/i.test(text);
    const isClinicalProcessQuery = /(crossmatch|uncrossmatched|platelet|apheresis|shelf life|storage temperature|prbc|plasma|ffp)/i.test(text);
    const isGovtSchemeQuery = /(scheme|government|govt|eraktkosh|e-raktkosh|nbtc|ksbtc|casual leave|leave|ayushman|arogya|credit card|paid donor|processing fee|certificate)/i.test(text);
    const isProcessDemoQuery = /(process|step by step|how does.*donation.*work|how long does.*donat|what happens when i donate|450 ml|phlebotomy|refreshment)/i.test(text);
    const isMythCareQuery = /(myth|weakness|immunity|before donating|after donating|iron food|ragi|fasting|empty stomach)/i.test(text);
    const isHelplineQuery = /(helpline|phone number|contact number|hotline|ambulance|call)/i.test(text);

    // =========================================================================
    // QUERY TYPE 1: LOCATION-BASED EMERGENCY ROUTING & SHORTEST TRANSIT TIME
    // "Easiest availability in the shortest time for customer by knowing real-time location"
    // =========================================================================
    if (isEmergency || (requestedGroup && (text.includes('need') || text.includes('where') || text.includes('get') || isProximityQuery))) {
      const targetGroup = requestedGroup || 'O-';

      // Fetch all 8 Bangalore hospitals with current live inventory for target group
      const hospitals = db.prepare(`
        SELECT h.id, h.name, h.phone, h.city, h.address, h.lat, h.lng,
               COALESCE(s.units, 0) as units, s.last_updated
        FROM tbl_hospitals h
        LEFT JOIN tbl_blood_stock s ON h.id = s.hospital_id AND s.blood_group = ?
      `).all(targetGroup);

      // Compute exact distance and emergency ETA for each hospital
      const scoredHospitals = hospitals.map(h => {
        const distKm = calculateHaversineKm(customerLat, customerLng, h.lat, h.lng);
        const etaMins = estimateEmergencyETA(distKm);
        const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${customerLat},${customerLng}&destination=${h.lat},${h.lng}&travelmode=driving`;
        return {
          ...h,
          distanceKm: distKm,
          etaMins: etaMins,
          mapsUrl: mapsUrl,
          hasStock: h.units > 0
        };
      });

      // Sort: First by hasStock (we need available blood!), then by shortest transit time
      scoredHospitals.sort((a, b) => {
        if (a.hasStock && !b.hasStock) return -1;
        if (!a.hasStock && b.hasStock) return 1;
        return a.etaMins - b.etaMins;
      });

      const bestHospital = scoredHospitals[0];
      const backupHospitals = scoredHospitals.slice(1, 4);

      let replyMarkdown = '';

      if (bestHospital && bestHospital.hasStock) {
        replyMarkdown = `🚨 **GOLDEN HOUR EMERGENCY ROUTE (Optimal Life-Saving Match)**:\n\n` +
          `📍 **Your Real-Time Location:** *${customerLocalityName}*\n` +
          `🩸 **Required Group:** **${targetGroup}** (${unitsRequested} units)\n\n` +
          `⚡ **FASTEST & EASIEST AVAILABILITY:**\n` +
          `🏥 **${bestHospital.name}**\n` +
          `• **Estimated Emergency ETA:** ⏱️ **${bestHospital.etaMins} minutes** (${bestHospital.distanceKm} km away)\n` +
          `• **Available In Stock:** 🩸 **${bestHospital.units} Units of ${targetGroup}**\n` +
          `• **Address:** ${bestHospital.address}\n` +
          `• **Direct 24x7 Desk:** 📞 ${bestHospital.phone}\n\n` +
          `Tap **"🗺️ Start Emergency Navigation"** below to launch turn-by-turn Google Maps routing immediately.`;
      } else {
        // Slide 8 Routing: Hospital stock exhausted, mobilize verified donors by proximity!
        const compatGroups = BLOOD_COMPATIBILITY[targetGroup] || [targetGroup];
        const placeholders = compatGroups.map(() => '?').join(',');
        const donors = db.prepare(`
          SELECT id, name, phone, blood_group, city, address, lat, lng
          FROM tbl_donors
          WHERE is_verified = 1 AND is_available = 1 AND blood_group IN (${placeholders})
        `).all(...compatGroups);

        const scoredDonors = donors.map(d => {
          const distKm = calculateHaversineKm(customerLat, customerLng, d.lat || 12.93, d.lng || 77.62);
          const etaMins = estimateEmergencyETA(distKm) + 10; // donor mobilization buffer
          return { ...d, distanceKm: distKm, etaMins: etaMins };
        }).sort((a, b) => a.distanceKm - b.distanceKm);

        replyMarkdown = `⚠️ **CRITICAL HOSPITAL STOCK ALERT**: Direct hospital units for **${targetGroup}** are currently exhausted across immediate nearby centers.\n\n` +
          `📍 **Your Location:** *${customerLocalityName}*\n\n` +
          `🛡️ **Slide 8 Algorithmic Routing Mobilized**: Found **${scoredDonors.length} verified voluntary donors** with compatible blood groups in your proximity:\n` +
          `• **Closest Donor:** ${scoredDonors[0] ? `${scoredDonors[0].name} (${scoredDonors[0].blood_group}) • ${scoredDonors[0].distanceKm} km away (~${scoredDonors[0].etaMins} mins)` : 'Broadcasting network alert'}\n\n` +
          `Tap **"🚨 Broadcast Priority Distress SOS"** below to dispatch SMS alerts to all nearby donors immediately.`;
      }

      return res.json({
        success: true,
        type: 'emergency_routing',
        reply: replyMarkdown,
        targetGroup: targetGroup,
        customerLocation: { name: customerLocalityName, lat: customerLat, lng: customerLng, isExplicit: isLocationExplicit },
        optimalHospital: bestHospital,
        hospitals: scoredHospitals.slice(0, 4),
        suggestedActions: [
          { label: `🗺️ Start Emergency Navigation (${bestHospital.etaMins} mins)`, action: 'OPEN_MAPS', payload: bestHospital.mapsUrl },
          { label: `📞 Call Desk (${bestHospital.phone})`, action: 'CALL_HOTLINE', payload: bestHospital.phone },
          { label: `🚨 Broadcast SOS for ${targetGroup}`, action: 'TRIGGER_SOS', payload: { bloodGroup: targetGroup, units: unitsRequested } }
        ]
      });
    }

    // =========================================================================
    // QUERY TYPE 2: PROXIMITY & NEAREST BLOOD BANK LOOKUP
    // "Where is the nearest blood bank to me right now?"
    // =========================================================================
    if (isProximityQuery) {
      const hospitals = db.prepare(`
        SELECT h.id, h.name, h.phone, h.city, h.address, h.lat, h.lng,
               COALESCE(SUM(s.units), 0) as total_units
        FROM tbl_hospitals h
        LEFT JOIN tbl_blood_stock s ON h.id = s.hospital_id
        GROUP BY h.id
      `).all();

      const proximityList = hospitals.map(h => {
        const distKm = calculateHaversineKm(customerLat, customerLng, h.lat, h.lng);
        const etaMins = estimateEmergencyETA(distKm);
        const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${customerLat},${customerLng}&destination=${h.lat},${h.lng}&travelmode=driving`;
        return { ...h, distanceKm: distKm, etaMins: etaMins, mapsUrl };
      }).sort((a, b) => a.distanceKm - b.distanceKm);

      const nearest = proximityList[0];

      return res.json({
        success: true,
        type: 'nearest_centers',
        reply: `📍 **Nearest Blood Banks Relative to:** *${customerLocalityName}*\n\n` +
          `🥇 **1. ${nearest.name}**\n` +
          `• **Distance:** **${nearest.distanceKm} km** (⏱️ ~${nearest.etaMins} mins)\n` +
          `• **Total Available Units:** ${nearest.total_units} units\n` +
          `• **Direct Contact:** ${nearest.phone}\n\n` +
          `🥈 **2. ${proximityList[1].name}** — ${proximityList[1].distanceKm} km (~${proximityList[1].etaMins} mins)\n` +
          `🥉 **3. ${proximityList[2].name}** — ${proximityList[2].distanceKm} km (~${proximityList[2].etaMins} mins)\n\n` +
          `Which blood group do you need to check specific availability for?`,
        hospitals: proximityList.slice(0, 4),
        suggestedActions: [
          { label: `🗺️ Navigate to ${nearest.name.split(' ')[0]}`, action: 'OPEN_MAPS', payload: nearest.mapsUrl },
          { label: '🔍 Check O- Availability', action: 'ASK', payload: 'Where is O- available closest to me?' },
          { label: '🔍 Check O+ Availability', action: 'ASK', payload: 'Where is O+ available closest to me?' }
        ]
      });
    }

    // =========================================================================
    // QUERY TYPE 3: ADVANCED HEMATOLOGY & RARE BLOOD TYPES
    // (Bombay Blood Group, Rh-Null, etc.)
    // =========================================================================
    if (isRareBloodQuery) {
      if (text.includes('bombay') || text.includes('hh')) {
        return res.json({
          success: true,
          type: 'rare_blood_bombay',
          reply: `🧬 **Bombay Blood Group (hh Phenotype) Clinical Protocol**:\n\n` +
            `• **Hematological Definition**: Discovered in 1952 in Bombay (Mumbai) by Dr. Y.M. Bhende. Individuals lack the fundamental **H gene**, meaning they cannot produce the precursor H antigen on red blood cells.\n` +
            `• **Why Standard Transfusions are Fatal**: Routine tests mistakenly classify Bombay blood as **O-**, but Bombay individuals carry potent **anti-H IgM/IgG antibodies**. Transfusing standard O-, A, B, or AB blood triggers immediate, catastrophic acute hemolytic transfusion reaction.\n` +
            `• **Only Compatible Donor**: A Bombay patient can **ONLY** receive red cells from another confirmed Bombay (hh) individual!\n` +
            `• **Prevalence in India**: ~1 in 10,000 individuals (higher than the global 1 in a million).\n` +
            `• **JeevanDhara Protocol**: In a verified Bombay blood emergency, our system bypasses local hospital reserves and interfaces directly with the Karnataka State Blood Transfusion Council (KSBTC) and National Rare Donor Registry for liquid or cryopreserved frozen deglycerolized units.`,
          suggestedActions: [
            { label: '🚨 Raise Emergency Rare Blood Alert', action: 'TRIGGER_SOS', payload: { bloodGroup: 'O-', units: 1 } },
            { label: '📞 Contact KSBTC Central Desk', action: 'CALL_HOTLINE', payload: '+918025535151' }
          ]
        });
      }

      if (text.includes('rh-null') || text.includes('golden')) {
        return res.json({
          success: true,
          type: 'rare_blood_rhnull',
          reply: `✨ **Rh-Null ("Golden Blood") Clinical Brief**:\n\n` +
            `• **Definition**: Individuals with Rh-null completely lack all 61 antigens in the Rh blood group system (no D, C, c, E, or e antigens).\n` +
            `• **Global Rarity**: Fewer than 50 documented individuals exist globally.\n` +
            `• **Clinical Significance**: While Rh-null red cells can theoretically be donated to anyone with ultra-rare Rh antibodies (making it the "Golden Donor"), Rh-null patients can strictly **ONLY receive Rh-null blood**.\n` +
            `• **Management**: Patients typically participate in autologous pre-donation or international rare blood registries.`,
          suggestedActions: [
            { label: '🧪 Transfusion Compatibility Guide', action: 'NAVIGATE', payload: 'clinical-tools' },
            { label: '📞 Bangalore Blood Bank Helplines', action: 'ASK', payload: 'Show emergency helplines in Bangalore' }
          ]
        });
      }
    }

    // =========================================================================
    // QUERY TYPE 4: CLINICAL PROCESSES, CROSSMATCHING & COMPONENT STORAGE
    // =========================================================================
    if (isClinicalProcessQuery) {
      if (text.includes('crossmatch') || text.includes('uncrossmatched')) {
        return res.json({
          success: true,
          type: 'crossmatching_protocol',
          reply: `⏱️ **Emergency Crossmatching vs. Uncrossmatched Blood Protocols**:\n\n` +
            `1. **Standard Full Crossmatch (30–45 mins)**: Patient serum is incubated with donor red cells (antiglobulin phase). Highly recommended to prevent delayed hemolytic reactions.\n` +
            `2. **Immediate-Spin Crossmatch (5–10 mins)**: Detects ABO incompatibility only; used when urgent.\n` +
            `3. **Emergency Uncrossmatched Blood Protocol (<3 mins)**:\n` +
            `   • In life-threatening hemorrhagic shock (loss of >30% blood volume):\n` +
            `   • **Females of childbearing potential (<50 yrs)**: Strictly **O Negative (O-)** to avoid RhD sensitization and future fetal hemolytic disease.\n` +
            `   • **Adult males & post-menopausal females**: **O Positive (O+)** is clinically authorized by attending trauma surgeons when O- stocks are scarce.\n` +
            `   • Blood sample must be drawn *before* transfusion begins for concurrent lab crossmatching!`,
          suggestedActions: [
            { label: '🔍 Find Nearest O- Units', action: 'ASK', payload: 'Where is O- available closest to me?' },
            { label: '🚨 Raise Emergency SOS', action: 'NAVIGATE', payload: 'emergency-section' }
          ]
        });
      }

      if (text.includes('platelet') || text.includes('apheresis') || text.includes('shelf life') || text.includes('storage') || text.includes('temperature')) {
        return res.json({
          success: true,
          type: 'blood_components_storage',
          reply: `🌡️ **Blood Component Storage & Clinical Shelf Life Matrix**:\n\n` +
            `• **Packed Red Blood Cells (PRBC)**:\n` +
            `  - Temperature: **2°C to 6°C**\n` +
            `  - Shelf Life: **35 to 42 days** (with CPDA-1/SAGM anticoagulant)\n\n` +
            `• **Platelets (Single Donor Apheresis SDP / Random Donor RDP)**:\n` +
            `  - Temperature: **20°C to 24°C** with **continuous gentle agitation**\n` +
            `  - Shelf Life: **Strictly 5 days** (highest risk of bacterial proliferation)\n\n` +
            `• **Fresh Frozen Plasma (FFP)**:\n` +
            `  - Temperature: **-18°C or colder**\n` +
            `  - Shelf Life: **1 year** (must be transfused within 24 hours of thawing)\n\n` +
            `• **Cryoprecipitate (Factor VIII & Fibrinogen)**:\n` +
            `  - Temperature: **-18°C or colder**\n` +
            `  - Shelf Life: **1 year** (transfuse within 6 hours of thawing for factor retention).`,
          suggestedActions: [
            { label: '📊 View Bangalore Hospital Inventory', action: 'NAVIGATE', payload: 'stock-section' },
            { label: '⏳ Check 90-Day Calculator', action: 'NAVIGATE', payload: 'clinical-tools' }
          ]
        });
      }
    }

    // =========================================================================
    // QUERY TYPE 5: COMPREHENSIVE DONOR ELIGIBILITY & MEDICATIONS
    // =========================================================================
    if (isEligibilityQuery) {
      let specificNotice = '';
      if (text.includes('alcohol') || text.includes('beer')) {
        specificNotice = `🍻 **Alcohol Notice**: You must wait a minimum of **24 hours** after your last alcoholic drink before donating, to ensure you are fully hydrated and metabolically stable.\n\n`;
      } else if (text.includes('tattoo') || text.includes('piercing')) {
        specificNotice = `🖋️ **Tattoo / Piercing Notice**: You must wait **6 months** following any tattoo, body piercing, or acupuncture procedure to eliminate the window period for Hepatitis B, Hepatitis C, and HIV transmission.\n\n`;
      } else if (text.includes('aspirin') || text.includes('medicine') || text.includes('antibiotic')) {
        specificNotice = `💊 **Medication Guidelines**:\n• **Aspirin / NSAIDs**: Wait **48 hours** for platelet donation (ok for whole blood).\n• **Antibiotics**: Wait **48–72 hours** after completing the full antibiotic course and ensuring total resolution of symptoms.\n• **Blood Pressure**: Acceptable if systolic is 100–140 mmHg and diastolic is 60–90 mmHg on maintenance drugs.\n\n`;
      } else if (text.includes('period') || text.includes('menstrua') || text.includes('pregnant')) {
        specificNotice = `🤰 **Women's Health Criteria**:\n• **Pregnancy & Lactation**: Defer during pregnancy and for 6 months after delivery or cessation of breastfeeding.\n• **Menstruation**: Routine menstruation is NOT a contraindication if hemoglobin is ≥ 12.5 g/dL and you feel energetic.\n\n`;
      }

      return res.json({
        success: true,
        type: 'eligibility_detailed',
        reply: `${specificNotice}🩸 **Complete Clinical Eligibility Guidelines (National Standards)**:\n\n` +
          `1. **Recovery Interval**: Minimum **90 days (12 weeks)** for whole blood to allow full regeneration of iron and hemoglobin.\n` +
          `2. **Age & Weight**: Age **18–65 years**; Weight **≥ 45 kg**.\n` +
          `3. **Hemoglobin**: Must test **≥ 12.5 g/dL** at the donor station.\n` +
          `4. **Vital Signs**: Pulse 60–100 bpm; Normal body temperature.\n` +
          `5. **Pre-Donation Meal**: Eat a wholesome meal and drink 500ml water 1–2 hours prior. Never donate fasting!`,
        suggestedActions: [
          { label: '⏳ Check 90-Day Calculator', action: 'NAVIGATE', payload: 'clinical-tools' },
          { label: '🙋 Register as Voluntary Donor', action: 'NAVIGATE', payload: 'donors-section' }
        ]
      });
    }

    // =========================================================================
    // QUERY TYPE 5B: GOVERNMENT SCHEMES & DONOR ENTITLEMENTS
    // =========================================================================
    if (isGovtSchemeQuery) {
      return res.json({
        success: true,
        type: 'govt_schemes',
        reply: `🏛️ **Government Schemes & Legal Rights for Blood Donors (India & Karnataka)**:\n\n` +
          `1. **e-RaktKosh (MoHFW, Govt. of India)**: National blood bank portal tracking live stock & barcoded safety across India.\n` +
          `2. **KSBTC Voluntary Donor Credit Card**: Valid for 12 months—allows verified donors and immediate family priority blood access without replacement-donor pressure.\n` +
          `3. **Special Casual Leave (DoPT / Karnataka CSR)**: Central & Karnataka Govt. employees get **1 Day Paid Special Casual Leave** on donation day upon submitting the certificate.\n` +
          `4. **Ayushman Bharat — Arogya Karnataka**: Cashless coverage for transfusion & blood components for eligible BPL/ArK families.\n` +
          `5. **NBTC Zero-Profit Mandate**: Human blood cannot be sold for profit; banks only recover capped screening costs.`,
        suggestedActions: [
          { label: '🏛️ Explore All Govt. Schemes', action: 'NAVIGATE', payload: 'govt-schemes' },
          { label: '🙋 Register as Verified Donor', action: 'NAVIGATE', payload: 'donors-section' }
        ]
      });
    }

    // =========================================================================
    // QUERY TYPE 5C: STEP-BY-STEP BLOOD DONATION PROCESS DEMO
    // =========================================================================
    if (isProcessDemoQuery) {
      return res.json({
        success: true,
        type: 'donation_process_demo',
        reply: `🩸 **5-Stage Clinical Blood Donation Walkthrough (~35–45 mins total)**:\n\n` +
          `• **Stage 1 (5 mins)**: Digital registration, medical questionnaire & 6-digit OTP verification.\n` +
          `• **Stage 2 (5 mins)**: Hemoglobin test (≥ 12.5 g/dL), BP (100–140/60–90 mmHg), pulse & weight check.\n` +
          `• **Stage 3 (8–10 mins)**: Sterile single-use needle phlebotomy (350 ml or 450 ml).\n` +
          `• **Stage 4 (15 mins)**: Rest, juice/glucose refreshments & KSBTC Donor Credit Card issuance.\n` +
          `• **Stage 5 (Lab)**: Unit centrifuged into **PRBC, Plasma & Platelets**—**1 donation saves 3 lives!**`,
        suggestedActions: [
          { label: '🩸 Launch Interactive Process Demo', action: 'NAVIGATE', payload: 'donation-demo' },
          { label: '⏳ Check 90-Day Eligibility', action: 'NAVIGATE', payload: 'clinical-tools' }
        ]
      });
    }

    // =========================================================================
    // QUERY TYPE 5D: MYTHS VS FACTS & PRE/POST CARE
    // =========================================================================
    if (isMythCareQuery) {
      return res.json({
        success: true,
        type: 'donor_myths_care',
        reply: `ℹ️ **Clinical Facts & Pre/Post-Donation Care**:\n\n` +
          `• **No Weakness / Immunity Loss**: Plasma volume recovers within 24–48 hours; immunity is unaffected.\n` +
          `• **Zero Infection Risk**: Sterile single-use factory-sealed kits are used once and destroyed.\n` +
          `• **Before Donating**: Drink 500 ml water and eat a balanced low-fat meal 1–2 hours prior (never fasting!).\n` +
          `• **After Donating**: Rest 15 mins, avoid heavy lifting for 24h, and eat iron-rich foods (ragi, spinach, dates, jaggery + citrus Vitamin C).`,
        suggestedActions: [
          { label: 'ℹ️ Open Donor Knowledge Hub', action: 'NAVIGATE', payload: 'donor-info' },
          { label: '🩸 View Donation Demo', action: 'NAVIGATE', payload: 'donation-demo' }
        ]
      });
    }

    // =========================================================================
    // QUERY TYPE 6: LIVE STOCK MATRIX & INVENTORY QUERIES
    // =========================================================================
    if (isStockQuery) {
      if (requestedGroup) {
        const stocks = db.prepare(`
          SELECT h.name, h.phone, h.city, h.address, h.lat, h.lng, s.units
          FROM tbl_blood_stock s
          JOIN tbl_hospitals h ON s.hospital_id = h.id
          WHERE s.blood_group = ?
          ORDER BY s.units DESC
        `).all(requestedGroup);

        const totalUnits = stocks.reduce((acc, r) => acc + r.units, 0);

        // Calculate distance from user location
        const enriched = stocks.map(h => {
          const distKm = calculateHaversineKm(customerLat, customerLng, h.lat, h.lng);
          const etaMins = estimateEmergencyETA(distKm);
          return { ...h, distanceKm: distKm, etaMins: etaMins };
        }).sort((a, b) => a.distanceKm - b.distanceKm);

        return res.json({
          success: true,
          type: 'stock_lookup',
          reply: `📊 **Live Bangalore Stock for ${requestedGroup}** (Relative to *${customerLocalityName}*):\n\n` +
            `Total Available Across City: **${totalUnits} units**\n\n` +
            `• **Closest with Stock:** **${enriched[0].name}** — ${enriched[0].distanceKm} km (⏱️ ~${enriched[0].etaMins} mins, **${enriched[0].units} units**)\n` +
            `• **Second Closest:** **${enriched[1].name}** — ${enriched[1].distanceKm} km (⏱️ ~${enriched[1].etaMins} mins, **${enriched[1].units} units**)\n` +
            `• **Largest Reserve:** **${stocks[0].name}** (${stocks[0].units} units)`,
          hospitals: enriched.slice(0, 4),
          suggestedActions: [
            { label: `📞 Call Nearest Desk (${enriched[0].phone})`, action: 'CALL_HOTLINE', payload: enriched[0].phone },
            { label: '📊 View Full Stock Matrix', action: 'NAVIGATE', payload: 'stock-section' },
            { label: `🧪 Who can receive ${requestedGroup}?`, action: 'ASK', payload: `Who can receive ${requestedGroup}?` }
          ]
        });
      } else {
        const summary = db.prepare(`
          SELECT blood_group, SUM(units) as total
          FROM tbl_blood_stock
          GROUP BY blood_group
        `).all();

        const summaryText = summary.map(s => `**${s.blood_group}**: ${s.total}u`).join(' • ');

        return res.json({
          success: true,
          type: 'stock_overview',
          reply: `📊 **Real-Time Bangalore Blood Bank Inventory Summary**:\n\n${summaryText}\n\nOur system updates dynamically every few seconds as transfusions and donations occur across Bangalore hospitals. Share your location or blood group for door-to-door transit time estimates!`,
          suggestedActions: [
            { label: '🔍 Check O- Stock & Shortest Route', action: 'ASK', payload: 'Where is O- available closest to me?' },
            { label: '🔍 Check O+ Stock & Shortest Route', action: 'ASK', payload: 'Where is O+ available closest to me?' },
            { label: '📊 View Full Hospital Ledger', action: 'NAVIGATE', payload: 'stock-section' }
          ]
        });
      }
    }

    // =========================================================================
    // QUERY TYPE 7: BANGALORE 24x7 BLOOD BANK HELPLINES
    // =========================================================================
    if (isHelplineQuery) {
      const hospitals = db.prepare('SELECT name, phone, city, address, lat, lng FROM tbl_hospitals').all();
      const sortedHospitals = hospitals.map(h => {
        const distKm = calculateHaversineKm(customerLat, customerLng, h.lat, h.lng);
        const etaMins = estimateEmergencyETA(distKm);
        return { ...h, distanceKm: distKm, etaMins: etaMins };
      }).sort((a, b) => a.distanceKm - b.distanceKm);

      return res.json({
        success: true,
        type: 'helplines_directory',
        reply: `📞 **Bangalore 24x7 Emergency Blood Bank Hotlines** (Sorted by Proximity to *${customerLocalityName}*):\n\n` +
          `• **1. ${sortedHospitals[0].name}**: ${sortedHospitals[0].phone} (${sortedHospitals[0].distanceKm} km, ~${sortedHospitals[0].etaMins} mins)\n` +
          `• **2. ${sortedHospitals[1].name}**: ${sortedHospitals[1].phone} (${sortedHospitals[1].distanceKm} km, ~${sortedHospitals[1].etaMins} mins)\n` +
          `• **3. ${sortedHospitals[2].name}**: ${sortedHospitals[2].phone} (${sortedHospitals[2].distanceKm} km, ~${sortedHospitals[2].etaMins} mins)\n` +
          `• **4. Vemana Health Grid Central Helpline**: +91 80 2553 5151\n\n` +
          `All hotlines are staffed 24 hours for emergency ambulance dispatch.`,
        suggestedActions: [
          { label: `📞 Call Closest Desk (${sortedHospitals[0].phone})`, action: 'CALL_HOTLINE', payload: sortedHospitals[0].phone },
          { label: '🚨 Raise Emergency SOS Broadcast', action: 'NAVIGATE', payload: 'emergency-section' }
        ]
      });
    }

    // =========================================================================
    // DEFAULT RESPONSIVE TRIAGE
    // =========================================================================
    return res.json({
      success: true,
      type: 'general_triage',
      reply: `Hello! I am **JeevanBot AI** 🩺, your real-time emergency healthcare assistant for Bangalore.\n\n` +
        `📍 **Active Location Context:** *${customerLocalityName}*\n\n` +
        `I can calculate the **easiest blood availability with the shortest emergency travel time** for you right now.\n\n` +
        `Try asking:\n` +
        `• *"I am in Indiranagar, need 2 units of B- urgently"*\n` +
        `• *"What is the closest blood bank to me right now?"*\n` +
        `• *"How fast can I get O- blood in Koramangala?"*\n` +
        `• *"What if patient has Bombay Blood Group?"*\n` +
        `• *"Can I donate blood if I had a tattoo 4 months ago?"*`,
      suggestedActions: [
        { label: '📍 Find Closest Available Blood', action: 'ASK', payload: 'Where is the closest blood bank with available stock to my location?' },
        { label: '🚨 Urgent Blood Need in Bangalore', action: 'ASK', payload: 'I need blood urgently for emergency patient in Bangalore!' },
        { label: '🧬 Rare Blood Groups (Bombay Phenotype)', action: 'ASK', payload: 'What is Bombay Blood Group and how is it transfused?' }
      ]
    });

  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});


// Start Server
app.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 JeevanDhara Central Platform Server is running!`);
  console.log(`🌐 Web Portal URL: http://localhost:${PORT}`);
  console.log(`📱 REST API Root:  http://localhost:${PORT}/api`);
  console.log(`🤖 Real-time Emergency AI Chatbot (/api/chat) ACTIVE`);
  console.log(`🔴 Real-time Bangalore Blood Stock Simulator ACTIVE`);
  console.log(`🏥 Vemana IT CSE Capstone Project ready for demo!`);
  console.log(`======================================================\n`);
});
