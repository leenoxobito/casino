const router = require('express').Router();
const { getAllPromotions, claimPromotion } = require('../controllers/promotionsController');
const { protect } = require('../middleware/auth');

router.get('/', getAllPromotions);
router.post('/claim', protect, claimPromotion);

module.exports = router;
