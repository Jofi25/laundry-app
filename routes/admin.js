const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/database');
const { isAuth, isAdmin } = require('../middleware/auth');
const logActivity = require('../helpers/logger');
const label = require('../helpers/labels');

// Halaman Kelola Pengguna (Daftar User)
router.get('/users', isAuth, isAdmin, async (req, res) => {
    try {
        const [users] = await db.execute('SELECT id, username, role, created_at FROM users ORDER BY created_at DESC');
        res.render('users/index', { user: req.session.user, users });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Halaman Form Tambah User
router.get('/users/add', isAuth, isAdmin, (req, res) => {
    res.render('users/add', { user: req.session.user, error: null });
});

// Proses Tambah User Baru dengan Hash Password
router.post('/users/add', isAuth, isAdmin, async (req, res) => {
    const { username, password, role } = req.body;
    try {
        // Cek username apakah sudah terpakai
        const [existing] = await db.execute('SELECT id FROM users WHERE username = ?', [username]);
        if (existing.length > 0) {
            return res.render('users/add', { user: req.session.user, error: 'That username is already taken!' });
        }

        // Hash Password menggunakan bcrypt
        const hashedPassword = await bcrypt.hash(password, 10);

        await db.execute(
            'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
            [username, hashedPassword, role]
        );

        await logActivity(req, `Added new user: ${username} (${label(role)})`);
        res.redirect('/admin/users');
    } catch (err) {
        res.render('users/add', { user: req.session.user, error: 'Could not add the user' });
    }
});

// Hapus User (Admin Only)
router.post('/users/delete/:id', isAuth, isAdmin, async (req, res) => {
    try {
        const userId = req.params.id;

        // Proteksi: Admin tidak boleh menghapus akunnya sendiri yang sedang digunakan
        if (parseInt(userId) === req.session.user.id) {
            return res.status(400).send('You cannot delete the account you are using!');
        }

        // Ambil data username untuk keperluan pencatatan log
        const [targetUser] = await db.execute('SELECT username FROM users WHERE id = ?', [userId]);

        if (targetUser.length > 0) {
            await db.execute('DELETE FROM users WHERE id = ?', [userId]);
            await logActivity(req, `Deleted user: ${targetUser[0].username} (ID: ${userId})`);
        }

        res.redirect('/admin/users');
    } catch (err) {
        console.error(err);
        res.status(500).send('Could not delete the user');
    }
});

module.exports = router;