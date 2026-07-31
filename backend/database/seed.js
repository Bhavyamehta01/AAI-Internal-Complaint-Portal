const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const readline = require('readline');
require('dotenv').config();

// ─── Safety Guard: Confirm before wiping data ───────────────────────────────
// Pass --force flag to skip confirmation (e.g. for CI/CD environments)
const forceMode = process.argv.includes('--force');

function askConfirmation(question) {
    return new Promise((resolve) => {
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
        rl.question(question, (answer) => {
            rl.close();
            resolve(answer.trim().toLowerCase());
        });
    });
}

async function seed() {
    if (!forceMode) {
        console.log('\n⚠️  WARNING: This will DELETE ALL existing complaints, remarks, and users!');
        console.log('   Any complaints submitted by employees will be permanently lost.\n');
        const answer = await askConfirmation('Are you sure you want to reset the database? Type "yes" to confirm: ');
        if (answer !== 'yes') {
            console.log('\n✅ Seed cancelled. Your existing data is safe.\n');
            process.exit(0);
        }
        console.log('');
    }

    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || '127.0.0.1',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'aai_complaints',
        port: parseInt(process.env.DB_PORT) || 3306
    });

    try {
        console.log('Seeding database...');

        // Hash passwords
        const bhavyaPassword = await bcrypt.hash('bhavyamehta', 10);
        const krishPassword = await bcrypt.hash('krishmehta', 10);
        const gauravPassword = await bcrypt.hash('bhavyamehta', 10);
        const luckyPassword = await bcrypt.hash('bhavyamehta', 10);
        const anujPassword = await bcrypt.hash('bhavyamehta', 10);
        const ashishPassword = await bcrypt.hash('bhavyamehta', 10);

        // Clear all existing data (FK order)
        await connection.execute('DELETE FROM complaint_remarks');
        await connection.execute('DELETE FROM complaints');
        await connection.execute('DELETE FROM users');

        // Reset auto-increments
        await connection.execute('ALTER TABLE users AUTO_INCREMENT = 1');
        await connection.execute('ALTER TABLE complaints AUTO_INCREMENT = 1');
        await connection.execute('ALTER TABLE complaint_remarks AUTO_INCREMENT = 1');

        // ─── Insert Users ────────────────────────────────────────────────
        await connection.execute(
            'INSERT INTO users (name, email, password, role, department, employee_id) VALUES (?, ?, ?, ?, ?, ?)',
            ['Bhavya Mehta', 'bhavyamehta@aai.aero', bhavyaPassword, 'admin', 'Information Technology (IT)', 'AAI0001']
        );

        await connection.execute(
            'INSERT INTO users (name, email, password, role, department, employee_id) VALUES (?, ?, ?, ?, ?, ?)',
            ['Krish Mehta', 'krishmehta@aai.aero', krishPassword, 'employee', 'Information Technology (IT)', 'AAI0002']
        );
        await connection.execute(
            'INSERT INTO users (name, email, password, role, department, employee_id) VALUES (?, ?, ?, ?, ?, ?)',
            ['Anuj Sharma', 'anuj@aai.aero', anujPassword, 'employee', 'Information Technology (IT)', 'AAI0003']
        );
        await connection.execute(
            'INSERT INTO users (name, email, password, role, department, employee_id) VALUES (?, ?, ?, ?, ?, ?)',
            ['Ashish', 'ashish@aai.aero', ashishPassword, 'employee', 'Information Technology (IT)', 'AAI0004']
        );
        await connection.execute(
            'INSERT INTO users (name, email, password, role, department, employee_id) VALUES (?, ?, ?, ?, ?, ?)',
            ['Gaurav', 'gaurav@aai.aero', gauravPassword, 'employee', 'Information Technology (IT)', 'AAI0005']
        );
        await connection.execute(
            'INSERT INTO users (name, email, password, role, department, employee_id) VALUES (?, ?, ?, ?, ?, ?)',
            ['Lucky', 'lucky@aai.aero', luckyPassword, 'employee', 'Information Technology (IT)', 'AAI0006']
        );

        // ─── Insert Sample Complaints (submitted by Krish — id 2) ────────
        // Complaint 1 — Open
        await connection.execute(
            `INSERT INTO complaints (user_id, subject, department, category, priority, description, location, status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [2, 'IT Network Failure in Terminal 2',
                'Information Technology (IT)', 'Network Issue', 'High',
                'The entire network in Terminal 2 is down since morning. All check-in counters are affected.',
                'Terminal 2, Ground Floor', 'Open', '2026-07-26 10:00:00']
        );

        // Complaint 2 — Assigned to Bhavya
        await connection.execute(
            `INSERT INTO complaints (user_id, subject, department, category, priority, description, location, status, assigned_to, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [2, 'Air Conditioning malfunction in ATM Tower',
                'Electrical', 'Hardware', 'Critical',
                'The HVAC system in the Air Traffic Management tower has been non-functional for 2 days. Temperature is rising which may affect equipment.',
                'ATM Tower, 3rd Floor', 'In Progress', 1, '2026-07-27 11:30:00']
        );

        // Complaint 3 — Resolved, assigned to Bhavya
        const [comp3] = await connection.execute(
            `INSERT INTO complaints (user_id, subject, department, category, priority, description, location, status, assigned_to, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [2, 'CCTV camera lag at Gate 5',
                'Communication, Navigation & Surveillance (CNS)', 'CCTV', 'Medium',
                'CCTV feed at Gate 5 shows a 15-second delay. Security monitoring is compromised.',
                'Terminal 1, Gate 5', 'Resolved', 1, '2026-07-28 09:15:00']
        );

        // Add remark by Bhavya on complaint 3
        await connection.execute(
            'INSERT INTO complaint_remarks (complaint_id, user_id, remark, created_at) VALUES (?, ?, ?, ?)',
            [comp3.insertId, 1, 'Issue identified as a firmware bug in the DVR unit. Firmware updated and feed is now real-time. Marking as Resolved.', '2026-07-28 15:40:00']
        );

        // Complaint 4 — Open in Aviation Security
        await connection.execute(
            `INSERT INTO complaints (user_id, subject, department, category, priority, description, location, status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [2, 'Access card reader not working at Security checkpoint B',
                'Aviation Security', 'Access Request', 'High',
                'The biometric access card reader at Security Checkpoint B has stopped working. Staff cannot badge in.',
                'Security Checkpoint B, Departure Zone', 'Open', '2026-07-29 14:20:00']
        );

        // Complaint 5 — Open in Civil Engineering
        await connection.execute(
            `INSERT INTO complaints (user_id, subject, department, category, priority, description, location, status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [2, 'Water leakage near fire services bay',
                'Civil Engineering', 'Other', 'Medium',
                'A water pipe appears to have burst near the Fire Services bay causing pooling on the floor which is a safety hazard.',
                'Fire Services Bay, South Block', 'Open', '2026-07-30 16:45:00']
        );

        console.log('\nDatabase seeding completed successfully.');
        console.log('\n====================================================');
        console.log('  DEFAULT LOGIN CREDENTIALS');
        console.log('====================================================');
        console.log('  IT Admin:  bhavyamehta@aai.aero  /  bhavyamehta');
        console.log('  Employee:  krishmehta@aai.aero   /  krishmehta');
        console.log('====================================================\n');

    } catch (err) {
        console.error('Seeding error:', err);
    } finally {
        await connection.end();
    }
}

seed();
