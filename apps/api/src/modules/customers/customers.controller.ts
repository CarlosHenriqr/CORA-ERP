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
import { CustomersService } from "./customers.service";
import { CreateCustomerDto } from "./dto/create-customer.dto";
import { CustomerQueryDto } from "./dto/customer-query.dto";
import { UpdateCustomerDto } from "./dto/update-customer.dto";

@ApiTags("customers")
@ApiBearerAuth()
@RequireModule("CUSTOMERS")
@UseGuards(
  JwtAuthGuard,
  CompanyContextGuard,
  PermissionsGuard,
  CompanyModuleGuard,
)
@Controller("customers")
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  @RequirePermissions("customers:read")
  findAll(
    @GetCurrentUser() user: CurrentUser,
    @Query() query: CustomerQueryDto,
  ) {
    return this.customersService.findAll(user.companyId, query);
  }

  @Get(":id")
  @RequirePermissions("customers:read")
  findOne(@GetCurrentUser() user: CurrentUser, @Param("id") id: string) {
    return this.customersService.findOne(user.companyId, id);
  }

  @Post()
  @RequirePermissions("customers:create")
  create(@GetCurrentUser() user: CurrentUser, @Body() dto: CreateCustomerDto) {
    return this.customersService.create(user, dto);
  }

  @Patch(":id")
  @RequirePermissions("customers:update")
  update(
    @GetCurrentUser() user: CurrentUser,
    @Param("id") id: string,
    @Body() dto: UpdateCustomerDto,
  ) {
    return this.customersService.update(user, id, dto);
  }
}
