import { Injectable, Logger } from '@nestjs/common';
import { join, resolve, sep } from 'node:path';
import { env } from '../config/env.js';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import * as fs from 'node:fs/promises';

export type StorageFolder = 'avatars';

@Injectable()
export class StorageService {
    private readonly logger = new Logger(StorageService.name);
    private readonly uploadDir = resolve(process.cwd(), env.UPLOAD_DIR);

    async saveFile(buffer: Buffer, folder: StorageFolder): Promise<string> {
        const optimizedBuffer = await sharp(buffer)
            .resize(256, 256, { fit: 'cover' })
            .webp({ quality: 80 })
            .toBuffer();

        const fileName = `${randomUUID()}.webp`;
        const targetDir = join(this.uploadDir, folder);
        const filePath = join(targetDir, fileName);
        await fs.mkdir(targetDir, { recursive: true });
        await fs.writeFile(filePath, optimizedBuffer);
        
        return `${folder}/${fileName}`;
    }

    async deleteFile(relativePath: string): Promise<void> {
        if (!relativePath) return;

        const fullPath = resolve(this.uploadDir, relativePath);
        if (!fullPath.startsWith(this.uploadDir + sep)) {
            this.logger.warn('Blocked unsafe delete path: ' + relativePath);
            return;
        }

        try {
            await fs.unlink(fullPath);
        } catch (error) {
            const nodeError = error as NodeJS.ErrnoException;
            if (nodeError.code === 'ENOENT') return;
            this.logger.warn(`Failed to delete file: ${fullPath}`, error);
        }
    }
}