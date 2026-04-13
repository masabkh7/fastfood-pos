const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3001', 'http://127.0.0.1:3001'],
  credentials: true
}));
app.use(express.json());

const { getDb } = require('./db/database');

getDb().then(() => {
  console.log('\n🍔 FastFood POS DB initialized');

  app.use('/api/menu', require('./routes/menu'));
  app.use('/api/orders', require('./routes/orders'));
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/reports', require('./routes/reports'));
  app.use('/api/receipts', require('./routes/receipts'));
  app.use('/api/inventory', require('./routes/inventory'));

  app.use(express.static(path.join(__dirname, '../frontend/dist')));

  io.on('connection', (socket) => {
    console.log('[Socket] Connected:', socket.id);
    socket.on('newOrder', (order) => io.emit('orderUpdate', order));
    socket.on('orderStatusUpdate', (data) => io.emit('orderStatusChanged', data));
    socket.on('disconnect', () => console.log('[Socket] Disconnected:', socket.id));
  });

  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
  });

  const PORT = process.env.PORT || 3001;
  server.listen(PORT, () => {
    console.log(`   API + App: http://localhost:${PORT}`);
    console.log(`   Admin: admin@fastfood.com / admin123\n`);
  });
}).catch(err => {
  console.error('DB init failed:', err);
  process.exit(1);
});
