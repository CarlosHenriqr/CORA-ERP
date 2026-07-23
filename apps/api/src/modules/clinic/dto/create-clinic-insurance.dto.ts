import { IsBoolean, IsOptional, IsString } from "class-validator";

export class CreateClinicInsuranceDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
