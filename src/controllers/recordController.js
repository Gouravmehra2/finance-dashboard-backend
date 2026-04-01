const { validationResult } = require('express-validator');
const recordService = require('../services/recordService');

function handle(fn) {
  return async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });
    try { res.json(await fn(req)); }
    catch (err) { next(err); }
  };
}

exports.list   = handle(req => recordService.listRecords(req.query));
exports.get    = handle(req => recordService.getRecordById(req.params.id));
exports.create = handle(req => recordService.createRecord(req.body, req.user.id));
exports.update = handle(req => recordService.updateRecord(req.params.id, req.body));
exports.remove = handle(req => recordService.deleteRecord(req.params.id));
