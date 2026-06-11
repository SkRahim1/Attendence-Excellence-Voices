import React, { useState, useEffect } from 'react'
import { Landmark, Users, ClipboardCheck, Compass, Sliders, Shield, User } from 'lucide-react'
import TrainerPortal from './components/TrainerPortal'
import AdminDashboard from './components/AdminDashboard'
import LoginScreen from './components/LoginScreen'
import { db, isFirebaseConfigured } from './firebase'
import { 
  collection, 
  onSnapshot, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDocs 
} from 'firebase/firestore'

// Helper to calculate distance in meters (Haversine formula)
export function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000 // Earth radius in meters
  const f1 = (lat1 * Math.PI) / 180
  const f2 = (lat2 * Math.PI) / 180
  const df = ((lat2 - lat1) * Math.PI) / 180
  const dl = ((lon2 - lon1) * Math.PI) / 180

  const a =
    Math.sin(df / 2) * Math.sin(df / 2) +
    Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) * Math.sin(dl / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return R * c // returns distance in meters
}

// Predefined mock camera image placeholders (Base64 SVGs)
const checkInPhotoPlaceholder = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="150" viewBox="0 0 200 150"><rect width="100%" height="100%" fill="%2310b981" opacity="0.15"/><circle cx="100" cy="75" r="30" fill="none" stroke="%2310b981" stroke-width="3"/><path d="M75 75 H125 M100 50 V100" stroke="%2310b981" stroke-width="3" opacity="0.5"/><text x="100" y="130" font-family="sans-serif" font-size="12" fill="%2310b981" text-anchor="middle" font-weight="bold">CHECK-IN PHOTO</text></svg>`

const checkOutPhotoPlaceholder = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="150" viewBox="0 0 200 150"><rect width="100%" height="100%" fill="%23f59e0b" opacity="0.15"/><circle cx="100" cy="75" r="30" fill="none" stroke="%23f59e0b" stroke-width="3"/><path d="M80 75 L95 90 L120 60" stroke="%23f59e0b" stroke-width="4" fill="none"/><text x="100" y="130" font-family="sans-serif" font-size="12" fill="%23f59e0b" text-anchor="middle" font-weight="bold">CHECK-OUT PHOTO</text></svg>`

// Default Mock Data
const DEFAULT_SCHOOLS = [
  { id: 'sch-1', name: 'Oakridge High School', address: 'Varthur Rd, Bengaluru', lat: 12.9592, lng: 77.7444, radius: 200 },
  { id: 'sch-2', name: 'Greenwood International', address: 'Sarjapur Rd, Bengaluru', lat: 12.8715, lng: 77.7288, radius: 200 },
  { id: 'sch-3', name: 'Delhi Public School', address: 'East Bangalore, Bengaluru', lat: 12.9834, lng: 77.6322, radius: 250 },
  { id: 'sch-4', name: 'Army Public School', address: 'Kamraj Rd, Bengaluru', lat: 12.9736, lng: 77.6189, radius: 200 },
  { id: 'sch-5', name: 'Test School', address: 'Hyderabad, Telangana', lat: 17.51722, lng: 78.443803, radius: 200 },
]

const DEFAULT_TRAINERS = [
  { id: 'tr-1', name: 'Aarav Sharma', email: 'aarav.sharma@renvix.com', phone: '+91 98765 43210', password: 'pass123' },
  { id: 'tr-2', name: 'Priya Patel', email: 'priya.patel@renvix.com', phone: '+91 87654 32109', password: 'pass123' },
  { id: 'tr-3', name: 'Rohan Das', email: 'rohan.das@renvix.com', phone: '+91 76543 21098', password: 'pass123' },
  { id: 'tr-4', name: 'Sneha Reddy', email: 'sneha.reddy@renvix.com', phone: '+91 65432 10987', password: 'pass123' },
]

const DEFAULT_LOGS = [
  {
    id: 'log-101',
    trainerId: 'tr-1',
    trainerName: 'Aarav Sharma',
    schoolId: 'sch-1',
    schoolName: 'Oakridge High School',
    date: '2026-06-09',
    checkInTime: '2026-06-09T08:52:14.000Z',
    checkInPhoto: checkInPhotoPlaceholder,
    checkInLocation: { lat: 12.9591, lng: 77.7443 }, // 12 meters away (On-site)
    checkInDistance: 12,
    checkInStatus: 'On-site',
    checkOutTime: '2026-06-09T16:30:45.000Z',
    checkOutPhoto: checkOutPhotoPlaceholder,
    checkOutLocation: { lat: 12.9593, lng: 77.7445 },
    checkOutDistance: 15,
    checkOutStatus: 'On-site',
    duration: '7h 38m',
  },
  {
    id: 'log-102',
    trainerId: 'tr-2',
    trainerName: 'Priya Patel',
    schoolId: 'sch-2',
    schoolName: 'Greenwood International',
    date: '2026-06-09',
    checkInTime: '2026-06-09T09:15:00.000Z',
    checkInPhoto: checkInPhotoPlaceholder,
    checkInLocation: { lat: 12.8710, lng: 77.7285 }, // 63 meters away (On-site)
    checkInDistance: 63,
    checkInStatus: 'On-site',
    checkOutTime: '2026-06-09T17:05:22.000Z',
    checkOutPhoto: checkOutPhotoPlaceholder,
    checkOutLocation: { lat: 12.8712, lng: 77.7289 },
    checkOutDistance: 35,
    checkOutStatus: 'On-site',
    duration: '7h 50m',
  },
  {
    id: 'log-103',
    trainerId: 'tr-3',
    trainerName: 'Rohan Das',
    schoolId: 'sch-3',
    schoolName: 'Delhi Public School',
    date: '2026-06-10',
    checkInTime: '2026-06-10T08:45:00.000Z',
    checkInPhoto: checkInPhotoPlaceholder,
    checkInLocation: { lat: 12.9801, lng: 77.6350 }, // ~480 meters away (Off-site warning!)
    checkInDistance: 485,
    checkInStatus: 'Off-site',
    checkOutTime: '2026-06-10T16:00:10.000Z',
    checkOutPhoto: checkOutPhotoPlaceholder,
    checkOutLocation: { lat: 12.9805, lng: 77.6352 },
    checkOutDistance: 440,
    checkOutStatus: 'Off-site',
    duration: '7h 15m',
  },
  {
    id: 'log-104',
    trainerId: 'tr-4',
    trainerName: 'Sneha Reddy',
    schoolId: 'sch-4',
    schoolName: 'Army Public School',
    date: '2026-06-10',
    checkInTime: '2026-06-10T09:02:18.000Z',
    checkInPhoto: checkInPhotoPlaceholder,
    checkInLocation: { lat: 12.9735, lng: 77.6190 }, // 15m away (On-site)
    checkInDistance: 15,
    checkInStatus: 'On-site',
    checkOutTime: null,
    checkOutPhoto: null,
    checkOutLocation: null,
    checkOutDistance: null,
    checkOutStatus: null,
    duration: null,
  }
]

export default function App() {
  const [user, setUser] = useState(null) // { role, id, name, email }
  const [schools, setSchools] = useState([])
  const [trainers, setTrainers] = useState([])
  const [logs, setLogs] = useState([])
  const [selectedTrainerId, setSelectedTrainerId] = useState('')
  const [toast, setToast] = useState(null)

  // Sync selected trainer ID when a trainer logs in
  useEffect(() => {
    if (user && user.role === 'trainer') {
      setSelectedTrainerId(user.id)
    }
  }, [user])
  
  const showToast = (message, type = 'success') => {
    setToast({ message, type })
  }

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  // Load configuration and data from localStorage or set defaults
  useEffect(() => {
    if (isFirebaseConfigured) return; // Handled by Firebase listeners below

    const storedSchools = localStorage.getItem('rta_schools')
    const storedTrainers = localStorage.getItem('rta_trainers')
    const storedLogs = localStorage.getItem('rta_logs')

    if (storedSchools) {
      setSchools(JSON.parse(storedSchools))
    } else {
      localStorage.setItem('rta_schools', JSON.stringify(DEFAULT_SCHOOLS))
      setSchools(DEFAULT_SCHOOLS)
    }

    if (storedTrainers) {
      const parsedTrainers = JSON.parse(storedTrainers)
      setTrainers(parsedTrainers)
      if (parsedTrainers.length > 0) {
        setSelectedTrainerId(parsedTrainers[0].id)
      }
    } else {
      localStorage.setItem('rta_trainers', JSON.stringify(DEFAULT_TRAINERS))
      setTrainers(DEFAULT_TRAINERS)
      setSelectedTrainerId(DEFAULT_TRAINERS[0].id)
    }

    if (storedLogs) {
      setLogs(JSON.parse(storedLogs))
    } else {
      localStorage.setItem('rta_logs', JSON.stringify(DEFAULT_LOGS))
      setLogs(DEFAULT_LOGS)
    }
  }, [isFirebaseConfigured])

  // Real-time Firebase listeners
  useEffect(() => {
    if (!isFirebaseConfigured) return;

    // Listen to schools collection
    const unsubscribeSchools = onSnapshot(collection(db, "schools"), (snapshot) => {
      const schoolsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setSchools(schoolsList);
    });

    // Listen to trainers collection
    const unsubscribeTrainers = onSnapshot(collection(db, "trainers"), (snapshot) => {
      const trainersList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTrainers(trainersList);
      if (trainersList.length > 0 && !selectedTrainerId) {
        setSelectedTrainerId(trainersList[0].id);
      }
    });

    // Listen to logs collection
    const unsubscribeLogs = onSnapshot(collection(db, "logs"), (snapshot) => {
      const logsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Sort descending by checkInTime
      logsList.sort((a, b) => new Date(b.checkInTime || b.date) - new Date(a.checkInTime || a.date));
      setLogs(logsList);
    });

    return () => {
      unsubscribeSchools();
      unsubscribeTrainers();
      unsubscribeLogs();
    };
  }, [isFirebaseConfigured]);

  // Seeding database on first config
  useEffect(() => {
    if (!isFirebaseConfigured) return;

    const seedDatabaseIfNeeded = async () => {
      try {
        const schoolsSnap = await getDocs(collection(db, "schools"));
        if (schoolsSnap.empty) {
          for (const school of DEFAULT_SCHOOLS) {
            await setDoc(doc(db, "schools", school.id), school);
          }
        }

        const trainersSnap = await getDocs(collection(db, "trainers"));
        if (trainersSnap.empty) {
          for (const trainer of DEFAULT_TRAINERS) {
            await setDoc(doc(db, "trainers", trainer.id), trainer);
          }
        }

        const logsSnap = await getDocs(collection(db, "logs"));
        if (logsSnap.empty) {
          for (const log of DEFAULT_LOGS) {
            await setDoc(doc(db, "logs", log.id), log);
          }
        }
      } catch (error) {
        console.error("Firestore seeding failed (could be due to rules or connection):", error);
      }
    };

    seedDatabaseIfNeeded();
  }, [isFirebaseConfigured]);

  // Sync utilities
  const updateSchools = async (newSchools) => {
    setSchools(newSchools)
    if (isFirebaseConfigured) {
      try {
        const added = newSchools.filter(ns => !schools.some(s => s.id === ns.id));
        for (const s of added) {
          await setDoc(doc(db, "schools", s.id), s);
        }
        const deleted = schools.filter(s => !newSchools.some(ns => ns.id === s.id));
        for (const s of deleted) {
          await deleteDoc(doc(db, "schools", s.id));
        }
      } catch (err) {
        console.error("Failed to update schools in Firestore:", err);
      }
    } else {
      localStorage.setItem('rta_schools', JSON.stringify(newSchools))
    }
  }

  const updateTrainers = async (newTrainers) => {
    setTrainers(newTrainers)
    if (isFirebaseConfigured) {
      try {
        const added = newTrainers.filter(nt => !trainers.some(t => t.id === nt.id));
        for (const t of added) {
          await setDoc(doc(db, "trainers", t.id), t);
        }
        const deleted = trainers.filter(t => !newTrainers.some(nt => nt.id === t.id));
        for (const t of deleted) {
          await deleteDoc(doc(db, "trainers", t.id));
        }
      } catch (err) {
        console.error("Failed to update trainers in Firestore:", err);
      }
    } else {
      localStorage.setItem('rta_trainers', JSON.stringify(newTrainers))
    }
  }

  const updateLogs = async (newLogs) => {
    setLogs(newLogs)
    if (isFirebaseConfigured) {
      try {
        // Find added logs
        const added = newLogs.filter(nl => !logs.some(l => l.id === nl.id));
        for (const l of added) {
          await setDoc(doc(db, "logs", l.id), l);
        }
        // Find deleted logs
        const deleted = logs.filter(l => !newLogs.some(nl => nl.id === l.id));
        for (const l of deleted) {
          await deleteDoc(doc(db, "logs", l.id));
        }
        // Find updated logs
        const updated = newLogs.filter(nl => {
          const existing = logs.find(l => l.id === nl.id);
          if (!existing) return false;
          return existing.checkOutTime !== nl.checkOutTime || 
                 existing.checkOutPhoto !== nl.checkOutPhoto;
        });
        for (const l of updated) {
          await setDoc(doc(db, "logs", l.id), l);
        }
      } catch (err) {
        console.error("Failed to update logs in Firestore:", err);
      }
    } else {
      localStorage.setItem('rta_logs', JSON.stringify(newLogs))
    }
  }

  // Render Login Screen if not authenticated
  if (!user) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        
        {/* Simple Branding Header */}
        <header className="app-header glass-panel" style={{ justifyContent: 'center' }}>
          <div className="header-logo">
            <div className="logo-icon">📍</div>
            <div>
              <h1 className="logo-title">Excellence Voices Attendence System</h1>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>GPS & Photo Attendance Tracker</p>
            </div>
          </div>
        </header>

        {/* Login Container */}
        <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <LoginScreen 
            trainers={trainers} 
            onLogin={setUser} 
            showToast={showToast} 
          />
        </main>

        <footer style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-muted)', fontSize: '0.8rem', borderTop: '1px solid var(--border-color)', marginTop: 'auto' }}>
          © 2026 Renvix Products — Trainer Attendance Verification System. All rights reserved.
        </footer>

        {/* Toast Notification Container */}
        {toast && (
          <div className={`toast toast-${toast.type} glass-panel`} style={{
            position: 'fixed',
            bottom: '2rem',
            right: '2rem',
            padding: '1rem 1.5rem',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-lg)',
            borderLeft: `4px solid ${
              toast.type === 'success' ? 'var(--color-success)' : 
              toast.type === 'warning' ? 'var(--color-warning)' : 'var(--color-danger)'
            }`,
            transform: 'translateY(0)',
            transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
            animation: 'slideInUp 0.3s forwards',
            maxWidth: '320px'
          }}>
            <span style={{ fontSize: '1.25rem' }}>
              {toast.type === 'success' ? '🟢' : toast.type === 'warning' ? '⚠️' : '🔴'}
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)', textTransform: 'capitalize' }}>
                {toast.type}
              </strong>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.1rem' }}>
                {toast.message}
              </span>
            </div>
            <button 
              onClick={() => setToast(null)} 
              style={{ 
                background: 'none', 
                border: 'none', 
                color: 'var(--text-muted)', 
                cursor: 'pointer', 
                marginLeft: '0.5rem', 
                fontSize: '1rem',
                fontWeight: 'bold' 
              }}
            >
              ✕
            </button>
          </div>
        )}
      </div>
    )
  }

  // Render Authenticated App
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      {/* Session Header */}
      <header className="app-header glass-panel">
        <div className="header-logo">
          <div className="logo-icon">
            📍
          </div>
          <div>
            <h1 className="logo-title">
              Excellence Voices Attendence System
            </h1>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              GPS & Photo Attendance Tracker
            </p>
          </div>
        </div>

        <div className="header-actions" style={{ gap: '1.25rem' }}>
          {/* User Session Info Card */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
            <span style={{ 
              background: user.role === 'admin' ? 'var(--color-danger-glow)' : 'var(--color-primary-glow)',
              color: user.role === 'admin' ? 'var(--color-danger)' : 'var(--color-primary)',
              padding: '0.25rem 0.6rem',
              borderRadius: 'var(--radius-sm)',
              fontWeight: 'bold',
              textTransform: 'uppercase',
              fontSize: '0.7rem'
            }}>
              {user.role}
            </span>
            <strong style={{ color: 'var(--text-primary)' }}>{user.name}</strong>
          </div>

          {/* Logout button */}
          <button
            onClick={() => {
              setUser(null)
              setSelectedTrainerId(trainers[0]?.id || '')
              showToast('Logged out successfully', 'success')
            }}
            className="btn-secondary"
            style={{
              padding: '0.45rem 0.9rem',
              fontSize: '0.8rem',
              borderRadius: 'var(--radius-md)',
              fontWeight: '600',
              cursor: 'pointer',
              borderColor: 'rgba(239, 68, 68, 0.2)',
              color: 'var(--color-danger)'
            }}
          >
            🚪 Logout
          </button>
        </div>
      </header>

      {/* Main View Area */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {user.role === 'trainer' ? (
          <TrainerPortal 
            schools={schools}
            trainers={trainers}
            logs={logs}
            selectedTrainerId={selectedTrainerId}
            setSelectedTrainerId={setSelectedTrainerId}
            updateLogs={updateLogs}
            showToast={showToast}
            showTrainerSwitcher={false}
          />
        ) : (
          <AdminDashboard 
            schools={schools}
            trainers={trainers}
            logs={logs}
            updateSchools={updateSchools}
            updateTrainers={updateTrainers}
            updateLogs={updateLogs}
            showToast={showToast}
          />
        )}
      </main>

      {/* Footer */}
      <footer style={{
        textAlign: 'center',
        padding: '1.5rem',
        color: 'var(--text-muted)',
        fontSize: '0.8rem',
        borderTop: '1px solid var(--border-color)',
        marginTop: 'auto'
      }}>
        © 2026 Renvix Products — Trainer Attendance Verification System. All rights reserved.
      </footer>

      {/* Toast Notification Container */}
      {toast && (
        <div className={`toast toast-${toast.type} glass-panel`} style={{
          position: 'fixed',
          bottom: '2rem',
          right: '2rem',
          padding: '1rem 1.5rem',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-lg)',
          borderLeft: `4px solid ${
            toast.type === 'success' ? 'var(--color-success)' : 
            toast.type === 'warning' ? 'var(--color-warning)' : 'var(--color-danger)'
          }`,
          transform: 'translateY(0)',
          transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          animation: 'slideInUp 0.3s forwards',
          maxWidth: '320px'
        }}>
          <span style={{ fontSize: '1.25rem' }}>
            {toast.type === 'success' ? '🟢' : toast.type === 'warning' ? '⚠️' : '🔴'}
          </span>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)', textTransform: 'capitalize' }}>
              {toast.type}
            </strong>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.1rem' }}>
              {toast.message}
            </span>
          </div>
          <button 
            onClick={() => setToast(null)} 
            style={{ 
              background: 'none', 
              border: 'none', 
              color: 'var(--text-muted)', 
              cursor: 'pointer', 
              marginLeft: '0.5rem', 
              fontSize: '1rem',
              fontWeight: 'bold' 
            }}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  )
}
