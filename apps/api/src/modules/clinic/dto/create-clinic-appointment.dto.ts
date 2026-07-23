import { Type } from "class-transformer";
import {
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from "class-validator";

export class CreateClinicAppointmentDto {
  @IsString()
  patientId!: string;

  @IsString()
  professionalId!: string;

  @IsOptional()
  @IsString()
  roomId?: string;

  @IsString()
  insuranceId!: string;

  @IsString()
  serviceId!: string;

  @IsDateString()
  scheduledStart!: string;

  @IsDateString()
  scheduledEnd!: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price!: number;
}
