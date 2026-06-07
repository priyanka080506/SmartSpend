require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');

async function seed() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'smartspend',
  });

  const email = process.env.ADMIN_EMAIL || 'admin@smartspend.com';
  const password = process.env.ADMIN_PASSWORD || 'Admin@123';
  const hash = await bcrypt.hash(password, 10);

  const [existing] = await connection.execute('SELECT id FROM users WHERE email = ?', [email]);

  if (existing.length > 0) {
    await connection.execute('UPDATE users SET password_hash = ?, role = "admin" WHERE email = ?', [
      hash,
      email,
    ]);
    console.log(`Admin password updated for ${email}`);
  } else {
    await connection.execute(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, "admin")',
      ['System Admin', email, hash]
    );
    console.log(`Admin created: ${email}`);
  }

  console.log(`Password: ${password}`);
  await connection.end();
}

seed().catch(console.error);
