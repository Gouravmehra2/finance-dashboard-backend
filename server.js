const express = require('express');
const rateLimit = require('express-rate-limit');
const path = require('path');
const { initDb } = require('./src/db');

const authRoutes      = require('./src/routes/auth');
const userRoutes      = require('./src/routes/users');
const recordRoutes    = require('./src/routes/records');
const dashboardRoutes = require('./src/routes/dashboard');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100, message: { error: 'Too many requests' } }));

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'test-client.html')));

app.use('/api/auth',      authRoutes);
app.use('/api/users',     userRoutes);
app.use('/api/records',   recordRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

initDb().then(() => {
  app.listen(PORT, () => console.log(`Finance Dashboard API running on http://localhost:${PORT}`));
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});
