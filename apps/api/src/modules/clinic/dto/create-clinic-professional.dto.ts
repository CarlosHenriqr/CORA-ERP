import { IsOptional, IsString } from "class-validator";

export class CreateClinicProfessionalDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  document?: string;

  @IsOptional()
  @IsString()
  council?: string;

  @IsOptional()
  @IsString()
  specialty?: string;
}
