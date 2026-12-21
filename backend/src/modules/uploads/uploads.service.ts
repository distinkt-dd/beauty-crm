import {
  BadRequestException,
  Injectable,
  OnModuleInit,
  PayloadTooLargeException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import sharp from 'sharp';
import {
  ALLOWED_IMAGE_FORMATS,
  ALLOWED_IMAGE_MIME_TYPES,
  IMAGE_WEBP_QUALITY,
  MAX_IMAGE_SIZE_BYTES,
  UPLOADS_URL_PREFIX,
} from './uploads.constants.js';

export type TUploadFolder = 'avatars' | 'showcase' | 'services';

@Injectable()
export class UploadsService implements OnModuleInit {
  private readonly rootDirectory = resolve(process.cwd(), 'uploads');

  async onModuleInit(): Promise<void> {
    await mkdir(this.rootDirectory, { recursive: true });
  }

  getRootDirectory(): string {
    return this.rootDirectory;
  }

  async saveImage(
    file: Express.Multer.File | undefined,
    folder: TUploadFolder,
  ): Promise<string> {
    if (!file) {
      throw new BadRequestException('Файл изображения обязателен!');
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      throw new PayloadTooLargeException(
        'Размер файла не должен превышать 7 МБ!',
      );
    }
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(
        'Поддерживаются только изображения JPEG, PNG, WebP, GIF или AVIF!',
      );
    }

    let format: string | undefined;
    let width: number | undefined;
    let height: number | undefined;
    try {
      const metadata = await sharp(file.buffer, { failOn: 'error' }).metadata();
      format = metadata.format;
      width = metadata.width;
      height = metadata.height;
    } catch {
      throw new BadRequestException('Не удалось обработать изображение!');
    }

    if (!format || !ALLOWED_IMAGE_FORMATS.has(format)) {
      throw new BadRequestException(
        'Поддерживаются только изображения JPEG, PNG, WebP, GIF или AVIF!',
      );
    }
    if (!width || !height) {
      throw new BadRequestException('Не удалось определить размеры изображения!');
    }

    let compressed: Buffer;
    try {
      compressed = await sharp(file.buffer, { failOn: 'error' })
        .rotate()
        .webp({
          quality: IMAGE_WEBP_QUALITY,
          effort: 6,
          smartSubsample: true,
        })
        .toBuffer();
    } catch {
      throw new BadRequestException('Не удалось обработать изображение!');
    }

    const folderPath = join(this.rootDirectory, folder);
    await mkdir(folderPath, { recursive: true });
    const fileName = `${randomUUID()}.webp`;
    await writeFile(join(folderPath, fileName), compressed);

    return `${UPLOADS_URL_PREFIX}/${folder}/${fileName}`;
  }

  async deleteByUrl(url: string | null | undefined): Promise<void> {
    if (!url || !url.startsWith(`${UPLOADS_URL_PREFIX}/`)) {
      return;
    }

    const relativePath = url.slice(`${UPLOADS_URL_PREFIX}/`.length);
    const filePath = resolve(this.rootDirectory, relativePath);
    const rootPrefix = this.rootDirectory.endsWith(sep)
      ? this.rootDirectory
      : `${this.rootDirectory}${sep}`;
    if (!filePath.startsWith(rootPrefix)) {
      return;
    }

    try {
      await unlink(filePath);
    } catch {
      // Удаление старого файла не должно ломать сохранение профиля.
    }
  }
}
