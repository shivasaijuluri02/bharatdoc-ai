import { Router } from 'express';
import { uploadSinglePdf, handleUploadError } from '../middleware/upload.js';
import {
  uploadAndExtractDocument,
  explainDocumentById,
  generateDocumentAudioById,
} from '../controllers/document.controller.js';

const router = Router();

router.post('/upload', uploadSinglePdf, handleUploadError, uploadAndExtractDocument);
router.post('/:id/explain', explainDocumentById);
router.post('/:id/tts', generateDocumentAudioById);

export default router;
