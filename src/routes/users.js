const { Router } = require('express');
const { body, param } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');
const ctrl = require('../controllers/userController');

const router = Router();
router.use(authenticate);

const idParam = param('id').isInt({ min: 1 }).toInt();

const createValidation = [
  body('name').trim().notEmpty(),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('role').optional().isIn(['admin', 'analyst', 'viewer']),
];

const updateValidation = [
  idParam,
  body('name').optional().trim().notEmpty(),
  body('role').optional().isIn(['admin', 'analyst', 'viewer']),
  body('status').optional().isIn(['active', 'inactive']),
];

// Admin only: full user management
router.get('/',          requireRole('admin'), ctrl.list);
router.get('/:id',       requireRole('admin'), idParam, ctrl.get);
router.post('/',         requireRole('admin'), createValidation, ctrl.create);
router.patch('/:id',     requireRole('admin'), updateValidation, ctrl.update);
router.delete('/:id',    requireRole('admin'), idParam, ctrl.remove);

module.exports = router;
