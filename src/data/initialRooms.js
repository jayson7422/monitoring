// Realistic initial dataset for Launchpad Coworking Meeting Rooms
// Meetings do not start automatically; they require manual start by the host/admin.

export function generateInitialRooms(baseTime = new Date()) {
  const now = baseTime.getTime();
  const MINUTE = 60 * 1000;

  return [
    {
      id: 'room-lp3-astra-1',
      name: 'Astra 1 Launchpad Suite (LP3)',
      shortName: 'Astra 1',
      code: 'LP3-A1',
      floor: 'Launchpad Suite (LP3)',
      zone: 'Launchpad Suite (LP3)',
      capacity: 6,
      type: 'Meeting Room',
      color: '#10b981',
      amenities: ['6-Seat Meeting Setup', '55" Ultra HD TV', 'Logitech MeetUp AV', 'Magnetic Whiteboard', 'Ergonomic Task Chairs'],
      currentBooking: {
        id: 'book-102',
        company: 'Datadog Analytics',
        companyDomain: 'datadoghq.com',
        title: 'Incident Post-Mortem & Alerting Tuning',
        organizer: 'Kavita Patel',
        organizerRole: 'Senior SRE Lead',
        organizerEmail: 'kavita.p@datadog.com',
        attendees: 4,
        startTime: new Date(now).toISOString(),
        endTime: new Date(now + 60 * MINUTE).toISOString(),
        notes: 'High concentration session, please do not disturb.',
        extendedCount: 0,
        isStarted: false // Booked for this time, but requires manual start!
      },
      sessionHistory: [],
      upcomingBookings: [
        {
          id: 'up-102',
          company: 'Linear App',
          title: 'Sprint Planning Sync',
          startTime: new Date(now + 75 * MINUTE).toISOString(),
          endTime: new Date(now + 120 * MINUTE).toISOString(),
          organizer: 'Liam Croft',
          attendees: 5
        }
      ]
    },
    {
      id: 'room-lp3-astra-2',
      name: 'Astra 2 Launchpad Suite (LP3)',
      shortName: 'Astra 2',
      code: 'LP3-A2',
      floor: 'Launchpad Suite (LP3)',
      zone: 'Launchpad Suite (LP3)',
      capacity: 10,
      type: 'Meeting Room',
      color: '#3b82f6',
      amenities: ['10-Seat Conference Table', '4K Smart Display', 'Video Conferencing Bar', 'Glass Whiteboard', 'High-Speed Fiber WiFi'],
      currentBooking: {
        id: 'book-101',
        company: 'Stripe Global',
        companyDomain: 'stripe.com',
        title: 'Q4 Regional Fintech Infrastructure Review',
        organizer: 'Elena Rostova',
        organizerRole: 'Director of Payments',
        organizerEmail: 'elena@stripe.com',
        attendees: 8,
        startTime: new Date(now).toISOString(),
        endTime: new Date(now + 45 * MINUTE).toISOString(),
        notes: 'Needs catering cleared at conclusion. Priority VIP session.',
        extendedCount: 0,
        isStarted: false // Booked for this time, but requires manual start!
      },
      sessionHistory: [],
      upcomingBookings: [
        {
          id: 'up-101',
          company: 'Figma Design',
          title: 'Design Systems All-Hands',
          startTime: new Date(now + 60 * MINUTE).toISOString(),
          endTime: new Date(now + 120 * MINUTE).toISOString(),
          organizer: 'Marcus Vance',
          attendees: 7
        }
      ]
    },
    {
      id: 'room-lp1-rocket',
      name: 'Rocket Room Launchpad Coworking (LP1)',
      shortName: 'Rocket Room',
      code: 'LP1-RR',
      floor: 'Launchpad Coworking (LP1)',
      zone: 'Launchpad Coworking (LP1)',
      capacity: 8,
      type: 'Collaboration Room',
      color: '#f59e0b',
      amenities: ['8-Seat Collaboration Table', 'Ultra HD Display', 'Polycom 360 Mic & Cam', 'Glass Whiteboard', 'Soundproofing'],
      currentBooking: null, // UNBOOKED / AVAILABLE
      sessionHistory: [],
      upcomingBookings: [
        {
          id: 'up-103',
          company: 'Anthropic AI',
          title: 'Partner Model Evaluation Session',
          startTime: new Date(now + 60 * MINUTE).toISOString(),
          endTime: new Date(now + 120 * MINUTE).toISOString(),
          organizer: 'David Kim',
          attendees: 6
        }
      ]
    },
    {
      id: 'room-lp1-event-space',
      name: 'Coworking Event Space Launchpad Coworking (LP1)',
      shortName: 'Coworking Event Space',
      code: 'LP1-ES',
      floor: 'Launchpad Coworking (LP1)',
      zone: 'Launchpad Coworking (LP1)',
      capacity: 40,
      type: 'Coworking Event Space',
      color: '#10b981',
      amenities: ['40-Seat Modular Layout', 'Dual High-Lumen Projectors', 'Wireless Handheld & Lapel Mics', 'Event Stage & Presentation Area', 'Soundcraft Audio Mixer', 'Catering / Bar Counter'],
      currentBooking: null, // UNBOOKED / AVAILABLE
      sessionHistory: [],
      upcomingBookings: [
        {
          id: 'up-lp1-ces',
          company: 'Techstars Community',
          title: 'Founder Pitch Night & Networking',
          startTime: new Date(now + 90 * MINUTE).toISOString(),
          endTime: new Date(now + 180 * MINUTE).toISOString(),
          organizer: 'Marcus Aurelius',
          attendees: 35
        }
      ]
    },
    {
      id: 'room-lpog-mr1',
      name: 'Meeting Room 1 LPOG (One Griffinstone)',
      shortName: 'Meeting Room 1',
      code: 'LPOG-MR1',
      floor: 'LPOG (One Griffinstone)',
      zone: 'LPOG (One Griffinstone)',
      capacity: 10,
      type: 'Executive Meeting Room',
      color: '#8b5cf6',
      amenities: ['65" 4K Smart Display', 'Zoom Rooms Video Bar', 'Executive Leather Chairs', 'Floor-to-Ceiling Windows', 'Wireless Screen Share'],
      currentBooking: {
        id: 'book-104',
        company: 'Canva Studios',
        companyDomain: 'canva.com',
        title: 'Global Brand Campaign Pitch & Review',
        organizer: 'Chloe Zhao',
        organizerRole: 'Creative Director',
        organizerEmail: 'chloe@canva.com',
        attendees: 7,
        startTime: new Date(now).toISOString(),
        endTime: new Date(now + 60 * MINUTE).toISOString(),
        notes: 'Microphone levels calibrated.',
        extendedCount: 0,
        isStarted: false // Booked for this time, but requires manual start!
      },
      sessionHistory: [],
      upcomingBookings: []
    },
    {
      id: 'room-lpog-mr2',
      name: 'Meeting Room 2 LPOG (One Griffinstone)',
      shortName: 'Meeting Room 2',
      code: 'LPOG-MR2',
      floor: 'LPOG (One Griffinstone)',
      zone: 'LPOG (One Griffinstone)',
      capacity: 13,
      type: 'Executive Meeting Room',
      color: '#ec4899',
      amenities: ['75" Interactive Presentation Display', 'Polycom Studio AV', 'Conference Whiteboard', 'City Skyline View', 'Coffee Bar Access'],
      currentBooking: null, // UNBOOKED / AVAILABLE
      sessionHistory: [],
      upcomingBookings: [
        {
          id: 'up-105',
          company: 'Retool Ops',
          title: 'Internal Platform Architecture Demo',
          startTime: new Date(now + 40 * MINUTE).toISOString(),
          endTime: new Date(now + 100 * MINUTE).toISOString(),
          organizer: 'Sarah Jenkins',
          attendees: 8
        }
      ]
    },
    {
      id: 'room-lp3-combined',
      name: 'Combined Astra 1 & 2 Launchpad Suite (LP3)',
      shortName: 'Combined Astra 1 & 2',
      code: 'LP3-COMB',
      floor: 'Launchpad Suite (LP3)',
      zone: 'Launchpad Suite (LP3)',
      capacity: 16,
      type: 'Combined Large Conference',
      color: '#6366f1',
      amenities: ['Combined 16-Seat Layout', 'Dual Presentation Displays', 'Acoustic Partition Retracted', 'Dual Omni Mics', 'Reconfigurable Tables'],
      currentBooking: {
        id: 'book-106',
        company: 'Sequoia Capital',
        companyDomain: 'sequoia.com',
        title: 'Series B Portfolio Board Meeting',
        organizer: 'Alexander Wright',
        organizerRole: 'Managing Director',
        organizerEmail: 'awright@sequoia.com',
        attendees: 14,
        startTime: new Date(now).toISOString(),
        endTime: new Date(now + 90 * MINUTE).toISOString(),
        notes: 'Strict NDA in place. Catering set up outside room.',
        extendedCount: 0,
        isStarted: false // Booked for this time, but requires manual start!
      },
      sessionHistory: [],
      upcomingBookings: []
    },
    {
      id: 'room-lpog-combined',
      name: 'Combined Meeting Room 1 & 2 LPOG (One Griffinstone)',
      shortName: 'Combined Meeting Room 1 & 2',
      code: 'LPOG-COMB',
      floor: 'LPOG (One Griffinstone)',
      zone: 'LPOG (One Griffinstone)',
      capacity: 23,
      type: 'Combined Grand Conference',
      color: '#06b6d4',
      amenities: ['Grand 23-Cap Seminar / Board Setup', 'Dual 75" 4K Screens', 'Wireless Lapel & Table Mics', 'Retractable Soundproof Partition', 'Panoramic City Views'],
      currentBooking: null, // UNBOOKED / AVAILABLE
      sessionHistory: [],
      upcomingBookings: [
        {
          id: 'up-107',
          company: 'Vercel Platform',
          title: 'Enterprise Architecture Workshop',
          startTime: new Date(now + 60 * MINUTE).toISOString(),
          endTime: new Date(now + 180 * MINUTE).toISOString(),
          organizer: 'Julian Thorne',
          attendees: 18
        }
      ]
    }
  ];
}
