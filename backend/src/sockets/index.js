const logger = require('../config/logger');

// Sets up Socket.io connection handling. Emits happen from controllers/worker
// via app.get('io').emit(...); this module just manages connections/rooms.
const initSockets = (io) => {
  io.on('connection', (socket) => {
    logger.debug(`Socket connected: ${socket.id}`);

    socket.on('disconnect', () => {
      logger.debug(`Socket disconnected: ${socket.id}`);
    });
  });
};

module.exports = initSockets;
