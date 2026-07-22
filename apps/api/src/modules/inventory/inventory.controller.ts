import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { CompanyContextGuard } from "../auth/company-context.guard";
import { CurrentUser } from "../auth/current-user";
import { GetCurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RequirePermissions } from "../auth/permissions.decorator";
import { PermissionsGuard } from "../auth/permissions.guard";
import { CompanyModuleGuard } from "../company-modules/company-module.guard";
import { RequireModule } from "../company-modules/required-module.decorator";
import { AdjustStockDto } from "./dto/adjust-stock.dto";
import { CreateInboundMovementDto } from "./dto/create-inbound-movement.dto";
import { CreateInventoryCountDto } from "./dto/create-inventory-count.dto";
import { CreateOutboundMovementDto } from "./dto/create-outbound-movement.dto";
import { InventoryQueryDto } from "./dto/inventory-query.dto";
import { InventoryService } from "./inventory.service";

@ApiTags("inventory")
@ApiBearerAuth()
@RequireModule("INVENTORY")
@UseGuards(
  JwtAuthGuard,
  CompanyContextGuard,
  PermissionsGuard,
  CompanyModuleGuard,
)
@Controller("inventory")
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get("products")
  @RequirePermissions("stock:read")
  products(
    @GetCurrentUser() user: CurrentUser,
    @Query() query: InventoryQueryDto,
  ) {
    return this.inventoryService.listProducts(user.companyId, query);
  }

  @Get("movements")
  @RequirePermissions("stock:read")
  movements(
    @GetCurrentUser() user: CurrentUser,
    @Query() query: InventoryQueryDto,
  ) {
    return this.inventoryService.listMovements(user.companyId, query);
  }

  @Get("alerts")
  @RequirePermissions("stock:read")
  alerts(@GetCurrentUser() user: CurrentUser) {
    return this.inventoryService.lowStockAlerts(user.companyId);
  }

  @Get("reconciliation")
  @RequirePermissions("stock:read")
  reconciliation(@GetCurrentUser() user: CurrentUser) {
    return this.inventoryService.reconcile(user.companyId);
  }

  @Get("counts")
  @RequirePermissions("stock:read")
  counts(
    @GetCurrentUser() user: CurrentUser,
    @Query() query: InventoryQueryDto,
  ) {
    return this.inventoryService.listCounts(user.companyId, query);
  }

  @Post("movements/inbound")
  @RequirePermissions("stock:receive")
  inbound(
    @GetCurrentUser() user: CurrentUser,
    @Body() dto: CreateInboundMovementDto,
  ) {
    return this.inventoryService.createInbound(user, dto);
  }

  @Post("movements/outbound")
  @RequirePermissions("stock:adjust")
  outbound(
    @GetCurrentUser() user: CurrentUser,
    @Body() dto: CreateOutboundMovementDto,
  ) {
    return this.inventoryService.createOutbound(user, dto);
  }

  @Post("adjustments")
  @RequirePermissions("stock:adjust")
  adjust(@GetCurrentUser() user: CurrentUser, @Body() dto: AdjustStockDto) {
    return this.inventoryService.adjust(user, dto);
  }

  @Post("counts")
  @RequirePermissions("stock:adjust")
  count(
    @GetCurrentUser() user: CurrentUser,
    @Body() dto: CreateInventoryCountDto,
  ) {
    return this.inventoryService.createCount(user, dto);
  }
}
