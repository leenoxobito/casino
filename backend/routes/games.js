const router = require('express').Router();
const { getAllGames, getGame, playGame } = require('../controllers/gamesController');
const { protect } = require('../middleware/auth');
const { betRules } = require('../middleware/validate');

router.get('/',         getAllGames);
router.get('/:slug',    getGame);
router.post('/:slug/play', protect, betRules, playGame);

module.exports = router;
