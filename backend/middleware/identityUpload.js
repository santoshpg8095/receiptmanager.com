const multer = require('multer');

const uploadIdentityDocument = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 8 * 1024 * 1024,
        files: 1
    },
    fileFilter: (req, file, callback) => {
        const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(file.mimetype)) {
            const error = new Error('Upload a PDF, JPEG, PNG, or WebP identity document');
            error.statusCode = 400;
            callback(error);
            return;
        }
        callback(null, true);
    }
}).single('identityDocument');

const handleIdentityUpload = (req, res, next) => {
    uploadIdentityDocument(req, res, (error) => {
        if (!error) {
            next();
            return;
        }

        const statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : (error.statusCode || 400);
        res.status(statusCode).json({
            message: statusCode === 413 ? 'Identity documents must be 8 MB or smaller' : error.message
        });
    });
};

module.exports = handleIdentityUpload;
