import { Readable } from 'stream';
import { cloudinary, uploadFolders, type UploadType } from '../config/cloudinary';
import { ApiError } from '../utils/apiError';

export async function uploadImageFile(buffer: Buffer, type: UploadType) {
  if (!cloudinary.config().cloud_name) {
    throw ApiError.serviceUnavailable(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in smart-waste-server/.env to enable image uploads.'
    );
  }

  return new Promise<{ url: string; publicId: string; width?: number; height?: number; format?: string; bytes: number }>(
    (resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: uploadFolders[type],
          resource_type: 'image',
          transformation: [{ quality: 'auto', fetch_format: 'auto' }],
        },
        (error, result) => {
          if (error || !result) return reject(ApiError.badRequest(error?.message ?? 'Image upload failed'));
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            width: result.width,
            height: result.height,
            format: result.format,
            bytes: result.bytes,
          });
        }
      );
      Readable.from(buffer).pipe(stream);
    }
  );
}
