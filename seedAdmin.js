const db = require('./config/database');
const bcrypt = require('bcryptjs');

async function seedAdmin() {
    const username = process.env.ADMIN_USERNAME || 'admin';
    const password = process.env.ADMIN_PASSWORD;

    if (!password) {
        console.error('ADMIN_PASSWORD is not set in the .env file');
        process.exit(1);
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    try {
        await db.execute(
            'INSERT IGNORE INTO users (username, password, role) VALUES (?, ?, ?)',
            [username, hashedPassword, 'admin']
        );
        console.log(`Default admin created! Username: ${username}`);
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

seedAdmin();