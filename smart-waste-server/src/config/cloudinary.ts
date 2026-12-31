import { v2 as cloudinary } from 'cloudinary';
import { env, integrations } from './env';

if (integrations.cloudinary) {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
    secure: true,
  });
}

export const uploadFolders = {
  categories: 'smart-waste/categories',
  profiles: 'smart-waste/profiles',
  waste: 'smart-waste/waste',
  proof: 'smart-waste/proof',
} as const;

export type UploadType = keyof typeof uploadFolders;

export { cloudinary };
