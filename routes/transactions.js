const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { isAuth } = require('../middleware/auth');
const logActivity = require('../helpers/logger');

// 1. Halaman Daftar Transaksi
router.get('/transactions', isAuth, async (req, res) => {
    try {
        const [transactions] = await db.execute(`
            SELECT t.*, c.nama AS nama_pelanggan, c.no_hp 
            FROM transactions t
            JOIN customers c ON t.customer_id = c.id
            ORDER BY t.created_at DESC
        `);
        res.render('transactions/index', { user: req.session.user, transactions });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// 2. Halaman Form Transaksi Baru (INI ROUTE YANG SEBELUMNYA HILANG)
router.get('/transactions/create', isAuth, async (req, res) => {
    try {
        const [customers] = await db.execute('SELECT * FROM customers ORDER BY nama ASC');
        const [services] = await db.execute("SELECT * FROM services WHERE status = 'aktif' ORDER BY nama_layanan ASC");
        
        res.render('transactions/create', { user: req.session.user, customers, services });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// 3. Proses Simpan Transaksi Baru
router.post('/transactions/create', isAuth, async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        let { customer_option, customer_id, nama_baru, no_hp_baru, alamat_baru, items, status_pembayaran, metode_pembayaran, nominal_dibayar } = req.body;

        // Validasi Pelanggan Baru
        if (customer_option === 'new') {
            if (!nama_baru?.trim() || !no_hp_baru?.trim() || !alamat_baru?.trim()) {
                await connection.rollback();
                return res.status(400).send('Please fill in all the new customer details!');
            }

            // Cek apakah nama pelanggan baru sudah ada (Case-Insensitive)
            const [existingCust] = await connection.execute(
                'SELECT id FROM customers WHERE LOWER(nama) = LOWER(?)',
                [nama_baru.trim()]
            );

            if (existingCust.length > 0) {
                await connection.rollback();
                return res.status(400).send(
                    `Order failed: a customer named "${nama_baru.trim()}" already exists! Please choose "Existing Customer" or add something to the name to tell them apart.`
                );
            }

            const [custResult] = await connection.execute(
                'INSERT INTO customers (nama, no_hp, alamat) VALUES (?, ?, ?)',
                [nama_baru.trim(), no_hp_baru.trim(), alamat_baru.trim()]
            );
            customer_id = custResult.insertId;
        }

        // Generate No Transaksi Unik (TRX-YYYYMMDD-XXXX)
        // Tanggal diambil dari database supaya sama dengan created_at. Urutan melanjutkan nomor terbesar hari ini,
        // jadi tidak bentrok walaupun ada transaksi yang sudah dihapus. FOR UPDATE: kasir lain menunggu giliran.
        const [[{ prefix }]] = await connection.execute("SELECT DATE_FORMAT(CURDATE(), 'TRX-%Y%m%d-') AS prefix");
        const [[{ lastNo }]] = await connection.execute(
            'SELECT MAX(CAST(SUBSTRING(no_transaksi, 14) AS UNSIGNED)) AS lastNo FROM transactions WHERE no_transaksi LIKE ? FOR UPDATE',
            [`${prefix}%`]
        );
        const nextNo = String((lastNo || 0) + 1).padStart(4, '0');
        const no_transaksi = `${prefix}${nextNo}`;

        // Ensure items is an array
        if (!Array.isArray(items)) {
            items = [items];
        }

        // Hitung Total Harga
        let total_harga = 0;
        const validItems = items.filter(item => item.service_id && item.jumlah > 0);

        for (const item of validItems) {
            const [srv] = await connection.execute('SELECT harga FROM services WHERE id = ?', [item.service_id]);
            if (srv.length > 0) {
                const harga_satuan = parseFloat(srv[0].harga);
                const subtotal = harga_satuan * parseFloat(item.jumlah);
                total_harga += subtotal;
                item.harga_satuan = harga_satuan;
                item.subtotal = subtotal;
            }
        }

        // Simpan ke Tabel Transactions
        const [trxResult] = await connection.execute(
            `INSERT INTO transactions 
            (no_transaksi, customer_id, user_id, total_harga, nominal_dibayar, status_pembayaran, metode_pembayaran) 
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [no_transaksi, customer_id, req.session.user.id, total_harga, nominal_dibayar || 0, status_pembayaran, metode_pembayaran]
        );

        const transaction_id = trxResult.insertId;

        // Simpan Item ke Transaction Details
        for (const item of validItems) {
            await connection.execute(
                `INSERT INTO transaction_details (transaction_id, service_id, jumlah, harga_satuan, subtotal) 
                 VALUES (?, ?, ?, ?, ?)`,
                [transaction_id, item.service_id, item.jumlah, item.harga_satuan, item.subtotal]
            );
        }

        await connection.commit();
        await logActivity(req, `Created new order: ${no_transaksi}`, connection);

        // Langsung redirect ke Invoice
        res.redirect(`/invoice/${transaction_id}`);
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(500).send('Could not process the order');
    } finally {
        connection.release();
    }
});

module.exports = router;