import { IsDateString, IsOptional, IsString } from "class-validator";

export class ClinicAppointmentQueryDto {
  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  @IsString()
  status?: string;
}
