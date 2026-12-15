const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { isAuth, isAdmin } = require('../middleware/auth');
const logActivity = require('../helpers/logger');

// Halaman Daftar Pelanggan + Search & Filter
router.get('/customers', isAuth, async (req, res) => {
    try {
        const search = req.query.search || '';
        const filter = req.query.filter || 'terbaru'; // terbaru | terlama

        let query = `
            SELECT c.*, 
                   COUNT(t.id) AS total_transaksi, 
                   IFNULL(SUM(t.nominal_dibayar), 0) AS total_pengeluaran
            FROM customers c
            LEFT JOIN transactions t ON c.id = t.customer_id
            WHERE c.nama LIKE ? OR c.no_hp LIKE ?
            GROUP BY c.id
        `;

        if (filter === 'terlama') {
            query += ' ORDER BY c.created_at ASC';
        } else {
            query += ' ORDER BY c.created_at DESC';
        }

        const [customers] = await db.execute(query, [`%${search}%`, `%${search}%`]);

        res.render('customers/index', {
            user: req.session.user,
            customers,
            search,
            filter
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Halaman Tambah Pelanggan (Form) - Admin Only
router.get('/customers/add', isAuth, isAdmin, (req, res) => {
    res.render('customers/add', { user: req.session.user, error: null });
});

// Proses Tambah Pelanggan dengan Pengecekan Nama Unik (Case-Insensitive)
router.post('/customers/add', isAuth, isAdmin, async (req, res) => {
    const { nama, no_hp, alamat } = req.body;

    if (!nama?.trim() || !no_hp?.trim() || !alamat?.trim()) {
        return res.render('customers/add', { 
            user: req.session.user, 
            error: 'All fields are required!' 
        });
    }

    try {
        // Cek apakah nama sudah ada di database (Case-Insensitive)
        const [existing] = await db.execute(
            'SELECT id FROM customers WHERE LOWER(nama) = LOWER(?)', 
            [nama.trim()]
        );

        if (existing.length > 0) {
            return res.render('customers/add', { 
                user: req.session.user, 
                error: `A customer named "${nama.trim()}" is already registered! Please use another name or add something to tell them apart (example: ${nama.trim()} 2).` 
            });
        }

        await db.execute(
            'INSERT INTO customers (nama, no_hp, alamat) VALUES (?, ?, ?)',
            [nama.trim(), no_hp.trim(), alamat.trim()]
        );

        await logActivity(req, `Added new customer: ${nama.trim()}`);
        res.redirect('/customers');
    } catch (err) {
        console.error(err);
        res.render('customers/add', { user: req.session.user, error: 'Could not add the customer' });
    }
});

// Detail Pelanggan (Bisa diakses Admin & Karyawan)
router.get('/customers/detail/:id', isAuth, async (req, res) => {
    try {
        const [customer] = await db.execute(`
            SELECT c.*, 
                   COUNT(t.id) AS total_transaksi, 
                   IFNULL(SUM(t.nominal_dibayar), 0) AS total_pengeluaran
            FROM customers c
            LEFT JOIN transactions t ON c.id = t.customer_id
            WHERE c.id = ?
            GROUP BY c.id
        `, [req.params.id]);

        if (customer.length === 0) return res.status(404).send('Customer not found');

        res.render('customers/detail', { user: req.session.user, customer: customer[0] });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Halaman Edit Pelanggan (Form) - Admin Only
router.get('/customers/edit/:id', isAuth, isAdmin, async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT * FROM customers WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).send('Customer not found');
        res.render('customers/edit', { user: req.session.user, customer: rows[0], error: null });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Proses Edit Pelanggan dengan Pengecekan Nama Unik
router.post('/customers/edit/:id', isAuth, isAdmin, async (req, res) => {
    const { nama, no_hp, alamat } = req.body;
    const customerId = req.params.id;

    if (!nama?.trim() || !no_hp?.trim() || !alamat?.trim()) {
        const [rows] = await db.execute('SELECT * FROM customers WHERE id = ?', [customerId]);
        return res.render('customers/edit', { 
            user: req.session.user, 
            customer: rows[0], 
            error: 'All fields are required!' 
        });
    }

    try {
        // Cek nama unik kecuali untuk ID pelanggan itu sendiri
        const [existing] = await db.execute(
            'SELECT id FROM customers WHERE LOWER(nama) = LOWER(?) AND id != ?', 
            [nama.trim(), customerId]
        );

        if (existing.length > 0) {
            const [rows] = await db.execute('SELECT * FROM customers WHERE id = ?', [customerId]);
            return res.render('customers/edit', { 
                user: req.session.user, 
                customer: rows[0], 
                error: `The name "${nama.trim()}" is already used by another customer!` 
            });
        }

        await db.execute(
            'UPDATE customers SET nama = ?, no_hp = ?, alamat = ? WHERE id = ?',
            [nama.trim(), no_hp.trim(), alamat.trim(), customerId]
        );

        await logActivity(req, `Updated customer ID: ${customerId}`);
        res.redirect('/customers');
    } catch (err) {
        console.error(err);
        res.status(500).send('Could not update the customer');
    }
});

// Hapus Pelanggan - Admin Only
router.post('/customers/delete/:id', isAuth, isAdmin, async (req, res) => {
    try {
        await db.execute('DELETE FROM customers WHERE id = ?', [req.params.id]);
        await logActivity(req, `Deleted customer ID: ${req.params.id}`);
        res.redirect('/customers');
    } catch (err) {
        res.status(500).send('Could not delete the customer');
    }
});

module.exports = router;