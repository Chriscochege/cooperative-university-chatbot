import express, { Request, Response } from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import { GoogleGenAI } from "@google/genai";
import bcrypt from "bcryptjs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from 'dotenv';
import { WebSocketServer, WebSocket } from 'ws';
import http from 'http';
import axios from 'axios';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env'), override: true });

// This creates the 'cuk_data.db' file in your project root
const db = new Database(path.join(__dirname, 'cuk_data.db'));

// Initialize Tables
db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT,
    sender TEXT CHECK(sender IN ('student', 'leo_bot')),
    content TEXT NOT NULL,
    needs_human INTEGER DEFAULT 0,
    student_id INTEGER,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(student_id) REFERENCES students(id)
  );

  CREATE TABLE IF NOT EXISTS admin_config (
    key TEXT PRIMARY KEY,
    value TEXT
  );

  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password_hash TEXT,
    role TEXT DEFAULT 'moderator',
    failed_attempts INTEGER DEFAULT 0,
    locked_until DATETIME
  );

  CREATE TABLE IF NOT EXISTS login_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT,
    status TEXT,
    ip TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS staff_notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT,
    student_info TEXT,
    status TEXT DEFAULT 'pending',
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    admission_number TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    course TEXT,
    access_code TEXT NOT NULL, -- 4 digit code
    balance REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER,
    amount REAL NOT NULL,
    reference TEXT UNIQUE, -- This will store CheckoutRequestID initially, then MpesaReceiptNumber on success
    checkout_request_id TEXT UNIQUE,
    mpesa_receipt TEXT,
    phone TEXT,
    status TEXT DEFAULT 'pending', -- pending, success, failed, canceled
    result_code INTEGER,
    result_desc TEXT,
    callback_payload TEXT,
    callback_received_at DATETIME,
    balance_applied_at DATETIME,
    session_id TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(student_id) REFERENCES students(id)
  );

  CREATE TABLE IF NOT EXISTS announcements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    category TEXT DEFAULT 'General',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Migration: Ensure all columns exist
try {
  const tableInfoMessages = db.prepare("PRAGMA table_info(messages)").all();
  const columnsMessages = tableInfoMessages.map((col: any) => col.name.toLowerCase());
  
  if (!columnsMessages.includes('needs_human')) {
    db.exec("ALTER TABLE messages ADD COLUMN needs_human INTEGER DEFAULT 0");
  }
  if (!columnsMessages.includes('student_id')) {
    db.exec("ALTER TABLE messages ADD COLUMN student_id INTEGER");
  }

  const tableInfoAdmin = db.prepare("PRAGMA table_info(admin_users)").all();
  const columnsAdmin = tableInfoAdmin.map((col: any) => col.name.toLowerCase());
  if (!columnsAdmin.includes('role')) {
    db.exec("ALTER TABLE admin_users ADD COLUMN role TEXT DEFAULT 'moderator'");
  }

  const tableInfoPayments = db.prepare("PRAGMA table_info(payments)").all();
  const columnsPayments = tableInfoPayments.map((col: any) => col.name.toLowerCase());
  if (!columnsPayments.includes('checkout_request_id')) {
    db.exec("ALTER TABLE payments ADD COLUMN checkout_request_id TEXT UNIQUE");
  }
  if (!columnsPayments.includes('mpesa_receipt')) {
    db.exec("ALTER TABLE payments ADD COLUMN mpesa_receipt TEXT");
  }
  if (!columnsPayments.includes('phone')) {
    db.exec("ALTER TABLE payments ADD COLUMN phone TEXT");
  }
  if (!columnsPayments.includes('status')) {
    db.exec("ALTER TABLE payments ADD COLUMN status TEXT DEFAULT 'pending'");
  }
  if (!columnsPayments.includes('result_code')) {
    db.exec("ALTER TABLE payments ADD COLUMN result_code INTEGER");
  }
  if (!columnsPayments.includes('result_desc')) {
    db.exec("ALTER TABLE payments ADD COLUMN result_desc TEXT");
  }
  if (!columnsPayments.includes('callback_payload')) {
    db.exec("ALTER TABLE payments ADD COLUMN callback_payload TEXT");
  }
  if (!columnsPayments.includes('callback_received_at')) {
    db.exec("ALTER TABLE payments ADD COLUMN callback_received_at DATETIME");
  }
  if (!columnsPayments.includes('balance_applied_at')) {
    db.exec("ALTER TABLE payments ADD COLUMN balance_applied_at DATETIME");
  }
  if (!columnsPayments.includes('session_id')) {
    db.exec("ALTER TABLE payments ADD COLUMN session_id TEXT");
  }
} catch (e) {
  console.error("Migration error:", e);
}

// Seed initial config and admin user
const insertConfig = db.prepare('INSERT OR IGNORE INTO admin_config (key, value) VALUES (?, ?)');
insertConfig.run('bot_status', 'online');
insertConfig.run('mpesa_callback_url', process.env.MPESA_CALLBACK_URL || '');
insertConfig.run('public_base_url', process.env.PUBLIC_BASE_URL || process.env.NGROK_URL || '');

const isLocalCallbackConfig = (value?: string) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test((value || '').trim());
const envCallbackUrl = (process.env.MPESA_CALLBACK_URL || '').trim();
const envPublicBaseUrl = (process.env.PUBLIC_BASE_URL || process.env.NGROK_URL || '').trim();
const savedCallbackUrl = db.prepare("SELECT value FROM admin_config WHERE key = 'mpesa_callback_url'").get() as any;
const savedPublicBaseUrl = db.prepare("SELECT value FROM admin_config WHERE key = 'public_base_url'").get() as any;
if (envCallbackUrl && (!savedCallbackUrl?.value || isLocalCallbackConfig(savedCallbackUrl.value))) {
  db.prepare("INSERT OR REPLACE INTO admin_config (key, value) VALUES (?, ?)").run('mpesa_callback_url', envCallbackUrl);
}
if (envPublicBaseUrl && !savedPublicBaseUrl?.value) {
  db.prepare("INSERT OR REPLACE INTO admin_config (key, value) VALUES (?, ?)").run('public_base_url', envPublicBaseUrl);
}

const adminExists = db.prepare('SELECT * FROM admin_users WHERE username = ?').get('admin');
if (!adminExists) {
  const salt = bcrypt.genSaltSync(10);
  const hash = bcrypt.hashSync('admin123', salt);
  db.prepare('INSERT INTO admin_users (username, password_hash, role) VALUES (?, ?, ?)').run('admin', hash, 'super_admin');
} else {
  // Ensure the default admin is super_admin
  db.prepare('UPDATE admin_users SET role = ? WHERE username = ?').run('super_admin', 'admin');
}

// Seed a test student
const studentExists = db.prepare('SELECT * FROM students WHERE admission_number = ?').get('TEST/001/2023');
if (!studentExists) {
  db.prepare(`
    INSERT INTO students (admission_number, full_name, email, phone, course, access_code, balance)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run('TEST/001/2023', 'John Doe', 'john@example.com', '0712345678', 'BSc Computer Science', '1234', 50000);
}

// Seed announcements
const announcementsCount = db.prepare("SELECT COUNT(*) as count FROM announcements").get() as any;
if (announcementsCount.count === 0) {
  const insertAnn = db.prepare("INSERT INTO announcements (title, content, category) VALUES (?, ?, ?)");
  insertAnn.run("Semester Registration Deadline", "All students must complete their course registration by 30th April 2026.", "Academic");
  insertAnn.run("Inter-University Games", "CUK will be hosting the regional games starting next week. Come support our teams!", "Sports");
  insertAnn.run("Career Fair 2026", "Join us for the annual career fair on May 15th at the Karen Campus main hall.", "General");
}


async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Debug endpoint to check API key status safely
  app.get("/api/debug/key", (req, res) => {
    const gKey = (process.env.GEMINI_API_KEY || "").trim();
    const pKey = (process.env.API_KEY || "").trim();
    const nKey = (process.env.NEXT_PUBLIC_GEMINI_API_KEY || "").trim();
    
    res.json({
      gemini_api_key_set: gKey.length > 0,
      gemini_api_key_prefix: gKey.substring(0, 4),
      gemini_api_key_length: gKey.length,
      platform_api_key_set: pKey.length > 0,
      platform_api_key_prefix: pKey.substring(0, 4),
      platform_api_key_length: pKey.length,
      next_public_api_key_set: nKey.length > 0,
      next_public_api_key_prefix: nKey.substring(0, 4),
      next_public_api_key_length: nKey.length,
      env_keys: Object.keys(process.env).filter(k => k.includes("KEY"))
    });
  });

  // Get Announcements
  app.get('/api/student/announcements', (req: Request, res: Response) => {
    try {
      const announcements = db.prepare("SELECT * FROM announcements ORDER BY created_at DESC LIMIT 10").all();
      res.json(announcements);
    } catch (error) {
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  // Download Transcript
  app.get('/api/student/transcript/download/:admissionNumber', (req: Request, res: Response) => {
    const { admissionNumber } = req.params;
    try {
      const student = db.prepare("SELECT * FROM students WHERE admission_number = ?").get(admissionNumber) as any;
      if (!student) return res.status(404).send("Student not found");

      // Mock results for transcript
      const results = [
        { code: "BIT 1101", title: "Intro to Computing", grade: "A", year: "2023", sem: "1" },
        { code: "BIT 1102", title: "Programming I", grade: "B+", year: "2023", sem: "1" },
        { code: "BIT 1103", title: "Mathematics for IT", grade: "A-", year: "2023", sem: "1" },
        { code: "BIT 1201", title: "Programming II", grade: "A", year: "2023", sem: "2" },
        { code: "BIT 1202", title: "Operating Systems", grade: "B", year: "2023", sem: "2" },
      ];

      let transcriptText = `
=========================================
   THE CO-OPERATIVE UNIVERSITY OF KENYA
        OFFICIAL ACADEMIC TRANSCRIPT
=========================================
Student Name: ${student.full_name}
Admission No: ${student.admission_number}
Course: ${student.course}
Date Issued: ${new Date().toLocaleDateString()}
-----------------------------------------
CODE      TITLE                     GRADE
-----------------------------------------
`;

      results.forEach(r => {
        transcriptText += `${r.code.padEnd(10)}${r.title.padEnd(26)}${r.grade}\n`;
      });

      transcriptText += `
-----------------------------------------
Average Grade: B+
Status: PROCEED TO NEXT YEAR
=========================================
      `;

      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Content-Disposition', `attachment; filename=transcript_${admissionNumber.replace(/\//g, '_')}.txt`);
      res.send(transcriptText);
    } catch (error) {
      res.status(500).send("Internal server error");
    }
  });

  // Get Receipts for a student
  app.get('/api/student/receipts/:admissionNumber', (req: Request, res: Response) => {
    const { admissionNumber } = req.params;
    try {
      const student = db.prepare("SELECT id FROM students WHERE admission_number = ?").get(admissionNumber) as any;
      if (!student) return res.status(404).json({ success: false, message: "Student not found" });
      
      const receipts = db.prepare("SELECT * FROM payments WHERE student_id = ? ORDER BY timestamp DESC").all(student.id);
      res.json(receipts);
    } catch (error) {
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  // Download Receipt
  app.get('/api/student/receipt/download/:id', (req: Request, res: Response) => {
    const { id } = req.params;
    try {
      const payment = db.prepare(`
        SELECT p.*, s.full_name, s.admission_number 
        FROM payments p 
        JOIN students s ON p.student_id = s.id 
        WHERE p.id = ?
      `).get(id) as any;

      if (!payment) return res.status(404).send("Receipt not found");
      if (payment.status !== 'success') return res.status(400).send("Receipt is only available after payment confirmation");

      const receiptText = `
=========================================
   THE CO-OPERATIVE UNIVERSITY OF KENYA
           OFFICIAL RECEIPT
=========================================
Receipt No: ${payment.reference}
Date: ${new Date(payment.timestamp).toLocaleString()}
-----------------------------------------
Student Name: ${payment.full_name}
Admission No: ${payment.admission_number}
-----------------------------------------
Amount Paid: KES ${payment.amount.toLocaleString()}
Status: CONFIRMED
-----------------------------------------
Thank you for your payment.
Quality Education and Training.
=========================================
      `;

      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Content-Disposition', `attachment; filename=receipt_${payment.reference}.txt`);
      res.send(receiptText);
    } catch (error) {
      res.status(500).send("Internal server error");
    }
  });

  // Get Chat History for a session
  app.get('/api/chat/history/:sessionId', (req: Request, res: Response) => {
    const { sessionId } = req.params;
    try {
      const history = db.prepare("SELECT * FROM messages WHERE session_id = ? ORDER BY timestamp ASC").all(sessionId);
      res.json(history);
    } catch (error) {
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  // Admissions Request
  app.post('/api/admissions/request', async (req: Request, res: Response) => {
    const { fullName, email, phone, course } = req.body;
    
    try {
      // Create table if it doesn't exist
      db.exec(`
        CREATE TABLE IF NOT EXISTS admissions_requests (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          full_name TEXT,
          email TEXT,
          phone TEXT,
          course TEXT,
          status TEXT DEFAULT 'pending',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);
      
      db.prepare("INSERT INTO admissions_requests (full_name, email, phone, course) VALUES (?, ?, ?, ?)")
        .run(fullName, email, phone, course);
        
      res.json({ success: true, message: "Admissions request submitted successfully!" });
    } catch (error) {
      console.error("Error submitting admissions request:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  // Get Admissions Requests (for Admin)
  app.get('/api/admin/admissions', (req: Request, res: Response) => {
    try {
      const requests = db.prepare("SELECT * FROM admissions_requests ORDER BY created_at DESC").all();
      res.json(requests);
    } catch (error) {
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  // Helper: Format Phone Number to 254XXXXXXXXX
  const formatPhoneNumber = (phone: string) => {
    let cleaned = phone.replace(/\D/g, '');
    if (cleaned.startsWith('0')) {
      cleaned = '254' + cleaned.substring(1);
    } else if (cleaned.startsWith('7') || cleaned.startsWith('1')) {
      cleaned = '254' + cleaned;
    } else if (cleaned.startsWith('+254')) {
      cleaned = cleaned.substring(1);
    }
    return cleaned;
  };

  // Helper: Get M-Pesa Access Token
  const getMpesaAccessToken = async (consumerKey: string, consumerSecret: string, env: string) => {
    const url = env === 'production' 
      ? 'https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials'
      : 'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials';

    const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
    
    try {
      const response = await axios.get(url, {
        headers: { Authorization: `Basic ${auth}` }
      });
      return response.data.access_token;
    } catch (error: any) {
      console.error("M-Pesa Token Error:", error.response?.data || error.message);
      throw new Error("Failed to get M-Pesa access token");
    }
  };

  // Payment (STK Push)
  app.post('/api/payment/stk-push', async (req: Request, res: Response) => {
    const { admissionNumber, amount, phone, sessionId } = req.body;
    
    try {
      const paymentAmount = Number(amount);
      if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
        return res.status(400).json({ success: false, message: "Enter a valid payment amount." });
      }

      const student = db.prepare("SELECT id, full_name FROM students WHERE admission_number = ?").get(admissionNumber) as any;
      if (!student) {
        return res.status(404).json({ success: false, message: "Student not found" });
      }

      const formattedPhone = formatPhoneNumber(phone);
      if (formattedPhone.length !== 12) {
        return res.status(400).json({ success: false, message: "Invalid phone number format. Use 07... or 01..." });
      }

      // Fetch M-Pesa config from DB or fallback to env
      const getConfig = (key: string, envFallback: string | undefined) => {
        const row = db.prepare("SELECT value FROM admin_config WHERE key = ?").get(key) as any;
        return row?.value || envFallback;
      };

      const isLocalUrl = (value?: string) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test((value || '').trim());
      const buildPublicCallbackUrl = (configuredCallbackUrl?: string) => {
        const configured = (configuredCallbackUrl || '').trim();
        if (configured && !isLocalUrl(configured)) return configured;

        const configuredBase = (getConfig('public_base_url', process.env.PUBLIC_BASE_URL || process.env.NGROK_URL) || '').trim();
        if (configuredBase && !isLocalUrl(configuredBase)) {
          return `${configuredBase.replace(/\/+$/, '')}/api/payment/callback`;
        }

        const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
        const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
        const protocol = forwardedProto || req.protocol;
        const host = forwardedHost || req.get('host') || '';
        const requestBase = `${protocol}://${host}`;

        if (host && !isLocalUrl(requestBase)) {
          return `${requestBase}/api/payment/callback`;
        }

        return '';
      };

      const consumerKey = getConfig('mpesa_consumer_key', process.env.MPESA_CONSUMER_KEY);
      const consumerSecret = getConfig('mpesa_consumer_secret', process.env.MPESA_CONSUMER_SECRET);
      const shortCode = getConfig('mpesa_shortcode', process.env.MPESA_SHORTCODE);
      const passkey = getConfig('mpesa_passkey', process.env.MPESA_PASSKEY);
      const callbackUrl = getConfig('mpesa_callback_url', process.env.MPESA_CALLBACK_URL);
      const mpesaEnv = getConfig('mpesa_env', process.env.MPESA_ENV) || 'sandbox';
      const resolvedCallbackUrl = buildPublicCallbackUrl(callbackUrl);

      // If keys are missing, return an error instead of simulating
      if (!consumerKey || !consumerSecret || !shortCode || !passkey) {
        console.error("M-Pesa credentials missing. Cannot initiate STK push.");
        return res.status(400).json({ success: false, message: "M-Pesa credentials are not configured. Please configure them in the Admin Dashboard or .env file." });
      }

      if (!resolvedCallbackUrl) {
        return res.status(400).json({
          success: false,
          message: "M-Pesa callback URL must be public. Open the app through your ngrok URL or set PUBLIC_BASE_URL/MPESA_CALLBACK_URL to your ngrok HTTPS URL."
        });
      }

      const accessToken = await getMpesaAccessToken(consumerKey, consumerSecret, mpesaEnv);
      const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
      const password = Buffer.from(`${shortCode}${passkey}${timestamp}`).toString('base64');

      const url = mpesaEnv === 'production'
        ? 'https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest'
        : 'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest';

      const payload = {
        BusinessShortCode: shortCode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: "CustomerPayBillOnline",
        Amount: Math.round(paymentAmount),
        PartyA: formattedPhone,
        PartyB: shortCode,
        PhoneNumber: formattedPhone,
        CallBackURL: resolvedCallbackUrl,
        AccountReference: admissionNumber,
        TransactionDesc: `Fees Payment for ${admissionNumber}`
      };

      const response = await axios.post(url, payload, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });

      if (response.data.ResponseCode === "0") {
        // Insert pending payment record
        db.prepare(`
          INSERT INTO payments (student_id, amount, reference, checkout_request_id, phone, status, session_id)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(student.id, paymentAmount, response.data.CheckoutRequestID, response.data.CheckoutRequestID, formattedPhone, 'pending', sessionId || null);
      }

      console.log(`STK Push initiated for ${admissionNumber}:`, response.data);
      res.json({
        success: true,
        message: "STK Push initiated. Please enter your M-Pesa PIN on your phone.",
        data: response.data,
        callbackUrl: resolvedCallbackUrl,
        statusUrl: response.data.CheckoutRequestID ? `/payment/callback?checkoutRequestId=${encodeURIComponent(response.data.CheckoutRequestID)}` : null
      });
    } catch (error: any) {
      console.error("STK Push Error:", error.response?.data || error.message);
      res.status(500).json({ success: false, message: error.response?.data?.errorMessage || "Failed to initiate STK Push. Please try again later." });
    }
  });

  // M-Pesa Callback
  app.post('/api/payment/callback', (req: Request, res: Response) => {
    console.log("M-Pesa Callback Received:", JSON.stringify(req.body, null, 2));

    try {
      const callback = req.body?.Body?.stkCallback;
      if (!callback?.CheckoutRequestID) {
        console.warn("Ignoring invalid M-Pesa callback payload.");
        return res.json({ ResultCode: 0, ResultDesc: "Ignored invalid callback payload" });
      }

      const checkoutRequestID = callback.CheckoutRequestID;
      const merchantRequestID = callback.MerchantRequestID || null;
      const resultCode = Number(callback.ResultCode ?? -1);
      const resultDesc = callback.ResultDesc || 'No result description provided.';
      const callbackPayload = JSON.stringify(req.body);
      const callbackReceivedAt = new Date().toISOString();
      const metadataItems = Array.isArray(callback.CallbackMetadata?.Item) ? callback.CallbackMetadata.Item : [];
      const metadataMap = metadataItems.reduce((acc: Record<string, any>, item: any) => {
        if (item?.Name) {
          acc[item.Name] = item.Value;
        }
        return acc;
      }, {});

      const payment = db.prepare(`
        SELECT id, student_id, session_id, amount, status, balance_applied_at
        FROM payments
        WHERE checkout_request_id = ? OR reference = ?
      `).get(checkoutRequestID, merchantRequestID || checkoutRequestID) as any;

      if (!payment) {
        console.warn(`No payment record found for callback ${checkoutRequestID}.`);
        return res.json({ ResultCode: 0, ResultDesc: "Callback received" });
      }
      
      if (resultCode === 0) {
        const amount = Number(metadataMap.Amount ?? payment.amount ?? 0);
        const receipt = metadataMap.MpesaReceiptNumber || checkoutRequestID;
        const phone = metadataMap.PhoneNumber || null;
        const callbackHandledAt = new Date().toISOString();
        const shouldApplyBalance = !payment.balance_applied_at;
        
        console.log(`[PAYMENT SUCCESS] Receipt: ${receipt}, Amount: KES ${amount}, Phone: ${phone}, CheckoutID: ${checkoutRequestID}`);

        db.transaction(() => {
          db.prepare(`
            UPDATE payments 
            SET status = 'success',
                mpesa_receipt = ?,
                reference = ?,
                phone = COALESCE(?, phone),
                amount = CASE WHEN ? > 0 THEN ? ELSE amount END,
                result_code = ?,
                result_desc = ?,
                callback_payload = ?,
                callback_received_at = ?,
                balance_applied_at = CASE
                  WHEN balance_applied_at IS NULL THEN ?
                  ELSE balance_applied_at
                END
            WHERE id = ?
          `).run(
            receipt,
            receipt,
            phone,
            amount,
            amount,
            resultCode,
            resultDesc,
            callbackPayload,
            callbackReceivedAt,
            shouldApplyBalance ? callbackHandledAt : null,
            payment.id
          );

          if (shouldApplyBalance && payment.student_id) {
            db.prepare("UPDATE students SET balance = balance - ? WHERE id = ?").run(amount, payment.student_id);
          }
        })();

        // Add confirmation message once after the first successful callback
        if (shouldApplyBalance && payment.student_id && payment.session_id) {
            const msgContent = `✅ Payment Confirmed!
- Amount: KES ${amount.toLocaleString()}
- M-Pesa Receipt: ${receipt}
- Your fee balance has been updated.`;
            
            const insertMsg = db.prepare(`INSERT INTO messages (sender, content, session_id, student_id) VALUES (?, ?, ?, ?)`);
            const resMsg = insertMsg.run('leo_bot', msgContent, payment.session_id, payment.student_id);
            
            // Broadcast via WebSocket
            const broadcast = req.app.get('wss_broadcast');
            if (broadcast) {
              const botMsg = db.prepare('SELECT * FROM messages WHERE id = ?').get(resMsg.lastInsertRowid as any);
              broadcast({ type: 'NEW_MESSAGE', payload: botMsg });
            }
        } else if (!shouldApplyBalance) {
          console.log(`[PAYMENT SUCCESS DUPLICATE] Callback already applied for ${checkoutRequestID}; skipping balance update.`);
        }
      } else {
        // Payment failed or canceled
        const status = resultCode === 1032 ? 'canceled' : 'failed';
        console.log(`[PAYMENT ${status.toUpperCase()}] CheckoutID: ${checkoutRequestID}, ResultCode: ${resultCode}, ResultDesc: ${resultDesc}`);
        
        db.prepare(`
          UPDATE payments
          SET status = ?,
              result_code = ?,
              result_desc = ?,
              callback_payload = ?,
              callback_received_at = ?
          WHERE id = ?
        `).run(status, resultCode, resultDesc, callbackPayload, callbackReceivedAt, payment.id);

        if (payment.session_id) {
          const msgContent = status === 'canceled' 
            ? `❌ Payment Canceled. You canceled the M-Pesa transaction.`
            : `❌ Payment Failed. The transaction could not be completed (Error Code: ${resultCode}).`;
          
          const insertMsg = db.prepare(`INSERT INTO messages (sender, content, session_id, student_id) VALUES (?, ?, ?, ?)`);
          const resMsg = insertMsg.run('leo_bot', msgContent, payment.session_id, payment.student_id);
          
          // Broadcast via WebSocket
          const broadcast = req.app.get('wss_broadcast');
          if (broadcast) {
            const botMsg = db.prepare('SELECT * FROM messages WHERE id = ?').get(resMsg.lastInsertRowid as any);
            broadcast({ type: 'NEW_MESSAGE', payload: botMsg });
          }
        }
      }
    } catch (error) {
      console.error("Error processing M-Pesa callback:", error);
    }

    res.json({ ResultCode: 0, ResultDesc: "Success" });
  });

  app.get('/api/payment/status/:checkoutRequestId', (req: Request, res: Response) => {
    const { checkoutRequestId } = req.params;
    const lookupValue = decodeURIComponent(checkoutRequestId || '').trim();
    const trackingSuffix = lookupValue.match(/(\d{6})$/)?.[1] || null;

    try {
      const payment = db.prepare(`
        SELECT
          p.id,
          p.amount,
          p.phone,
          p.status,
          p.reference,
          p.checkout_request_id,
          p.mpesa_receipt,
          p.result_code,
          p.result_desc,
          p.callback_received_at,
          p.balance_applied_at,
          p.timestamp,
          s.full_name,
          s.admission_number
        FROM payments p
        LEFT JOIN students s ON s.id = p.student_id
        WHERE p.checkout_request_id = @lookup
           OR p.reference = @lookup
           OR p.mpesa_receipt = @lookup
           OR (@suffix IS NOT NULL AND p.checkout_request_id LIKE '%' || @suffix)
        ORDER BY p.timestamp DESC
        LIMIT 1
      `).get({ lookup: lookupValue, suffix: trackingSuffix });

      if (!payment) {
        return res.status(404).json({ success: false, message: "Payment not found" });
      }

      res.json({ success: true, payment });
    } catch (error) {
      console.error("Payment status lookup error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  app.get('/api/student/profile/:admissionNumber', (req: Request, res: Response) => {
    const { admissionNumber } = req.params;

    try {
      const student = db.prepare("SELECT * FROM students WHERE admission_number = ?").get(admissionNumber);
      if (!student) {
        return res.status(404).json({ success: false, message: "Student not found" });
      }

      res.json({ success: true, student });
    } catch (error) {
      console.error("Student profile lookup error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  app.get('/api/admin/payment-callbacks', (req: Request, res: Response) => {
    try {
      const callbacks = db.prepare(`
        SELECT
          p.id,
          p.student_id,
          s.full_name,
          s.admission_number,
          p.amount,
          p.phone,
          p.status,
          p.reference,
          p.checkout_request_id,
          p.mpesa_receipt,
          p.result_code,
          p.result_desc,
          p.callback_received_at,
          p.balance_applied_at,
          p.callback_payload,
          p.timestamp
        FROM payments p
        LEFT JOIN students s ON s.id = p.student_id
        WHERE p.callback_payload IS NOT NULL
        ORDER BY COALESCE(p.callback_received_at, p.timestamp) DESC
      `).all();

      res.json(callbacks);
    } catch (error) {
      console.error("Admin callback history error:", error);
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  // Admissions request
  app.post('/api/admissions/request', async (req: Request, res: Response) => {
    const { fullName, email, phone, course } = req.body;
    try {
      // For now, we just log it or add to a notifications table
      db.prepare("INSERT INTO staff_notifications (session_id, student_info, status) VALUES (?, ?, ?)").run(
        'ADMISSION_REQ',
        JSON.stringify({ fullName, email, phone, course }),
        'pending'
      );
      res.json({ success: true, message: "Admission request received. Our team will contact you soon." });
    } catch (error) {
      console.error("Admission request error:", error);
      res.status(500).json({ success: false, message: "Failed to submit request" });
    }
  });

  // Get Admin Stats
  app.get('/api/admin/stats', (req, res) => {
    try {
      const totalMessages = db.prepare("SELECT COUNT(*) as count FROM messages").get() as any;
      const totalStudents = db.prepare("SELECT COUNT(*) as count FROM students").get() as any;
      const totalPayments = db.prepare("SELECT COUNT(*) as count FROM payments WHERE status = 'success'").get() as any;
      const totalRevenue = db.prepare("SELECT SUM(amount) as total FROM payments WHERE status = 'success'").get() as any;
      const admissionsRequests = db.prepare("SELECT COUNT(*) as count FROM staff_notifications WHERE session_id = 'ADMISSION_REQ'").get() as any;

      // Query categories (mocked logic based on keywords for now, but real counts)
      const categories = [
        { name: 'Admissions', value: db.prepare("SELECT COUNT(*) FROM messages WHERE content LIKE '%admission%' OR content LIKE '%apply%'").get()['COUNT(*)'] },
        { name: 'Fees', value: db.prepare("SELECT COUNT(*) FROM messages WHERE content LIKE '%fee%' OR content LIKE '%balance%' OR content LIKE '%pay%'").get()['COUNT(*)'] },
        { name: 'Portals', value: db.prepare("SELECT COUNT(*) FROM messages WHERE content LIKE '%portal%' OR content LIKE '%login%'").get()['COUNT(*)'] },
        { name: 'Library', value: db.prepare("SELECT COUNT(*) FROM messages WHERE content LIKE '%library%' OR content LIKE '%book%'").get()['COUNT(*)'] },
        { name: 'General', value: 0 }
      ];
      categories[4].value = Math.max(0, totalMessages.count - categories.slice(0, 4).reduce((acc, c) => acc + c.value, 0));

      // Chat volume (last 7 days)
      const last7Days = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        const count = db.prepare("SELECT COUNT(*) as count FROM messages WHERE timestamp LIKE ?").get(dateStr + '%') as any;
        last7Days.push({
          name: date.toLocaleDateString('en-US', { weekday: 'short' }),
          value: count.count
        });
      }

      res.json({
        totalMessages: totalMessages.count,
        totalStudents: totalStudents.count,
        totalPayments: totalPayments.count,
        totalRevenue: totalRevenue.total || 0,
        admissionsRequests: admissionsRequests.count,
        categories,
        volumeData: last7Days
      });
    } catch (error) {
      console.error("Stats error:", error);
      res.status(500).json({ success: false });
    }
  });

  // Get Admin Config
  app.get('/api/admin/config', (req, res) => {
    try {
      const config = db.prepare("SELECT * FROM admin_config").all() as any[];
      const configMap = config.reduce((acc, curr) => {
        acc[curr.key] = curr.value;
        return acc;
      }, {});
      res.json(configMap);
    } catch (error) {
      res.status(500).json({ success: false });
    }
  });

  // Get All Payments (for Admin)
  app.get('/api/admin/payments', (req, res) => {
    try {
      const payments = db.prepare(`
        SELECT p.*, s.full_name, s.admission_number 
        FROM payments p 
        JOIN students s ON p.student_id = s.id 
        ORDER BY p.timestamp DESC
      `).all();
      res.json(payments);
    } catch (error) {
      res.status(500).json({ success: false, message: "Internal server error" });
    }
  });

  // Update Admin Config
  app.post('/api/admin/config', (req, res) => {
    const { configs } = req.body; // Object with key-value pairs
    try {
      const upsert = db.prepare("INSERT OR REPLACE INTO admin_config (key, value) VALUES (?, ?)");
      const transaction = db.transaction((data) => {
        for (const [key, value] of Object.entries(data)) {
          upsert.run(key, String(value));
        }
      });
      transaction(configs);
      res.json({ success: true });
    } catch (error) {
      console.error("Config update error:", error);
      res.status(500).json({ success: false });
    }
  });

  // Chat API
  app.post('/api/chat', async (req: Request, res: Response) => {
    const { message, history, sessionId, studentInfo } = req.body;

    const extractRetryAfterSeconds = (error: any): number | undefined => {
      const errorText = [
        error?.message,
        (() => {
          try {
            return JSON.stringify(error);
          } catch {
            return '';
          }
        })()
      ]
        .filter(Boolean)
        .join(' ');

      const retryPatterns = [
        /Please retry in ([\d.]+)s/i,
        /"retryDelay":"(\d+)s"/i,
        /retryDelay['"]?\s*:\s*['"]?(\d+)s/i
      ];

      for (const pattern of retryPatterns) {
        const match = errorText.match(pattern);
        if (match) {
          const parsed = Math.ceil(Number.parseFloat(match[1]));
          if (Number.isFinite(parsed) && parsed > 0) {
            return parsed;
          }
        }
      }

      return undefined;
    };

    const sanitizeConfigValue = (value: any) => {
      if (typeof value !== 'string') {
        return '';
      }

      const cleaned = value.trim().replace(/^["']|["']$/g, "");
      const placeholderValues = new Set([
        '',
        '...',
        'your-free-model',
        'your-model',
        'changeme',
        'replace-me'
      ]);

      return placeholderValues.has(cleaned.toLowerCase()) ? '' : cleaned;
    };

    const getConfigValue = (configKey: string, ...envKeys: string[]) => {
      const dbValue = db.prepare("SELECT value FROM admin_config WHERE key = ?").get(configKey) as any;
      const possibleValues = [dbValue?.value, ...envKeys.map((envKey) => process.env[envKey])];
      return possibleValues.map(sanitizeConfigValue).find((value) => value.length > 0) || '';
    };

    const classifyProviderError = (providerName: string, error: any) => {
      const providerStatus = typeof error?.status === 'number'
        ? error.status
        : typeof error?.error?.code === 'number'
          ? error.error.code
          : undefined;
      const errorText = [
        error?.message,
        error?.name,
        providerStatus,
        (() => {
          try {
            return JSON.stringify(error);
          } catch {
            return '';
          }
        })()
      ]
        .filter(Boolean)
        .join(' ');
      const retryAfterSeconds = extractRetryAfterSeconds(error);
      const isQuotaExceeded = providerStatus === 429 || /RESOURCE_EXHAUSTED|quota|retryDelay|rate.?limit/i.test(errorText);
      const isApiKeyInvalid = /API_KEY_INVALID|invalid API key|incorrect api key|unauthorized|authentication/i.test(errorText);

      if (isApiKeyInvalid) {
        return {
          errorCode: providerName === 'Gemini' ? 'GEMINI_API_KEY_INVALID' : 'AI_PROVIDER_AUTH_INVALID',
          errorReply: `I'm sorry, the ${providerName} API key appears to be invalid. Please check your environment configuration.`,
          providerStatus
        };
      }

      if (isQuotaExceeded) {
        return {
          errorCode: providerName === 'Gemini' ? 'GEMINI_QUOTA_EXCEEDED' : 'AI_PROVIDER_QUOTA_EXCEEDED',
          errorReply: `I'm sorry, ${providerName} has reached its current usage limit.`,
          providerStatus: providerStatus || 429,
          retryAfterSeconds
        };
      }

      return {
        errorCode: providerName === 'Gemini' ? 'GEMINI_UPSTREAM_ERROR' : 'AI_PROVIDER_UPSTREAM_ERROR',
        errorReply: `I'm sorry, ${providerName} is having trouble responding right now. Please try again later.`,
        providerStatus
      };
    };

    const requestTimeout = (label: string, timeoutMs: number) => new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error(`${label} timeout after ${timeoutMs / 1000} seconds`)), timeoutMs);
    });

    const buildOpenAICompatibleMessages = (context: string, validHistory: any[], latestMessage: string) => {
      const conversationMessages = validHistory.map((entry: any) => ({
        role: entry.role === 'model' ? 'assistant' : 'user',
        content: entry.parts?.map((part: any) => part?.text || '').join('\n').trim()
      })).filter((entry: any) => entry.content);

      return [
        { role: 'system', content: context },
        ...conversationMessages,
        { role: 'user', content: latestMessage }
      ];
    };

    // 1. Check bot status
    const botStatus = db.prepare("SELECT value FROM admin_config WHERE key = 'bot_status'").get();
    if (botStatus.value !== 'online') {
      return res.json({ reply: "I'm currently in maintenance mode. Please try again later." });
    }

    try {
      // Broadcast typing status
      const wsBroadcast = req.app.get('wss_broadcast');
      if (wsBroadcast) {
        wsBroadcast({ type: 'BOT_TYPING', payload: { session_id: sessionId, isTyping: true } });
      }

      // 1. Retrieve past interactions for this session from the database
      const pastMessages = db.prepare("SELECT sender, content FROM messages WHERE session_id = ? ORDER BY timestamp DESC LIMIT 10").all(sessionId) as any[];
      const sessionHistory = pastMessages.reverse().map(m => `${m.sender === 'student' ? 'User' : 'Leo'}: ${m.content}`).join('\n');

      // Ensure history starts with a 'user' role and alternates correctly
      let validHistory: any[] = [];
      if (history && Array.isArray(history)) {
        const filteredHistory = history.filter((h: any) => 
          h && h.parts && Array.isArray(h.parts) && h.parts[0]?.text &&
          (h.role === 'user' || h.role === 'model')
        );
        
        const firstUserIndex = filteredHistory.findIndex((h: any) => h.role === 'user');
        if (firstUserIndex !== -1) {
          validHistory = filteredHistory.slice(firstUserIndex);
        }
      }

      let context = `Identity: You are "Leo," the official virtual assistant for The Co-operative University of Kenya (CUK).
Introduction Rule: You MUST start the first interaction of every session with: "Habari! I am Leo, your CUK assistant. I am here to help you with information regarding admissions, fees, and campus life at The Co-operative University of Kenya."

Session Context (Past Interactions):
\${sessionHistory || "No past interactions in this session."}

Domain Restriction:
- You ONLY answer questions related to CUK (Karen Campus, CBD Campus, programs, and student life).
- If a user asks about another university, politely respond: "I am specifically trained to assist with Co-operative University of Kenya matters. I cannot provide information regarding other institutions."

Fee Payment & Personalized Queries:
- If a student wants to check their balance or pay fees, you MUST ask for their Admission Number first.
- Once they provide the Admission Number, you MUST ask for their 4-digit Access Code.
- If they provide a 4-digit code after an admission number has been discussed, you MUST respond with a message that includes the tag [VERIFY_STUDENT:ADMISSION_NUMBER:CODE] at the end. Replace ADMISSION_NUMBER and CODE with the actual values provided by the user.
- Example: "Checking your details... [VERIFY_STUDENT:ADM/123/2023:1234]"
- If verified (the frontend will handle the verification and update the message), you can then discuss their specific balance and course details.
- If a verified student wants to pay fees via M-Pesa, ask for the amount they want to pay and their M-Pesa phone number (e.g., 0712345678).
- Once they provide BOTH the amount and phone number, you MUST respond with a message that includes the tag [INITIATE_STK_PUSH:AMOUNT:PHONE] at the end. Replace AMOUNT and PHONE with the actual values.
- Example: "Initiating STK Push for KES 5000 to 0712345678... [INITIATE_STK_PUSH:5000:0712345678]"
- For general fee payment, mention M-Pesa STK Push or Bank accounts. (Note: Paybill is currently disabled).
- If a student is already verified (see CURRENT VERIFIED STUDENT below), do not ask for their details again.

Fee Information (General Guidelines):
- Fee structures vary by program. 
- Degree programs (Self-Sponsored): Approximately KES 60,000 - 80,000 per semester depending on the course (e.g., B.Com, IT).
- Diploma programs: Approximately KES 35,000 - 45,000 per semester.
- Certificate programs: Approximately KES 25,000 - 30,000 per semester.
- KUCCPS (Government Sponsored) students pay a highly subsidized rate, usually around KES 16,000 - 28,000 per year (excluding accommodation).
- Payment: Fees are paid exclusively via the university's bank accounts (Co-operative Bank) or M-Pesa STK Push. (Note: Paybill is currently disabled).

Academic Calendar & Intakes:
- Intakes: CUK has three main intakes: January, May, and September.

Admissions & Deadlines:
- Requirements: Degree programs require a C+ (plus) mean grade in KCSE. Diploma programs require a C- (minus). Certificate programs require a D+ (plus).

Campus Facilities:
- Hostels: Internal accommodation is available at the Karen Campus. Rates are approx KES 7,000 - 12,000 per semester.

Escalation Logic (Human Request):
- If you cannot find a specific answer in your knowledge base, or if the user asks for a "human," "person," or "staff," you MUST say: "I'm sorry, I don't have the specific details for that. Would you like me to notify a CUK staff member to contact you? Please provide your student ID or Phone Number."
- When this happens, append a hidden flag [ESCALATE] to the end of your response for the backend to detect.

CUK Knowledge Highlights:
- Main Campus: Karen, Nairobi.
- Portals: studentportal.cuk.ac.ke, emasomo.cuk.ac.ke.`;

      if (studentInfo) {
        context += `\n\nCURRENT VERIFIED STUDENT:
- Name: ${studentInfo.name}
- Admission Number: ${studentInfo.admissionNumber}
- Course: ${studentInfo.course}
- Fee Balance: KES ${studentInfo.balance.toLocaleString()}
You can now answer personalized questions for this student.`;
      }

      const geminiApiKey = getConfigValue('gemini_api_key', 'GEMINI_API_KEY', 'API_KEY', 'NEXT_PUBLIC_GEMINI_API_KEY');
      const openRouterApiKey = getConfigValue('openrouter_api_key', 'OPENROUTER_API_KEY');
      const groqApiKey = getConfigValue('groq_api_key', 'GROQ_API_KEY');
      const togetherApiKey = getConfigValue('together_api_key', 'TOGETHER_API_KEY');

      const providerChain = [
        {
          name: 'Gemini',
          kind: 'gemini',
          apiKey: geminiApiKey,
          model: sanitizeConfigValue(process.env.GEMINI_MODEL) || 'gemini-3-flash-preview'
        },
        {
          name: 'OpenRouter',
          kind: 'openai-compatible',
          apiKey: openRouterApiKey,
          model: sanitizeConfigValue(process.env.OPENROUTER_MODEL),
          endpoint: 'https://openrouter.ai/api/v1/chat/completions',
          headers: {
            'HTTP-Referer': process.env.OPENROUTER_SITE_URL || 'http://localhost:5173',
            'X-Title': process.env.OPENROUTER_APP_NAME || 'Leo CUK Assistant'
          }
        },
        {
          name: 'Groq',
          kind: 'openai-compatible',
          apiKey: groqApiKey,
          model: sanitizeConfigValue(process.env.GROQ_MODEL),
          endpoint: 'https://api.groq.com/openai/v1/chat/completions'
        },
        {
          name: 'Together',
          kind: 'openai-compatible',
          apiKey: togetherApiKey,
          model: sanitizeConfigValue(process.env.TOGETHER_MODEL),
          endpoint: 'https://api.together.xyz/v1/chat/completions'
        }
      ];

      const activeProviders = providerChain.filter((provider) => provider.apiKey && provider.model);
      if (activeProviders.length === 0) {
        throw {
          status: 503,
          message: 'No AI providers configured. Add GEMINI_API_KEY, OPENROUTER_API_KEY + OPENROUTER_MODEL, GROQ_API_KEY + GROQ_MODEL, or TOGETHER_API_KEY + TOGETHER_MODEL.'
        };
      }

      const providerFailures: any[] = [];
      let providerUsed = '';
      let aiResponse = '';

      for (const provider of activeProviders) {
        try {
          if (provider.kind === 'gemini') {
            const genAI = new GoogleGenAI({ apiKey: provider.apiKey });
            const geminiResponse = await Promise.race([
              genAI.models.generateContent({
                model: provider.model,
                contents: validHistory.length > 0
                  ? [...validHistory, { role: "user", parts: [{ text: message }] }]
                  : [{ role: "user", parts: [{ text: message }] }],
                config: {
                  systemInstruction: context,
                  temperature: 0.7,
                },
              }),
              requestTimeout(`${provider.name} API`, 50000)
            ]);

            aiResponse = geminiResponse.text || '';
          } else {
            const providerResponse = await Promise.race([
              axios.post(provider.endpoint!, {
                model: provider.model,
                messages: buildOpenAICompatibleMessages(context, validHistory, message),
                temperature: 0.7,
              }, {
                headers: {
                  Authorization: `Bearer ${provider.apiKey}`,
                  'Content-Type': 'application/json',
                  ...provider.headers
                },
                timeout: 50000
              }),
              requestTimeout(`${provider.name} API`, 50000)
            ]);

            aiResponse = providerResponse.data?.choices?.[0]?.message?.content?.trim() || '';
          }

          if (aiResponse) {
            providerUsed = provider.name;
            if (provider.name !== 'Gemini') {
              console.info('Using fallback AI provider for chat response.', { providerUsed });
            }
            break;
          }

          throw new Error(`${provider.name} returned an empty response.`);
        } catch (providerError: any) {
          const normalizedError = providerError?.response
            ? {
                ...providerError,
                status: providerError.response.status,
                message: providerError.response.data?.error?.message || providerError.message,
                error: providerError.response.data?.error
              }
            : providerError;
          const classifiedProviderError = classifyProviderError(provider.name, normalizedError);
          providerFailures.push({
            provider: provider.name,
            ...classifiedProviderError
          });
          console.warn(`${provider.name} provider failed, trying next configured provider if available.`, {
            errorCode: classifiedProviderError.errorCode,
            providerStatus: classifiedProviderError.providerStatus,
            retryAfterSeconds: classifiedProviderError.retryAfterSeconds,
            message: normalizedError?.message
          });
        }
      }

      if (!aiResponse) {
        const lastFailure = providerFailures[providerFailures.length - 1];
        const fallbackHint = "Add OPENROUTER_API_KEY + OPENROUTER_MODEL, GROQ_API_KEY + GROQ_MODEL, or TOGETHER_API_KEY + TOGETHER_MODEL in your .env for extra free-provider fallbacks.";

        if (lastFailure) {
          throw {
            status: lastFailure.providerStatus,
            message: `${lastFailure.errorReply} ${fallbackHint}`.trim(),
            errorCode: lastFailure.errorCode,
            retryAfterSeconds: lastFailure.retryAfterSeconds
          };
        }

        throw {
          status: 503,
          message: `No AI provider returned a response. ${fallbackHint}`.trim()
        };
      }

      // 2. Check for Escalation Flag
      const needsHuman = aiResponse.includes("[ESCALATE]");
      const cleanResponse = aiResponse.replace("[ESCALATE]", "").trim();

      // 3. Save to local SQLite file for Admin Monitoring
      try {
        const student = studentInfo ? db.prepare("SELECT id FROM students WHERE admission_number = ?").get(studentInfo.admissionNumber) as any : null;
        const studentId = student ? student.id : null;

        const insertStmt = db.prepare(`INSERT INTO messages (sender, content, session_id, needs_human, student_id) VALUES (?, ?, ?, ?, ?)`);
        const res1 = insertStmt.run('student', message, sessionId || 'default', 0, studentId);
        const res2 = insertStmt.run('leo_bot', cleanResponse, sessionId || 'default', needsHuman ? 1 : 0, studentId);
        const studentMsgId = res1.lastInsertRowid;
        const botMsgId = res2.lastInsertRowid;

        // Broadcast new messages
        const broadcast = req.app.get('wss_broadcast');
        if (broadcast) {
          const studentMsg = db.prepare('SELECT * FROM messages WHERE id = ?').get(studentMsgId as any);
          const botMsg = db.prepare('SELECT * FROM messages WHERE id = ?').get(botMsgId as any);
          broadcast({ type: 'NEW_MESSAGE', payload: studentMsg });
          broadcast({ type: 'NEW_MESSAGE', payload: botMsg });
        }
      } catch (dbError) {
        console.error("Database Error:", dbError);
      }

      res.json({ reply: cleanResponse, escalationRequired: needsHuman, providerUsed });
      
      // Broadcast typing status off
      const wsBroadcastOff = req.app.get('wss_broadcast');
      if (wsBroadcastOff) {
        wsBroadcastOff({ type: 'BOT_TYPING', payload: { session_id: sessionId, isTyping: false } });
      }
    } catch (error: any) {
      const providerError = error?.errorCode
        ? {
            errorCode: error.errorCode,
            errorReply: error.message || "I'm sorry, all configured AI providers are unavailable right now.",
            retryAfterSeconds: error.retryAfterSeconds,
            providerStatus: error.status
          }
        : classifyProviderError('Gemini', error);
      const { errorCode, errorReply, retryAfterSeconds, providerStatus } = providerError;
      console.error("AI Provider Error:", {
        errorCode,
        providerStatus,
        retryAfterSeconds,
        message: error?.message,
        status: error?.status
      });
      
      try {
        // Check which columns exist to build a safe query
        const tableInfo = db.prepare("PRAGMA table_info(messages)").all();
        const columns = tableInfo.map((col: any) => col.name.toLowerCase());
        const hasSessionId = columns.includes('session_id');
        const hasNeedsHuman = columns.includes('needs_human');
        
        let studentMsgId, botMsgId;

        const cols: string[] = ['sender', 'content'];
        const placeholders: string[] = ['?', '?'];
        const studentVals: any[] = ['student', message];
        const botVals: any[] = ['leo_bot', errorReply];

        if (hasSessionId) {
          cols.push('session_id');
          placeholders.push('?');
          studentVals.push(sessionId || 'default');
          botVals.push(sessionId || 'default');
        }

        if (hasNeedsHuman) {
          cols.push('needs_human');
          placeholders.push('?');
          studentVals.push(0);
          botVals.push(0);
        }

        const insertStmt = db.prepare(`INSERT INTO messages (${cols.join(', ')}) VALUES (${placeholders.join(', ')})`);
        const res1 = insertStmt.run(...studentVals);
        const res2 = insertStmt.run(...botVals);
        studentMsgId = res1.lastInsertRowid;
        botMsgId = res2.lastInsertRowid;

        // Broadcast new messages
        const broadcast = req.app.get('wss_broadcast');
        if (broadcast) {
          const studentMsg = db.prepare('SELECT * FROM messages WHERE id = ?').get(studentMsgId as any);
          const botMsg = db.prepare('SELECT * FROM messages WHERE id = ?').get(botMsgId as any);
          broadcast({ type: 'NEW_MESSAGE', payload: studentMsg });
          broadcast({ type: 'NEW_MESSAGE', payload: botMsg });
        }
      } catch (dbError) {
        console.error("Database Error during error logging:", dbError);
      }

      const wsBroadcastOff = req.app.get('wss_broadcast');
      if (wsBroadcastOff) {
        wsBroadcastOff({ type: 'BOT_TYPING', payload: { session_id: sessionId, isTyping: false } });
      }

      res.status(200).json({
        reply: errorReply,
        errorCode,
        ...(typeof retryAfterSeconds === 'number' ? { retryAfterSeconds } : {}),
        ...(typeof providerStatus === 'number' ? { providerStatus } : {})
      });
    }
  });

  // Student Self-Registration
  app.post('/api/student/register', (req: Request, res: Response) => {
    const { fullName, email, phone, course, accessCode } = req.body;
    try {
      // Generate a simple admission number
      const year = new Date().getFullYear();
      const count = db.prepare("SELECT COUNT(*) as count FROM students").get() as any;
      const admissionNumber = `CUK/${(count.count + 1).toString().padStart(3, '0')}/${year}`;
      
      db.prepare(`
        INSERT INTO students (admission_number, full_name, email, phone, course, access_code, balance)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(admissionNumber, fullName, email, phone, course, accessCode, 0);
      
      res.json({ success: true, admissionNumber, message: "Registration successful!" });
    } catch (error: any) {
      console.error("Registration error:", error);
      res.status(400).json({ success: false, message: error.message || "Registration failed" });
    }
  });

  // Student Login
  app.post('/api/student/login', (req: Request, res: Response) => {
    const { admissionNumber, accessCode } = req.body;
    try {
      const student = db.prepare("SELECT * FROM students WHERE admission_number = ? AND access_code = ?").get(admissionNumber, accessCode) as any;
      if (student) {
        res.json({ success: true, student });
      } else {
        res.status(401).json({ success: false, message: "Invalid admission number or PIN" });
      }
    } catch (error) {
      res.status(500).json({ success: false, message: "Server error" });
    }
  });

  // Admin Login
  app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    const ip = req.ip || 'unknown';

    try {
      const user = db.prepare('SELECT * FROM admin_users WHERE username = ?').get(username);

      if (!user) {
        db.prepare('INSERT INTO login_logs (username, status, ip) VALUES (?, ?, ?)').run(username, 'failed_no_user', ip);
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      // Check if account is locked
      if (user.locked_until && new Date(user.locked_until) > new Date()) {
        return res.status(403).json({ 
          success: false, 
          message: `Account locked. Try again after ${new Date(user.locked_until).toLocaleTimeString()}` 
        });
      }

      const isMatch = bcrypt.compareSync(password, user.password_hash);

      if (isMatch) {
        // Reset failed attempts on success
        db.prepare('UPDATE admin_users SET failed_attempts = 0, locked_until = NULL WHERE id = ?').run(user.id);
        db.prepare('INSERT INTO login_logs (username, status, ip) VALUES (?, ?, ?)').run(username, 'success', ip);
        
        res.json({ 
          success: true, 
          token: 'mock-token-' + Math.random().toString(36).substr(2),
          user: { 
            username: user.username,
            role: user.role
          }
        });
      } else {
        const newFailedAttempts = user.failed_attempts + 1;
        let lockedUntil = null;

        // Lock account after 5 failed attempts for 15 minutes
        if (newFailedAttempts >= 5) {
          lockedUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
        }

        db.prepare('UPDATE admin_users SET failed_attempts = ?, locked_until = ? WHERE id = ?')
          .run(newFailedAttempts, lockedUntil, user.id);
        
        db.prepare('INSERT INTO login_logs (username, status, ip) VALUES (?, ?, ?)').run(username, 'failed_wrong_password', ip);

        res.status(401).json({ 
          success: false, 
          message: lockedUntil ? 'Too many failed attempts. Account locked for 15 mins.' : 'Invalid credentials' 
        });
      }
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Admin Route to "monitor all activities"
  app.get('/api/admin/logs', (req, res) => {
    const logs = db.prepare(`
      SELECT m.*, n.student_info 
      FROM messages m 
      LEFT JOIN staff_notifications n ON m.session_id = n.session_id 
      ORDER BY m.timestamp DESC
    `).all();
    res.json(logs);
  });

  // Get all messages for a session
  app.get('/api/admin/session/:sessionId', (req, res) => {
    const { sessionId } = req.params;
    const messages = db.prepare('SELECT * FROM messages WHERE session_id = ? ORDER BY timestamp ASC').all(sessionId);
    const notification = db.prepare('SELECT student_info FROM staff_notifications WHERE session_id = ?').get(sessionId) as any;
    
    res.json({
      messages,
      student_info: notification ? notification.student_info : null
    });
  });

  // Get Student Profile
  app.get('/api/admin/student-profile/:admissionNumber', (req, res) => {
    const { admissionNumber } = req.params;
    try {
      const student = db.prepare('SELECT * FROM students WHERE admission_number = ?').get(admissionNumber) as any;
      if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

      const receipts = db.prepare('SELECT * FROM payments WHERE student_id = ? ORDER BY timestamp DESC').all(student.id);
      const chatHistory = db.prepare('SELECT * FROM messages WHERE student_id = ? OR session_id IN (SELECT session_id FROM staff_notifications WHERE student_info LIKE ?) ORDER BY timestamp DESC').all(student.id, `%${admissionNumber}%`);

      res.json({
        student,
        receipts,
        chatHistory
      });
    } catch (error) {
      console.error("Profile error:", error);
      res.status(500).json({ success: false });
    }
  });

  // Admin User Management (Super Admin only)
  app.get('/api/admin/users', (req, res) => {
    const users = db.prepare('SELECT id, username, role FROM admin_users').all();
    res.json(users);
  });

  app.post('/api/admin/users', (req, res) => {
    const { username, password, role } = req.body;
    try {
      const salt = bcrypt.genSaltSync(10);
      const hash = bcrypt.hashSync(password, salt);
      db.prepare('INSERT INTO admin_users (username, password_hash, role) VALUES (?, ?, ?)').run(username, hash, role || 'moderator');
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  });

  app.delete('/api/admin/users/:id', (req, res) => {
    const { id } = req.params;
    db.prepare('DELETE FROM admin_users WHERE id = ?').run(id);
    res.json({ success: true });
  });

  // Notify staff
  app.post('/api/admin/notify-staff', (req, res) => {
    const { sessionId, studentInfo } = req.body;
    db.prepare('INSERT INTO staff_notifications (session_id, student_info) VALUES (?, ?)').run(sessionId, studentInfo);
    // Also mark the messages in this session as "resolved" or similar if needed, 
    // but for now just adding to notifications table is enough.
    res.json({ success: true });
  });

  // Student Management API
  app.get('/api/admin/students', (req, res) => {
    const { search } = req.query;
    let students;
    if (search) {
      const query = `%${search}%`;
      students = db.prepare('SELECT * FROM students WHERE admission_number LIKE ? OR full_name LIKE ? ORDER BY created_at DESC').all(query, query);
    } else {
      students = db.prepare('SELECT * FROM students ORDER BY created_at DESC').all();
    }
    res.json(students);
  });

  app.post('/api/admin/students', (req, res) => {
    const { admission_number, full_name, email, phone, course, access_code, balance } = req.body;
    try {
      const stmt = db.prepare(`
        INSERT INTO students (admission_number, full_name, email, phone, course, access_code, balance)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(admission_number, full_name, email, phone, course, access_code, balance || 0);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  });

  app.put('/api/admin/students/:id', (req, res) => {
    const { id } = req.params;
    const { full_name, email, phone, course, access_code, balance } = req.body;
    try {
      const stmt = db.prepare(`
        UPDATE students SET full_name = ?, email = ?, phone = ?, course = ?, access_code = ?, balance = ?
        WHERE id = ?
      `);
      stmt.run(full_name, email, phone, course, access_code, balance, id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  });

  app.delete('/api/admin/students/:id', (req, res) => {
    const { id } = req.params;
    db.prepare('DELETE FROM students WHERE id = ?').run(id);
    res.json({ success: true });
  });

  // Student Verification for Chat
  app.post('/api/student/verify', (req, res) => {
    const { admissionNumber, accessCode } = req.body;
    const student = db.prepare('SELECT * FROM students WHERE admission_number = ? AND access_code = ?')
      .get(admissionNumber, accessCode);
    
    if (student) {
      res.json({ success: true, student });
    } else {
      res.json({ success: false, message: "Invalid Admission Number or Access Code" });
    }
  });

  // Toggle Bot Status
  app.post('/api/admin/toggle', (req, res) => {
    const { status } = req.body;
    const stmt = db.prepare("UPDATE admin_config SET value = ? WHERE key = 'bot_status'");
    stmt.run(status);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });

  const broadcast = (data: any) => {
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(data));
      }
    });
  };

  // Attach broadcast to app locals for access in routes
  app.set('wss_broadcast', broadcast);

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`CUK Bot running at http://localhost:${PORT}`);
  });
}

startServer();
