const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { isAuth, isAdmin } = require('../middleware/auth');
const logActivity = require('../helpers/logger');
const label = require('../helpers/labels');

// Tanggal lokal YYYY-MM-DD. toISOString() memakai UTC, jadi sebelum pukul 07.00 WIB hasilnya masih tanggal kemarin.
const localDate = (value) => new Date(value).toLocaleDateString('sv-SE');

// 1. Halaman Laporan Keuangan (Hanya Admin)
router.get('/reports/finance', isAuth, isAdmin, async (req, res) => {
    try {
        const month = req.query.month || localDate(new Date()).slice(0, 7); // YYYY-MM
        const year = req.query.year || new Date().getFullYear().toString();

        // Rekapitulasi per Transaksi di Bulan yang Dipilih
        const [monthlyDetails] = await db.execute(`
            SELECT t.no_transaksi, t.created_at, c.nama AS nama_pelanggan, t.total_harga, t.nominal_dibayar, t.status_pembayaran, t.metode_pembayaran
            FROM transactions t
            JOIN customers c ON t.customer_id = c.id
            WHERE DATE_FORMAT(t.created_at, '%Y-%m') = ?
            ORDER BY t.created_at DESC
        `, [month]);

        // Ringkasan Total Bulanan
        const [monthlySummary] = await db.execute(`
            SELECT 
                COUNT(*) AS total_transaksi,
                IFNULL(SUM(total_harga), 0) AS total_omset,
                IFNULL(SUM(nominal_dibayar), 0) AS total_kas_masuk
            FROM transactions
            WHERE DATE_FORMAT(created_at, '%Y-%m') = ?
        `, [month]);

        // Ringkasan Total Tahunan
        const [yearlySummary] = await db.execute(`
            SELECT 
                COUNT(*) AS total_transaksi,
                IFNULL(SUM(total_harga), 0) AS total_omset,
                IFNULL(SUM(nominal_dibayar), 0) AS total_kas_masuk
            FROM transactions
            WHERE DATE_FORMAT(created_at, '%Y') = ?
        `, [year]);

        res.render('reports/finance', {
            user: req.session.user,
            monthlyDetails,
            monthlySummary: monthlySummary[0],
            yearlySummary: yearlySummary[0],
            selectedMonth: month,
            selectedYear: year
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// 2. Export Laporan Keuangan ke CSV
router.get('/reports/finance/export', isAuth, isAdmin, async (req, res) => {
    try {
        const type = req.query.type || 'monthly'; // 'monthly' atau 'yearly'
        const period = req.query.period; // YYYY-MM atau YYYY

        let query = '';
        let params = [];
        let filename = '';

        if (type === 'yearly') {
            query = `
                SELECT t.no_transaksi, t.created_at, c.nama AS nama_pelanggan, t.total_harga, t.nominal_dibayar, t.status_pembayaran, t.metode_pembayaran
                FROM transactions t
                JOIN customers c ON t.customer_id = c.id
                WHERE DATE_FORMAT(t.created_at, '%Y') = ?
                ORDER BY t.created_at ASC
            `;
            params = [period];
            filename = `Financial_Report_Year_${period}.csv`;
        } else {
            query = `
                SELECT t.no_transaksi, t.created_at, c.nama AS nama_pelanggan, t.total_harga, t.nominal_dibayar, t.status_pembayaran, t.metode_pembayaran
                FROM transactions t
                JOIN customers c ON t.customer_id = c.id
                WHERE DATE_FORMAT(t.created_at, '%Y-%m') = ?
                ORDER BY t.created_at ASC
            `;
            params = [period];
            filename = `Financial_Report_Month_${period}.csv`;
        }

        const [rows] = await db.execute(query, params);

        // Buat konten CSV
        let csvContent = 'Order No,Date,Customer,Total Price,Amount Paid,Payment Status,Payment Method\n';
        rows.forEach(r => {
            const date = localDate(r.created_at);
            csvContent += `"${r.no_transaksi}","${date}","${r.nama_pelanggan}",${r.total_harga},${r.nominal_dibayar},"${label(r.status_pembayaran)}","${label(r.metode_pembayaran)}"\n`;
        });

        await logActivity(req, `Downloaded financial report (${type}: ${period})`);

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.status(200).send(csvContent);
    } catch (err) {
        res.status(500).send('Could not download the report');
    }
});

// 3. Export Data Pelanggan ke CSV
router.get('/reports/customers/export', isAuth, isAdmin, async (req, res) => {
    try {
        const [customers] = await db.execute(`
            SELECT c.id, c.nama, c.no_hp, c.alamat, c.created_at,
                   COUNT(t.id) AS total_transaksi, 
                   IFNULL(SUM(t.nominal_dibayar), 0) AS total_pengeluaran
            FROM customers c
            LEFT JOIN transactions t ON c.id = t.customer_id
            GROUP BY c.id
            ORDER BY total_pengeluaran DESC
        `);

        let csvContent = 'Customer ID,Customer Name,WhatsApp No,Address,Registration Date,Total Orders,Total Spent (Rp)\n';
        customers.forEach(c => {
            const regDate = localDate(c.created_at);
            const cleanAddress = (c.alamat || '').replace(/"/g, '""');
            csvContent += `"CUST-${c.id}","${c.nama}","${c.no_hp}","${cleanAddress}","${regDate}",${c.total_transaksi},${c.total_pengeluaran}\n`;
        });

        await logActivity(req, 'Downloaded customer analysis');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="Customer_Analysis.csv"');
        res.status(200).send(csvContent);
    } catch (err) {
        res.status(500).send('Could not download the customer data');
    }
});

module.exports = router;