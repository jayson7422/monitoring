# NexusHub - Coworking Space Meeting Room Live Monitoring Dashboard

An administrative monitoring web application built with **React.js**, **Vite**, and **Tailwind CSS** for real-time tracking, time expiration watchdog, and spatial management of meeting rooms in a coworking facility.

---

## 🌟 Key Features

### 1. Real-Time Room Progress & Booking Monitor
- **Track All Rooms**: Monitor both **Booked** and **Unbooked / Available** rooms across all floors.
- **Progress Tracking**: Real-time progress bar reflecting elapsed session percentage and live countdown (`XXm YYs` remaining) updated every second.
- **Company & Session Details**:
  - Company / Tenant name (e.g. Stripe Global, Datadog, Canva Studios, Sequoia Heritage, Vercel)
  - Meeting title & purpose
  - Meeting host / organizer contact details & attendee headcount
  - Exact Start Time & End Time (12h format)
  - Room specs (capacity, floor, zone, equipment & AV amenities)
- **Unbooked / Available State**:
  - Highlights clean, calibrated spaces ready for walk-ins
  - Displays upcoming bookings for later today
  - Instant "Book Now" action

### 2. Smart Warning & Expiration System
- **⚠️ 30-Minute Warning (Wrap-up Notice)**:
  - Triggers automatically when a room's active session has **30 minutes or less** remaining.
  - Distinct amber glow card styling, yellow warning badge, and top-level alert banner.
  - Audio alert chime (Web Audio API synth).
  - Admin quick action: **+15m / +30m extension** or review upcoming schedule.
- **🚨 10-Minute Warning (Critical Alert)**:
  - Triggers automatically when a room's active session has **10 minutes or less** remaining.
  - Pulsing red border animation (`warning-10-card`), flashing badge, and urgent red notification banner.
  - Urgent double-beep audio alert.
  - Admin actions: **Notify Room** (rings in-room display / knock prompt), **Extend**, or **Free Room**.
- **Session Overdue Warning**: Clear visual indicator if a meeting extends past its scheduled end time.

### 3. Admin Tools & Simulator Controls
- **Live Coworking Clock & Time Travel**:
  - Pause / Play real-time ticking
  - **+5m / +15m Fast Forward buttons**: Advance the clock to test 30-min and 10-min warning transitions dynamically!
  - **Reset to Demo**: Restores the default demo scenario with rooms primed in critical, warning, and normal states.
- **Sound Alert Toggle**: Non-intrusive Web Audio API sound alerts with zero external audio assets required.
- **Room Management Modals**:
  - **New Reservation Modal**: Book any available room with custom duration, tenant name, meeting title, and host info.
  - **Room Details & Full Schedule Modal**: Deep inspection of the room's full day itinerary, hardware, and instant session extension or early release.
- **3 Interactive Views**:
  1. **Grid View**: Comprehensive card matrix with visual progress bars and quick actions.
  2. **Floor Plan View**: Architectural floor-by-floor spatial layout with color-coded live radar.
  3. **Timeline / Gantt View**: 12-hour horizontal schedule tracker with live time needle.
- **Filters & Search**:
  - Filter by status: All, Currently Booked, Available, 30m Warning, 10m Critical.
  - Search by company name, room name, or room code.
  - Filter by floor level (Floor 1, 2, 3).
  - Sort by urgency / remaining time, room name, or capacity.

---

## 🚀 Running the Project

The app is currently running live at:
**[http://localhost:5173/](http://localhost:5173/)**

To run manually:
```bash
cd "C:\Users\User\.gemini\antigravity\scratch\coworking-room-monitor"
npm install
npm run dev
```

To build for production:
```bash
npm run build
npm run preview
```
