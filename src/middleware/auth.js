import jwt from 'jsonwebtoken'


export const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return res.status(401).json({
            success: false,
            message: "Authentication token missing"
        })
    }

    const token = authHeader.split(" ")[1]
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        req.user = {
            id: decoded.id
        }
        next()
    }
    catch (err) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        })
    }
}

export const requireAdmin = (req, res, next) => {
    if (!req.user) {
        return next(new ApiError(401, 'Authentication required'));
    }

    if (req.user.role !== 'admin') {
        return next(new ApiError(403, 'Admin access required'));
    }

    next();
};