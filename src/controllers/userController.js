const { validationResult } = require('express-validator');
const userService = require('../services/userService');

function handle(fn) {
  return async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });
    try { res.json(await fn(req, res)); }
    catch (err) { next(err); }
  };
}

exports.list   = handle(req => userService.listUsers());
exports.get    = handle(req => userService.getUserById(req.params.id));
exports.create = handle(req => userService.createUser(req.body));
exports.update = handle(req => userService.updateUser(req.params.id, req.body));
exports.remove = handle(req => userService.deleteUser(Number(req.params.id), req.user.id));
