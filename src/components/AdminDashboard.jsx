import React, { useState } from 'react'
import { 
  Search, Filter, MapPin, ExternalLink, Trash2, Plus, Calendar, Clock, 
  UserCheck, AlertOctagon, Landmark, Users, ClipboardList, X, ShieldAlert 
} from 'lucide-react'

export default function AdminDashboard({
  schools,
  trainers,
  logs,
  updateSchools,
  updateTrainers,
  updateLogs,
  showToast,
}) {
  const [activeTab, setActiveTab] = useState('logs') // 'logs', 'schools', 'trainers', 'monthly'
  
  // Monthly filter states
  const currentYear = new Date().getFullYear()
  const currentMonth = new Date().getMonth() + 1 // 1-indexed
  const [selectedYear, setSelectedYear] = useState(currentYear)
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)
  
  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all') // 'all', 'onsite', 'offsite', 'active'
  const [dateFilter, setDateFilter] = useState('all') // 'all', 'today', 'yesterday'
  
  // Modal state
  const [selectedPhotoModal, setSelectedPhotoModal] = useState(null) // { photoURI, title, timestamp, location, status, distance, schoolName }

  // School Form state
  const [newSchoolName, setNewSchoolName] = useState('')
  const [newSchoolAddress, setNewSchoolAddress] = useState('')
  const [newSchoolLat, setNewSchoolLat] = useState('')
  const [newSchoolLng, setNewSchoolLng] = useState('')
  const [newSchoolRadius, setNewSchoolRadius] = useState('200')

  // Trainer Form state
  const [newTrainerName, setNewTrainerName] = useState('')
  const [newTrainerEmail, setNewTrainerEmail] = useState('')
  const [newTrainerPhone, setNewTrainerPhone] = useState('')
  const [newTrainerPassword, setNewTrainerPassword] = useState('')

  // Calculate Metrics (based on logs)
  const todayStr = new Date().toISOString().split('T')[0]

  // Get days in selected month
  const getDaysInMonth = (year, month) => {
    return new Date(year, month, 0).getDate()
  }
  const daysInMonth = getDaysInMonth(selectedYear, selectedMonth)

  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
  const selectedMonthName = MONTH_NAMES[selectedMonth - 1]

  // Calculate monthly stats for a trainer
  const getTrainerMonthlyStats = (trainerId) => {
    // Filter logs for this trainer and selected year/month
    const monthlyLogs = logs.filter((log) => {
      if (log.trainerId !== trainerId) return false
      const parts = log.date.split('-')
      if (parts.length < 2) return false
      const logYear = parseInt(parts[0])
      const logMonth = parseInt(parts[1])
      return logYear === selectedYear && logMonth === selectedMonth
    })

    // Group logs by date
    const logsByDate = {}
    monthlyLogs.forEach((log) => {
      const existing = logsByDate[log.date]
      if (!existing || (log.checkOutTime && !existing.checkOutTime)) {
        logsByDate[log.date] = log
      }
    })

    let totalPresent = Object.keys(logsByDate).length
    let onSiteDays = 0
    let offSiteDays = 0

    Object.values(logsByDate).forEach((log) => {
      if (log.checkInStatus === 'Off-site' || log.checkOutStatus === 'Off-site') {
        offSiteDays++
      } else {
        onSiteDays++
      }
    })

    return {
      totalPresent,
      onSiteDays,
      offSiteDays,
      logsByDate
    }
  }
  
  const todayLogs = logs.filter(l => l.date === todayStr)
  const activePresentToday = todayLogs.filter(l => l.checkOutTime === null).length
  const totalReportsToday = todayLogs.length
  
  // Total flags (any report that has Off-site status)
  const totalOffsiteFlags = logs.filter(
    l => l.checkInStatus === 'Off-site' || l.checkOutStatus === 'Off-site'
  ).length

  // Filter logic
  const filteredLogs = logs.filter((log) => {
    // Search query match (trainer or school)
    const matchesSearch = 
      log.trainerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.schoolName.toLowerCase().includes(searchQuery.toLowerCase())

    // Status match
    let matchesStatus = true
    if (statusFilter === 'onsite') {
      matchesStatus = log.checkInStatus === 'On-site' && (log.checkOutStatus === null || log.checkOutStatus === 'On-site')
    } else if (statusFilter === 'offsite') {
      matchesStatus = log.checkInStatus === 'Off-site' || log.checkOutStatus === 'Off-site'
    } else if (statusFilter === 'active') {
      matchesStatus = log.checkOutTime === null
    }

    // Date match
    let matchesDate = true
    if (dateFilter === 'today') {
      matchesDate = log.date === todayStr
    } else if (dateFilter === 'yesterday') {
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      const yesterdayStr = yesterday.toISOString().split('T')[0]
      matchesDate = log.date === yesterdayStr
    }

    return matchesSearch && matchesStatus && matchesDate
  })

  // Add / Remove Schools
  const handleAddSchool = (e) => {
    e.preventDefault()
    if (!newSchoolName || !newSchoolAddress || !newSchoolLat || !newSchoolLng) {
      return showToast('Please fill in all school coordinates fields', 'warning')
    }

    const newSchool = {
      id: 'sch-' + Date.now(),
      name: newSchoolName,
      address: newSchoolAddress,
      lat: parseFloat(newSchoolLat),
      lng: parseFloat(newSchoolLng),
      radius: parseInt(newSchoolRadius) || 200,
    }

    updateSchools([...schools, newSchool])
    
    // Reset form
    setNewSchoolName('')
    setNewSchoolAddress('')
    setNewSchoolLat('')
    setNewSchoolLng('')
    setNewSchoolRadius('200')
    showToast(`School "${newSchool.name}" successfully added!`, 'success')
  }

  const handleDeleteSchool = (id) => {
    if (confirm('Are you sure you want to remove this school?')) {
      const updated = schools.filter((s) => s.id !== id)
      updateSchools(updated)
    }
  }

  // Add / Remove Trainers
  const handleAddTrainer = (e) => {
    e.preventDefault()
    if (!newTrainerName || !newTrainerEmail) {
      return showToast('Name and email are required', 'warning')
    }

    const newTrainer = {
      id: 'tr-' + Date.now(),
      name: newTrainerName,
      email: newTrainerEmail,
      phone: newTrainerPhone || 'N/A',
      password: newTrainerPassword || 'pass123',
    }

    updateTrainers([...trainers, newTrainer])
    
    // Reset form
    setNewTrainerName('')
    setNewTrainerEmail('')
    setNewTrainerPhone('')
    setNewTrainerPassword('')
    showToast(`Trainer "${newTrainer.name}" registered successfully!`, 'success')
  }

  const handleDeleteTrainer = (id) => {
    if (confirm('Are you sure you want to remove this trainer?')) {
      const updated = trainers.filter((t) => t.id !== id)
      updateTrainers(updated)
    }
  }

  const handleDeleteLog = (id) => {
    if (confirm('Delete this attendance record? This cannot be undone.')) {
      const updated = logs.filter((l) => l.id !== id)
      updateLogs(updated)
    }
  }

  // Format local display times
  const formatTime = (isoString) => {
    if (!isoString) return '--'
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }

  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' }
    return new Date(dateString).toLocaleDateString(undefined, options)
  }

  return (
    <div className="container" style={{ width: '100%' }}>
      
      {/* Top dashboard metrics */}
      <section style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '1.25rem',
        marginBottom: '2rem'
      }}>
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', background: 'var(--color-success-glow)', color: 'var(--color-success)' }}>
            <UserCheck size={28} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>Trainers Present Today</span>
            <strong style={{ fontSize: '1.75rem', fontFamily: 'var(--font-heading)' }}>{activePresentToday}</strong>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', background: 'var(--color-primary-glow)', color: 'var(--color-primary)' }}>
            <ClipboardList size={28} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>Today's Total Punch-Ins</span>
            <strong style={{ fontSize: '1.75rem', fontFamily: 'var(--font-heading)' }}>{totalReportsToday}</strong>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', borderLeft: '4px solid var(--color-danger)' }}>
          <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', background: 'var(--color-danger-glow)', color: 'var(--color-danger)' }}>
            <ShieldAlert size={28} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>Off-Site GPS Flags</span>
            <strong style={{ fontSize: '1.75rem', fontFamily: 'var(--font-heading)', color: 'var(--color-danger)' }}>{totalOffsiteFlags}</strong>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', background: 'var(--color-warning-glow)', color: 'var(--color-warning)' }}>
            <Landmark size={28} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>Monitored Schools</span>
            <strong style={{ fontSize: '1.75rem', fontFamily: 'var(--font-heading)' }}>{schools.length}</strong>
          </div>
        </div>
      </section>

      {/* Main dashboard navigation tabs */}
      <div className="glass-panel" style={{ padding: '1.25rem', marginBottom: '2rem' }}>
        
        {/* Navigation Tabs bar */}
        <div className="scroll-tabs" style={{
          borderBottom: '1px solid var(--border-color)',
          marginBottom: '1.5rem',
          gap: '1rem',
          paddingBottom: '0.5rem'
        }}>
          <button
            onClick={() => setActiveTab('logs')}
            style={{
              padding: '0.5rem 1rem',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'logs' ? '3px solid var(--color-primary)' : '3px solid transparent',
              color: activeTab === 'logs' ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontWeight: '600',
              fontFamily: 'var(--font-heading)',
              fontSize: '1rem',
              transition: 'all 0.2s ease'
            }}
          >
            📋 Attendance Logs
          </button>
          <button
            onClick={() => setActiveTab('monthly')}
            style={{
              padding: '0.5rem 1rem',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'monthly' ? '3px solid var(--color-primary)' : '3px solid transparent',
              color: activeTab === 'monthly' ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontWeight: '600',
              fontFamily: 'var(--font-heading)',
              fontSize: '1rem',
              transition: 'all 0.2s ease'
            }}
          >
            📊 Monthly Report
          </button>
          <button
            onClick={() => setActiveTab('schools')}
            style={{
              padding: '0.5rem 1rem',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'schools' ? '3px solid var(--color-primary)' : '3px solid transparent',
              color: activeTab === 'schools' ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontWeight: '600',
              fontFamily: 'var(--font-heading)',
              fontSize: '1rem',
              transition: 'all 0.2s ease'
            }}
          >
            🏫 Manage Schools
          </button>
          <button
            onClick={() => setActiveTab('trainers')}
            style={{
              padding: '0.5rem 1rem',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'trainers' ? '3px solid var(--color-primary)' : '3px solid transparent',
              color: activeTab === 'trainers' ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontWeight: '600',
              fontFamily: 'var(--font-heading)',
              fontSize: '1rem',
              transition: 'all 0.2s ease'
            }}
          >
            👥 Manage Trainers
          </button>
        </div>

        {/* Tab content area */}
        {activeTab === 'logs' && (
          <div>
            {/* Search & Filters */}
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1rem',
              marginBottom: '1.5rem',
              alignItems: 'center'
            }}>
              {/* Search */}
              <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
                <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  placeholder="Search by trainer or school name..."
                  className="input-field"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>

              {/* Status Filter */}
              <div style={{ minWidth: '150px' }}>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="input-field"
                >
                  <option value="all">🔍 All Statuses</option>
                  <option value="onsite">🟢 Verified On-site</option>
                  <option value="offsite">🔴 Off-site Flags</option>
                  <option value="active">⏳ Active Check-ins</option>
                </select>
              </div>

              {/* Date Filter */}
              <div style={{ minWidth: '150px' }}>
                <select
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="input-field"
                >
                  <option value="all">📅 All Dates</option>
                  <option value="today">Today</option>
                  <option value="yesterday">Yesterday</option>
                </select>
              </div>
            </div>

            {/* Logs Table */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                textAlign: 'left',
                fontSize: '0.9rem'
              }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '0.75rem 1rem' }}>Trainer</th>
                    <th style={{ padding: '0.75rem 1rem' }}>School</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Date</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Check-In Reporting</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Check-Out Leaving</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Duration</th>
                    <th style={{ padding: '0.75rem 1rem', textRight: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.length > 0 ? (
                    filteredLogs.map((log) => (
                      <tr key={log.id} style={{ 
                        borderBottom: '1px solid var(--border-color)',
                        transition: 'background 0.2s',
                      }} className="table-row-hover">
                        
                        {/* Trainer name */}
                        <td style={{ padding: '1rem' }}>
                          <strong style={{ color: 'var(--text-primary)', display: 'block' }}>{log.trainerName}</strong>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>ID: {log.trainerId}</span>
                        </td>

                        {/* School name */}
                        <td style={{ padding: '1rem' }}>
                          <span>{log.schoolName}</span>
                        </td>

                        {/* Date */}
                        <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>
                          {formatDate(log.date)}
                        </td>

                        {/* Check-in information */}
                        <td style={{ padding: '1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            {/* Photo Thumbnail */}
                            {log.checkInPhoto && (
                              <img
                                src={log.checkInPhoto}
                                alt="Check In snapshot"
                                onClick={() => setSelectedPhotoModal({
                                  photoURI: log.checkInPhoto,
                                  title: 'Check-In Verification Photo',
                                  timestamp: log.checkInTime,
                                  location: log.checkInLocation,
                                  status: log.checkInStatus,
                                  distance: log.checkInDistance,
                                  schoolName: log.schoolName,
                                  trainerName: log.trainerName
                                })}
                                style={{ width: '40px', height: '40px', borderRadius: 'var(--radius-sm)', objectFit: 'cover', cursor: 'pointer', border: '1px solid rgba(255, 255, 255, 0.15)' }}
                              />
                            )}
                            <div>
                              <span style={{ display: 'block', fontWeight: '500' }}>{formatTime(log.checkInTime)}</span>
                              <span className={`badge ${log.checkInStatus === 'On-site' ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem', marginTop: '0.2rem' }}>
                                {log.checkInStatus} ({log.checkInDistance}m)
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Check-out information */}
                        <td style={{ padding: '1rem' }}>
                          {log.checkOutTime ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              {/* Photo Thumbnail */}
                              {log.checkOutPhoto && (
                                <img
                                  src={log.checkOutPhoto}
                                  alt="Check Out snapshot"
                                  onClick={() => setSelectedPhotoModal({
                                    photoURI: log.checkOutPhoto,
                                    title: 'Check-Out Verification Photo',
                                    timestamp: log.checkOutTime,
                                    location: log.checkOutLocation,
                                    status: log.checkOutStatus,
                                    distance: log.checkOutDistance,
                                    schoolName: log.schoolName,
                                    trainerName: log.trainerName
                                  })}
                                  style={{ width: '40px', height: '40px', borderRadius: 'var(--radius-sm)', objectFit: 'cover', cursor: 'pointer', border: '1px solid rgba(255, 255, 255, 0.15)' }}
                                />
                              )}
                              <div>
                                <span style={{ display: 'block', fontWeight: '500' }}>{formatTime(log.checkOutTime)}</span>
                                <span className={`badge ${log.checkOutStatus === 'On-site' ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem', marginTop: '0.2rem' }}>
                                  {log.checkOutStatus} ({log.checkOutDistance}m)
                                </span>
                              </div>
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '0.8rem' }}>Currently On-site</span>
                          )}
                        </td>

                        {/* Duration of visit */}
                        <td style={{ padding: '1rem' }}>
                          {log.duration ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontWeight: '600', color: 'var(--color-primary)' }}>
                              <Clock size={14} />
                              {log.duration}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--color-success)', fontWeight: 'bold' }}>--</span>
                          )}
                        </td>

                        {/* Delete Action */}
                        <td style={{ padding: '1rem', textAlign: 'right' }}>
                          <button
                            onClick={() => handleDeleteLog(log.id)}
                            className="btn-secondary"
                            style={{ padding: '0.35rem', color: 'var(--color-danger)', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>

                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                        <ClipboardList size={40} style={{ opacity: 0.2, marginBottom: '0.75rem' }} />
                        <p>No attendance records match your search query or filters.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Manage Schools View */}
        {activeTab === 'schools' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
            
            {/* Add School Form */}
            <form onSubmit={handleAddSchool} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                🏫 Register New School
              </h3>
              
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>School Name</label>
                <input
                  type="text"
                  placeholder="e.g. Greenwood High School"
                  className="input-field"
                  value={newSchoolName}
                  onChange={(e) => setNewSchoolName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Address</label>
                <input
                  type="text"
                  placeholder="e.g. Whitefield Main Rd, Bengaluru"
                  className="input-field"
                  value={newSchoolAddress}
                  onChange={(e) => setNewSchoolAddress(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Latitude</label>
                  <input
                    type="number"
                    step="0.000001"
                    placeholder="e.g. 12.9592"
                    className="input-field"
                    value={newSchoolLat}
                    onChange={(e) => setNewSchoolLat(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Longitude</label>
                  <input
                    type="number"
                    step="0.000001"
                    placeholder="e.g. 77.7444"
                    className="input-field"
                    value={newSchoolLng}
                    onChange={(e) => setNewSchoolLng(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Geo-fence Radius (meters)</label>
                <input
                  type="number"
                  placeholder="Default 200m"
                  className="input-field"
                  value={newSchoolRadius}
                  onChange={(e) => setNewSchoolRadius(e.target.value)}
                />
              </div>

              <button type="submit" className="btn-primary" style={{ marginTop: '0.5rem' }}>
                <Plus size={16} /> Save School coordinates
              </button>
            </form>

            {/* School List */}
            <div>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                Registered Schools ({schools.length})
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '420px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                {schools.map((school) => (
                  <div key={school.id} className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong style={{ display: 'block', color: 'var(--text-primary)' }}>{school.name}</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>📍 {school.address}</span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'inline-block', marginTop: '0.25rem' }}>
                        Fence Radius: <strong>{school.radius}m</strong> | Coordinates: {school.lat.toFixed(4)}, {school.lng.toFixed(4)}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteSchool(school.id)}
                      className="btn-secondary"
                      style={{ padding: '0.4rem', color: 'var(--color-danger)', borderColor: 'transparent' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* Manage Trainers View */}
        {activeTab === 'trainers' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
            
            {/* Add Trainer Form */}
            <form onSubmit={handleAddTrainer} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                👥 Register New Trainer
              </h3>
              
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Aarav Sharma"
                  className="input-field"
                  value={newTrainerName}
                  onChange={(e) => setNewTrainerName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Email Address</label>
                <input
                  type="email"
                  placeholder="e.g. aarav@company.com"
                  className="input-field"
                  value={newTrainerEmail}
                  onChange={(e) => setNewTrainerEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Phone Number</label>
                <input
                  type="text"
                  placeholder="e.g. +91 98765 43210"
                  className="input-field"
                  value={newTrainerPhone}
                  onChange={(e) => setNewTrainerPhone(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Password / Access Key</label>
                <input
                  type="text"
                  placeholder="Default: pass123"
                  className="input-field"
                  value={newTrainerPassword}
                  onChange={(e) => setNewTrainerPassword(e.target.value)}
                />
              </div>

              <button type="submit" className="btn-primary" style={{ marginTop: '0.5rem' }}>
                <Plus size={16} /> Register Trainer
              </button>
            </form>

            {/* Trainers List */}
            <div>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                Active Trainers ({trainers.length})
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '420px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                {trainers.map((t) => (
                  <div key={t.id} className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong style={{ display: 'block', color: 'var(--text-primary)' }}>{t.name}</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>✉️ {t.email}</span>
                      <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem', marginTop: '0.15rem', flexWrap: 'wrap' }}>
                        <span style={{ color: 'var(--text-muted)' }}>📞 {t.phone}</span>
                        <span style={{ color: 'var(--color-primary)', fontWeight: '600' }}>🔑 Pass: {t.password || 'pass123'}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteTrainer(t.id)}
                      className="btn-secondary"
                      style={{ padding: '0.4rem', color: 'var(--color-danger)', borderColor: 'transparent' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* Monthly Attendance Report View */}
        {activeTab === 'monthly' && (
          <div>
            {/* Month and Year Filter Selector */}
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1rem',
              marginBottom: '1.5rem',
              alignItems: 'center'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Select Month:</span>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                  className="input-field"
                  style={{ width: '140px' }}
                >
                  <option value={1}>January</option>
                  <option value={2}>February</option>
                  <option value={3}>March</option>
                  <option value={4}>April</option>
                  <option value={5}>May</option>
                  <option value={6}>June</option>
                  <option value={7}>July</option>
                  <option value={8}>August</option>
                  <option value={9}>September</option>
                  <option value={10}>October</option>
                  <option value={11}>November</option>
                  <option value={12}>December</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Year:</span>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                  className="input-field"
                  style={{ width: '100px' }}
                >
                  <option value={currentYear - 1}>{currentYear - 1}</option>
                  <option value={currentYear}>{currentYear}</option>
                  <option value={currentYear + 1}>{currentYear + 1}</option>
                </select>
              </div>
            </div>

            {/* Monthly Report Table */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                textAlign: 'left',
                fontSize: '0.9rem'
              }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '0.75rem 1rem', width: '200px' }}>Trainer</th>
                    <th style={{ padding: '0.75rem 1rem', width: '180px' }}>Monthly Stats</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Daily Attendance Grid ({selectedMonthName} {selectedYear})</th>
                  </tr>
                </thead>
                <tbody>
                  {trainers.length > 0 ? (
                    trainers.map((trainer) => {
                      const trainerStats = getTrainerMonthlyStats(trainer.id)
                      return (
                        <tr key={trainer.id} style={{ 
                          borderBottom: '1px solid var(--border-color)',
                          transition: 'background 0.2s',
                        }} className="table-row-hover">
                          
                          {/* Trainer profile info */}
                          <td style={{ padding: '1rem' }}>
                            <strong style={{ color: 'var(--text-primary)', display: 'block' }}>{trainer.name}</strong>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{trainer.email}</span>
                          </td>

                          {/* Stats Summary */}
                          <td style={{ padding: '1rem' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                              <span style={{ fontSize: '0.85rem' }}>
                                Present: <strong>{trainerStats.totalPresent} days</strong>
                              </span>
                              <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                                <span className="badge badge-success" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                                  On-site: {trainerStats.onSiteDays}
                                </span>
                                <span className="badge badge-danger" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                                  Off-site: {trainerStats.offSiteDays}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Interactive Day-by-Day Grid */}
                          <td style={{ padding: '1rem' }}>
                            <div className="attendance-grid-container">
                              <div className="days-row">
                                {Array.from({ length: daysInMonth }, (_, idx) => {
                                  const day = idx + 1
                                  const dayStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                                  const dayLog = trainerStats.logsByDate[dayStr]
                                  
                                  let cellClass = 'absent'
                                  let tooltipText = `Day ${day}: Absent / No log`
                                  
                                  if (dayLog) {
                                    if (dayLog.checkInStatus === 'Off-site' || dayLog.checkOutStatus === 'Off-site') {
                                      cellClass = 'offsite'
                                      tooltipText = `Day ${day}: Flagged Off-site\nSchool: ${dayLog.schoolName}\nCheck-in: ${formatTime(dayLog.checkInTime)} (${dayLog.checkInDistance}m)\nCheck-out: ${formatTime(dayLog.checkOutTime)}`
                                    } else {
                                      cellClass = 'onsite'
                                      tooltipText = `Day ${day}: Verified On-site\nSchool: ${dayLog.schoolName}\nCheck-in: ${formatTime(dayLog.checkInTime)}\nCheck-out: ${formatTime(dayLog.checkOutTime)}\nDuration: ${dayLog.duration || 'N/A'}`
                                    }
                                  }
                                  
                                  return (
                                    <div key={day} className="tooltip-container">
                                      <div className={`day-cell ${cellClass}`}>
                                        {day}
                                      </div>
                                      <div className="tooltip-content" style={{ whiteSpace: 'pre-line' }}>
                                        {tooltipText}
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                            </div>
                          </td>

                        </tr>
                      )
                    })
                  ) : (
                    <tr>
                      <td colSpan="3" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                        <Users size={40} style={{ opacity: 0.2, marginBottom: '0.75rem' }} />
                        <p>No active trainers registered to calculate report.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Legend guide */}
            <div style={{
              display: 'flex',
              gap: '1.5rem',
              marginTop: '1.5rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--border-color)',
              fontSize: '0.8rem',
              color: 'var(--text-secondary)',
              flexWrap: 'wrap'
            }}>
              <span><strong>Legend:</strong></span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span className="status-dot active" style={{ backgroundColor: 'var(--color-success)', boxShadow: '0 0 6px var(--color-success)' }}></span>
                Verified On-site
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span className="status-dot active" style={{ backgroundColor: 'var(--color-danger)', boxShadow: '0 0 6px var(--color-danger)' }}></span>
                Off-site Geofence Warning
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', border: '1.5px dashed var(--border-color)', display: 'inline-block' }}></span>
                Absent / No Punch-In
              </span>
              <span style={{ color: 'var(--text-muted)' }}>
                * Hover over any active day circle to view exact times, distance metrics, and school locations.
              </span>
            </div>

          </div>
        )}

      </div>

      {/* Embedded Table Style Overrides */}
      <style dangerouslySetInnerHTML={{__html: `
        .table-row-hover:hover {
          background-color: rgba(255, 255, 255, 0.02) !important;
        }
      `}} />

      {/* Verification Details Modal */}
      {selectedPhotoModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: 'rgba(0, 0, 0, 0.85)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 100,
          padding: '1rem'
        }}>
          <div className="glass-panel" style={{
            maxWidth: '500px',
            width: '100%',
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
          }}>
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1rem 1.25rem',
              borderBottom: '1px solid var(--border-color)'
            }}>
              <h3 style={{ fontSize: '1.1rem', fontFamily: 'var(--font-heading)' }}>{selectedPhotoModal.title}</h3>
              <button
                onClick={() => setSelectedPhotoModal(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.25rem' }}>
              
              {/* Captured Photo Frame */}
              <div style={{
                width: '100%',
                height: '240px',
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
                marginBottom: '1rem',
                border: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <img
                  src={selectedPhotoModal.photoURI}
                  alt="Inspection Verification"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>

              {/* Attendance Metadata */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                <div>
                  <span style={{ color: 'var(--text-secondary)', display: 'block' }}>Trainer</span>
                  <strong>{selectedPhotoModal.trainerName}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-secondary)', display: 'block' }}>School</span>
                  <strong>{selectedPhotoModal.schoolName}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-secondary)', display: 'block' }}>Timestamp</span>
                  <span>{new Date(selectedPhotoModal.timestamp).toLocaleString()}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-secondary)', display: 'block' }}>GPS Coordinates</span>
                  <span style={{ fontFamily: 'monospace' }}>
                    {selectedPhotoModal.location ? `${selectedPhotoModal.location.lat.toFixed(5)}, ${selectedPhotoModal.location.lng.toFixed(5)}` : 'N/A'}
                  </span>
                </div>
              </div>

              {/* Status Alert Banner */}
              {selectedPhotoModal.location && (
                <div style={{
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: selectedPhotoModal.status === 'On-site' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                  border: `1px solid ${selectedPhotoModal.status === 'On-site' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1rem'
                }}>
                  <div>
                    <span style={{
                      color: selectedPhotoModal.status === 'On-site' ? '#34d399' : '#f87171',
                      fontWeight: 'bold',
                      display: 'block',
                      fontSize: '0.9rem'
                    }}>
                      Punch Status: {selectedPhotoModal.status}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      Trainer was {selectedPhotoModal.distance} meters away from school.
                    </span>
                  </div>
                  <span className={`badge ${selectedPhotoModal.status === 'On-site' ? 'badge-success' : 'badge-danger'}`}>
                    {selectedPhotoModal.status}
                  </span>
                </div>
              )}

              {/* Action: Open in Map */}
              {selectedPhotoModal.location && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${selectedPhotoModal.location.lat},${selectedPhotoModal.location.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                  style={{ width: '100%', textDecoration: 'none', gap: '0.5rem', display: 'flex', justifyContent: 'center' }}
                >
                  <MapPin size={16} />
                  View Exact GPS Location on Google Maps
                  <ExternalLink size={14} />
                </a>
              )}

            </div>
          </div>
        </div>
      )}

    </div>
  )
}
