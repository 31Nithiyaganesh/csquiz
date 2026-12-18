function errorHandler(err, req, res, next) {
  console.error('[CodeArena Error]', err);
  const status = err.statusCode || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
}

module.exports = errorHandler;
