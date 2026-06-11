import React, { useState, useEffect, useRef } from 'react'
import { Camera, MapPin, CheckCircle, LogOut, Navigation, Upload, RefreshCw, AlertTriangle } from 'lucide-react'
import { getDistance } from '../App'
import { isFirebaseConfigured } from '../firebase'

export default function TrainerPortal({
  schools,
  trainers,
  logs,
  selectedTrainerId,
  setSelectedTrainerId,
  updateLogs,
  showToast,
  showTrainerSwitcher = true,
}) {
  const [selectedSchoolId, setSelectedSchoolId] = useState('')
  const [gpsLocation, setGpsLocation] = useState(null)
  const [gpsLoading, setGpsLoading] = useState(false)
  const [gpsError, setGpsError] = useState(null)
  
  // Camera state
  const [useWebcam, setUseWebcam] = useState(false)
  const [capturedPhoto, setCapturedPhoto] = useState(null)
  const [cameraStream, setCameraStream] = useState(null)
  
  const videoRef = useRef(null)
  const canvasRef = useRef(null)

  const activeTrainer = trainers.find((t) => t.id === selectedTrainerId)

  // Find if trainer is currently checked-in (has a log for today with checkOutTime as null)
  const currentActiveLog = logs.find(
    (l) => l.trainerId === selectedTrainerId && l.checkOutTime === null
  )

  // Fetch coordinates on load and when trainer or school changes
  useEffect(() => {
    fetchGpsLocation()
    
    // Auto-select school if trainer is already checked in
    if (currentActiveLog) {
      setSelectedSchoolId(currentActiveLog.schoolId)
      setCapturedPhoto(null)
    } else if (schools.length > 0) {
      setSelectedSchoolId(schools[0].id)
      setCapturedPhoto(null)
    }

    return () => {
      stopCamera()
    }
  }, [selectedTrainerId, currentActiveLog, schools])

  const fetchGpsLocation = () => {
    setGpsLoading(true)
    setGpsError(null)

    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser')
      setGpsLoading(false)
      return
    }

    const options = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        })
        setGpsLoading(false)
      },
      (error) => {
        console.error('Error fetching GPS:', error)
        // Provide mock fallback coordinate for testing if browser blocks geolocation
        const mockLat = 12.9592 + (Math.random() - 0.5) * 0.002
        const mockLng = 77.7444 + (Math.random() - 0.5) * 0.002
        setGpsLocation({
          lat: mockLat,
          lng: mockLng,
          accuracy: 15,
          isMocked: true
        })
        setGpsError('Could not get precise location. Using mock location for demonstration.')
        setGpsLoading(false)
      },
      options
    )
  }

  // Camera Functions
  const startCamera = async () => {
    setCapturedPhoto(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      })
      setCameraStream(stream)
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      setUseWebcam(true)
    } catch (err) {
      console.error('Failed to open camera: ', err)
      alert('Could not start live webcam. Please use the Upload/Capture file input instead.')
      setUseWebcam(false)
    }
  }

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop())
      setCameraStream(null)
    }
    setUseWebcam(false)
  }

  const capturePhotoFromWebcam = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current
      const canvas = canvasRef.current
      const context = canvas.getContext('2d')
      
      // Compress to 640x480 for localStorage efficiency
      canvas.width = 640
      canvas.height = 480
      
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8)
      setCapturedPhoto(dataUrl)
      stopCamera()
    }
  }

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        // Compress using canvas before saving
        const img = new Image()
        img.onload = () => {
          const canvas = document.createElement('canvas')
          const ctx = canvas.getContext('2d')
          canvas.width = 640
          canvas.height = 480
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
          const dataUrl = canvas.toDataURL('image/jpeg', 0.8)
          setCapturedPhoto(dataUrl)
        }
        img.src = event.target.result
      }
      reader.readAsDataURL(file)
    }
  }

  // Calculate parameters relative to selected school
  const selectedSchool = schools.find((s) => s.id === selectedSchoolId)
  let distanceFromSchool = null
  let isOnSite = false

  if (gpsLocation && selectedSchool) {
    distanceFromSchool = getDistance(
      gpsLocation.lat,
      gpsLocation.lng,
      selectedSchool.lat,
      selectedSchool.lng
    )
    isOnSite = distanceFromSchool <= selectedSchool.radius
  }

  // Form Submission Check-In
  const handleCheckIn = async () => {
    if (!selectedTrainerId) return showToast('Please select a trainer identity', 'warning')
    if (!selectedSchoolId) return showToast('Please select a target school', 'warning')
    if (!capturedPhoto) return showToast('Please capture/upload a check-in verification snapshot', 'warning')
    if (!gpsLocation) return showToast('Still syncing GPS location. Please wait...', 'warning')

    const newLog = {
      id: 'log-' + Date.now(),
      trainerId: selectedTrainerId,
      trainerName: activeTrainer.name,
      schoolId: selectedSchoolId,
      schoolName: selectedSchool.name,
      date: new Date().toISOString().split('T')[0],
      checkInTime: new Date().toISOString(),
      checkInPhoto: capturedPhoto,
      checkInLocation: { lat: gpsLocation.lat, lng: gpsLocation.lng },
      checkInDistance: Math.round(distanceFromSchool),
      checkInStatus: isOnSite ? 'On-site' : 'Off-site',
      checkOutTime: null,
      checkOutPhoto: null,
      checkOutLocation: null,
      checkOutDistance: null,
      checkOutStatus: null,
      duration: null,
    }

    const updatedLogs = [newLog, ...logs]
    await updateLogs(updatedLogs)
    setCapturedPhoto(null)
    showToast(`Checked in successfully at ${selectedSchool.name}!`, 'success')
  }

  // Form Submission Check-Out
  const handleCheckOut = async () => {
    if (!currentActiveLog) return
    if (!capturedPhoto) return showToast('Please capture/upload a check-out verification snapshot', 'warning')
    if (!gpsLocation) return showToast('Still syncing GPS location. Please wait...', 'warning')

    // Calculate duration
    const inTime = new Date(currentActiveLog.checkInTime)
    const outTime = new Date()
    const diffMs = outTime - inTime
    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60))
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
    const durationStr = `${diffHrs}h ${diffMins}m`

    const updatedLogs = logs.map((log) => {
      if (log.id === currentActiveLog.id) {
        return {
          ...log,
          checkOutTime: outTime.toISOString(),
          checkOutPhoto: capturedPhoto,
          checkOutLocation: { lat: gpsLocation.lat, lng: gpsLocation.lng },
          checkOutDistance: Math.round(distanceFromSchool),
          checkOutStatus: isOnSite ? 'On-site' : 'Off-site',
          duration: durationStr,
        }
      }
      return log
    })

    await updateLogs(updatedLogs)
    setCapturedPhoto(null)
    showToast(`Checked out successfully! Duration: ${durationStr}`, 'success')
  }

  return (
    <div className="container" style={{ maxWidth: '600px', padding: '1rem' }}>
      
      {/* Simulation Selector Bar */}
      {showTrainerSwitcher ? (
        <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="status-dot active"></span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Trainer Identity Switcher (Demo Mode)</span>
          </div>
          <select
            value={selectedTrainerId}
            onChange={(e) => setSelectedTrainerId(e.target.value)}
            className="input-field"
            disabled={!!currentActiveLog}
          >
            {trainers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.email})
              </option>
            ))}
          </select>
          {currentActiveLog && (
            <p style={{ fontSize: '0.75rem', color: 'var(--color-warning)', marginTop: '-0.25rem' }}>
              * You must check out before changing trainer identity.
            </p>
          )}
        </div>
      ) : (
        activeTrainer && (
          <div className="glass-panel" style={{ padding: '0.75rem 1rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(59, 130, 246, 0.05)', borderColor: 'var(--color-primary-glow)' }}>
            <span style={{ fontSize: '1.15rem' }}>👤</span>
            <div style={{ fontSize: '0.85rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Logged in as: </span>
              <strong style={{ color: 'var(--text-primary)' }}>{activeTrainer.name}</strong> 
              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}> ({activeTrainer.email})</span>
            </div>
          </div>
        )
      )}

      {/* Main Punching Card */}
      <div className="glass-panel trainer-card" style={{ borderLeft: `4px solid ${currentActiveLog ? 'var(--color-warning)' : 'var(--color-success)'}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {currentActiveLog ? (
              <>
                <LogOut style={{ color: 'var(--color-warning)' }} />
                Leaving School (Check Out)
              </>
            ) : (
              <>
                <CheckCircle style={{ color: 'var(--color-success)' }} />
                Reporting to School (Check In)
              </>
            )}
          </h2>
          <span className={`badge ${currentActiveLog ? 'badge-warning' : 'badge-success'}`}>
            {currentActiveLog ? 'Active Visit' : 'Ready'}
          </span>
        </div>

        {/* Selected School Info */}
        <div style={{ marginBottom: '1.25rem' }}>
          <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
            Target School
          </label>
          {currentActiveLog ? (
            <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderColor: 'var(--color-warning-glow)' }}>
              <MapPin style={{ color: 'var(--color-warning)' }} />
              <div>
                <strong style={{ display: 'block' }}>{currentActiveLog.schoolName}</strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Checked in today at {new Date(currentActiveLog.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          ) : (
            <select
              value={selectedSchoolId}
              onChange={(e) => setSelectedSchoolId(e.target.value)}
              className="input-field"
              style={{ fontSize: '1rem', fontWeight: '600' }}
            >
              {schools.map((s) => (
                <option key={s.id} value={s.id}>
                  🏫 {s.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* GPS Location Panel */}
        <div className="glass-card" style={{ marginBottom: '1.25rem', background: 'rgba(0, 0, 0, 0.2)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: '500' }}>
              <Navigation size={14} style={{ color: 'var(--color-primary)' }} />
              GPS Coordinates & Accuracy
            </span>
            <button
              onClick={fetchGpsLocation}
              disabled={gpsLoading}
              className="btn-secondary"
              style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', borderRadius: 'var(--radius-sm)' }}
            >
              <RefreshCw size={12} className={gpsLoading ? 'spin-anim' : ''} />
              {gpsLoading ? 'Syncing...' : 'Refresh'}
            </button>
          </div>

          {gpsLocation ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.25rem' }}>
                <span>Lat: <strong>{gpsLocation.lat.toFixed(6)}</strong></span>
                <span>Lng: <strong>{gpsLocation.lng.toFixed(6)}</strong></span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                <span>Accuracy: ±{Math.round(gpsLocation.accuracy)}m</span>
                {gpsLocation.isMocked && (
                  <span style={{ color: 'var(--color-warning)', fontWeight: 'bold' }}>Simulation Active</span>
                )}
              </div>

              {/* Distance Display & Verification Banner */}
              {selectedSchool && distanceFromSchool !== null && (
                <div className="verification-banner" style={{
                  marginTop: '0.75rem',
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: isOnSite ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                  borderLeft: `3px solid ${isOnSite ? 'var(--color-success)' : 'var(--color-danger)'}`
                }}>
                  {isOnSite ? (
                    <span style={{ fontSize: '0.8rem', color: '#34d399', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <CheckCircle size={14} />
                      Location verified: {Math.round(distanceFromSchool)}m away (within {selectedSchool.radius}m fence)
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.8rem', color: '#f87171', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <AlertTriangle size={14} />
                      Warning: You are {distanceFromSchool > 1000 ? `${(distanceFromSchool/1000).toFixed(2)} km` : `${Math.round(distanceFromSchool)}m`} away. Attendance will flag as Off-site!
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center', padding: '0.5rem 0' }}>
              {gpsError || 'Initializing location services...'}
            </p>
          )}
        </div>

        {/* Camera / Photo Capture Panel */}
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
            Snapshot Verification
          </label>
          
          {/* Photo Frame */}
          <div style={{
            width: '100%',
            height: '220px',
            backgroundColor: '#070a13',
            borderRadius: 'var(--radius-md)',
            border: '1px dashed var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            overflow: 'hidden',
            position: 'relative'
          }}>
            {/* 1. Live camera preview */}
            {useWebcam && !capturedPhoto && (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            )}

            {/* 2. Display captured photo */}
            {capturedPhoto && (
              <img
                src={capturedPhoto}
                alt="Captured attendance verification"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            )}

            {/* 3. Empty placeholder view */}
            {!useWebcam && !capturedPhoto && (
              <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-muted)' }}>
                <Camera size={40} style={{ opacity: 0.3, marginBottom: '0.5rem' }} />
                <p style={{ fontSize: '0.8rem' }}>No verification photo taken yet</p>
              </div>
            )}
            
            {/* Floating button actions on frame */}
            {useWebcam && (
              <button
                onClick={capturePhotoFromWebcam}
                className="btn-primary"
                style={{ position: 'absolute', bottom: '10px', left: '50%', transform: 'translateX(-50%)', padding: '0.5rem 1rem', fontSize: '0.8rem' }}
              >
                Capture Snapshot
              </button>
            )}
          </div>

          {/* Photo capturing controllers */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
            {useWebcam ? (
              <button onClick={stopCamera} className="btn-secondary" style={{ gridColumn: 'span 2' }}>
                Cancel Camera
              </button>
            ) : (
              <>
                <button onClick={startCamera} className="btn-secondary" style={{ fontSize: '0.85rem' }}>
                  <Camera size={16} />
                  Start Camera
                </button>

                <label className="btn-secondary" style={{ cursor: 'pointer', fontSize: '0.85rem' }}>
                  <Upload size={16} />
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileUpload}
                    style={{ display: 'none' }}
                  />
                </label>
              </>
            )}
          </div>
        </div>

        {/* Hidden canvas for image scaling */}
        <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>

        {/* Submission Button */}
        {currentActiveLog ? (
          <button
            onClick={handleCheckOut}
            className="btn-danger"
            disabled={!capturedPhoto || !gpsLocation}
            style={{ width: '100%', padding: '0.9rem', fontSize: '1.05rem', fontWeight: 'bold' }}
          >
            <LogOut size={20} />
            Punch Check-Out
          </button>
        ) : (
          <button
            onClick={handleCheckIn}
            className="btn-primary"
            disabled={!capturedPhoto || !gpsLocation}
            style={{ width: '100%', padding: '0.9rem', fontSize: '1.05rem', fontWeight: 'bold' }}
          >
            <CheckCircle size={20} />
            Punch Check-In
          </button>
        )}
      </div>

      {/* Embedded CSS for keyframes */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .spin-anim {
          animation: spin 1s linear infinite;
        }
      `}} />

    </div>
  )
}
