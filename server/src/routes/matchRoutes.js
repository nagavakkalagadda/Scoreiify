import { Router } from 'express';
import {
  createMatch,
  getMatchByCode,
  getAllMatches,
  recordBallEvent,
  undoLastBall,
  endInnings,
  addReaction,
  votePoll
} from '../controllers/matchController.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.js';

const router = Router();

// Public routes (Spectators join match using 6-character match ID without login)
router.get('/', getAllMatches);
router.get('/:matchCode', getMatchByCode);
router.post('/:matchCode/reactions', addReaction);
router.post('/polls/:pollId/vote', votePoll);

// Protected Scorer / Organizer actions
router.post('/', optionalAuthenticate, createMatch);
router.post('/:matchCode/balls', optionalAuthenticate, recordBallEvent);
router.post('/:matchCode/undo', optionalAuthenticate, undoLastBall);
router.post('/:matchCode/innings', optionalAuthenticate, endInnings);

export default router;
