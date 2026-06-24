const express = require('express');
const router = express.Router();
const db = require('../config/db'); // Database pool

// POST: Request a venue booking with automated priority allocation & alternative matching
router.post('/request-booking', async (req, res) => {
    const { venue_id, event_name, priority, start_time, end_time } = req.body;

    // 1. Input Validation
    if (!venue_id || !event_name || !priority || !start_time || !end_time) {
        return res.status(400).json({ error: 'All fields (venue_id, event_name, priority, start_time, end_time) are required.' });
    }

    if (typeof event_name !== 'string' || event_name.trim() === '') {
        return res.status(400).json({ error: 'Event title must be a non-empty string.' });
    }

    const start = new Date(start_time);
    const end = new Date(end_time);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return res.status(400).json({ error: 'Invalid date/time format.' });
    }

    if (end <= start) {
        return res.status(400).json({ error: 'End timeline must be strictly after the start timeline.' });
    }

    const now = new Date();
    // Allow a small 1-minute buffer for form submission delays
    if (start.getTime() < now.getTime() - 60000) {
        return res.status(400).json({ error: 'Cannot book slots in the past.' });
    }

    const priorityWeights = { 'High': 3, 'Medium': 2, 'Low': 1 };
    const incomingWeight = priorityWeights[priority];
    if (!incomingWeight) {
        return res.status(400).json({ error: 'Invalid priority tier. Must be High, Medium, or Low.' });
    }

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        // Check if target venue exists
        const [venues] = await conn.query('SELECT * FROM venues WHERE id = ?', [venue_id]);
        if (venues.length === 0) {
            await conn.rollback();
            return res.status(404).json({ error: 'Target venue not found.' });
        }

        // 2. Check for overlapping APPROVED bookings (lock for write concurrency)
        const [conflicts] = await conn.query(
            `SELECT * FROM bookings 
             WHERE venue_id = ? 
               AND status = 'Approved'
               AND start_time < ? 
               AND end_time > ?
             FOR UPDATE`,
            [venue_id, end_time, start_time]
        );

        // Scenario A: No conflict -> Approve immediately
        if (conflicts.length === 0) {
            const [result] = await conn.query(
                `INSERT INTO bookings (venue_id, event_name, priority, start_time, end_time, status) 
                 VALUES (?, ?, ?, ?, ?, 'Approved')`,
                [venue_id, event_name.trim(), priority, start_time, end_time]
            );
            await conn.commit();
            return res.json({ 
                status: 'Approved', 
                message: `Venue booked successfully! Approved "${event_name.trim()}" for the requested slot.`, 
                bookingId: result.insertId 
            });
        }

        // Scenario B: Conflict exists -> Evaluate priorities
        // Incoming event must have strictly higher priority than ALL conflicting events to bump them
        const maxExistingWeight = Math.max(...conflicts.map(c => priorityWeights[c.priority] || 0));

        if (incomingWeight > maxExistingWeight) {
            const displacedIds = conflicts.map(c => c.id);

            // Step B1: Displace all conflicting bookings
            await conn.query(
                `UPDATE bookings SET status = 'Displaced' WHERE id IN (?)`,
                [displacedIds]
            );

            // Step B2: Approve the incoming high-priority booking
            const [result] = await conn.query(
                `INSERT INTO bookings (venue_id, event_name, priority, start_time, end_time, status) 
                 VALUES (?, ?, ?, ?, ?, 'Approved')`,
                [venue_id, event_name.trim(), priority, start_time, end_time]
            );

            await conn.commit();

            const bumpedNames = conflicts.map(c => `"${c.event_name}"`).join(', ');
            return res.json({
                status: 'Approved',
                message: `Priority displacement! Approving higher-priority event "${event_name.trim()}" and bumping ${bumpedNames}.`,
                bookingId: result.insertId,
                displacedEventIds: displacedIds
            });

        } else {
            // Incoming event has lower or equal priority -> Add to Waitlist
            // Also, query completely vacant alternative venues during this slot
            const [alternatives] = await conn.query(
                `SELECT * FROM venues 
                 WHERE id != ? 
                   AND id NOT IN (
                       SELECT venue_id FROM bookings 
                       WHERE status = 'Approved' 
                         AND start_time < ? 
                         AND end_time > ?
                   )`,
                [venue_id, end_time, start_time]
            );

            // Add incoming booking to Waitlist
            const [result] = await conn.query(
                `INSERT INTO bookings (venue_id, event_name, priority, start_time, end_time, status) 
                 VALUES (?, ?, ?, ?, ?, 'Waitlisted')`,
                [venue_id, event_name.trim(), priority, start_time, end_time]
            );

            await conn.commit();

            const conflictNames = conflicts.map(c => `"${c.event_name}"`).join(', ');
            if (alternatives.length > 0) {
                return res.json({
                    status: 'Waitlisted',
                    message: `Conflict detected with ${conflictNames}. Added to waitlist. 💡 Suggestion: Try booking "${alternatives[0].name}" instead, it is currently free!`,
                    bookingId: result.insertId
                });
            }

            return res.json({
                status: 'Waitlisted',
                message: `Conflict detected with ${conflictNames}. Added to waitlist (No alternative spaces available).`,
                bookingId: result.insertId
            });
        }

    } catch (error) {
        await conn.rollback();
        console.error('Booking request transaction failed:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    } finally {
        conn.release();
    }
});

// GET: Fetch all active allocations in the system
router.get('/allocations', async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT b.*, v.name as venue_name 
             FROM bookings b 
             JOIN venues v ON b.venue_id = v.id 
             ORDER BY b.start_time ASC, b.id DESC`
        );
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE: Cancel a booking and run automated waitlist promotion
router.delete('/bookings/:id', async (req, res) => {
    const { id } = req.params;

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        // Check if booking exists
        const [bookings] = await conn.query('SELECT * FROM bookings WHERE id = ? FOR UPDATE', [id]);
        if (bookings.length === 0) {
            await conn.rollback();
            return res.status(404).json({ error: 'Booking not found.' });
        }

        const cancelledBooking = bookings[0];

        // Delete the booking
        await conn.query('DELETE FROM bookings WHERE id = ?', [id]);

        let promotionMessages = [];

        // If the cancelled booking was approved, try to promote waitlisted items on the same venue
        if (cancelledBooking.status === 'Approved') {
            const venueId = cancelledBooking.venue_id;

            // Fetch waitlisted bookings for this venue, sorted by priority (High -> Medium -> Low), then FIFO
            const [waitlisted] = await conn.query(
                `SELECT * FROM bookings 
                 WHERE venue_id = ? AND status = 'Waitlisted' 
                 ORDER BY 
                   CASE priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 WHEN 'Low' THEN 3 ELSE 4 END ASC,
                   id ASC 
                 FOR UPDATE`,
                [venueId]
            );

            // Evaluate each waitlisted booking
            for (const waitItem of waitlisted) {
                // Check if this item conflicts with any currently approved bookings
                const [conflicts] = await conn.query(
                    `SELECT * FROM bookings 
                     WHERE venue_id = ? 
                       AND status = 'Approved' 
                       AND start_time < ? 
                       AND end_time > ?`,
                    [venueId, waitItem.end_time, waitItem.start_time]
                );

                if (conflicts.length === 0) {
                    // Promote to Approved
                    await conn.query(
                        `UPDATE bookings SET status = 'Approved' WHERE id = ?`,
                        [waitItem.id]
                    );
                    promotionMessages.push(`"${waitItem.event_name}" (${waitItem.priority} Priority)`);
                }
            }
        }

        await conn.commit();

        let message = `Cancelled reservation for "${cancelledBooking.event_name}".`;
        if (promotionMessages.length > 0) {
            message += ` 🚀 Automated engine promoted: ${promotionMessages.join(', ')} to Approved!`;
        }

        res.json({ message });
    } catch (error) {
        await conn.rollback();
        console.error('Cancellation transaction failed:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    } finally {
        conn.release();
    }
});

// POST: Reset system state (clear bookings, restore venues)
router.post('/reset', async (req, res) => {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        await conn.query('SET FOREIGN_KEY_CHECKS = 0');
        await conn.query('TRUNCATE TABLE bookings');
        await conn.query('TRUNCATE TABLE venues');
        await conn.query('SET FOREIGN_KEY_CHECKS = 1');

        await conn.query(`
            INSERT INTO venues (id, name, capacity) VALUES
            (1, 'Main Auditorium', 500),
            (2, 'Seminar Room A', 60),
            (3, 'Computing Lab 3', 35)
        `);

        await conn.commit();
        res.json({ message: 'System state successfully reset. Default venues re-seeded.' });
    } catch (error) {
        await conn.rollback();
        console.error('System reset failed:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    } finally {
        conn.release();
    }
});

module.exports = router;