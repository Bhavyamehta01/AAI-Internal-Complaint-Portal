const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authenticateJWT, isAdmin } = require('../middleware/auth');

// GET /api/dashboard/stats
// Returns counts for each status type and recent 5 complaints
router.get('/stats', authenticateJWT, async (req, res) => {
    try {
        let countSql = 'SELECT status, COUNT(*) AS count FROM complaints';
        let totalSql = 'SELECT COUNT(*) AS count FROM complaints';
        let recentSql = `SELECT c.*, u.name AS submitted_by 
                         FROM complaints c 
                         JOIN users u ON c.user_id = u.id`;
        let params = [];

        if (req.user.role !== 'admin') {
            // Employee role: narrow queries to their own complaints
            countSql += ' WHERE user_id = ?';
            totalSql += ' WHERE user_id = ?';
            recentSql += ' WHERE c.user_id = ?';
            params.push(req.user.id);
        }

        countSql += ' GROUP BY status';
        recentSql += ' ORDER BY c.created_at DESC LIMIT 5';

        const [statusCounts] = await pool.query(countSql, params);
        const [totalResult] = await pool.query(totalSql, params);
        const [recent] = await pool.query(recentSql, params);

        const stats = {
            total: totalResult[0].count,
            Open: 0,
            Assigned: 0,
            'In Progress': 0,
            Resolved: 0,
            Closed: 0,
            recent: recent
        };

        statusCounts.forEach(row => {
            if (row.status in stats) {
                stats[row.status] = row.count;
            }
        });

        res.json(stats);
    } catch (err) {
        console.error('Fetch dashboard stats error:', err);
        res.status(500).json({ error: 'Server database error' });
    }
});

// GET /api/dashboard/employees
// Retrieve a list of admin-level or employee-level users (for assignee lists)
// Admin only access
router.get('/employees', authenticateJWT, isAdmin, async (req, res) => {
    try {
        // Can assign to any user (including admin or other technical staff)
        const [employees] = await pool.query('SELECT id, name, email, department, role FROM users ORDER BY name');
        res.json(employees);
    } catch (err) {
        console.error('Fetch employee list database error:', err);
        res.status(500).json({ error: 'Server database error' });
    }
});

module.exports = router;
