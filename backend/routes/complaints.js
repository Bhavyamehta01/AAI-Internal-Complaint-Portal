const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authenticateJWT } = require('../middleware/auth');

// GET /api/complaints
// List complaints based on user role (Employee: own, Admin: all with filtering)
router.get('/', authenticateJWT, async (req, res) => {
    try {
        let sql = '';
        let params = [];

        if (req.user.role === 'admin') {
            sql = `SELECT c.*, u.name AS submitted_by 
                   FROM complaints c 
                   JOIN users u ON c.user_id = u.id 
                   WHERE 1=1`;

            if (req.query.status) {
                sql += ' AND c.status = ?';
                params.push(req.query.status);
            }
            if (req.query.department) {
                sql += ' AND c.department = ?';
                params.push(req.query.department);
            }
            if (req.query.priority) {
                sql += ' AND c.priority = ?';
                params.push(req.query.priority);
            }
            if (req.query.search) {
                sql += ' AND (c.subject LIKE ? OR c.description LIKE ?)';
                params.push('%' + req.query.search + '%', '%' + req.query.search + '%');
            }
            if (req.query.from_date) {
                sql += ' AND c.created_at >= ?';
                params.push(req.query.from_date + ' 00:00:00');
            }
            if (req.query.to_date) {
                sql += ' AND c.created_at <= ?';
                params.push(req.query.to_date + ' 23:59:59');
            }
        } else {
            // Employee role: only list their own complaints
            sql = `SELECT c.*, u.name AS submitted_by 
                   FROM complaints c 
                   JOIN users u ON c.user_id = u.id 
                   WHERE c.user_id = ?`;
            params.push(req.user.id);
        }

        sql += ' ORDER BY c.created_at DESC';
        const [complaints] = await pool.query(sql, params);
        res.json(complaints);
    } catch (err) {
        console.error('List complaints database error:', err);
        res.status(500).json({ error: 'Server database error' });
    }
});

// POST /api/complaints
// Create a new complaint for the authenticated employee
router.post('/', authenticateJWT, async (req, res) => {
    const { subject, department, category, priority, description, location } = req.body;

    if (!subject || !department || !category || !priority || !description) {
        return res.status(400).json({ error: 'Subject, department, category, priority, and description are required' });
    }

    try {
        const [result] = await pool.query(
            `INSERT INTO complaints (user_id, subject, department, category, priority, description, location, status) 
             VALUES (?, ?, ?, ?, ?, ?, ?, 'Open')`,
            [req.user.id, subject, department, category, priority, description, location || '']
        );

        res.status(201).json({ id: result.insertId, message: 'Complaint submitted successfully' });
    } catch (err) {
        console.error('Submit complaint error:', err);
        res.status(500).json({ error: 'Server database error' });
    }
});

// GET /api/complaints/:id
// Get a single complaint's details along with associated timeline remarks
router.get('/:id', authenticateJWT, async (req, res) => {
    const { id } = req.params;

    try {
        const [complaints] = await pool.query(
            `SELECT c.*, u.name AS submitted_by, u.email AS submitted_email, u.department AS user_department 
             FROM complaints c 
             JOIN users u ON c.user_id = u.id 
             WHERE c.id = ?`,
            [id]
        );

        if (complaints.length === 0) {
            return res.status(404).json({ error: 'Complaint not found' });
        }

        const complaint = complaints[0];

        // Non-admin can only access their own complaint details
        if (req.user.role !== 'admin' && complaint.user_id !== req.user.id) {
            return res.status(403).json({ error: 'Forbidden: Access denied' });
        }

        // Fetch current remarks
        const [remarks] = await pool.query(
            `SELECT r.*, u.name AS user_name, u.role AS user_role 
             FROM complaint_remarks r 
             JOIN users u ON r.user_id = u.id 
             WHERE r.complaint_id = ? 
             ORDER BY r.created_at ASC`,
            [id]
        );

        // Fetch assignee details if assigned
        if (complaint.assigned_to) {
            const [assignee] = await pool.query('SELECT name FROM users WHERE id = ?', [complaint.assigned_to]);
            complaint.assigned_name = assignee.length > 0 ? assignee[0].name : 'Unknown';
        } else {
            complaint.assigned_name = '';
        }

        complaint.remarks = remarks;
        res.json(complaint);
    } catch (err) {
        console.error('Get complaint detail database error:', err);
        res.status(500).json({ error: 'Server database error' });
    }
});

// PUT /api/complaints/:id
// Update complaint (employee edit basic details before assignment, employee close complaint, or admin update status/assignee)
router.put('/:id', authenticateJWT, async (req, res) => {
    const { id } = req.params;

    try {
        const [complaints] = await pool.query('SELECT * FROM complaints WHERE id = ?', [id]);
        if (complaints.length === 0) {
            return res.status(404).json({ error: 'Complaint not found' });
        }

        const complaint = complaints[0];

        if (req.user.role !== 'admin') {
            // Employee specific logic
            if (complaint.user_id !== req.user.id) {
                return res.status(403).json({ error: 'Forbidden: Access denied' });
            }

            // Close resolved complaint
            if (req.body.status === 'Closed' && complaint.status === 'Resolved') {
                await pool.query('UPDATE complaints SET status = ?, updated_at = NOW() WHERE id = ?', ['Closed', id]);
                return res.json({ message: 'Complaint closed successfully' });
            }

            // Otherwise, can only edit details if status is still 'Open'
            if (complaint.status !== 'Open') {
                return res.status(400).json({ error: 'Cannot edit complaint after it has been assigned or processed' });
            }

            const { subject, department, category, priority, description, location } = req.body;
            if (!subject || !department || !category || !priority || !description) {
                return res.status(400).json({ error: 'Required fields must be completed' });
            }

            await pool.query(
                `UPDATE complaints 
                 SET subject = ?, department = ?, category = ?, priority = ?, description = ?, location = ?, updated_at = NOW() 
                 WHERE id = ?`,
                [subject, department, category, priority, description, location || '', id]
            );
            return res.json({ message: 'Complaint details updated successfully' });
        }

        // Admin logic — assign and/or update status
        const { status, assigned_to } = req.body;
        let updates = [];
        let params = [];

        if (status) {
            updates.push('status = ?');
            params.push(status);
        }
        if (assigned_to !== undefined) {
            updates.push('assigned_to = ?');
            params.push(assigned_to || null);
        }

        if (updates.length > 0) {
            updates.push('updated_at = NOW()');
            params.push(id);
            await pool.query('UPDATE complaints SET ' + updates.join(', ') + ' WHERE id = ?', params);
        }

        res.json({ message: 'Complaint updated successfully by admin' });
    } catch (err) {
        console.error('Update complaint error:', err);
        res.status(500).json({ error: 'Server database error' });
    }
});

// POST /api/complaints/remarks
// Add a remark/comment to a complaint
router.post('/remarks', authenticateJWT, async (req, res) => {
    const { complaint_id, remark } = req.body;

    if (!complaint_id || !remark) {
        return res.status(400).json({ error: 'Complaint ID and remark content are required' });
    }

    try {
        const [complaints] = await pool.query('SELECT * FROM complaints WHERE id = ?', [complaint_id]);
        if (complaints.length === 0) {
            return res.status(404).json({ error: 'Complaint not found' });
        }

        // Employee can only comment on their own complaint
        if (req.user.role !== 'admin' && complaints[0].user_id !== req.user.id) {
            return res.status(403).json({ error: 'Forbidden: Access denied' });
        }

        await pool.query(
            'INSERT INTO complaint_remarks (complaint_id, user_id, remark) VALUES (?, ?, ?)',
            [complaint_id, req.user.id, remark]
        );

        res.status(201).json({ message: 'Remark added successfully' });
    } catch (err) {
        console.error('Add remark error:', err);
        res.status(500).json({ error: 'Server database error' });
    }
});

module.exports = router;
