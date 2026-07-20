import { IsEmail } from "class-validator";

export class RequestAccessRecoveryDto {
  @IsEmail()
  email!: string;
}
