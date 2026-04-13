const { authMiddleware, SECRET } = require('../routes/auth');
const jwt = require('jsonwebtoken');

function setupSocket(io) {
  // Auth middleware for socket
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        const decoded = jwt.verify(token, SECRET);
        socket.user = decoded;
      } catch (e) {
        // Allow unauthenticated connections too (customers)
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}, user: ${socket.user?.email || 'anonymous'}`);

    // Join role-based rooms
    if (socket.user?.role === 'admin') {
      socket.join('admin');
    }
    if (socket.user?.role === 'staff' || socket.user?.role === 'admin') {
      socket.join('kitchen');
    }

    // New order placed → notify kitchen + admin
    socket.on('order:new', (order) => {
      io.to('kitchen').emit('order:new', order);
      io.to('admin').emit('order:new', order);
    });

    // Status updated → notify all (including customer if they have socket)
    socket.on('order:status', (data) => {
      io.emit('order:status', data);
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });
}

module.exports = { setupSocket };
