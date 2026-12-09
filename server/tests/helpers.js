const fs = require('fs');
const path = require('path');
const pool = require('../src/db');

async function resetDatabase() {
  await pool.query('DROP SCHEMA public CASCADE');
  await pool.query('CREATE SCHEMA public');

  const dir = path.join(__dirname, '..', 'db', 'migrations');
  const files = fs.readdirSync(dir).filter((file) => file.endsWith('.sql')).sort();
  for (const file of files) {
    await pool.query(fs.readFileSync(path.join(dir, file), 'utf8'));
  }
}

async function closePool() {
  await pool.end();
}

module.exports = { resetDatabase, closePool, pool };
