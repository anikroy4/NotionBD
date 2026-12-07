import { Router } from 'express';
import {
  createPage,
  deletePage,
  listPages,
  updatePage,
} from '../controllers/pageController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listPages);
router.post('/', createPage);
router.patch('/:id', updatePage);
router.delete('/:id', deletePage);

export default router;
