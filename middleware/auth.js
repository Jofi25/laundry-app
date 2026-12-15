module.exports = {
    // Cek apakah sudah login
    isAuth: (req, res, next) => {
        if (req.session.user) {
            return next();
        }
        res.redirect('/login');
    },

    // Cek apakah rolenya Admin
    isAdmin: (req, res, next) => {
        if (req.session.user && req.session.user.role === 'admin') {
            return next();
        }
        res.status(403).send('Access denied: admins only!');
    }
};