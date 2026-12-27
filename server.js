
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const app = express();
const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.error('Missing JWT_SECRET in .env');
  process.exit(1);
}

app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173'
}));
app.use(express.json({ limit: '2mb' }));

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'wattwise_db',
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true
});

// -------------------- HELPERS --------------------

function formatUser(row) {
  return {
    id: row.user_id,
    name: row.full_name,
    email: row.email
  };
}

function createToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

function isNonNegativeNumber(value) {
  return value !== null &&
    value !== undefined &&
    value !== '' &&
    Number.isFinite(Number(value)) &&
    Number(value) >= 0;
}

// -------------------- AUTH MIDDLEWARE --------------------

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ')
    ? header.slice(7)
    : '';

  if (!token) {
    return res.status(401).json({
      error: 'Please sign in to continue.'
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    const [rows] = await pool.execute(
      `SELECT user_id, full_name, email
       FROM users
       WHERE user_id = ?`,
      [decoded.id]
    );

    if (!rows.length) {
      return res.status(401).json({
        error: 'Account not found. Please sign in again.'
      });
    }

    req.user = formatUser(rows[0]);
    return next();
  } catch (error) {
    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'TokenExpiredError'
    ) {
      return res.status(401).json({
        error: 'Your session expired. Please sign in again.'
      });
    }

    return next(error);
  }
}

// -------------------- HEALTH CHECK --------------------

app.get('/api/health', async (_req, res, next) => {
  try {
    await pool.query('SELECT 1');

    return res.json({
      ok: true,
      database: 'connected'
    });
  } catch (error) {
    return next(error);
  }
});

// -------------------- REGISTER --------------------

app.post('/api/auth/register', async (req, res, next) => {
  try {
    const name = String(
      req.body.name ?? req.body.full_name ?? ''
    ).trim();

    const email = String(req.body.email || '')
      .trim()
      .toLowerCase();

    const password = String(req.body.password || '');

    if (
      name.length < 2 ||
      name.length > 100 ||
      email.length > 150 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      password.length < 8
    ) {
      return res.status(400).json({
        error: 'Enter a valid name, email and password of at least 8 characters.'
      });
    }

    const [existing] = await pool.execute(
      'SELECT user_id FROM users WHERE email = ?',
      [email]
    );

    if (existing.length) {
      return res.status(409).json({
        error: 'An account with this email already exists. Please sign in.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [result] = await pool.execute(
      `INSERT INTO users (full_name, email, password_hash)
       VALUES (?, ?, ?)`,
      [name, email, passwordHash]
    );

    const user = {
      id: result.insertId,
      name,
      email
    };

    return res.status(201).json({
      token: createToken(user),
      user
    });
  } catch (error) {
    return next(error);
  }
});

// -------------------- LOGIN --------------------

app.post('/api/auth/login', async (req, res, next) => {
  let connection;

  try {
    const email = String(req.body.email || '')
      .trim()
      .toLowerCase();

    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email and password are required.'
      });
    }

    const [rows] = await pool.execute(
      `SELECT user_id, full_name, email, password_hash
       FROM users
       WHERE email = ?`,
      [email]
    );

    const account = rows[0];

    if (
      !account ||
      !(await bcrypt.compare(password, account.password_hash))
    ) {
      return res.status(401).json({
        error: 'Incorrect email or password.'
      });
    }

    // Record the successful login date and time.
    connection = await pool.getConnection();

    const [loginResult] = await connection.execute(
      `INSERT INTO login_history (user_id)
       VALUES (?)`,
      [account.user_id]
    );

    const user = formatUser(account);

    return res.json({
      token: createToken(user),
      user,
      login: {
        login_id: String(loginResult.insertId),
        message: 'Login time recorded successfully.'
      }
    });
  } catch (error) {
    return next(error);
  } finally {
    if (connection) connection.release();
  }
});

// -------------------- CURRENT USER --------------------

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// -------------------- USER LOGIN HISTORY --------------------

app.get('/api/auth/login-history', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT login_id, login_time
       FROM login_history
       WHERE user_id = ?
       ORDER BY login_time DESC`,
      [req.user.id]
    );

    return res.json({
      user: req.user,
      login_history: rows.map(row => ({
        login_id: String(row.login_id),
        login_time: row.login_time
      }))
    });
  } catch (error) {
    return next(error);
  }
});

// -------------------- SAVE ELECTRICITY BILL --------------------

app.post('/api/bills', requireAuth, async (req, res, next) => {
  try {
    const b = req.body || {};

    const rawDate = b.billing_month ?? b.upload_date;
    const billingMonth = rawDate
      ? String(rawDate).slice(0, 10)
      : new Date().toISOString().slice(0, 10);

    const unitsValue = b.units_kwh ?? b.units_consumed;
    const amountValue = b.amount ?? b.total_amount;

    if (
      !isValidDate(billingMonth) ||
      !isNonNegativeNumber(unitsValue) ||
      !isNonNegativeNumber(amountValue)
    ) {
      return res.status(400).json({
        error: 'Enter a valid billing date, electricity units and bill amount.'
      });
    }

    const units = Number(unitsValue);
    const amount = Number(amountValue);

    const dueDate = b.due_date
      ? String(b.due_date).slice(0, 10)
      : null;

    if (dueDate && !isValidDate(dueDate)) {
      return res.status(400).json({
        error: 'Enter a valid due date.'
      });
    }

    const rawOcrText = b.raw_ocr_text == null
      ? null
      : String(b.raw_ocr_text).slice(0, 500000);

    const [result] = await pool.execute(
      `INSERT INTO electricity_bills
       (user_id, billing_month, units_kwh, amount, due_date, raw_ocr_text)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        billingMonth,
        units,
        amount,
        dueDate,
        rawOcrText
      ]
    );

    return res.status(201).json({
      ok: true,
      id: String(result.insertId),
      message: 'Electricity bill saved successfully.'
    });
  } catch (error) {
    return next(error);
  }
});

// -------------------- GET USER'S BILLS --------------------

app.get('/api/bills', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT bill_id, billing_month, units_kwh, amount,
              due_date, created_at
       FROM electricity_bills
       WHERE user_id = ?
       ORDER BY billing_month DESC, bill_id DESC`,
      [req.user.id]
    );

    return res.json({
      bills: rows.map(b => ({
        id: String(b.bill_id),
        billing_month: b.billing_month,
        units_kwh: b.units_kwh,
        amount: b.amount,
        due_date: b.due_date,
        created_at: b.created_at
      }))
    });
  } catch (error) {
    return next(error);
  }
});

// -------------------- SAVE OR UPDATE APPLIANCES --------------------

app.post('/api/appliances', requireAuth, async (req, res, next) => {
  let connection;

  try {
    const items = Array.isArray(req.body.appliances)
      ? req.body.appliances
      : [];

    if (!items.length) {
      return res.status(400).json({
        error: 'Provide at least one appliance.'
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    for (const item of items) {
      const name = String(
        typeof item === 'string' ? item : item?.name || ''
      ).trim();

      if (!name || name.length > 100) {
        throw new Error('Each appliance must have a valid name.');
      }

      const powerValue = typeof item === 'object'
        ? item.power_watts ?? 0
        : 0;

      const hoursValue = typeof item === 'object'
        ? item.hours_per_day ?? 0
        : 0;

      const power = Number(powerValue);
      const hours = Number(hoursValue);

      if (
        !Number.isFinite(power) ||
        power < 0 ||
        !Number.isFinite(hours) ||
        hours < 0 ||
        hours > 24
      ) {
        throw new Error('Invalid appliance power or daily usage hours.');
      }

      const [existing] = await connection.execute(
        `SELECT appliance_id
         FROM appliances
         WHERE user_id = ? AND appliance_name = ?
         LIMIT 1`,
        [req.user.id, name]
      );

      if (existing.length) {
        await connection.execute(
          `UPDATE appliances
           SET power_watts = ?, hours_per_day = ?
           WHERE appliance_id = ? AND user_id = ?`,
          [power, hours, existing[0].appliance_id, req.user.id]
        );
      } else {
        await connection.execute(
          `INSERT INTO appliances
           (user_id, appliance_name, power_watts, hours_per_day)
           VALUES (?, ?, ?, ?)`,
          [req.user.id, name, power, hours]
        );
      }
    }

    await connection.commit();

    return res.json({
      ok: true,
      message: 'Appliances saved successfully.'
    });
  } catch (error) {
    if (connection) await connection.rollback();

    if (
      error.message.startsWith('Each appliance') ||
      error.message.startsWith('Invalid appliance')
    ) {
      return res.status(400).json({ error: error.message });
    }

    return next(error);
  } finally {
    if (connection) connection.release();
  }
});

// -------------------- ENERGY-SAVING RECOMMENDATIONS --------------------

app.post('/api/recommendations', requireAuth, (req, res) => {
  const appliances = Array.isArray(req.body.appliances)
    ? req.body.appliances
    : [];

  const billData = req.body.billData || {};

  const totalAmount = Number(
    billData.totalAmount ?? billData.total_amount ?? billData.amount
  );

  const unitsConsumed = Number(
    billData.unitsConsumed ?? billData.units_consumed ??
    billData.units_kwh
  );

  const rate =
    Number.isFinite(totalAmount) &&
    Number.isFinite(unitsConsumed) &&
    totalAmount >= 0 &&
    unitsConsumed > 0
      ? totalAmount / unitsConsumed
      : 8;

  const tips = {
    Fridge: 'Keep door seals tight and allow airflow around the fridge.',
    'Washing Machine': 'Run full loads and use cold-water settings when suitable.',
    AC: 'Set the AC near 24–26°C and clean its filters regularly.',
    TV: 'Enable eco mode and switch the TV off instead of leaving it on standby.',
    Fan: 'Turn fans off when rooms are empty and clean blades regularly.',
    Stove: 'Use a pan that matches the burner size.',
    Oven: 'Cook multiple items together when practical.',
    Charging: 'Unplug chargers when not in use.'
  };

  const recommendations = appliances
    .filter(a => a && typeof a === 'object')
    .map(a => {
      const kwh = Number(a.kwh ?? a.energy_kwh ?? 0);

      return {
        ...a,
        kwh: Number.isFinite(kwh) && kwh > 0 ? kwh : 0
      };
    })
    .sort((a, b) => b.kwh - a.kwh)
    .map((a, i) => {
      const level = String(a.level || '').toLowerCase();

      const pct = level === 'high'
        ? 0.20
        : level === 'medium'
          ? 0.12
          : 0.07;

      const saving = Math.round(a.kwh * pct * 100) / 100;

      return {
        appliance: String(a.name || a.appliance_name || 'Appliance'),
        tip: tips[a.name] ||
          'Reduce unnecessary use and switch appliances off when not needed.',
        potential_savings_kwh: saving,
        potential_savings_cost: Math.round(saving * rate * 100) / 100,
        priority: i < 3 ? 'high' : i < 6 ? 'medium' : 'low'
      };
    });

  return res.json({
    recommendations,
    mode: 'built-in demo recommendations'
  });
});

// -------------------- DASHBOARD --------------------

app.get('/api/dashboard', requireAuth, async (req, res, next) => {
  try {
    const [billRows] = await pool.execute(
      `SELECT bill_id, user_id, billing_month, units_kwh, amount,
              due_date, created_at
       FROM electricity_bills
       WHERE user_id = ?
       ORDER BY billing_month ASC`,
      [req.user.id]
    );

    const [applianceRows] = await pool.execute(
      `SELECT appliance_id, appliance_name, power_watts,
              hours_per_day, created_at
       FROM appliances
       WHERE user_id = ?
       ORDER BY appliance_id ASC`,
      [req.user.id]
    );

    const [readingRows] = await pool.execute(
      `SELECT reading_id, appliance_id, device_id, power_watts,
              energy_kwh, reading_source, recorded_at
       FROM energy_readings
       WHERE user_id = ?
       ORDER BY recorded_at ASC`,
      [req.user.id]
    );

    const [recommendationRows] = await pool.execute(
      `SELECT recommendation_id, appliance_id, recommendation_text,
              estimated_savings_kwh, estimated_savings_amount, created_at
       FROM recommendations
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    return res.json({
      user: req.user,
      bills: billRows.map(b => ({
        id: String(b.bill_id),
        user_id: String(b.user_id),
        upload_date: b.billing_month,
        billing_period: b.billing_month,
        units_consumed: b.units_kwh,
        total_amount: b.amount,
        due_date: b.due_date,
        created_at: b.created_at
      })),
      appliances: applianceRows,
      energyReadings: readingRows,
      recommendations: recommendationRows,
      analyses: []
    });
  } catch (error) {
    return next(error);
  }
});

// -------------------- ENERGY READINGS --------------------

app.post('/api/hardware/readings', requireAuth, async (req, res, next) => {
  try {
    const {
      device_id,
      appliance_id,
      appliance_name,
      power_watts,
      power,
      energy_kwh,
      reading_source
    } = req.body || {};

    let applianceId = appliance_id;

    if (!applianceId && appliance_name) {
      const [rows] = await pool.execute(
        `SELECT appliance_id
         FROM appliances
         WHERE user_id = ? AND appliance_name = ?
         LIMIT 1`,
        [req.user.id, String(appliance_name)]
      );

      if (rows.length) applianceId = rows[0].appliance_id;
    }

    const energy = Number(energy_kwh);
    const watts = Number(power_watts ?? power ?? 0);

    if (
      !applianceId ||
      energy_kwh === undefined ||
      energy_kwh === null ||
      energy_kwh === '' ||
      !Number.isFinite(energy) ||
      energy < 0 ||
      !Number.isFinite(watts) ||
      watts < 0
    ) {
      return res.status(400).json({
        error: 'A valid appliance_id, power and energy_kwh are required.'
      });
    }

    const [owned] = await pool.execute(
      `SELECT appliance_id
       FROM appliances
       WHERE appliance_id = ? AND user_id = ?`,
      [applianceId, req.user.id]
    );

    if (!owned.length) {
      return res.status(400).json({
        error: 'The appliance does not belong to this account.'
      });
    }

    const numericDeviceId =
      device_id != null && /^\d+$/.test(String(device_id))
        ? Number(device_id)
        : null;

    let validDeviceId = null;

    if (numericDeviceId !== null) {
      const [devices] = await pool.execute(
        `SELECT device_id FROM devices
         WHERE device_id = ? AND user_id = ?`,
        [numericDeviceId, req.user.id]
      );

      if (!devices.length) {
        return res.status(400).json({
          error: 'The device does not belong to this account.'
        });
      }

      validDeviceId = numericDeviceId;
    }

    const source = ['sample', 'manual', 'sensor'].includes(reading_source)
      ? reading_source
      : 'sample';

    const [result] = await pool.execute(
      `INSERT INTO energy_readings
       (user_id, appliance_id, device_id, power_watts,
        energy_kwh, reading_source)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        applianceId,
        validDeviceId,
        watts,
        energy,
        source
      ]
    );

    return res.status(201).json({
      id: String(result.insertId),
      ok: true
    });
  } catch (error) {
    return next(error);
  }
});

// -------------------- MONTHLY ANALYSIS --------------------

app.post('/api/analysis', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT
          DATE_FORMAT(billing_month, '%Y-%m') AS month,
          SUM(units_kwh) AS units_kwh,
          SUM(amount) AS amount
       FROM electricity_bills
       WHERE user_id = ?
       GROUP BY DATE_FORMAT(billing_month, '%Y-%m')
       ORDER BY month ASC`,
      [req.user.id]
    );

    const months = rows.map(row => ({
      month: row.month,
      units_kwh: Number(row.units_kwh),
      amount: Number(row.amount)
    }));

    const totalUnits = months.reduce(
      (sum, row) => sum + row.units_kwh, 0
    );

    const totalAmount = months.reduce(
      (sum, row) => sum + row.amount, 0
    );

    return res.json({
      ok: true,
      months,
      total_units_kwh: Number(totalUnits.toFixed(2)),
      total_amount: Number(totalAmount.toFixed(2)),
      average_monthly_units: months.length
        ? Number((totalUnits / months.length).toFixed(2))
        : 0
    });
  } catch (error) {
    return next(error);
  }
});

// -------------------- CENTRAL ERROR HANDLER --------------------

app.use((error, _req, res, _next) => {
  console.error('API error:', error);

  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      error: 'That record already exists.'
    });
  }

  if (
    error.code === 'ER_NO_SUCH_TABLE' ||
    error.code === 'ER_BAD_FIELD_ERROR'
  ) {
    return res.status(500).json({
      error: 'Database schema mismatch. Check your MySQL table and column names.'
    });
  }

  if (
    error.code === 'ER_DATA_TOO_LONG' ||
    error.code === 'ER_TRUNCATED_WRONG_VALUE'
  ) {
    return res.status(400).json({
      error: 'One or more values are invalid or exceed the database column limit.'
    });
  }

  return res.status(500).json({
    error: 'Server error. Check the backend terminal for details.'
  });
});

// -------------------- START SERVER --------------------

async function startServer() {
  try {
    await pool.query('SELECT 1');

    console.log(
      'Connected to MySQL database:',
      process.env.DB_NAME || 'wattwise_db'
    );

    app.listen(PORT, () => {
      console.log(`WattWise API running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Could not connect to MySQL:', error.message);
    process.exit(1);
  }
}

startServer();
