import mongoose from 'mongoose';
import File from './File.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs'

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: false,
        default: ''
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true
    },
    password: {
        type: String,
        required: true
    },
    profilePicture: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'File', // Tells Mongoose which collection to look in
        default: null
    },
    storageUsed: {
        type: Number,
        default: 0
    },
    storageQuota: {
        type: Number,
        default: 104857600 // 100MB in bytes
    }
}, { timestamps: true });

// --- --------------------------- METHODS ---------------------------

userSchema.methods.hasStorageSpace = function (fileSize) {
    return (this.storageUsed + fileSize) <= this.storageQuota;
};

// 2. Recalculate storage by summing all user's files
userSchema.methods.updateStorageUsed = async function () {
    // Go to the File collection and find all files where uploadedBy is THIS user
    const files = await mongoose.model('File').find({ uploadedBy: this._id });

    // Sum up the sizes
    const total = files.reduce((acc, file) => acc + file.size, 0);

    this.storageUsed = total;
    await this.save();
    return total;
};

// genrating jwt token
userSchema.methods.generateJWT = function () {
    return jwt.sign(
        { id: this.id },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
    )
}

// comparing password 
userSchema.methods.comparePassword = async function (password) {
    return await bcrypt.compare(password, this.password)
}

// Hashing password before saving
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) {
        return next()
    }
    const salt = await bcrypt.genSalt(10)
    this.password = await bcrypt.hash(this.password, salt)
    next()
})



const User = mongoose.model('User', userSchema);
export default User;