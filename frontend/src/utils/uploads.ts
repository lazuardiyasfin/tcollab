import { config } from '@/config/env';

export function getUploadUrl(path: string | null | undefined): string | undefined {
  if (!path) return ;
  return `${config.uploads.baseUrl}/${path.replace(/^\/+/, '')}`;
}