import { Body, Controller, Get, Headers, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { CompanyContextGuard } from "../auth/company-context.guard";
import { CurrentUser } from "../auth/current-user";
import { GetCurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PermissionsGuard } from "../auth/permissions.guard";
import { RequirePermissions } from "../auth/permissions.decorator";
import { CompanyModuleGuard } from "../company-modules/company-module.guard";
import { RequireModule } from "../company-modules/required-module.decorator";
import { CancelSaleDto } from "./dto/cancel-sale.dto";
import { CompleteSaleDto } from "./dto/complete-sale.dto";
import { CreateDraftDto } from "./dto/create-draft.dto";
import { SaleQueryDto } from "./dto/sale-query.dto";
import { UpdateDraftDto } from "./dto/update-draft.dto";
import { SalesService } from "./sales.service";

@ApiTags("sales")
@ApiBearerAuth()
@RequireModule("SALES")
@UseGuards(JwtAuthGuard, CompanyContextGuard, PermissionsGuard, CompanyModuleGuard)
@Controller("sales")
export class SalesController {
  constructor(private readonly sales: SalesService) {}

  @Post("drafts") @RequirePermissions("sales:create")
  create(@GetCurrentUser() user: CurrentUser, @Body() dto: CreateDraftDto) { return this.sales.createDraft(user, dto); }

  @Get("drafts/:id") @RequirePermissions("sales:create")
  draft(@GetCurrentUser() user: CurrentUser, @Param("id") id: string) { return this.sales.getDraft(user, id); }

  @Patch("drafts/:id") @RequirePermissions("sales:create")
  update(@GetCurrentUser() user: CurrentUser, @Param("id") id: string, @Body() dto: UpdateDraftDto) { return this.sales.updateDraft(user, id, dto); }

  @Post("drafts/:id/complete") @RequirePermissions("sales:create")
  complete(@GetCurrentUser() user: CurrentUser, @Param("id") id: string, @Headers("idempotency-key") key: string | undefined, @Body() dto: CompleteSaleDto) {
    return this.sales.complete(user, id, key, dto);
  }

  @Get() @RequirePermissions("sales:read")
  list(@GetCurrentUser() user: CurrentUser, @Query() query: SaleQueryDto) { return this.sales.list(user.companyId, query); }

  @Get(":id") @RequirePermissions("sales:read")
  detail(@GetCurrentUser() user: CurrentUser, @Param("id") id: string) { return this.sales.getSale(user.companyId, id); }

  @Post(":id/cancel") @RequirePermissions("sales:cancel")
  cancel(@GetCurrentUser() user: CurrentUser, @Param("id") id: string, @Body() dto: CancelSaleDto) { return this.sales.cancel(user, id, dto); }
}
