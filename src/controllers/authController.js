const { validationResult } = require('express-validator');
const authService = require('../services/authService');

function login(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

  try {
    const result = authService.login(req.body.email, req.body.password);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

function me(req, res) {
  res.json(req.user);
}

module.exports = { login, me };
