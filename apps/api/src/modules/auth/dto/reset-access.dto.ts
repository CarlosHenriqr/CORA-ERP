import { IsString, MinLength } from "class-validator";

export class ResetAccessDto {
  @IsString()
  token!: string;

  @IsString()
  @MinLength(8)
  password!: string;
}
