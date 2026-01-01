import User from "../models/User.js";

// ---------------------------------------- register -------------------------
export const register = async (req, res) => {
    const { name, email, password } = req.body || {};
    const profilePicture = req.files?.profilePicture || null;


    try {
        function isValidEmail(email) {
            const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            return regex.test(email);
        }
        function isValidPassword(password) {
            const regex =
                /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;
            return regex.test(password);
        }
        if (!isValidEmail(email)) {
            return res.status(401).json({
                success: false,
                message: "Enter valid email"
            })
        }
        if (!email) {
            return res.status(401).json({
                success: false,
                message: "email is required must"
            })
        }
        if (!isValidPassword(password)) {
            return res.status(401).json({
                success: false,
                message: "Password must contain a 8 chracters and atleast 1 number 1 lowercase and 1 uppercase and 1 special chracter"
            })
        }

        const user = await User.findOne({ email });
        if (user) {
            return res.status(401).json({
                success: false,
                message: "User already exists"
            })
        }

        await User.create({ name, email, password, profilePicture });
        return res.status(201).json({
            success: true,
            message: "User registerd "

        })

    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error "
        })
    }
}

// -------------------------------------------- Login --------------------------------
export const login = async (req, res) => {
    const { email, password } = req.body;

    try {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email)) {
            return res.status(400).json({ success: false, message: "Enter a valid email" });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }

        // AWAIT the compare password method!
        const isValid = await user.comparePassword(password);
        if (!isValid) {
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }

        // Generate Token
        const token = user.generateJWT();

        return res.status(200).json({
            success: true,
            token, // Send the token to the user!
            message: "Login successful"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};