import React, { useState, useEffect } from 'react';
import BookingForm from './components/BookingForm';
import BookingsTable from './components/BookingsTable';

export default function App() {
  const [bookings, setBookings] = useState([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [systemAlert, setSystemAlert] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchAllocations = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/allocations');
      const data = await res.json();
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error loading schedule matrix:", err);
    }
  };

  useEffect(() => {
    fetchAllocations();
  }, [refreshTrigger]);

  const triggerTableRefresh = (alertInfo) => {
    setRefreshTrigger(prev => prev + 1);
    if (alertInfo) {
      setSystemAlert(alertInfo);
      // Auto-clear alert after 8 seconds
      const timer = setTimeout(() => {
        setSystemAlert(null);
      }, 8000);
      return () => clearTimeout(timer);
    }
  };

  const handleResetSystem = async () => {
    if (!window.confirm("Are you sure you want to reset the system state? This will clear all bookings.")) return;
    setIsLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/reset', { method: 'POST' });
      const data = await res.json();
      triggerTableRefresh(data.message);
    } catch (err) {
      triggerTableRefresh('Failed to reset system data.');
    } finally {
      setIsLoading(false);
    }
  };

  // Compute stats
  const totalApproved = bookings.filter(b => b.status === 'Approved').length;
  const totalWaitlisted = bookings.filter(b => b.status === 'Waitlisted').length;
  const totalDisplaced = bookings.filter(b => b.status === 'Displaced').length;
  const uniqueVenues = new Set(bookings.filter(b => b.status === 'Approved').map(b => b.venue_name)).size;

  return (
    <div style={{ 
      maxWidth: '1500px', 
      margin: '0 auto', 
      padding: '20px', 
      height: '100vh', 
      display: 'flex', 
      flexDirection: 'column', 
      overflow: 'hidden' 
    }}>
      {/* HEADER SECTION */}
      <header style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        borderBottom: '1px solid var(--border-color)', 
        paddingBottom: '12px', 
        marginBottom: '16px' 
      }}>
        <div>
          <h1 style={{ fontSize: '26px', fontWeight: '700', background: 'linear-gradient(to right, #fff, var(--text-secondary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Campus Space Allocation Control Room
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
            Real-time priority scheduling, automatic conflict resolution, & waitlist promotion engine.
          </p>
        </div>
        <div>
          <button 
            onClick={handleResetSystem}
            disabled={isLoading}
            style={{
              padding: '8px 14px',
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              color: '#f87171',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '8px',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s',
              fontSize: '13px'
            }}
            onMouseOver={e => { e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.2)'; }}
            onMouseOut={e => { e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)'; }}
          >
            {isLoading ? 'Resetting...' : 'Reset System Data'}
          </button>
        </div>
      </header>

      {/* FLOATING SYSTEM ALERTS TOAST (TOP RIGHT) */}
      {systemAlert && (
        <div style={{ 
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 9999,
          width: '380px',
          padding: '16px 20px', 
          borderRadius: '12px', 
          backgroundColor: systemAlert.includes('bump') || systemAlert.includes('displacement') || systemAlert.includes('Cancelled') ? 'rgba(239, 68, 68, 0.95)' : 'rgba(16, 185, 129, 0.95)', 
          border: `1px solid ${systemAlert.includes('bump') || systemAlert.includes('displacement') || systemAlert.includes('Cancelled') ? 'var(--danger-border)' : 'var(--success-border)'}`,
          color: '#fff',
          fontSize: '14px',
          fontWeight: '500',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'start',
          animation: 'slideIn 0.3s ease-out',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)'
        }}>
          <span style={{ display: 'flex', alignItems: 'start', gap: '10px', paddingRight: '12px', lineHeight: '1.4' }}>
            <span style={{ fontSize: '18px' }}>
              {systemAlert.includes('bump') || systemAlert.includes('displacement') || systemAlert.includes('Cancelled') ? '⚠️' : '🎉'} 
            </span>
            <span>
              <strong>Engine Alert:</strong><br/>
              {systemAlert}
            </span>
          </span>
          <button 
            onClick={() => setSystemAlert(null)}
            style={{ 
              background: 'none', 
              border: 'none', 
              color: '#fff', 
              cursor: 'pointer', 
              fontSize: '20px', 
              lineHeight: '1',
              opacity: 0.8,
              padding: 0
            }}
            onMouseOver={e => e.currentTarget.style.opacity = 1}
            onMouseOut={e => e.currentTarget.style.opacity = 0.8}
          >
            &times;
          </button>
        </div>
      )}

      {/* KPI METRICS ROW */}
      <section style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
        gap: '16px', 
        marginBottom: '16px' 
      }}>
        <div className="glass-card" style={{ padding: '12px 18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <span style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '500' }}>Approved Bookings</span>
          <span style={{ fontSize: '26px', fontWeight: '700', color: 'var(--success)', lineHeight: '1.2' }}>{totalApproved}</span>
        </div>
        <div className="glass-card" style={{ padding: '12px 18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <span style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '500' }}>Waitlisted Requests</span>
          <span style={{ fontSize: '26px', fontWeight: '700', color: 'var(--warning)', lineHeight: '1.2' }}>{totalWaitlisted}</span>
        </div>
        <div className="glass-card" style={{ padding: '12px 18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <span style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '500' }}>Displaced Events</span>
          <span style={{ fontSize: '26px', fontWeight: '700', color: 'var(--danger)', lineHeight: '1.2' }}>{totalDisplaced}</span>
        </div>
        <div className="glass-card" style={{ padding: '12px 18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <span style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '500' }}>Active Venues</span>
          <span style={{ fontSize: '26px', fontWeight: '700', color: 'var(--primary)', lineHeight: '1.2' }}>{uniqueVenues} <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>/ 3</span></span>
        </div>
      </section>

      {/* MAIN CONTAINER */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr 2.4fr', 
        gap: '20px', 
        flex: 1, 
        minHeight: 0, 
        overflow: 'hidden' 
      }}>
        <BookingForm onBookingSuccess={triggerTableRefresh} />
        <BookingsTable bookings={bookings} onActionCompleted={triggerTableRefresh} />
      </div>
    </div>
  );
}