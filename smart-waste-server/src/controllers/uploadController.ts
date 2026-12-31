import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { uploadFolders, type UploadType } from '../config/cloudinary';
import { uploadImageFile } from '../services/uploadService';
import { isValidImageBuffer } from '../utils/uploadValidation';

export const uploadHandler = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('An image file is required (field name: file)');
  if (!isValidImageBuffer(req.file.buffer, req.file.mimetype)) {
    throw ApiError.badRequest('The uploaded file contents do not match a supported image type');
  }
  const type = String(req.query.type ?? 'waste') as UploadType;
  if (!(type in uploadFolders)) throw ApiError.badRequest('Invalid upload type');
  const result = await uploadImageFile(req.file.buffer, type);
  sendSuccess(res, result, 'Image uploaded successfully', 201);
});
