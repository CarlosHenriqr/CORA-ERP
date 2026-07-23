import { ClinicAppointmentStatus } from "@prisma/client";
import { IsEnum, IsOptional, IsString } from "class-validator";

export class UpdateClinicAppointmentStatusDto {
  @IsEnum(ClinicAppointmentStatus)
  status!: ClinicAppointmentStatus;

  @IsOptional()
  @IsString()
  cancelReason?: string;
}
