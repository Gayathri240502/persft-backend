import { PartialType } from '@nestjs/swagger';
import { CreatePayInfoDto } from './create-pay-info.dto';

export class UpdatePayInfoDto extends PartialType(CreatePayInfoDto) {}
