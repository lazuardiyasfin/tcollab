import { Test, TestingModule } from '@nestjs/testing';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { env } from '../config/env.js';
import { StorageService } from './storage.service.js';

const { mockToBuffer, mockWebp, mockResize, mockSharp } = vi.hoisted(() => {
  const mockToBuffer = vi.fn();
  const mockWebp = vi.fn(() => ({ toBuffer: mockToBuffer }));
  const mockResize = vi.fn(() => ({ webp: mockWebp }));
  const mockSharp = vi.fn(() => ({ resize: mockResize }));
  return { mockToBuffer, mockWebp, mockResize, mockSharp };
});

vi.mock('sharp', () => ({
  default: mockSharp,
}));

describe('StorageService', () => {
  let service: StorageService;
  let tempUploadDir: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    mockToBuffer.mockResolvedValue(Buffer.from('optimized-webp-bytes'));

    tempUploadDir = await mkdtemp(join(tmpdir(), 'storage-test-'));
    vi.spyOn(env, 'UPLOAD_DIR', 'get').mockReturnValue(tempUploadDir);

    const module: TestingModule = await Test.createTestingModule({
      providers: [StorageService],
    }).compile();

    service = module.get<StorageService>(StorageService);
  });

  afterEach(async () => {
    if (tempUploadDir) {
      await rm(tempUploadDir, { recursive: true, force: true });
    }
  });

  it('saves an optimized webp file and returns the relative path', async () => {
    const inputBuffer = Buffer.from('raw-image-bytes');

    const relativePath = await service.saveFile(inputBuffer, 'avatars');

    expect(relativePath).toMatch(/^avatars\/[a-f0-9-]+\.webp$/);
    expect(mockSharp).toHaveBeenCalledWith(inputBuffer);
    expect(mockResize).toHaveBeenCalledWith(256, 256, { fit: 'cover' });
    expect(mockWebp).toHaveBeenCalledWith({ quality: 80 });

    const savedBytes = await readFile(join(tempUploadDir, relativePath));
    expect(savedBytes.toString()).toBe('optimized-webp-bytes');
  });

  it('deletes a file safely', async () => {
    const relativePath = await service.saveFile(Buffer.from('raw-image-bytes'), 'avatars');

    await expect(service.deleteFile(relativePath)).resolves.not.toThrow();
    await expect(access(join(tempUploadDir, relativePath))).rejects.toThrow();
  });

  it('ignores empty paths', async () => {
    await expect(service.deleteFile('')).resolves.not.toThrow();
  });

  it('blocks unsafe delete paths', async () => {
    const outsideFile = join(tempUploadDir, '..', `outside-${Date.now()}.webp`);
    await writeFile(outsideFile, 'test');

    try {
      await expect(service.deleteFile(`../${outsideFile.split('/').pop()}`)).resolves.not.toThrow();
      await expect(access(outsideFile)).resolves.not.toThrow();
    } finally {
      await rm(outsideFile, { force: true });
    }
  });

  it('handles non-existent files gracefully', async () => {
    await expect(service.deleteFile('avatar/nonexistentfile.webp')).resolves.not.toThrow();
  });
});
