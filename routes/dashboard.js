const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { isAuth, isAdmin } = require('../middleware/auth');

router.get('/dashboard', isAuth, async (req, res) => {
    try {
        // Query Ringkasan Dashboard
        const [pendapatanHariIni] = await db.execute(
            `SELECT SUM(nominal_dibayar) AS total FROM transactions WHERE DATE(created_at) = CURDATE()`
        );
        const [transaksiHariIni] = await db.execute(
            `SELECT COUNT(*) AS total FROM transactions WHERE DATE(created_at) = CURDATE()`
        );
        const [pendapatanBulanIni] = await db.execute(
            `SELECT SUM(nominal_dibayar) AS total FROM transactions WHERE MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())`
        );
        const [belumDiproses] = await db.execute(
            `SELECT COUNT(*) AS total FROM transactions WHERE status_cucian = 'belum_diproses'`
        );
        const [diproses] = await db.execute(
            `SELECT COUNT(*) AS total FROM transactions WHERE status_cucian = 'diproses'`
        );
        const [belumDiambil] = await db.execute(
            `SELECT COUNT(*) AS total FROM transactions WHERE status_cucian = 'siap_diambil'`
        );

        // Data statistik 7 hari terakhir untuk grafik.
        // Tanggal diambil sebagai teks, karena JSON.stringify mengubah objek Date ke UTC (di WIB mundur satu hari).
        const [grafikData] = await db.execute(`
            SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS tanggal, SUM(nominal_dibayar) AS total 
            FROM transactions 
            WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
            GROUP BY tanggal
            ORDER BY tanggal ASC
        `);

        res.render('dashboard', {
            user: req.session.user,
            metrics: {
                pendapatanHariIni: pendapatanHariIni[0].total || 0,
                transaksiHariIni: transaksiHariIni[0].total || 0,
                pendapatanBulanIni: pendapatanBulanIni[0].total || 0,
                belumDiproses: belumDiproses[0].total || 0,
                diproses: diproses[0].total || 0,
                belumDiambil: belumDiambil[0].total || 0
            },
            grafikData: JSON.stringify(grafikData)
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Route Log Aktivitas (Hanya Admin)
router.get('/logs', isAuth, isAdmin, async (req, res) => {
    try {
        const [logs] = await db.execute(
            'SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 100'
        );
        res.render('logs', { user: req.session.user, logs });
    } catch (err) {
        res.status(500).send('Could not load the activity log');
    }
});

module.exports = router;