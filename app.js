import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
const app = express();
import AuthRouter from './src/routes/authRoutes.js';
import fileRoutes from './src/routes/fileRoutes.js';
app.set('trust proxy', 1);


// ================================= Parse JSON and Form data with safe size limits ============================
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));


// ============================================== Cookie parsing ===============================================
app.use(cookieParser());


// ============================================== Cors configuration ============================================
app.use(
    cors({
        origin: process.env.CLIENT_URL || 'http://localhost:5173',
        credentials: true
    })
);


// ============================================= Check if server is alive or not ================================
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Server is healthy',
        timestamp: new Date().toISOString()
    });
});
// ======================================================= ROUTES ===========================================

// ------------AuthRoutes--------
app.use('/api/auth', AuthRouter)
app.use('/api/file', fileRoutes)




// =========================== Export app =====================
export default app;  