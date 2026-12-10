import { Router } from 'express';
import { upload } from '../middlewares/uploadMiddleware.js';
import { uploadFicheiro } from '../controllers/uploadController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

router.post(
  '/',
  authenticate,
  authorizeRoles('Administrador', 'Gestor', 'Utilizador'),
  upload.single('ficheiro'),
  uploadFicheiro
);

export default router;
