import { IsString } from "class-validator";

export class CreateClinicRoomDto {
  @IsString()
  name!: string;
}
