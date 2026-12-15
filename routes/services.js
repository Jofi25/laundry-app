const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { isAuth, isAdmin } = require('../middleware/auth');
const logActivity = require('../helpers/logger');

// Halaman Daftar Layanan (Dapat diakses Admin & Karyawan)
router.get('/services', isAuth, async (req, res) => {
    try {
        const [services] = await db.execute('SELECT * FROM services ORDER BY created_at DESC');
        res.render('services/index', { user: req.session.user, services });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Halaman Form Tambah Layanan (Admin Only)
router.get('/services/add', isAuth, isAdmin, (req, res) => {
    res.render('services/add', { user: req.session.user });
});

// Proses Tambah Layanan
router.post('/services/add', isAuth, isAdmin, async (req, res) => {
    const { nama_layanan, kategori, harga, satuan, estimasi_hari, status = 'aktif' } = req.body;

    if (!nama_layanan?.trim() || !kategori || !harga || !satuan?.trim() || !estimasi_hari) {
        return res.render('services/add', { 
            user: req.session.user, 
            error: 'All fields are required!' 
        });
    }

    try {
        await db.execute(
            `INSERT INTO services (nama_layanan, kategori, harga, satuan, estimasi_hari, status) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [nama_layanan.trim(), kategori, harga, satuan.trim(), estimasi_hari, status]
        );
        await logActivity(req, `Added new service: ${nama_layanan}`);
        res.redirect('/services');
    } catch (err) {
        res.status(500).send('Could not add the service');
    }
});

// Halaman Detail Layanan (Admin & Karyawan)
router.get('/services/detail/:id', isAuth, async (req, res) => {
    try {
        const [service] = await db.execute('SELECT * FROM services WHERE id = ?', [req.params.id]);
        if (service.length === 0) return res.status(404).send('Service not found');
        
        res.render('services/detail', { user: req.session.user, service: service[0] });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Halaman Form Edit Layanan (Admin Only)
router.get('/services/edit/:id', isAuth, isAdmin, async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT * FROM services WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).send('Service not found');

        res.render('services/edit', { user: req.session.user, service: rows[0] });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Proses Edit Layanan (Admin Only)
router.post('/services/edit/:id', isAuth, isAdmin, async (req, res) => {
    const { nama_layanan, kategori, harga, satuan, estimasi_hari, status } = req.body;
    try {
        await db.execute(
            `UPDATE services SET nama_layanan = ?, kategori = ?, harga = ?, satuan = ?, estimasi_hari = ?, status = ? 
             WHERE id = ?`,
            [nama_layanan, kategori, harga, satuan, estimasi_hari, status, req.params.id]
        );
        await logActivity(req, `Updated service ID: ${req.params.id} (${nama_layanan})`);
        res.redirect('/services');
    } catch (err) {
        res.status(500).send('Could not update the service');
    }
});

// Hapus Layanan (Admin Only)
router.post('/services/delete/:id', isAuth, isAdmin, async (req, res) => {
    try {
        await db.execute('DELETE FROM services WHERE id = ?', [req.params.id]);
        await logActivity(req, `Deleted service ID: ${req.params.id}`);
        res.redirect('/services');
    } catch (err) {
        res.status(500).send('Could not delete the service');
    }
});

module.exports = router;