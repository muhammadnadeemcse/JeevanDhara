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
// -------------------------------------------------------------
app.post('/api/chat', (req, res) => {
  try {
    const { message, patientContext } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, error: 'Message is required.' });
    }

    const text = message.trim().toLowerCase();

    // 1. Detect Emergency / Urgent Need
    const emergencyRegex = /(urgent|emergency|critical|immediate|dying|accident|icu|need blood|require blood|distress|save|help)/i;
    const isEmergency = emergencyRegex.test(text);

    // Detect Blood Group in message
    const bgMatch = message.match(/(AB\+|AB-|A\+|A-|B\+|B-|O\+|O-)/i);
    const requestedGroup = bgMatch ? bgMatch[1].toUpperCase() : null;

    // Detect units
    const unitMatch = text.match(/(\d+)\s*(unit|units|bottle|bottles|packet|packets)?/);
    const unitsRequested = unitMatch ? parseInt(unitMatch[1]) : 2;

    // SCENARIO 1: EMERGENCY DISTRESS INQUIRY
    if (isEmergency || (requestedGroup && (text.includes('need') || text.includes('want') || text.includes('find')))) {
      const targetGroup = requestedGroup || 'O-';

      // Query real-time hospital stocks across Bangalore
      const availableHospitals = db.prepare(`
        SELECT h.name, h.phone, h.city, h.address, s.units
        FROM tbl_blood_stock s
        JOIN tbl_hospitals h ON s.hospital_id = h.id
        WHERE s.blood_group = ? AND s.units > 0
        ORDER BY s.units DESC
      `).all(targetGroup);

      // Query verified voluntary donors
      const compatGroups = BLOOD_COMPATIBILITY[targetGroup] || [targetGroup];
      const placeholders = compatGroups.map(() => '?').join(',');
      const availableDonors = db.prepare(`
        SELECT name, phone, blood_group, city
        FROM tbl_donors
        WHERE is_verified = 1 AND is_available = 1 AND blood_group IN (${placeholders})
        LIMIT 4
      `).all(...compatGroups);

      let replyText = '';
      if (availableHospitals.length > 0) {
        replyText = `🚨 **EMERGENCY ASSISTANCE ACTIVATED**: Found **${availableHospitals.length} hospital blood banks** in Bangalore with available **${targetGroup}** units right now! Call the top hospital desks directly below or trigger an instant SOS broadcast.`;
      } else {
        replyText = `⚠️ **CRITICAL ALERT**: Currently, direct hospital units for **${targetGroup}** are exhausted. However, our Slide 8 engine mobilized **${availableDonors.length} verified voluntary donors** with compatible blood groups ready for emergency phone calls.`;
      }

      return res.json({
        success: true,
        type: 'emergency',
        reply: replyText,
        isEmergency: true,
        bloodGroup: targetGroup,
        unitsRequested: unitsRequested,
        hospitals: availableHospitals.slice(0, 4),
        donors: availableDonors,
        suggestedActions: [
          { label: `🚨 Broadcast SOS for ${targetGroup}`, action: 'TRIGGER_SOS', payload: { bloodGroup: targetGroup, units: unitsRequested } },
          { label: '📞 Call 24x7 Helpline (+91 80 2553 5151)', action: 'CALL_HOTLINE', payload: '+918025535151' },
          { label: '🔍 View Live Stock Matrix', action: 'NAVIGATE', payload: 'stock-section' }
        ]
      });
    }

    // SCENARIO 2: LIVE STOCK / INVENTORY LOOKUP
    if (text.includes('stock') || text.includes('available') || text.includes('inventory') || text.includes('how many units') || text.includes('where can i find')) {
      if (requestedGroup) {
        const stocks = db.prepare(`
          SELECT h.name, h.phone, h.address, s.units
          FROM tbl_blood_stock s
          JOIN tbl_hospitals h ON s.hospital_id = h.id
          WHERE s.blood_group = ?
          ORDER BY s.units DESC
        `).all(requestedGroup);

        const total = stocks.reduce((acc, r) => acc + r.units, 0);

        return res.json({
          success: true,
          type: 'stock_query',
          reply: `📊 **Live Bangalore Stock for ${requestedGroup}**: A total of **${total} units** are currently available across accredited hospital blood banks in Bangalore.`,
          bloodGroup: requestedGroup,
          hospitals: stocks,
          suggestedActions: [
            { label: '📊 View Full Stock Matrix', action: 'NAVIGATE', payload: 'stock-section' },
            { label: '🧪 Check Compatibility', action: 'ASK', payload: `Who can receive ${requestedGroup}?` }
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
          reply: `📊 **Real-Time Bangalore Blood Bank Inventory Summary**:\n\n${summaryText}\n\nOur system automatically tracks and updates blood units as transfusions and donations occur across Bangalore hospitals.`,
          suggestedActions: [
            { label: '🔍 Check O- Stock', action: 'ASK', payload: 'Check O- stock' },
            { label: '🔍 Check O+ Stock', action: 'ASK', payload: 'Check O+ stock' },
            { label: '📊 View Full Hospital Ledger', action: 'NAVIGATE', payload: 'stock-section' }
          ]
        });
      }
    }

    // SCENARIO 3: BLOOD COMPATIBILITY QUESTIONS
    if (text.includes('compatib') || text.includes('who can receive') || text.includes('who can donate') || text.includes('can i donate to') || text.includes('universal')) {
      if (text.includes('universal donor')) {
        return res.json({
          success: true,
          type: 'compatibility',
          reply: `⭐ **Universal Red Blood Cell Donor is O Negative (O-)**: Because O- red blood cells lack A, B, and Rh antigens, they can be safely transfused to patients of ANY blood type (A+, A-, B+, B-, AB+, AB-, O+, O-) during life-threatening golden-hour emergencies!`,
          suggestedActions: [
            { label: '🔍 Check O- Stock in Bangalore', action: 'ASK', payload: 'Check O- stock' },
            { label: '🧪 Interactive Compatibility Suite', action: 'NAVIGATE', payload: 'clinical-tools' }
          ]
        });
      }

      if (text.includes('universal recipient')) {
        return res.json({
          success: true,
          type: 'compatibility',
          reply: `⭐ **Universal Red Blood Cell Recipient is AB Positive (AB+)**: Patients with AB+ blood have A, B, and Rh antigens, meaning their immune system can safely receive red blood cells of ANY blood type without acute hemolytic reactions!`,
          suggestedActions: [
            { label: '🔍 Check AB+ Stock in Bangalore', action: 'ASK', payload: 'Check AB+ stock' },
            { label: '🧪 Interactive Compatibility Suite', action: 'NAVIGATE', payload: 'clinical-tools' }
          ]
        });
      }

      if (requestedGroup) {
        const canDonateTo = DONATE_TO_MAP[requestedGroup] || [requestedGroup];
        const canReceiveFrom = BLOOD_COMPATIBILITY[requestedGroup] || [requestedGroup];

        return res.json({
          success: true,
          type: 'compatibility',
          reply: `🧪 **Compatibility Profile for ${requestedGroup}**:\n\n` +
                 `• **Can Safely Donate To:** ${canDonateTo.join(', ')}\n` +
                 `• **Can Safely Receive From:** ${canReceiveFrom.join(', ')}\n\n` +
                 `Always verify with the hospital blood bank for pre-transfusion crossmatching.`,
          suggestedActions: [
            { label: '🧪 Open Visual Compatibility Matrix', action: 'NAVIGATE', payload: 'clinical-tools' },
            { label: `🔍 Find ${requestedGroup} Units`, action: 'ASK', payload: `Check ${requestedGroup} stock` }
          ]
        });
      }

      return res.json({
        success: true,
        type: 'compatibility',
        reply: `🧪 Blood compatibility depends on ABO and Rh antigens on red blood cells:\n\n` +
               `• **O-**: Universal Donor (can give to all)\n` +
               `• **AB+**: Universal Recipient (can receive from all)\n` +
               `• **Rh Positive (+)** can only donate to other positive types.\n` +
               `• **Rh Negative (-)** can donate to both positive and negative types.\n\n` +
               `Which blood group would you like to check?`,
        suggestedActions: [
          { label: 'Check O+ Compatibility', action: 'ASK', payload: 'Who can receive O+?' },
          { label: 'Check O- Compatibility', action: 'ASK', payload: 'Who can receive O-?' },
          { label: 'Check AB+ Compatibility', action: 'ASK', payload: 'Who can receive AB+?' }
        ]
      });
    }

    // SCENARIO 4: DONATION ELIGIBILITY & SAFETY INTERVAL
    if (text.includes('eligib') || text.includes('interval') || text.includes('how often') || text.includes('tattoo') || text.includes('alcohol') || text.includes('weight') || text.includes('hemoglobin') || text.includes('can i donate')) {
      return res.json({
        success: true,
        type: 'eligibility',
        reply: `🩸 **Whole Blood Donation Medical Criteria (Clinical Standards)**:\n\n` +
               `1. **Recovery Interval**: Minimum **90 days (12 weeks)** between whole blood donations to ensure iron stores and hemoglobin regenerate.\n` +
               `2. **Age & Weight**: Age 18–65 years; Minimum weight **45 kg** (50 kg for double red cells).\n` +
               `3. **Hemoglobin**: Must be ≥ **12.5 g/dL**.\n` +
               `4. **Alcohol**: Avoid alcohol consumption for **24 hours** prior to donation.\n` +
               `5. **Tattoos / Piercings**: Must wait **6 months** after any tattoo or piercing procedure.\n` +
               `6. **Meals**: Eat a healthy meal and drink 500ml water 1-2 hours before donating. Never donate on an empty stomach!`,
        suggestedActions: [
          { label: '⏳ Check 90-Day Calculator', action: 'NAVIGATE', payload: 'clinical-tools' },
          { label: '🙋 Register as Voluntary Donor', action: 'NAVIGATE', payload: 'donors-section' }
        ]
      });
    }

    // SCENARIO 5: 24x7 BANGALORE BLOOD BANK HELPLINES
    if (text.includes('helpline') || text.includes('phone') || text.includes('call') || text.includes('number') || text.includes('contact') || text.includes('hotline')) {
      const hospitals = db.prepare('SELECT name, phone, city, address FROM tbl_hospitals LIMIT 6').all();

      return res.json({
        success: true,
        type: 'helplines',
        reply: `📞 **Bangalore 24x7 Emergency Blood Bank Hotlines**:\n\n` +
               `• **Central Distress Helpline**: +91 80 2553 5151 (Vemana Health Grid)\n` +
               `• **St. Johns Blood Bank**: +91 80 2206 5000\n` +
               `• **Victoria Hospital**: +91 80 2670 1150\n` +
               `• **Manipal Hospital**: +91 80 2502 4444\n` +
               `• **Bowring Hospital**: +91 80 2559 1362\n` +
               `• **NIMHANS Blood Center**: +91 80 2699 5000\n\n` +
               `All centers operate round-the-clock for trauma and emergency allocations.`,
        suggestedActions: [
          { label: '🚨 Raise Emergency SOS', action: 'NAVIGATE', payload: 'emergency-section' },
          { label: '🔍 Check Live Stock', action: 'NAVIGATE', payload: 'stock-section' }
        ]
      });
    }

    // SCENARIO 6: DEFAULT INTELLIGENT TRIAGE
    return res.json({
      success: true,
      type: 'general',
      reply: `Hello! I am **JeevanBot**, your 24x7 Real-Time Emergency Blood Assistant for Bangalore.\n\n` +
             `I can help you immediately with:\n` +
             `• 🚨 **Emergency Blood Distress**: Finding units in seconds & raising SOS alerts\n` +
             `• 📊 **Live Bangalore Stock Matrix**: Checking real-time hospital inventories\n` +
             `• 🧪 **Transfusion Compatibility**: Checking who can donate to whom\n` +
             `• 📅 **Donation Safety**: Calculating your 90-day recovery interval\n` +
             `• 📞 **Hospital Helplines**: Direct contact numbers across Bengaluru\n\n` +
             `How can I assist you right now?`,
      suggestedActions: [
        { label: '🚨 Need Blood Urgently', action: 'ASK', payload: 'I need blood urgently for emergency patient' },
        { label: '📊 Check Bangalore Live Stock', action: 'ASK', payload: 'Check live blood stock in Bangalore' },
        { label: '🧪 Transfusion Compatibility', action: 'ASK', payload: 'What is blood compatibility?' },
        { label: '📞 Emergency Helplines', action: 'ASK', payload: 'Show emergency helplines in Bangalore' }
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
