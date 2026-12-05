// Express 4 does not pass a rejected promise from an async route on to the error middleware; this does.
module.exports = function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
}
