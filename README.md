# 🚗 ARL ANPR Dashboard System

<p align="center">
  <img width="693" height="372" alt="Attock_Refinery_Limited_logo_(2024)" src="https://github.com/user-attachments/assets/83443fb7-84f4-4149-8a0b-e53ddb9c81a8" />

</p>

<p align="center">
  <strong>Real-time Vehicle Monitoring & Automatic Number Plate Recognition System</strong><br/>
  <sub>Industrial-grade tracking powered by Node.js, Oracle Database, and a live analytics dashboard</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Backend-Node.js-339933?logo=node.js&logoColor=white"/>
  <img src="https://img.shields.io/badge/Database-Oracle-F80000?logo=oracle&logoColor=white"/>
  <img src="https://img.shields.io/badge/Frontend-Vanilla_JS-F7DF1E?logo=javascript&logoColor=black"/>
  <img src="https://img.shields.io/badge/Auth-Login_System-blue"/>
  <img src="https://img.shields.io/badge/Status-Production-success"/>
  <img src="https://img.shields.io/badge/License-MIT-blue"/>
</p>

---

## ✨ Overview

A **real-time ANPR (Automatic Number Plate Recognition) dashboard** built for **secure industrial environments** such as **Attock Refinery Limited (ARL)**.

The system delivers **live vehicle tracking, intelligent filtering, and operational insights** through a **lightweight, high-performance architecture**, with **secure access via authentication**.

---

## 🛠 Tech Stack

* **Backend:** Node.js, Express
* **Database:** Oracle Database
* **Frontend:** HTML, CSS, JavaScript
* **Authentication:** Login-based access control

---

## 🎯 Problem Solved

* 🚧 Monitor and reduce **gate congestion**
* 🔐 Track **vehicle movement securely**
* 📊 Provide **real-time operational visibility**
* 🕒 Detect **vehicles currently inside the facility**
* 🔑 Restrict access to **authorized users only**

---

## 🧩 Architecture

```
Frontend (Dashboard UI + Login Page)
        ↓
REST API (Node.js + Express)
        ↓
Oracle Database (ANPR Logs)
```

---

## 🚀 Features

### 📊 Real-Time Dashboard

* Live vehicle tracking
* Instant KPI updates
* Incremental refresh (no full reload)

### 🔐 Authentication System

* Secure login page
* Server-side credential validation
* Only authenticated users can access dashboard and API
* Protects sensitive ANPR data

### 🚘 Vehicle Intelligence

* Entry / Exit detection
* Real-time **vehicles inside calculation**
* Plate-based tracking logic

### 🔍 Filtering & Search

* Multi-criteria filtering
* Date-based queries
* Plate & keyword search

### 📈 Analytics

* Hourly traffic insights
* Peak time detection
* Interactive charts

### 📤 Export

* CSV export of filtered data

---

## 📁 Project Structure

```
ARL-ANPR/
│
├── server.js        # API + authentication + Oracle integration
├── anpr4.html       # Dashboard UI
├── login.html       # Login page
├── assets/          # Static files
└── README.md
```

---

## ⚙️ Backend

### 🔌 API

#### `GET /api/anpr`

| Parameter | Type   | Description                         |
| --------- | ------ | ----------------------------------- |
| `date`    | string | `YYYY-MM-DD`                        |
| `after`   | string | `HH:MM:SS` (fetch new records only) |

---

### 🔐 Authentication Logic

* User logs in via `login.html`
* Credentials validated on server (Node.js)
* Access granted only to authorized users
* Unauthorized access to API is restricted

---

### 🧠 Core Logic

* Reads from `arl_anpr_trans_log`
* Determines direction via `ENTERED_BY`
* Tracks vehicle sessions using plate numbers
* Computes:

  * Total Entries
  * Total Exits
  * Vehicles Inside

---

### 📊 Example Response

```json
{
  "date": "2026-08-04",
  "totalEntries": 120,
  "totalExits": 95,
  "currentlyInside": 25,
  "latestVehicles": []
}
```

---

## 💻 Frontend

### 🔄 Auto Refresh

* Runs every **40 seconds**
* Fetches **only new data**
* Prevents duplication using:

```
plate + timestamp matching
```

---

### 📊 Dashboard

**KPI Panel**

* Entries
* Exits
* Vehicles Inside

**Filtering**

* Category, Status, Direction
* Date range
* Plate search

---

## 🚀 Getting Started

```bash
git clone https://github.com/your-username/arl-anpr.git
cd arl-anpr
npm install
node server.js
```

→ `http://localhost:4000`

### Access:

1. Open `login.html`
2. Login
3. Access dashboard

---

## 🔄 Data Flow

1. User logs in
2. Server validates credentials
3. Dashboard requests data
4. Server queries Oracle DB
5. Backend processes logic
6. UI updates in real time

---

## 🔐 Backend & Data Decisions

* Uses **Oracle timestamps (PKT)** directly
* No timezone conversion (avoids inconsistencies)
* Direction from **trusted `ENTERED_BY` field**
* Incremental fetching for performance

---

## 🧠 Challenges & Learnings

* Handling real-time updates without duplicate data
* Designing efficient **incremental fetching logic**
* Managing vehicle state (entry/exit tracking)
* Ensuring consistency using Oracle timestamps

This project strengthened my understanding of **real-time systems, backend optimization, and industrial data handling**.

---

## 📈 Use Cases

* 🏭 Industrial monitoring
* 🚓 Security systems
* 🚦 Traffic analytics
* 🅿️ Smart parking

---

## 📸 Preview

<p align="center">
  <img src="https://github.com/user-attachments/assets/fb55e84c-5f8f-4fb2-a538-2e9cd5127ba0" width="70%"/>
</p>

---

## 🤝 Contributing

```bash
1. Fork repository
2. Create branch
3. Commit changes
4. Open PR
```

---

## 📄 License

MIT License

---

## 👩‍💻 Author

**Nimra Ijaz**

---

## ⭐ Support

* ⭐ Star the repo
* 🍴 Fork it
* 🚀 Contribute

---


