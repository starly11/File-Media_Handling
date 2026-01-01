import dotenv from 'dotenv'
dotenv.config()
import { v2 as cloudinary } from 'cloudinary'

// -----------cloudinary configurations
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// -----------function to upload cloudinary
// it will take file from upload/multer middleware and upload to cloud
export const uploadToCloudinary = (fileBuffer, MediaHandlingProject) => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: MediaHandlingProject,     // profile_pics' or 'documents
                resource_type: 'auto',           // auto detect the type change it according to prefrences
            },
            (error, result) => {
                if (error) return reject(error);
                console.log(result)
                resolve(result);   // This 'result' contains the URL and public_id
            }
        );
        uploadStream.end(fileBuffer);
    });
};

export default cloudinary;