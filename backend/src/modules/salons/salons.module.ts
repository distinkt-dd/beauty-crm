import { Module } from '@nestjs/common';
import { SalonsController } from './salons.controller.js';
import { SalonsService } from './salons.service.js';
import { SalonsRepository } from './repositories/salons.repository.js';

@Module({
  controllers: [SalonsController],
  providers: [SalonsService, SalonsRepository],
})
export class SalonsModule {}
