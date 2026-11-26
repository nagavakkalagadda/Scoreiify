import { Router } from 'express';
import {
  getAllTeams,
  createTeam,
  getAllPlayers,
  getPlayerById,
  createPlayer
} from '../controllers/teamPlayerController.js';
import { optionalAuthenticate } from '../middleware/auth.js';

const router = Router();

router.get('/teams', getAllTeams);
router.post('/teams', optionalAuthenticate, createTeam);
router.get('/players', getAllPlayers);
router.get('/players/:id', getPlayerById);
router.post('/players', optionalAuthenticate, createPlayer);

export default router;
