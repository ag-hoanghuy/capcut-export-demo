import { join } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';

/** Cấu hình dùng chung cho main.ts và test: phục vụ trang demo trong thư mục public/. */
export function configureApp(app: NestExpressApplication): void {
  app.useStaticAssets(join(__dirname, '..', 'public'));
}
