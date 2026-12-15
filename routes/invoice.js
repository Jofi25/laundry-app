const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { isAuth } = require('../middleware/auth');
const logActivity = require('../helpers/logger');
const label = require('../helpers/labels');

// Halaman Detail Invoice / Struk
router.get('/invoice/:id', isAuth, async (req, res) => {
    try {
        // 1. Ambil data utama transaksi & pelanggan
        const [transactions] = await db.execute(`
            SELECT t.*, c.nama AS nama_pelanggan, c.no_hp AS no_hp_pelanggan, c.alamat AS alamat_pelanggan, u.username AS kasir
            FROM transactions t
            JOIN customers c ON t.customer_id = c.id
            JOIN users u ON t.user_id = u.id
            WHERE t.id = ?
        `, [req.params.id]);

        if (transactions.length === 0) {
            return res.status(404).send('Invoice not found');
        }

        const transaction = transactions[0];

        // 2. Ambil rincian layanan (items)
        const [details] = await db.execute(`
            SELECT td.*, s.nama_layanan, s.satuan
            FROM transaction_details td
            JOIN services s ON td.service_id = s.id
            WHERE td.transaction_id = ?
        `, [req.params.id]);

        res.render('invoice/show', {
            user: req.session.user,
            trx: transaction,
            items: details
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Update Status Cucian (Belum Diproses / Diproses / Siap Diambil / Sudah Diambil)
router.post('/transactions/update-status/:id', isAuth, async (req, res) => {
    const { status_cucian } = req.body;
    try {
        await db.execute(
            'UPDATE transactions SET status_cucian = ? WHERE id = ?',
            [status_cucian, req.params.id]
        );
        await logActivity(req, `Changed laundry status of order ID ${req.params.id} to ${label(status_cucian)}`);
        res.redirect(`/invoice/${req.params.id}`);
    } catch (err) {
        res.status(500).send('Could not update the laundry status');
    }
});

module.exports = router;