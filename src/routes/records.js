const { Router } = require('express');
const { body, param, query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');
const ctrl = require('../controllers/recordController');

const router = Router();
router.use(authenticate);

const idParam = param('id').isInt({ min: 1 }).toInt();

const recordBody = [
  body('amount').isFloat({ gt: 0 }),
  body('type').isIn(['income', 'expense']),
  body('category').trim().notEmpty(),
  body('date').isISO8601().toDate(),
  body('notes').optional().trim(),
];

const listQuery = [
  query('type').optional().isIn(['income', 'expense']),
  query('from').optional().isISO8601(),
  query('to').optional().isISO8601(),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

// Viewer+: read access
router.get('/',     requireRole('viewer'), listQuery, ctrl.list);
router.get('/:id',  requireRole('viewer'), idParam, ctrl.get);

// Analyst+: create records
router.post('/',    requireRole('analyst'), recordBody, ctrl.create);

// Admin only: modify and delete
router.patch('/:id',  requireRole('admin'), [idParam, ...recordBody.map(v => v.optional())], ctrl.update);
router.delete('/:id', requireRole('admin'), idParam, ctrl.remove);

module.exports = router;
