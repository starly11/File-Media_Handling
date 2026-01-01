import uploadToCloudinary from '../utils/cloudinary.js'
export const uploadFilesService = async ({ files, category, user }) => {
    const uploadedCloudIds = [];
    const savedFiles = [];

    try {
        for (const file of files) {
            const cloudData = await uploadToCloudinary(file.buffer, category);
            uploadedCloudIds.push(cloudData.public_id);

            const savedFile = await File.create({
                originalName: file.originalname,
                storedName: cloudData.public_id,
                url: cloudData.secure_url,
                thumbnailUrl: cloudData.secure_url.replace(
                    '/upload/',
                    '/upload/w_200,c_thumb/'
                ),
                size: cloudData.bytes,
                uploadedBy: user._id,
                category,
                format: cloudData.format,
                metadata: {
                    width: cloudData.width,
                    height: cloudData.height,
                    resource_type: cloudData.resource_type
                },
                uploadStatus: 'completed'
            });

            savedFiles.push(savedFile);
            user.storageUsed += savedFile.size;
        }

        return savedFiles;

    } catch (error) {
        for (const publicId of uploadedCloudIds) {
            await cloudinary.uploader.destroy(publicId);
        }

        for (const file of savedFiles) {
            await File.findByIdAndDelete(file._id);
        }

        user.storageUsed -= savedFiles.reduce((a, f) => a + f.size, 0);

        throw error;
    }
};
