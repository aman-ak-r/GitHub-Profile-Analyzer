const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');

// Define routes
router.post('/analyze/:username', profileController.analyzeProfile);
router.get('/', profileController.getAllProfiles);
router.get('/:username', profileController.getProfile);
router.delete('/:username', profileController.deleteProfile);

module.exports = router;
