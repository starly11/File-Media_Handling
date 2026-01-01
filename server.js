import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import mongoose from 'mongoose';
import app from './app.js';
import connectDB from './src/config/db.js';

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Create http server
const server = http.createServer(app);


// self invoked function
(async () => {
    try {
        await connectDB();
        console.log('Database connected');

        //    after successfull mongodb connection start server
        server.listen(PORT, () => {
            console.log(`Server is running in ${NODE_ENV} mode on port ${PORT}`);
        });

    } catch (err) {
        console.error('Server startup failed:', err.message);
        process.exit(1);
    }
})();


// UNHANDLED PROMISE REJECTIONS
process.on('unhandledRejection', err => {
    console.error('Unhandled rejection:', err);
    shutdown();
});

// ===============================================
process.on('uncaughtException', err => {
    console.error('Uncaught exception:', err);
    shutdown();
});



// ===============================================
//===================OS SIGNALS ==================

// TERMINATE SIGNAL
process.on('SIGTERM', () => {
    console.warn('SIGTERM received. Closing...');
    shutdown();
});

// INTERRUPTE SIGNAL
process.on('SIGINT', () => {
    console.warn('SIGINT received. Closing...');
    shutdown();
});

// SHUTDOWN FUNCTION
function shutdown() {
    console.log('shutting down...')

    server.close(async () => {
        try {
            await mongoose.connection.close()
            console.log('Server + DB connections closed cleanly.')
            process.exit(0)
        }
        catch (err) {
            console.error('Error during shutdown: ', err)
            process.exit(1)
        }
    })
}
