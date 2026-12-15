const express = require('express');
const session = require('express-session');
const path = require('path');
require('dotenv').config();

if (!process.env.SESSION_SECRET) {
    console.error('SESSION_SECRET is not set in the .env file');
    process.exit(1);
}

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.locals.label = require('./helpers/labels');

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false
}));
app.use(express.static(path.join(__dirname, 'public')));
// Route Auth (menangani /login & /logout)
app.use('/', require('./routes/auth'));

// Redirect root ke login
app.get('/', (req, res) => {
    res.redirect('/login');
});

// Route Admin & Dashboard
app.use('/admin', require('./routes/admin'));
app.use('/', require('./routes/dashboard'));
app.use('/', require('./routes/customers'));
app.use('/', require('./routes/services'));
app.use('/', require('./routes/transactions'));
app.use('/', require('./routes/invoice'));
app.use('/', require('./routes/reports'));

app.listen(process.env.PORT || 3000, () => {
    console.log(`Server running at http://localhost:${process.env.PORT || 3000}`);
});