const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function initializeDatabase() {
    let connection;
    try {
        // Connect to mysql without specifying DB name first to check and create database
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD
        });
        
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\``);
        console.log(`✅ Database "${process.env.DB_NAME}" verified/created successfully.`);
    } catch (err) {
        console.error('❌ Database connection/creation failed:', err.message);
    } finally {
        if (connection) await connection.end();
    }

    try {
        // Create venues table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS venues (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                capacity INT NOT NULL
            )
        `);

        // Create bookings table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS bookings (
                id INT AUTO_INCREMENT PRIMARY KEY,
                venue_id INT NOT NULL,
                event_name VARCHAR(255) NOT NULL,
                priority VARCHAR(50) NOT NULL,
                start_time DATETIME NOT NULL,
                end_time DATETIME NOT NULL,
                status VARCHAR(50) NOT NULL,
                FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
            )
        `);

        // Seed initial venues if empty
        const [venues] = await pool.query('SELECT COUNT(*) as count FROM venues');
        if (venues[0].count === 0) {
            await pool.query(`
                INSERT INTO venues (id, name, capacity) VALUES
                (1, 'Main Auditorium', 500),
                (2, 'Seminar Room A', 60),
                (3, 'Computing Lab 3', 35)
            `);
            console.log('🌱 Seeded default venues successfully.');
        }

        console.log('✅ Connected to MySQL Database and verified tables!');
    } catch (err) {
        console.error('❌ Database initialization/table creation failed:', err.message);
    }
}

// Run async initialization
initializeDatabase();

module.exports = pool;