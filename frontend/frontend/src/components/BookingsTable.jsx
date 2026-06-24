import React, { useState } from 'react';

export default function BookingsTable({ bookings, onActionCompleted }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [venueFilter, setVenueFilter] = useState('All');
    const [statusFilter, setStatusFilter] = useState('All');

    const handleCancelBooking = async (id, eventName) => {
        if (!window.confirm(`Are you sure you want to cancel the event "${eventName}"?`)) return;

        try {
            const res = await fetch(`http://localhost:5000/api/bookings/${id}`, {
                method: 'DELETE'
            });
            const data = await res.json();
            onActionCompleted(data.message);
        } catch (error) {
            console.error("Error cancelling booking:", error);
            alert("Failed to cancel booking.");
        }
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case 'Approved': 
                return { 
                    color: '#86efac', 
                    backgroundColor: 'var(--success-bg)', 
                    border: '1px solid var(--success-border)',
                    padding: '4px 10px', 
                    borderRadius: '20px', 
                    fontWeight: '600',
                    fontSize: '12px',
                    display: 'inline-block'
                };
            case 'Waitlisted': 
                return { 
                    color: '#fde047', 
                    backgroundColor: 'var(--warning-bg)', 
                    border: '1px solid var(--warning-border)',
                    padding: '4px 10px', 
                    borderRadius: '20px',
                    fontWeight: '500',
                    fontSize: '12px',
                    display: 'inline-block'
                };
            case 'Displaced': 
                return { 
                    color: '#fca5a5', 
                    backgroundColor: 'var(--danger-bg)', 
                    border: '1px solid var(--danger-border)',
                    padding: '4px 10px', 
                    borderRadius: '20px',
                    fontSize: '12px',
                    textDecoration: 'line-through',
                    display: 'inline-block'
                };
            default: 
                return { 
                    color: 'var(--text-secondary)', 
                    backgroundColor: 'rgba(255,255,255,0.05)', 
                    border: '1px solid var(--border-color)',
                    padding: '4px 10px', 
                    borderRadius: '20px',
                    fontSize: '12px',
                    display: 'inline-block'
                };
        }
    };

    // Filter Logic
    const filteredBookings = bookings.filter(b => {
        const matchesSearch = b.event_name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesVenue = venueFilter === 'All' || b.venue_name === venueFilter;
        const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
        return matchesSearch && matchesVenue && matchesStatus;
    });

    return (
        <div className="glass-card" style={{ padding: '16px 20px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '15px' }}>
                <h3 style={{ margin: 0, color: '#fff', fontSize: '16px' }}>
                    Live System Allocation Status Matrix
                </h3>
            </div>

            {/* FILTER CONTROLS BAR */}
            <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', 
                gap: '10px', 
                marginBottom: '12px',
                padding: '12px',
                backgroundColor: 'rgba(255,255,255,0.02)',
                borderRadius: '8px',
                border: '1px solid var(--border-color)'
            }}>
                {/* Search Input */}
                <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '3px', fontWeight: '500' }}>Search Event</label>
                    <input 
                        type="text" 
                        placeholder="Search event title..." 
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        style={{
                            width: '100%',
                            padding: '6px 10px',
                            backgroundColor: 'rgba(0,0,0,0.2)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '6px',
                            color: '#fff',
                            fontSize: '12.5px',
                            outline: 'none'
                        }}
                    />
                </div>

                {/* Venue Filter */}
                <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '3px', fontWeight: '500' }}>Filter Venue</label>
                    <select 
                        value={venueFilter}
                        onChange={e => setVenueFilter(e.target.value)}
                        style={{
                            width: '100%',
                            padding: '6px 10px',
                            backgroundColor: 'rgba(0,0,0,0.2)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '6px',
                            color: '#fff',
                            fontSize: '12.5px',
                            outline: 'none'
                        }}
                    >
                        <option value="All" style={{ background: '#111827' }}>All Venues</option>
                        <option value="Main Auditorium" style={{ background: '#111827' }}>Main Auditorium</option>
                        <option value="Seminar Room A" style={{ background: '#111827' }}>Seminar Room A</option>
                        <option value="Computing Lab 3" style={{ background: '#111827' }}>Computing Lab 3</option>
                    </select>
                </div>

                {/* Status Filter */}
                <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '3px', fontWeight: '500' }}>Filter Status</label>
                    <select 
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value)}
                        style={{
                            width: '100%',
                            padding: '6px 10px',
                            backgroundColor: 'rgba(0,0,0,0.2)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '6px',
                            color: '#fff',
                            fontSize: '12.5px',
                            outline: 'none'
                        }}
                    >
                        <option value="All" style={{ background: '#111827' }}>All Statuses</option>
                        <option value="Approved" style={{ background: '#111827' }}>Approved</option>
                        <option value="Waitlisted" style={{ background: '#111827' }}>Waitlisted</option>
                        <option value="Displaced" style={{ background: '#111827' }}>Displaced</option>
                    </select>
                </div>
            </div>

            {/* TABLE SECTION */}
            {filteredBookings.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)', borderRadius: '12px', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <p style={{ fontStyle: 'italic', fontSize: '13px' }}>No schedule records matching filters loaded.</p>
                </div>
            ) : (
                <div style={{ flex: 1, overflowY: 'auto', overflowX: 'auto', minHeight: 0, position: 'relative' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                                <th style={{ padding: '10px 8px', color: 'var(--text-secondary)', fontWeight: '600', position: 'sticky', top: 0, backgroundColor: '#13192f', zIndex: 10 }}>Venue</th>
                                <th style={{ padding: '10px 8px', color: 'var(--text-secondary)', fontWeight: '600', position: 'sticky', top: 0, backgroundColor: '#13192f', zIndex: 10 }}>Event Label</th>
                                <th style={{ padding: '10px 8px', color: 'var(--text-secondary)', fontWeight: '600', position: 'sticky', top: 0, backgroundColor: '#13192f', zIndex: 10 }}>Priority</th>
                                <th style={{ padding: '10px 8px', color: 'var(--text-secondary)', fontWeight: '600', position: 'sticky', top: 0, backgroundColor: '#13192f', zIndex: 10 }}>Time Slots</th>
                                <th style={{ padding: '10px 8px', color: 'var(--text-secondary)', fontWeight: '600', position: 'sticky', top: 0, backgroundColor: '#13192f', zIndex: 10 }}>Allocation Status</th>
                                <th style={{ padding: '10px 8px', color: 'var(--text-secondary)', fontWeight: '600', position: 'sticky', top: 0, backgroundColor: '#13192f', zIndex: 10, textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredBookings.map((b) => (
                                <tr key={b.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', transition: 'background-color 0.2s' }} onMouseOver={e => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.01)'} onMouseOut={e => e.currentTarget.style.backgroundColor = 'transparent'}>
                                    <td style={{ padding: '10px 8px', fontWeight: '500', color: '#fff' }}>{b.venue_name}</td>
                                    <td style={{ padding: '10px 8px', color: 'var(--text-primary)' }}>{b.event_name}</td>
                                    <td style={{ padding: '10px 8px' }}>
                                        <span style={{ 
                                            fontSize: '11.5px', 
                                            color: b.priority === 'High' ? '#fca5a5' : b.priority === 'Medium' ? '#93c5fd' : '#d1d5db',
                                            fontWeight: '500'
                                        }}>
                                            {b.priority}
                                        </span>
                                    </td>
                                    <td style={{ padding: '10px 8px', fontSize: '11.5px', color: 'var(--text-secondary)', lineHeight: '1.3' }}>
                                        {new Date(b.start_time).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' })}
                                        <br/>
                                        <span style={{ color: 'var(--text-muted)' }}>to</span>
                                        <br/>
                                        {new Date(b.end_time).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' })}
                                    </td>
                                    <td style={{ padding: '10px 8px' }}>
                                        <span style={getStatusStyle(b.status)}>{b.status}</span>
                                    </td>
                                    <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                                        <button 
                                            onClick={() => handleCancelBooking(b.id, b.event_name)}
                                            style={{
                                                padding: '4px 10px',
                                                backgroundColor: 'rgba(239, 68, 68, 0.06)',
                                                border: '1px solid rgba(239, 68, 68, 0.2)',
                                                color: '#f87171',
                                                borderRadius: '6px',
                                                cursor: 'pointer',
                                                fontSize: '11.5px',
                                                fontWeight: '500',
                                                transition: 'all 0.2s'
                                            }}
                                            onMouseOver={e => { e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.15)'; e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.4)'; }}
                                            onMouseOut={e => { e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.06)'; e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.2)'; }}
                                        >
                                            Cancel
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}