const db = require('../config/database');

// conn: isi dengan koneksi yang sedang dipakai, supaya tidak menunggu koneksi lain dari pool
async function logActivity(req, aktivitas, conn = db) {
    try {
        const userId = req.session.user ? req.session.user.id : null;
        const username = req.session.user ? req.session.user.username : 'Guest';
        const ip = req.ip || req.connection.remoteAddress;

        await conn.execute(
            'INSERT INTO activity_logs (user_id, username, aktivitas, ip_address) VALUES (?, ?, ?, ?)',
            [userId, username, aktivitas, ip]
        );
    } catch (err) {
        console.error('Could not save the activity log:', err);
    }
}

module.exports = logActivity;