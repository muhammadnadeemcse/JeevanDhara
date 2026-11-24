# JeevanDhara (*Life Flow*) 🩸
### Blood Donor & Emergency Blood Availability System
**Academic Proposal & Semester 3 Capstone Project**  
*Department of Computer Science & Engineering (Data Science), Vemana Institute of Technology*

---

## 📌 Project Overview
**JeevanDhara** is a centralized, real-time blood availability platform designed to bridge the gap between voluntary donors, hospital blood banks, and critical patients in emergency distress.

### Core Problems Solved (Slide 3):
* ⏱️ **Golden Hour Delays:** Eliminates manual phone rounds and social media broadcasting.
* 🛡️ **Verified Registry:** Eliminates dead/fraudulent contacts via OTP verification.
* 📊 **Stock Transparency:** Centralizes disconnected hospital ledgers into a live dashboard.
* 🚨 **Zero Latency Mobilization:** Instant distress broadcasts to group-compatible nearby donors.

---

## 🏛️ System Architecture & Database Schema (Slide 7)
The system is built on an ACID-compliant relational SQLite database with 4 core entities:

1. **`tbl_donors`**: Profiles, contact details, blood group, location, OTP verification flag, and voluntary availability toggle.
2. **`tbl_hospitals`**: Hospital accreditation, license number, credentials, and location.
3. **`tbl_blood_stock`**: Real-time units mapped per hospital and blood group (A+, A-, B+, B-, AB+, AB-, O+, O-).
4. **`tbl_emergency_alerts`**: Emergency distress logs with automated compatibility matching and broadcast tracking.

---

## ⚡ Algorithmic Execution Path (Slide 8)
```mermaid
flowchart TD
    A[1. User Searches Blood Group & Location] --> B{Hospital Stock Exists?}
    B -- YES --> C[Direct Hospital Procurement<br>Show Units, Hospital Address & Direct Call]
    B -- NO --> D[Trigger Slide 8 Fallback<br>Scan Compatible Voluntary Donors]
    D --> E[Simulate Emergency SMS Broadcast<br>Alert All Verified Donors in Vicinity]
    E --> F[Donor Receives Alert & Mobilizes]
```

---

## 🚀 How to Run the Platform

### Prerequisites
* **Node.js** (v18 or higher installed on your computer).

### Running in 1 Step:
Open your terminal in this directory and run:
```bash
node server.js
```

Then open your browser and navigate to:
👉 **`http://localhost:5000`**

---

## 📱 Android Application
The Android application client is located in the `android/` directory.
* Open Android Studio -> New Project -> Kotlin.
* See [README_ANDROID.md](android/README_ANDROID.md) for 3-minute setup instructions.

---

## 🎓 Viva Questions & Answers for Semester Evaluation

**Q1: Why did you choose a Relational Database for JeevanDhara?**  
*Answer:* Blood inventory requires strict **ACID compliance** (Atomicity, Consistency, Isolation, Durability). If a hospital updates its blood stock or an emergency request claims units, there must never be race conditions, negative inventory, or phantom reads.

**Q2: What is the purpose of OTP verification in the donor registry?**  
*Answer:* As shown in Slide 3, current search processes suffer from "Dead Contacts" (unreachable or fake phone numbers). OTP authentication ensures that every donor in the registry possesses an active, verified phone number.

**Q3: How does the blood compatibility algorithm work when hospital stock is zero?**  
*Answer:* The platform implements medical compatibility rules:
* Universal Donor: `O-` can donate to all recipients (`O-`, `O+`, `A-`, `A+`, `B-`, `B+`, `AB-`, `AB+`).
* Universal Recipient: `AB+` can receive from all groups.
* Rh-negative groups can only receive from negative groups.
When hospital stock is 0, the server queries all matching compatible groups in that city and dispatches simulated priority SMS alerts.

**Q4: How does the Android App communicate with the Backend?**  
*Answer:* All operations are mediated through authenticated REST API endpoints returning structured JSON data. Both the web client and Android app consume the exact same backend endpoints (`/api/search`, `/api/stock`, `/api/donors/register`, `/api/emergency/create`).
