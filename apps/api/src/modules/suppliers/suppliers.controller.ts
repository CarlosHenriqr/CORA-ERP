import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { CompanyContextGuard } from "../auth/company-context.guard";
import { CurrentUser } from "../auth/current-user";
import { GetCurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PermissionsGuard } from "../auth/permissions.guard";
import { RequirePermissions } from "../auth/permissions.decorator";
import { CompanyModuleGuard } from "../company-modules/company-module.guard";
import { RequireModule } from "../company-modules/required-module.decorator";
import { CreateSupplierDto } from "./dto/create-supplier.dto";
import { SupplierQueryDto } from "./dto/supplier-query.dto";
import { UpdateSupplierDto } from "./dto/update-supplier.dto";
import { SuppliersService } from "./suppliers.service";

@ApiTags("suppliers")
@ApiBearerAuth()
@RequireModule("SUPPLIERS")
@UseGuards(
  JwtAuthGuard,
  CompanyContextGuard,
  PermissionsGuard,
  CompanyModuleGuard,
)
@Controller("suppliers")
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Get()
  @RequirePermissions("suppliers:read")
  findAll(
    @GetCurrentUser() user: CurrentUser,
    @Query() query: SupplierQueryDto,
  ) {
    return this.suppliersService.findAll(user.companyId, query);
  }

  @Get(":id")
  @RequirePermissions("suppliers:read")
  findOne(@GetCurrentUser() user: CurrentUser, @Param("id") id: string) {
    return this.suppliersService.findOne(user.companyId, id);
  }

  @Post()
  @RequirePermissions("suppliers:create")
  create(@GetCurrentUser() user: CurrentUser, @Body() dto: CreateSupplierDto) {
    return this.suppliersService.create(user, dto);
  }

  @Patch(":id")
  @RequirePermissions("suppliers:update")
  update(
    @GetCurrentUser() user: CurrentUser,
    @Param("id") id: string,
    @Body() dto: UpdateSupplierDto,
  ) {
    return this.suppliersService.update(user, id, dto);
  }
}
