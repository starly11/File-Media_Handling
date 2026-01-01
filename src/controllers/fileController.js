import File from "../models/File.js";
import User from "../models/User.js";
import axios from 'axios'
import { paginate } from "../utils/pagination.js";
import { uploadFilesService } from "../services/fileUploaderService.js";
import cloudinary from "../utils/cloudinary.js";


export const getPubilcFile = async (req, res) => {
    const { storedName } = req.params;
    try {
        const isAvailbleAndExist = await File.findOne({ storedName })
        if (!isAvailbleAndExist || !isAvailbleAndExist.isPublic) {
            return res.status(404).json({
                success: false,
                message: "File not found",
            })
        }

        isAvailbleAndExist.incrementAccess?.()
        console.log(incrementAccess)

        res.set('Cache-Control', 'public, max-age= 365 * 30 * 24 * 60 * 60')
        console.log(req.getHeaders())
        return res.redirect(isAvailbleAndExist.url)

    }
    catch (err) {
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

// -------------------------------------- Upload file ----------------------------

export const uploadFiles = async (req, res) => {
    const { category } = req.body;

    if (!req.files || req.files.length === 0) {
        return res.status(400).json({ message: "No files uploaded" });
    }

    if (category === 'profile-picture' && req.files.length !== 1) {
        return res.status(400).json({ message: "Only one profile picture allowed" });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const totalSize = req.files.reduce((a, f) => a + f.size, 0);
    if (!user.hasStorageSpace(totalSize)) {
        return res.status(400).json({ message: "Storage quota exceeded" });
    }

    const files = await uploadFilesService({
        files: req.files,
        category,
        user
    });

    if (category === 'profile-picture') {
        user.profilePicture = files[0]._id;
    }

    await user.save();

    res.status(201).json({
        success: true,
        count: files.length,
        files
    });
};

// ----------------- Download and access public files || user own uploaded files --------------

export const downloadFile = async (req, res) => {
    try {
        const file = await File.findOne({ storedName: req.params.storedName });

        if (!file) {
            return res.status(404).json({
                success: false,
                message: "File not found"
            });
        }

        if (!file.isPublic && !file.uploadedBy.equals(req.user._id)) {
            return res.status(403).json({
                success: false,
                message: "File permission denied"
            });
        }

        file.downloadCount += 1;
        await file.save();

        const response = await axios.get(file.url, {
            responseType: 'stream'
        });

        res.setHeader('Content-Type', response.headers['content-type']);
        res.setHeader('Content-Length', response.headers['content-length']);

        response.data.on('error', err => {
            console.error('Stream error:', err);
            res.destroy(err);
        });

        response.data.pipe(res);

    } catch (error) {
        console.error('Download error:', error);
        res.status(500).json({
            success: false,
            message: "Download failed"
        });
    }
};

// -------------------------- getAllFile ---------------------------

export const getAllFiles = async (req, res) => {
    try {
        const query = { uploadedBy: req.user._id };

        if (req.query.category) {
            query.category = req.query.category;
        }

        if (req.query.search) {
            query.originalName = { $regex: req.query.search, $options: 'i' };
        }

        const result = await paginate(
            File,
            query,
            {
                page: req.query.page,
                limit: req.query.limit,
                sort: req.query.sortBy ? { [req.query.sortBy]: req.query.order === 'asc' ? 1 : -1 } : "-createdAt",
            }
        );

        const user = await User.findById(req.user._id);

        res.json({
            success: true,
            files: result.data,
            pagination: result.pagination,
            stats: {
                storageUsed: user.storageUsed,
                storageQuota: user.storageQuota,
                percentageUsed: ((user.storageUsed / user.storageQuota) * 100).toFixed(2)
            }
        });

    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// ------------------------------- getFileDetailes -------------------------
export const getFileDetailes = async (req, res) => {
    try {
        const { id } = req.params;

        const file = await File.findById(id).populate('uploadedBy', 'name email');

        if (!file) {
            return res.status(404).json({ success: false, message: "File not found" });
        }

        const isOwner = file.uploadedBy._id.toString() === req.user._id.toString();
        const isAdmin = req.user.role === 'admin';
        const isPublic = file.isPublic;

        if (!isPublic && !isOwner && !isAdmin) {
            return res.status(403).json({ success: false, message: "Permission denied" });
        }

        res.json({
            success: true,
            file: file
        });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
// ----------------------- update file Metadata --------------------
export const updateMetaData = async (req, res) => {
    const { id } = req.params;
    // 1. Destructure only allowed fields from body
    const { originalName, isPublic, tags, category } = req.body;

    try {
        const file = await File.findById(id);

        if (!file) {
            return res.status(404).json({ success: false, message: "File not found" });
        }

        if (file.uploadedBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: "Not authorized to edit this file" });
        }

        if (originalName !== undefined) file.originalName = originalName;
        if (isPublic !== undefined) file.isPublic = isPublic;
        if (category !== undefined) file.category = category;
        if (tags !== undefined) file.tags = tags;

        const updatedFile = await file.save();

        return res.status(200).json({
            success: true,
            message: "File updated successfully",
            file: updatedFile
        });

    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// -------------------------- replace file -------------------------
export const replaceFile = async (req, res) => {
    try {
        const { id } = req.params;

        if (!req.file) return res.status(400).json({ message: "No file uploaded" });

        // 2. Fetch Existing File & User
        const existingFile = await File.findById(id);
        if (!existingFile) return res.status(404).json({ message: "File not found" });

        // 3. Authorization
        if (existingFile.uploadedBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Not authorized" });
        }

        // 4. Storage Quota Logic
        const user = await User.findById(req.user._id);
        const sizeDiff = req.file.size - existingFile.size;

        if (user.storageUsed + sizeDiff > user.storageQuota) {
            return res.status(400).json({ message: "Insufficient storage quota" });
        }

        const uploadResult = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    public_id: existingFile.storedName, // Use the EXACT same name
                    overwrite: true,
                    invalidate: true,
                    resource_type: "auto"
                },
                (error, result) => {
                    if (error) reject(error);
                    else resolve(result);
                }
            );
            stream.end(req.file.buffer);
        });

        // 6. Update File Metadata
        existingFile.size = req.file.size;
        existingFile.mimeType = req.file.mimetype;
        // Update any other metadata from the uploadResult here
        await existingFile.save();

        // 7. Sync User Storage
        user.storageUsed += sizeDiff;
        await user.save();

        res.status(200).json({
            success: true,
            message: "File replaced successfully",
            file: existingFile
        });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
// --------------------------------delete file ---------------------

export const deleteFile = async (req, res) => {
    try {
        const { id } = req.params;

        const file = await File.findById(id);
        if (!file) {
            return res.status(404).json({ success: false, message: "File not found" });
        }

        const isOwner = file.uploadedBy.toString() === req.user._id.toString();
        const isAdmin = req.user.role === 'admin';

        if (!isOwner && !isAdmin) {
            return res.status(403).json({ success: false, message: "Unauthorized" });
        }

        await cloudinary.uploader.destroy(file.storedName);

        await File.findByIdAndDdelete(id);
        const user = await User.findById(req.user._id);
        user.storageUsed = Math.max(0, user.storageUsed - file.size);

        if (file.category === 'profile-picture') {
            user.profilePicture = null;
        }

        await user.save();

        res.status(200).json({
            success: true,
            message: "File deleted successfully",
            freedSpace: file.size
        });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
// ------------------------ delete multiple files -----------------------

export const deleteBulkFiles = async (req, res) => {
    const { fileToDeleteIds } = req.body;

    if (!Array.isArray(fileToDeleteIds) || fileToDeleteIds.length === 0) {
        return res.status(400).json({ message: "Invalid fileIds" });
    }

    const files = await File.find({
        _id: { $in: fileToDeleteIds },
        uploadedBy: req.user._id
    });

    if (files.length === 0) {
        return res.status(404).json({ message: "No files found" });
    }

    const cloudResult = await cloudinary.api.delete_resources(
        files.map(f => f.storedName),
        { resource_type: "auto" }
    );

    const deletedIds = [];
    let freedSpace = 0;
    const failed = [];

    for (const file of files) {
        const status = cloudResult.deleted[file.storedName];
        if (status === "deleted") {
            deletedIds.push(file._id);
            freedSpace += file.size;
        } else {
            failed.push({ fileId: file._id, reason: status });
        }
    }

    if (deletedIds.length > 0) {
        await File.deleteMany({ _id: { $in: deletedIds } });
        await User.findByIdAndUpdate(req.user._id, {
            $inc: { storageUsed: -freedSpace }
        });
    }

    res.json({
        success: true,
        deletedCount: deletedIds.length,
        freedSpace,
        failed
    });
};

// -------------------------------- Storage stats --------------------------
export const storageStats = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        const totalFiles = await File.countDocuments({ uploadedBy: req.user._id });

        const largestFiles = await File.find({ uploadedBy: req.user._id })
            .sort({ size: -1 })
            .limit(5)
            .select('originalName size');

        const recentlyUploaded = await File.find({ uploadedBy: req.user._id })
            .sort({ createdAt: -1 })
            .limit(5);

        const byCategory = await File.aggregate([
            { $match: { uploadedBy: req.user._id } },
            {
                $group: {
                    _id: "$category",
                    count: { $sum: 1 },
                    totalSize: { $sum: "$size" }
                }
            }
        ]);

        const MB = 1024 * 1024; // 1 MB in Bytes

        res.json({
            success: true,
            stats: {
                storageUsed: user.storageUsed,
                storageQuota: user.storageQuota,
                percentageUsed: ((user.storageUsed / user.storageQuota) * 100).toFixed(2),
                storageUsedFormatted: `${(user.storageUsed / MB).toFixed(2)} MB`,
                storageQuotaFormatted: `${(user.storageQuota / MB).toFixed(2)} MB`,
                remainingFormatted: `${((user.storageQuota - user.storageUsed) / MB).toFixed(2)} MB`,
                totalFiles,
                byCategory,
                largestFiles,
                recentlyUploaded
            }
        });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ---------------------------- admin get specific user files ------------------------
export const adminGetFiles = async (req, res) => {
    try {
        let query = {};

        if (req.query.userId) {
            query.uploadedBy = req.query.userId;
        }

        if (req.query.category) {
            query.category = req.query.category;
        }

        if (req.query.search) {
            query.originalName = { $regex: req.query.search, $options: 'i' };
        }

        const result = await paginate(
            File,
            query,
            {
                page: req.query.page || 1,
                limit: req.query.limit || 10,
                sort: req.query.sortBy ? { [req.query.sortBy]: req.query.order === 'asc' ? 1 : -1 } : "-createdAt",
                populate: { path: 'uploadedBy', select: 'name email' }
            }
        );

        res.json({
            success: true,
            files: result.data,
            pagination: result.pagination
        });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
// ------------------------------------- admin Delete any File ----------------------------
export const adminDeleteFile = async (req, res) => {
    try {
        const { id } = req.params;

        const file = await File.findById(id);
        if (!file) {
            return res.status(404).json({ success: false, message: "File not found" });
        }

        const cloudRes = await cloudinary.uploader.destroy(file.storedName);

        if (cloudRes.result !== 'ok' && cloudRes.result !== 'not found') {
            return res.status(500).json({ success: false, message: "Cloud deletion failed" });
        }

        // 3. Delete from Database
        await File.findByIdAndDelete(id);


        await User.findByIdAndUpdate(file.uploadedBy, {
            $inc: { storageUsed: -file.size }
        });

        res.status(200).json({
            success: true,
            message: "Admin: File deleted and user storage updated"
        });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ------------------------------- get full system analytics --------------------------

export const getSystemAnalytics = async (req, res) => {
    try {
        const fileStats = await File.aggregate([
            {
                $group: {
                    _id: null, 
                    totalStorage: { $sum: "$size" },
                    totalFiles: { $sum: 1 }
                }
            }
        ]);

        const categoryStats = await File.aggregate([
            {
                $group: {
                    _id: "$category",
                    count: { $sum: 1 },
                    size: { $sum: "$size" }
                }
            }
        ]);

        const topUsers = await User.find()
            .sort({ storageUsed: -1 })
            .limit(10)
            .select('name email storageUsed');

        const usersNearQuota = await User.find({
            $expr: {
                $gt: [
                    { $divide: ["$storageUsed", "$storageQuota"] },
                    0.8 
                ]
            }
        }).select('name email storageUsed storageQuota');

        const allUserIds = await User.find().distinct('_id');
        const orphanedCount = await File.countDocuments({
            uploadedBy: { $nin: allUserIds }
        });

        const GB = 1024 * 1024 * 1024;
        const totalStorage = fileStats[0]?.totalStorage || 0;

        res.status(200).json({
            success: true,
            analytics: {
                totalStorageUsed: totalStorage,
                totalStorageFormatted: `${(totalStorage / GB).toFixed(2)} GB`,
                totalFiles: fileStats[0]?.totalFiles || 0,
                totalUsers: await User.countDocuments(),
                byCategory: categoryStats,
                topUsers,
                usersNearQuota,
                orphanedFiles: orphanedCount
            }
        });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};