const router = require('express').Router();
const { getBalance, getTransactions, deposit, withdraw, getStats } = require('../controllers/walletController');
const { protect } = require('../middleware/auth');
const { depositRules, withdrawRules } = require('../middleware/validate');

router.use(protect);
router.get('/balance',      getBalance);
router.get('/transactions', getTransactions);
router.get('/stats',        getStats);
router.post('/deposit',     depositRules, deposit);
router.post('/withdraw',    withdrawRules, withdraw);

module.exports = router;
