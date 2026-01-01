import multer from 'multer';

const storage = multer.memoryStorage();


// --------------- file filter------------
const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf') {
        cb(null, true); // Accept file
    } else {
        cb(new Error('Invalid file type!'), false);
    }
};
// ---------------------multer upload middleware ---------------
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: { fileSize: 10 * 1024 * 1024 }  //-------------- 10mb
})
export default upload;