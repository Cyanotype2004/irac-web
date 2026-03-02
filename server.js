const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// ตั้งค่าการเชื่อมต่อฐานข้อมูล
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,      
    password: process.env.DB_PASSWORD,      
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// ---------------------------------------------------
// 🚀 API Routes สำหรับ Web Application
// ---------------------------------------------------

// API 1: ระบบล็อกอิน (Login)
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [users] = await pool.query(
            'SELECT user_id, full_name FROM users WHERE username = ? AND password = ?',
            [username, password]
        );
        
        if (users.length > 0) {
            res.json({ success: true, user: users[0] });
        } else {
            res.status(401).json({ success: false, message: 'ชื่อผู้ใช้ หรือ รหัสผ่านไม่ถูกต้อง' });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// API 2: ดึงรายชื่อแมลงทั้งหมด (สำหรับทำ Dropdown เลือกแมลง)
app.get('/api/pests', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT pest_id, pest_name FROM pest ORDER BY pest_name ASC');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// API 3: ตรวจสอบสถานะกลุ่มยา (แนะนำ 🟢 VS ห้ามใช้ 🔴)
app.get('/api/moa-status/:userId/:pestId', async (req, res) => {
    const { userId, pestId } = req.params;
    
    try {
        // 1. หากลุ่มยาที่ติด Blacklist (เพิ่งใช้ไป 3 ครั้งล่าสุด)
        const [forbidden] = await pool.query(`
            SELECT DISTINCT ai.g_id, g.g_name
            FROM usage_history uh
            JOIN product_trade pt ON uh.p_id = pt.p_id
            JOIN active_ingredient ai ON pt.c_id = ai.c_id
            JOIN irac_moa_group g ON ai.g_id = g.g_id
            WHERE uh.user_id = ? AND uh.pest_id = ?
            ORDER BY uh.spray_date DESC
            LIMIT 3
        `, [userId, pestId]);

        // แปลงเป็น Array ของ g_id เพื่อเอาไปกรอง
        const forbiddenIds = forbidden.map(item => item.g_id);

        // 2. หากลุ่มยาที่แนะนำ (สามารถกำจัดแมลงนี้ได้ และต้องไม่ซ้ำกับ Blacklist)
        let recommendedQuery = `
            SELECT DISTINCT g.g_id, g.g_name
            FROM ingredient_pest_control ipc
            JOIN active_ingredient ai ON ipc.c_id = ai.c_id
            JOIN irac_moa_group g ON ai.g_id = g.g_id
            WHERE ipc.pest_id = ?
        `;
        const queryParams = [pestId];

        // ถ้ามีกลุ่มที่ติด Blacklist ให้ตัดออกจากการแนะนำ
        if (forbiddenIds.length > 0) {
            recommendedQuery += ` AND g.g_id NOT IN (?)`;
            queryParams.push(forbiddenIds);
        }
        recommendedQuery += ` ORDER BY g.g_id ASC`;

        const [recommended] = await pool.query(recommendedQuery, queryParams);

        // ส่งข้อมูลกลับไปให้หน้าบ้านทั้ง 2 ก้อน
        res.json({
            forbidden: forbidden,
            recommended: recommended
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// API 4: ดึงประวัติการใช้ยาล่าสุด (กรองตามผู้ใช้และแมลง)
app.get('/api/history/:userId/:pestId', async (req, res) => {
    const { userId, pestId } = req.params;
    try {
        const [rows] = await pool.query(`
            SELECT uh.history_id, uh.spray_date, pt.p_name AS product_name, ai.c_name AS active_ingredient, g.g_id
            FROM usage_history uh
            JOIN product_trade pt ON uh.p_id = pt.p_id
            JOIN active_ingredient ai ON pt.c_id = ai.c_id
            JOIN irac_moa_group g ON ai.g_id = g.g_id
            WHERE uh.user_id = ? AND uh.pest_id = ?
            ORDER BY uh.spray_date DESC
        `, [userId, pestId]);
        
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// API 5: ดึงรายชื่อสารสามัญ ตามแมลงเป้าหมาย และกลุ่มยา (MoA)
app.get('/api/active-ingredients/:pestId/:gId', async (req, res) => {
    const { pestId, gId } = req.params;
    try {
        const [rows] = await pool.query(`
            SELECT ai.c_id, ai.c_name 
            FROM active_ingredient ai
            JOIN ingredient_pest_control ipc ON ai.c_id = ipc.c_id
            WHERE ipc.pest_id = ? AND ai.g_id = ?
            ORDER BY ai.c_name ASC
        `, [pestId, gId]);
        res.json(rows);
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// API 6: ดึงรายชื่อยี่ห้อสินค้า (Product) ตามสารสามัญ
app.get('/api/products/:cId', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT p_id, p_name FROM product_trade WHERE c_id = ? ORDER BY p_name ASC', [req.params.cId]);
        res.json(rows);
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// API 7: บันทึกประวัติการพ่นยาครั้งใหม่
app.post('/api/usage-history', async (req, res) => {
    const { user_id, pest_id, p_id, spray_date } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO usage_history (user_id, pest_id, p_id, spray_date) VALUES (?, ?, ?, ?)',
            [user_id, pest_id, p_id, spray_date]
        );
        res.json({ success: true, message: 'บันทึกสำเร็จ' });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// API 1.5: ระบบสมัครสมาชิก (Register)
app.post('/api/register', async (req, res) => {
    const { username, password, full_name } = req.body;
    try {
        // 1. เช็คว่ามี username นี้ในระบบหรือยัง
        const [existingUsers] = await pool.query('SELECT user_id FROM users WHERE username = ?', [username]);
        if (existingUsers.length > 0) {
            return res.status(400).json({ success: false, message: 'ชื่อผู้ใช้นี้ถูกใช้งานแล้ว กรุณาใช้ชื่ออื่น' });
        }

        // 2. บันทึกผู้ใช้ใหม่ลงฐานข้อมูล
        await pool.query(
            'INSERT INTO users (username, password, full_name) VALUES (?, ?, ?)',
            [username, password, full_name]
        );
        
        res.json({ success: true, message: 'สมัครสมาชิกสำเร็จ! กรุณาเข้าสู่ระบบ' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const PORT = process.env.PORT || 3000; 

app.listen(PORT, () => {
    console.log(`🚀 Backend Web API running on port ${PORT}`);
});