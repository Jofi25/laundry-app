const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/database');
const logActivity = require('../helpers/logger');
const label = require('../helpers/labels');

// Halaman Login (Pastikan route GET ini ada)
router.get('/login', (req, res) => {
    res.render('login', { error: null });
});

// Proses Login
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [rows] = await db.execute('SELECT * FROM users WHERE username = ?', [username]);
        if (rows.length === 0) {
            return res.render('login', { error: 'Wrong username or password!' });
        }

        const user = rows[0];
        const match = await bcrypt.compare(password, user.password);

        if (!match) {
            return res.render('login', { error: 'Wrong username or password!' });
        }

        // Simpan data di session
        req.session.user = {
            id: user.id,
            username: user.username,
            role: user.role
        };

        // Catat Log Login
        await logActivity(req, `User ${user.username} (${label(user.role)}) logged in`);

        res.redirect('/dashboard');
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Logout
router.get('/logout', async (req, res) => {
    if (req.session.user) {
        await logActivity(req, `User ${req.session.user.username} logged out`);
    }
    req.session.destroy(() => {
        res.redirect('/login');
    });
});

module.exports = router;