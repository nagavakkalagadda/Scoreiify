import { Router } from 'express';
import { getAllTournaments, getTournamentById, createTournament } from '../controllers/tournamentController.js';
import { optionalAuthenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', getAllTournaments);
router.get('/:id', getTournamentById);
router.post('/', optionalAuthenticate, createTournament);

export default router;
