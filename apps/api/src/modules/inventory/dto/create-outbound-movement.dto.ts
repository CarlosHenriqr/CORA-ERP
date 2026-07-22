import { Type } from "class-transformer";
import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";

export class CreateOutboundMovementDto {
  @IsString()
  @IsNotEmpty()
  productId!: string;

  @IsIn(["MANUAL_OUT", "LOSS", "DAMAGE"])
  type!: "MANUAL_OUT" | "LOSS" | "DAMAGE";

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(999999999)
  quantity!: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason!: string;
}
