import React, { useState } from 'react'
import { User, Shield, Lock, Eye, EyeOff, CheckCircle } from 'lucide-react'
import { auth, isFirebaseConfigured } from '../firebase'
import { signInWithEmailAndPassword } from 'firebase/auth'

const ALLOWED_ADMIN_EMAILS = import.meta.env.VITE_ALLOWED_ADMIN_EMAILS
  ? import.meta.env.VITE_ALLOWED_ADMIN_EMAILS.split(',').map(email => email.trim().toLowerCase())
  : ['admin1@renvix.com', 'admin2@renvix.com', 'admin3@renvix.com']


const checkPasswordStrength = (pwd) => {
  if (!pwd) return { score: 0, label: 'No Password Entered', color: 'transparent', width: '0%' }
  let score = 0
  if (pwd.length >= 8) score++
  if (/[A-Z]/.test(pwd)) score++
  if (/[0-9]/.test(pwd)) score++
  if (/[^A-Za-z0-9]/.test(pwd)) score++

  const labels = ['Too Weak', 'Weak', 'Fair', 'Strong']
  const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e']
  const widths = ['25%', '50%', '75%', '100%']

  return {
    score,
    label: labels[score - 1] || 'Too Weak',
    color: colors[score - 1] || '#ef4444',
    width: widths[score - 1] || '25%'
  }
}

export default function LoginScreen({ trainers, onLogin, showToast }) {
  const [role, setRole] = useState('trainer') // 'trainer' or 'admin'
  const [selectedTrainerId, setSelectedTrainerId] = useState(trainers[0]?.id || '')
  const [trainerPassword, setTrainerPassword] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const handleTrainerLogin = (e) => {
    e.preventDefault()
    setError('')

    const trainer = trainers.find((t) => t.id === selectedTrainerId)
    if (!trainer) {
      setError('Invalid trainer profile selected.')
      return
    }

    const correctPassword = trainer.password || 'pass123'
    if (trainerPassword === correctPassword) {
      showToast(`Welcome back, ${trainer.name}!`, 'success')
      onLogin({
        role: 'trainer',
        id: trainer.id,
        name: trainer.name,
        email: trainer.email,
      })
    } else {
      setError('Incorrect password. Please try again.')
      showToast('Incorrect credentials', 'error')
    }
  }

  const handleAdminLogin = async (e) => {
    e.preventDefault()
    setError('')

    const emailLower = adminEmail.toLowerCase().trim()
    
    // Security check: Only allow the three specific admin accounts
    if (!ALLOWED_ADMIN_EMAILS.includes(emailLower)) {
      setError('Access Denied. This email is not registered as a system administrator.')
      showToast('Unauthorized admin email', 'error')
      return
    }

    if (isFirebaseConfigured) {
      try {
        const userCredential = await signInWithEmailAndPassword(auth, emailLower, adminPassword)
        const firebaseUser = userCredential.user
        showToast('Administrator session established securely via Firebase', 'success')
        onLogin({
          role: 'admin',
          id: firebaseUser.uid,
          name: firebaseUser.email.split('@')[0],
          email: firebaseUser.email,
        })
      } catch (err) {
        console.error("Firebase admin auth failed:", err)
        setError('Authentication failed. Please verify admin email and password.')
        showToast('Authentication failed', 'error')
      }
    } else {
      const mockAdmins = {
        'admin1@renvix.com': 'Admin1@Renvix#2026',
        'admin2@renvix.com': 'Admin2@Renvix#2026',
        'admin3@renvix.com': 'Admin3@Renvix#2026'
      }

      if (ALLOWED_ADMIN_EMAILS.includes(emailLower)) {
        const expectedPassword = mockAdmins[emailLower] || 'Admin@Renvix#2026'
        if (adminPassword === expectedPassword) {
          showToast('Mock Administrator session established (Offline Fallback)', 'success')
          onLogin({
            role: 'admin',
            id: 'admin-mock-' + emailLower.split('@')[0],
            name: 'Admin (' + emailLower.split('@')[0] + ')',
            email: emailLower,
          })
        } else {
          setError('Incorrect mock admin password.')
          showToast('Unauthorized admin credentials', 'error')
        }
      } else {
        setError('Incorrect mock admin email or password.')
        showToast('Unauthorized admin credentials', 'error')
      }
    }
  }

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '80vh',
      padding: '1.5rem',
    }}>
      <div className="glass-panel" style={{
        maxWidth: '440px',
        width: '100%',
        padding: '2rem 1.75rem',
        boxShadow: 'var(--shadow-lg)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)'
      }}>
        {/* Header Branding */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            display: 'inline-flex',
            background: 'linear-gradient(135deg, #3b82f6, #10b981)',
            padding: '0.75rem',
            borderRadius: 'var(--radius-md)',
            color: 'white',
            fontWeight: 'bold',
            marginBottom: '0.75rem',
            fontSize: '1.5rem',
            boxShadow: 'var(--shadow-glow)'
          }}>
            📍
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '800', fontFamily: 'var(--font-heading)', margin: 0 }}>
            Attendance Login
          </h2>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Please select your portal role to authenticate.
          </p>
        </div>

        {/* Tab switcher */}
        <div style={{
          display: 'flex',
          background: 'rgba(0, 0, 0, 0.4)',
          padding: '0.25rem',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)',
          marginBottom: '1.75rem'
        }}>
          <button
            onClick={() => {
              setRole('trainer')
              setError('')
            }}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.35rem',
              padding: '0.6rem',
              border: 'none',
              background: role === 'trainer' ? 'var(--color-primary)' : 'transparent',
              color: role === 'trainer' ? 'white' : 'var(--text-secondary)',
              borderRadius: 'calc(var(--radius-md) - 2px)',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '0.85rem',
              transition: 'all 0.2s ease'
            }}
          >
            <User size={15} />
            Trainer Portal
          </button>
          <button
            onClick={() => {
              setRole('admin')
              setError('')
            }}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.35rem',
              padding: '0.6rem',
              border: 'none',
              background: role === 'admin' ? 'var(--color-primary)' : 'transparent',
              color: role === 'admin' ? 'white' : 'var(--text-secondary)',
              borderRadius: 'calc(var(--radius-md) - 2px)',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '0.85rem',
              transition: 'all 0.2s ease'
            }}
          >
            <Shield size={15} />
            Admin Dashboard
          </button>
        </div>

        {/* Form panel */}
        {role === 'trainer' ? (
          <form onSubmit={handleTrainerLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Trainer Selection */}
            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem', fontWeight: '500' }}>
                Select Your Name
              </label>
              <select
                value={selectedTrainerId}
                onChange={(e) => setSelectedTrainerId(e.target.value)}
                className="input-field"
                style={{ fontSize: '0.95rem', fontWeight: '500' }}
              >
                {trainers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.email})
                  </option>
                ))}
              </select>
            </div>

            {/* Trainer Password */}
            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem', fontWeight: '500' }}>
                Enter Password
              </label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="e.g. pass123"
                  className="input-field"
                  value={trainerPassword}
                  onChange={(e) => setTrainerPassword(e.target.value)}
                  style={{ paddingLeft: '2.5rem', paddingRight: '2.5rem' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.25rem' }}>
                * Default seed trainers password: <strong>pass123</strong>
              </span>
            </div>

            {/* Error Message */}
            {error && (
              <p style={{ color: 'var(--color-danger)', fontSize: '0.8rem', margin: 0, fontWeight: '500' }}>
                ⚠️ {error}
              </p>
            )}

            {/* Submit */}
            <button type="submit" className="btn-primary" style={{ width: '100%', padding: '0.8rem', marginTop: '0.5rem', gap: '0.5rem' }}>
              <CheckCircle size={16} /> Verify and Log In
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdminLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Admin Email */}
            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem', fontWeight: '500' }}>
                Admin Email Address
              </label>
              <input
                type="email"
                placeholder="e.g. admin1@renvix.com"
                className="input-field"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                required
              />
            </div>

            {/* Admin Password */}
            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem', fontWeight: '500' }}>
                Password / Passkey
              </label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter admin password"
                  className="input-field"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  style={{ paddingLeft: '2.5rem', paddingRight: '2.5rem' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Dynamic Password Strength Indicator */}
              {adminPassword && (
                <div style={{
                  marginTop: '0.5rem',
                  padding: '0.5rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--border-color)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Security Strength:</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: 'bold', color: checkPasswordStrength(adminPassword).color }}>
                      {checkPasswordStrength(adminPassword).label}
                    </span>
                  </div>
                  <div style={{ height: '4px', width: '100%', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
                    <div style={{
                      height: '100%',
                      width: checkPasswordStrength(adminPassword).width,
                      background: checkPasswordStrength(adminPassword).color,
                      transition: 'width 0.3s ease'
                    }} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.25rem', marginTop: '0.4rem' }}>
                    <span style={{ fontSize: '0.62rem', color: adminPassword.length >= 8 ? 'var(--color-success)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      {adminPassword.length >= 8 ? '✓' : '•'} 8+ chars
                    </span>
                    <span style={{ fontSize: '0.62rem', color: /[A-Z]/.test(adminPassword) ? 'var(--color-success)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      {/[A-Z]/.test(adminPassword) ? '✓' : '•'} Uppercase
                    </span>
                    <span style={{ fontSize: '0.62rem', color: /[0-9]/.test(adminPassword) ? 'var(--color-success)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      {/[0-9]/.test(adminPassword) ? '✓' : '•'} Number
                    </span>
                    <span style={{ fontSize: '0.62rem', color: /[^A-Za-z0-9]/.test(adminPassword) ? 'var(--color-success)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      {/[^A-Za-z0-9]/.test(adminPassword) ? '✓' : '•'} Special symbol
                    </span>
                  </div>
                </div>
              )}

              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.6rem', lineHeight: '1.4' }}>
                🔒 <strong>Production Security</strong>: Add these 3 accounts to Firebase Auth Users console with strong passwords.
                <br />
                🔑 <strong>Offline Fallback logins</strong>:
                <br />
                • <code>admin1@renvix.com</code> (Pass: <code>Admin1@Renvix#2026</code>)
                <br />
                • <code>admin2@renvix.com</code> (Pass: <code>Admin2@Renvix#2026</code>)
                <br />
                • <code>admin3@renvix.com</code> (Pass: <code>Admin3@Renvix#2026</code>)
              </span>
            </div>

            {/* Error Message */}
            {error && (
              <p style={{ color: 'var(--color-danger)', fontSize: '0.8rem', margin: 0, fontWeight: '500' }}>
                ⚠️ {error}
              </p>
            )}

            {/* Submit */}
            <button type="submit" className="btn-primary" style={{ width: '100%', padding: '0.8rem', marginTop: '0.5rem', gap: '0.5rem' }}>
              <CheckCircle size={16} /> Verify and Access
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
