const { body, param, query, validationResult } = require('express-validator');

// Run validation and return 422 if errors
const validate = (validations) => async (req, res, next) => {
  await Promise.all(validations.map(v => v.run(req)));
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  return res.status(422).json({
    message: 'Validation failed',
    errors: errors.array().map(e => ({ field: e.path, msg: e.msg })),
  });
};

// ── Auth ──────────────────────────────────────────────────────
const registerRules = validate([
  body('username')
    .trim().isLength({ min: 3, max: 20 }).withMessage('Username must be 3–20 chars')
    .matches(/^[a-zA-Z0-9_]+$/).withMessage('Username: letters, numbers, underscores only'),
  body('email').isEmail().normalizeEmail().withMessage('Invalid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
]);

const loginRules = validate([
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
]);

// ── Wallet / Payments ────────────────────────────────────────
const depositRules = validate([
  body('amount').isFloat({ min: 10, max: 10000 }).withMessage('Amount must be $10–$10,000'),
]);

const withdrawRules = validate([
  body('amount').isFloat({ min: 20, max: 5000 }).withMessage('Amount must be $20–$5,000'),
  body('method').notEmpty().withMessage('Method required'),
  body('destination').notEmpty().withMessage('Destination required'),
]);

const betRules = validate([
  body('bet_amount').isFloat({ min: 0.01, max: 50000 }).withMessage('Invalid bet amount'),
]);

const promoClaimRules = validate([
  body('code').trim().notEmpty().isLength({ max: 30 }),
]);

module.exports = { registerRules, loginRules, depositRules, withdrawRules, betRules, promoClaimRules };
