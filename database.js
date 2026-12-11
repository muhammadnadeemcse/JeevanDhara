const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'jeevandhara.db');
const db = new DatabaseSync(DB_PATH);

// Initialize all tables according to Slide 7 of JeevanDhara Architecture
function initDatabase() {
  db.exec(`
    -- 1. Donors Table (tbl_donors)
    CREATE TABLE IF NOT EXISTS tbl_donors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      email TEXT,
      blood_group TEXT NOT NULL,
      city TEXT NOT NULL,
      address TEXT,
      lat REAL DEFAULT 12.9716,
      lng REAL DEFAULT 77.5946,
      is_available INTEGER DEFAULT 1,
      is_verified INTEGER DEFAULT 0,
      otp_code TEXT,
      last_donation_date TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 2. Hospitals & Blood Banks Table (tbl_hospitals)
    CREATE TABLE IF NOT EXISTS tbl_hospitals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      license_no TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      phone TEXT NOT NULL,
      city TEXT NOT NULL,
      address TEXT NOT NULL,
      lat REAL DEFAULT 12.9716,
      lng REAL DEFAULT 77.5946,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 3. Blood Stock Inventory Table (tbl_blood_stock)
    CREATE TABLE IF NOT EXISTS tbl_blood_stock (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hospital_id INTEGER NOT NULL,
      blood_group TEXT NOT NULL,
      units INTEGER NOT NULL DEFAULT 0,
      last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (hospital_id) REFERENCES tbl_hospitals(id) ON DELETE CASCADE,
      UNIQUE(hospital_id, blood_group)
    );

    -- 4. Emergency Alerts Table (tbl_emergency_alerts)
    CREATE TABLE IF NOT EXISTS tbl_emergency_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_name TEXT NOT NULL,
      hospital_name TEXT NOT NULL,
      contact_phone TEXT NOT NULL,
      blood_group TEXT NOT NULL,
      units_needed INTEGER NOT NULL,
      city TEXT NOT NULL,
      status TEXT DEFAULT 'ACTIVE',
      matching_donors_notified INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 5. Live Stock Activity Log (Audit & Real-Time Sync Stream)
    CREATE TABLE IF NOT EXISTS tbl_stock_activity (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hospital_id INTEGER NOT NULL,
      hospital_name TEXT NOT NULL,
      blood_group TEXT NOT NULL,
      change_amount INTEGER NOT NULL,
      new_units INTEGER NOT NULL,
      activity_type TEXT NOT NULL,
      description TEXT NOT NULL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Ensure lat and lng columns exist (migration check)
  try { db.exec('ALTER TABLE tbl_hospitals ADD COLUMN lat REAL;'); } catch (e) {}
  try { db.exec('ALTER TABLE tbl_hospitals ADD COLUMN lng REAL;'); } catch (e) {}
  try { db.exec('ALTER TABLE tbl_donors ADD COLUMN lat REAL;'); } catch (e) {}
  try { db.exec('ALTER TABLE tbl_donors ADD COLUMN lng REAL;'); } catch (e) {}

  console.log('[Database] Tables verified and initialized successfully.');

  // Complete List of Major Bangalore Hospitals & Blood Banks with Geolocation Coordinates
  const BANGALORE_HOSPITALS = [
    {
      name: 'Vemana Medical Center & Blood Bank',
      license_no: 'BB-KA-2024-001',
      email: 'vemana@jeevandhara.org',
      password: 'hospital123',
      phone: '+91 80 2553 5151',
      city: 'Bangalore',
      address: 'Koramangala 3rd Block, Bengaluru 560034',
      lat: 12.9345,
      lng: 77.6250,
      stocks: { 'A+': 14, 'A-': 4, 'B+': 19, 'B-': 3, 'AB+': 8, 'AB-': 2, 'O+': 22, 'O-': 5 }
    },
    {
      name: 'St. Johns Medical College Hospital',
      license_no: 'BB-KA-2024-002',
      email: 'stjohns@jeevandhara.org',
      password: 'hospital123',
      phone: '+91 80 2206 5000',
      city: 'Bangalore',
      address: 'Sarjapur Main Road, John Nagar, Bengaluru 560034',
      lat: 12.9288,
      lng: 77.6200,
      stocks: { 'A+': 25, 'A-': 6, 'B+': 30, 'B-': 7, 'AB+': 12, 'AB-': 3, 'O+': 35, 'O-': 8 }
    },
    {
      name: 'Victoria Hospital Blood Bank',
      license_no: 'BB-KA-2024-003',
      email: 'victoria@jeevandhara.org',
      password: 'hospital123',
      phone: '+91 80 2670 1150',
      city: 'Bangalore',
      address: 'Fort Road, Near City Market, Bengaluru 560002',
      lat: 12.9634,
      lng: 77.5756,
      stocks: { 'A+': 18, 'A-': 2, 'B+': 22, 'B-': 4, 'AB+': 9,  'AB-': 1, 'O+': 15, 'O-': 3 }
    },
    {
      name: 'Manipal Hospital Blood Bank',
      license_no: 'BB-KA-2024-004',
      email: 'manipal@jeevandhara.org',
      password: 'hospital123',
      phone: '+91 80 2502 4444',
      city: 'Bangalore',
      address: '98, HAL Old Airport Rd, Kodihalli, Bengaluru 560017',
      lat: 12.9587,
      lng: 77.6483,
      stocks: { 'A+': 10, 'A-': 5, 'B+': 15, 'B-': 2, 'AB+': 7,  'AB-': 2, 'O+': 18, 'O-': 6 }
    },
    {
      name: 'Bowring & Lady Curzon Hospital Blood Bank',
      license_no: 'BB-KA-2024-005',
      email: 'bowring@jeevandhara.org',
      password: 'hospital123',
      phone: '+91 80 2559 1362',
      city: 'Bangalore',
      address: 'Lady Curzon Road, Tasker Town, Shivajinagar, Bengaluru 560001',
      lat: 12.9822,
      lng: 77.6050,
      stocks: { 'A+': 16, 'A-': 3, 'B+': 20, 'B-': 5, 'AB+': 6, 'AB-': 1, 'O+': 24, 'O-': 4 }
    },
    {
      name: 'NIMHANS Neuro-Center Blood Bank',
      license_no: 'BB-KA-2024-006',
      email: 'nimhans@jeevandhara.org',
      password: 'hospital123',
      phone: '+91 80 2699 5000',
      city: 'Bangalore',
      address: 'Hosur Road, Near Dairy Circle, Bengaluru 560029',
      lat: 12.9406,
      lng: 77.5986,
      stocks: { 'A+': 12, 'A-': 4, 'B+': 18, 'B-': 3, 'AB+': 10, 'AB-': 2, 'O+': 28, 'O-': 7 }
    },
    {
      name: 'Narayana Health City Blood Bank',
      license_no: 'BB-KA-2024-007',
      email: 'narayana@jeevandhara.org',
      password: 'hospital123',
      phone: '+91 80 7122 2222',
      city: 'Bangalore',
      address: '258/A, Bommasandra Industrial Area, Anekal Taluk, Bengaluru 560099',
      lat: 12.8256,
      lng: 77.6897,
      stocks: { 'A+': 22, 'A-': 7, 'B+': 28, 'B-': 6, 'AB+': 14, 'AB-': 4, 'O+': 40, 'O-': 9 }
    },
    {
      name: 'KC General Hospital Blood Bank',
      license_no: 'BB-KA-2024-008',
      email: 'kcgeneral@jeevandhara.org',
      password: 'hospital123',
      phone: '+91 80 2334 1771',
      city: 'Bangalore',
      address: '5th Cross Rd, Malleshwaram, Bengaluru 560003',
      lat: 13.0012,
      lng: 77.5700,
      stocks: { 'A+': 14, 'A-': 3, 'B+': 17, 'B-': 2, 'AB+': 8, 'AB-': 1, 'O+': 20, 'O-': 3 }
    }
  ];

  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  for (const hosp of BANGALORE_HOSPITALS) {
    const existing = db.prepare('SELECT id FROM tbl_hospitals WHERE license_no = ?').get(hosp.license_no);
    let hospitalId;
    if (!existing) {
      const info = db.prepare(`
        INSERT INTO tbl_hospitals (name, license_no, email, password, phone, city, address, lat, lng)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(hosp.name, hosp.license_no, hosp.email, hosp.password, hosp.phone, hosp.city, hosp.address, hosp.lat, hosp.lng);
      hospitalId = info.lastInsertRowid;
    } else {
      hospitalId = existing.id;
      // Update coordinates
      db.prepare(`UPDATE tbl_hospitals SET lat = ?, lng = ? WHERE id = ?`).run(hosp.lat, hosp.lng, hospitalId);
    }

    for (const bg of bloodGroups) {
      const stockRow = db.prepare('SELECT id FROM tbl_blood_stock WHERE hospital_id = ? AND blood_group = ?').get(hospitalId, bg);
      if (!stockRow) {
        const units = hosp.stocks[bg] || 5;
        db.prepare(`
          INSERT INTO tbl_blood_stock (hospital_id, blood_group, units)
          VALUES (?, ?, ?)
        `).run(hospitalId, bg, units);
      }
    }
  }

  // Seed sample donors with coordinates
  const donorCount = db.prepare('SELECT COUNT(*) as count FROM tbl_donors').get().count;
  if (donorCount === 0) {
    const insertDonor = db.prepare(`
      INSERT INTO tbl_donors (name, phone, email, blood_group, city, address, lat, lng, is_available, is_verified, last_donation_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertDonor.run('Rahul Sharma', '+91 98450 11223', 'rahul.s@gmail.com', 'O+', 'Bangalore', 'Koramangala, Bengaluru', 12.9350, 77.6240, 1, 1, '2024-05-10');
    insertDonor.run('Priya Nair', '+91 98450 44556', 'priya.nair@outlook.com', 'O-', 'Bangalore', 'HSR Layout Sector 2, Bengaluru', 12.9120, 77.6440, 1, 1, '2024-04-18');
    insertDonor.run('Aditya Verma', '+91 97420 77889', 'aditya.v@yahoo.com', 'A+', 'Bangalore', 'Indiranagar 100ft Rd, Bengaluru', 12.9780, 77.6410, 1, 1, '2024-06-01');
    insertDonor.run('Sneha Patel', '+91 99010 33445', 'sneha.p@gmail.com', 'B+', 'Bangalore', 'BTM Layout 2nd Stage, Bengaluru', 12.9160, 77.6100, 1, 1, '2024-03-25');
    insertDonor.run('Karthik Rao', '+91 96110 55667', 'karthik.rao@gmail.com', 'AB+', 'Bangalore', 'Jayanagar 4th Block, Bengaluru', 12.9310, 77.5840, 1, 1, '2024-07-12');
    insertDonor.run('Ananya Iyer', '+91 95350 88990', 'ananya.iyer@gmail.com', 'B-', 'Bangalore', 'Koramangala 5th Block, Bengaluru', 12.9330, 77.6270, 1, 1, '2024-02-15');
    insertDonor.run('Deepak Hegde', '+91 98452 77112', 'deepak.h@gmail.com', 'O-', 'Bangalore', 'Malleshwaram 8th Cross, Bengaluru', 13.0020, 77.5650, 1, 1, '2024-04-02');
    insertDonor.run('Kavita Deshmukh', '+91 97410 33998', 'kavita.d@gmail.com', 'A-', 'Bangalore', 'Shivajinagar, Bengaluru', 12.9840, 77.6060, 1, 1, '2024-05-20');
  }

  // Update existing donor coordinates if missing
  db.prepare(`UPDATE tbl_donors SET lat = 12.9350, lng = 77.6240 WHERE phone = '+91 98450 11223'`).run();
  db.prepare(`UPDATE tbl_donors SET lat = 12.9120, lng = 77.6440 WHERE phone = '+91 98450 44556'`).run();
  db.prepare(`UPDATE tbl_donors SET lat = 12.9780, lng = 77.6410 WHERE phone = '+91 97420 77889'`).run();
  db.prepare(`UPDATE tbl_donors SET lat = 12.9160, lng = 77.6100 WHERE phone = '+91 99010 33445'`).run();
  db.prepare(`UPDATE tbl_donors SET lat = 12.9310, lng = 77.5840 WHERE phone = '+91 96110 55667'`).run();
  db.prepare(`UPDATE tbl_donors SET lat = 12.9330, lng = 77.6270 WHERE phone = '+91 95350 88990'`).run();
  db.prepare(`UPDATE tbl_donors SET lat = 13.0020, lng = 77.5650 WHERE phone = '+91 98452 77112'`).run();
  db.prepare(`UPDATE tbl_donors SET lat = 12.9840, lng = 77.6060 WHERE phone = '+91 97410 33998'`).run();
}

module.exports = { db, initDatabase };
