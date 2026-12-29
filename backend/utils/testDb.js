const pool = require('../config/db');

async function testConnection() {
  try {
    const connection = await pool.getConnection();
    const [rows] = await connection.query('SELECT DATABASE() AS db, NOW() AS server_time');
    console.log('MySQL Connected Successfully:', rows[0]);
    const [tables] = await connection.query('SHOW TABLES');
    console.log(`Tables found in ${rows[0].db}:`, tables.length);
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('MySQL Connection Failed:', error.message);
    process.exit(1);
  }
}

testConnection();
