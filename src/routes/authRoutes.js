import { login, register } from "../controllers/authController.js";
import express from 'express'

const AuthRouter = express.Router()

AuthRouter.post('/register', register)
AuthRouter.post('/login', login)


export default AuthRouter;