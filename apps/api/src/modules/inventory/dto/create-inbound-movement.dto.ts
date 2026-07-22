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

export class CreateInboundMovementDto {
  @IsString()
  @IsNotEmpty()
  productId!: string;

  @IsIn(["PURCHASE", "MANUAL_IN"])
  type!: "PURCHASE" | "MANUAL_IN";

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
