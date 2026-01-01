import express from 'express';
import { verifyToken, requireAdmin } from '../middleware/auth.js';
import upload from '../middleware/multer.js'; // Import your CONFIGURED multer, not the library
import {
    getPubilcFile,
    uploadFiles,
    downloadFile,
    adminDeleteFile,
    adminGetFiles,
    deleteBulkFiles,
    updateMetaData, 
    getFileDetailes
} from '../controllers/fileController.js';

const fileRouter = express.Router();

// --- USER ROUTES ---

fileRouter.get('/', verifyToken, getPubilcFile);

fileRouter.post('/upload', verifyToken, upload.array('files', 10), uploadFiles);

fileRouter.get('/stats', verifyToken, getFileDetailes);

fileRouter.get('/download/:id', verifyToken, downloadFile);

fileRouter.patch('/:id', verifyToken, updateMetaData);

fileRouter.delete('/bulk', verifyToken, deleteBulkFiles);


// --- ADMIN ROUTES ---

fileRouter.get('/admin/all', verifyToken, requireAdmin, adminGetFiles);

fileRouter.delete('/admin/:id', verifyToken, requireAdmin, adminDeleteFile);

export default fileRouter;