import React, { useState } from 'react';

export default function BookingForm({ onBookingSuccess }) {
    const [formData, setFormData] = useState({
        venue_id: '1',
        event_name: '',
        priority: 'Medium',
        start_time: '',
        end_time: ''
    });
    const [statusMessage, setStatusMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Front-end Validations
        if (!formData.event_name.trim()) {
            setStatusMessage('⚠️ Event Title is required.');
            return;
        }

        const start = new Date(formData.start_time);
        const end = new Date(formData.end_time);

        if (end <= start) {
            setStatusMessage('⚠️ End timeline must be strictly after the start timeline.');
            return;
        }

        const now = new Date();
        if (start < new Date(now.getTime() - 60000)) {
            setStatusMessage('⚠️ Cannot reserve slots in the past.');
            return;
        }

        setStatusMessage('Evaluating allocation rules...');
        setIsSubmitting(true);
        
        try {
            const response = await fetch('http://localhost:5000/api/request-booking', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            const data = await response.json();
            
            if (response.ok) {
                onBookingSuccess(`${data.message}`); 
                setFormData({ ...formData, event_name: '' }); // Clear field for next entry
                setStatusMessage('');
            } else {
                setStatusMessage(`❌ Error: ${data.error || 'Server rejected allocation request.'}`);
            }
        } catch (error) {
            setStatusMessage('❌ Error connecting to back-end execution engine.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="glass-card" style={{ padding: '16px 20px', height: '100%', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
            <h3 style={{ marginTop: 0, marginBottom: '12px', color: '#fff', fontSize: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                Submit Event Request
            </h3>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                <div>
                    <label style={{ display: 'block', fontWeight: '500', marginBottom: '4px', fontSize: '13px', color: 'var(--text-secondary)' }}>Target Venue</label>
                    <select 
                        style={{ 
                            width: '100%', 
                            padding: '8px 10px', 
                            backgroundColor: 'rgba(255,255,255,0.04)', 
                            border: '1px solid var(--border-color)', 
                            borderRadius: '6px', 
                            color: '#fff', 
                            outline: 'none',
                            fontSize: '13px'
                        }} 
                        value={formData.venue_id} 
                        onChange={e => setFormData({...formData, venue_id: e.target.value})}
                    >
                        <option value="1" style={{ background: '#111827' }}>Main Auditorium (Cap: 500)</option>
                        <option value="2" style={{ background: '#111827' }}>Seminar Room A (Cap: 60)</option>
                        <option value="3" style={{ background: '#111827' }}>Computing Lab 3 (Cap: 35)</option>
                    </select>
                </div>

                <div>
                    <label style={{ display: 'block', fontWeight: '500', marginBottom: '4px', fontSize: '13px', color: 'var(--text-secondary)' }}>Event Title</label>
                    <input 
                        type="text" 
                        style={{ 
                            width: '100%', 
                            padding: '8px 10px', 
                            backgroundColor: 'rgba(255,255,255,0.04)', 
                            border: '1px solid var(--border-color)', 
                            borderRadius: '6px', 
                            color: '#fff', 
                            outline: 'none',
                            fontSize: '13px'
                        }} 
                        required 
                        placeholder="e.g., Guest Lecture" 
                        value={formData.event_name} 
                        onChange={e => setFormData({...formData, event_name: e.target.value})} 
                    />
                </div>

                <div>
                    <label style={{ display: 'block', fontWeight: '500', marginBottom: '4px', fontSize: '13px', color: 'var(--text-secondary)' }}>Priority Tier</label>
                    <select 
                        style={{ 
                            width: '100%', 
                            padding: '8px 10px', 
                            backgroundColor: 'rgba(255,255,255,0.04)', 
                            border: '1px solid var(--border-color)', 
                            borderRadius: '6px', 
                            color: '#fff', 
                            outline: 'none',
                            fontSize: '13px'
                        }} 
                        value={formData.priority} 
                        onChange={e => setFormData({...formData, priority: e.target.value})}
                    >
                        <option value="High" style={{ background: '#111827' }}>High (Seminars / Official)</option>
                        <option value="Medium" style={{ background: '#111827' }}>Medium (Club Events)</option>
                        <option value="Low" style={{ background: '#111827' }}>Low (External Workshops)</option>
                    </select>
                </div>

                <div>
                    <label style={{ display: 'block', fontWeight: '500', marginBottom: '4px', fontSize: '13px', color: 'var(--text-secondary)' }}>Start Timeline</label>
                    <input 
                        type="datetime-local" 
                        style={{ 
                            width: '100%', 
                            padding: '8px 10px', 
                            backgroundColor: 'rgba(255,255,255,0.04)', 
                            border: '1px solid var(--border-color)', 
                            borderRadius: '6px', 
                            color: '#fff', 
                            outline: 'none',
                            fontSize: '13px'
                        }} 
                        required 
                        value={formData.start_time} 
                        onChange={e => setFormData({...formData, start_time: e.target.value})} 
                    />
                </div>

                <div>
                    <label style={{ display: 'block', fontWeight: '500', marginBottom: '4px', fontSize: '13px', color: 'var(--text-secondary)' }}>End Timeline</label>
                    <input 
                        type="datetime-local" 
                        style={{ 
                            width: '100%', 
                            padding: '8px 10px', 
                            backgroundColor: 'rgba(255,255,255,0.04)', 
                            border: '1px solid var(--border-color)', 
                            borderRadius: '6px', 
                            color: '#fff', 
                            outline: 'none',
                            fontSize: '13px'
                        }} 
                        required 
                        value={formData.end_time} 
                        onChange={e => setFormData({...formData, end_time: e.target.value})} 
                    />
                </div>

                <button 
                    type="submit" 
                    disabled={isSubmitting}
                    style={{ 
                        padding: '10px', 
                        backgroundColor: 'var(--primary)', 
                        color: 'white', 
                        border: 'none', 
                        borderRadius: '6px', 
                        fontWeight: '600', 
                        cursor: 'pointer',
                        fontSize: '13px',
                        transition: 'all 0.2s',
                        boxShadow: '0 4px 12px var(--primary-glow)',
                        marginTop: '4px'
                    }}
                    onMouseOver={e => { if(!isSubmitting) e.currentTarget.style.backgroundColor = 'var(--primary-hover)'; }}
                    onMouseOut={e => { if(!isSubmitting) e.currentTarget.style.backgroundColor = 'var(--primary)'; }}
                >
                    {isSubmitting ? 'Processing Allocation...' : 'Process Allocation'}
                </button>
            </form>
            {statusMessage && (
                <div style={{ 
                    marginTop: '10px', 
                    padding: '8px 12px', 
                    borderRadius: '6px', 
                    backgroundColor: statusMessage.includes('❌') || statusMessage.includes('⚠️') ? 'rgba(239, 68, 68, 0.08)' : 'rgba(59, 130, 246, 0.08)', 
                    border: `1px solid ${statusMessage.includes('❌') || statusMessage.includes('⚠️') ? 'rgba(239, 68, 68, 0.2)' : 'rgba(59, 130, 246, 0.2)'}`,
                    color: statusMessage.includes('❌') || statusMessage.includes('⚠️') ? '#fca5a5' : '#93c5fd',
                    fontSize: '12px',
                    fontWeight: '500',
                    lineHeight: '1.4'
                }}>
                    {statusMessage}
                </div>
            )}
        </div>
    );
}