import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateServiceChargeDto } from './create-service-charge.dto';

/**
 * DTO for updating a service charge configuration
 * All fields are optional except code cannot be changed
 */
export class UpdateServiceChargeDto extends PartialType(
  OmitType(CreateServiceChargeDto, ['code'] as const),
) {}
