import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema(
    {
        originalName: {
            type: String,
            required: [true, 'Original name is required'],
            trim: true,
            maxlength: [255, 'Filename cannot exceed 255 characters']
        },
        storedName: {
            type: String,
            required: [true, 'Stored name is required'],
            unique: true,
            trim: true
        },
        mimeType: {
            type: String,
            required: [true, 'MIME type is required'],
            enum: {
                values: [
                    'image/jpeg',
                    'image/png',
                    'image/gif',
                    'image/webp',
                    'application/pdf',
                    'application/msword',
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                    'text/plain'
                ],
                message: '{VALUE} is not a supported file type'
            }
        },
        size: {
            type: Number,
            required: [true, 'File size is required'],
            min: [0, 'Size cannot be negative']
        },
        category: {
            type: String,
            required: [true, 'Category is required'],
            enum: ['profile-picture', 'portfolio-image', 'document', 'resume', 'cover-letter', 'other']
        },
        uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Uploader ID is required']
        },
        isPublic: {
            type: Boolean,
            default: false
        },
        url: {
            type: String,
            required: [true, 'File URL is required']
        },
        thumbnailUrl: {
            type: String
        },
        cloudStorageId: {
            type: String
        },
        metadata: {
            width: Number,
            height: Number,
            pages: Number
        },
        uploadStatus: {
            type: String,
            enum: ['pending', 'completed', 'failed'],
            default: 'pending'
        },
        accessCount: {
            type: Number,
            default: 0
        },
        downloadCount: {
            type: Number,
            default: 0
        },
        lastAccessedAt: {
            type: Date,
            default: Date.now
        },
        expiresAt: {
            type: Date
        },
        tags: {
            type: [String],
            default: [],
            validate: {
                validator: (v) => v.length <= 10,
                message: 'A file can have a maximum of 10 tags'
            }
        }
    },
    {
        timestamps: true
    }
);

// --- Compound & Specialty Indexes ---

// Optimization for user-specific category filtering
fileSchema.index({ uploadedBy: 1, category: 1 });

// Optimization for privacy-based queries
fileSchema.index({ uploadedBy: 1, isPublic: 1 });

// TTL Index: Automatically deletes the document when expiresAt is reached
fileSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Ensure unique stored names for file system integrity
fileSchema.index({ storedName: 1 }, { unique: true });

const File = mongoose.model('File', fileSchema);

// ---------------------------- Methods --------------------------

// incrementAccess
fileSchema.methods.incrementAccess = function () {
    this.accessCount += 1;
    this.lastAccessedAt = Date.now();
    return this.save()
}

export default File;