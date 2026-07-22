import { Body, Controller, Get, Param, Post, Query, Res, StreamableFile, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiConsumes, ApiTags } from "@nestjs/swagger";
import { Response } from "express";
import { CompanyContextGuard } from "../auth/company-context.guard";
import { GetCurrentUser } from "../auth/current-user.decorator";
import { CurrentUser } from "../auth/current-user";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RequirePermissions } from "../auth/permissions.decorator";
import { PermissionsGuard } from "../auth/permissions.guard";
import { CompanyModuleGuard } from "../company-modules/company-module.guard";
import { RequireModule } from "../company-modules/required-module.decorator";
import { CancelFinancialDto, CloseCashRegisterDto, CreateCashMovementDto, CreateFinancialCategoryDto, CreatePayableDto, FinanceQueryDto, OpenCashRegisterDto, SettleAccountDto } from "./dto/finance.dto";
import { FinanceFile, FinanceService } from "./finance.service";

@ApiTags("finance") @ApiBearerAuth() @RequireModule("FINANCE")
@UseGuards(JwtAuthGuard, CompanyContextGuard, PermissionsGuard, CompanyModuleGuard)
@Controller("finance")
export class FinanceController {
  constructor(private readonly finance: FinanceService) {}
  @Get("categories") @RequirePermissions("finance:read") categories(@GetCurrentUser() user: CurrentUser) { return this.finance.categories(user.companyId); }
  @Post("categories") @RequirePermissions("finance:create") createCategory(@GetCurrentUser() user: CurrentUser, @Body() dto: CreateFinancialCategoryDto) { return this.finance.createCategory(user, dto); }
  @Get("payables") @RequirePermissions("finance:read") payables(@GetCurrentUser() user: CurrentUser, @Query() query: FinanceQueryDto) { return this.finance.payables(user.companyId, query); }
  @Post("payables") @RequirePermissions("finance:create") createPayable(@GetCurrentUser() user: CurrentUser, @Body() dto: CreatePayableDto) { return this.finance.createPayable(user, dto); }
  @Post("payables/:id/payments") @RequirePermissions("finance:update") pay(@GetCurrentUser() user: CurrentUser, @Param("id") id: string, @Body() dto: SettleAccountDto) { return this.finance.settlePayable(user, id, dto); }
  @Post("payables/:id/cancel") @RequirePermissions("finance:update") cancelPayable(@GetCurrentUser() user: CurrentUser, @Param("id") id: string, @Body() dto: CancelFinancialDto) { return this.finance.cancelPayable(user, id, dto); }
  @Get("receivables") @RequirePermissions("finance:read") receivables(@GetCurrentUser() user: CurrentUser, @Query() query: FinanceQueryDto) { return this.finance.receivables(user.companyId, query); }
  @Post("receivables/:id/receipts") @RequirePermissions("finance:update") receive(@GetCurrentUser() user: CurrentUser, @Param("id") id: string, @Body() dto: SettleAccountDto) { return this.finance.settleReceivable(user, id, dto); }
  @Post(":kind/:id/attachments") @RequirePermissions("finance:update") @ApiConsumes("multipart/form-data") @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 5 * 1024 * 1024, files: 1 } }))
  attachment(@GetCurrentUser() user: CurrentUser, @Param("kind") kind: string, @Param("id") id: string, @UploadedFile() file?: FinanceFile) { return this.finance.attach(user, kind, id, file); }
  @Get("attachments/:id") @RequirePermissions("finance:read")
  async download(@GetCurrentUser() user: CurrentUser, @Param("id") id: string, @Res({ passthrough: true }) response: Response) {
    const result = await this.finance.downloadAttachment(user.companyId, id);
    response.setHeader("Content-Type", result.mimeType);
    response.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(result.originalName)}`);
    return new StreamableFile(result.buffer);
  }
  @Get("cash-registers/current") @RequirePermissions("finance:read") async current(@GetCurrentUser() user: CurrentUser) { return { item: await this.finance.currentRegister(user.companyId) }; }
  @Get("cash-registers") @RequirePermissions("finance:read") registers(@GetCurrentUser() user: CurrentUser) { return this.finance.registers(user.companyId); }
  @Post("cash-registers/open") @RequirePermissions("finance:create") open(@GetCurrentUser() user: CurrentUser, @Body() dto: OpenCashRegisterDto) { return this.finance.openRegister(user, dto); }
  @Post("cash-registers/:id/movements") @RequirePermissions("finance:create") movement(@GetCurrentUser() user: CurrentUser, @Param("id") id: string, @Body() dto: CreateCashMovementDto) { return this.finance.manualMovement(user, id, dto); }
  @Post("cash-registers/:id/reconcile") @RequirePermissions("finance:update") reconcile(@GetCurrentUser() user: CurrentUser, @Param("id") id: string) { return this.finance.reconcile(user, id); }
  @Post("cash-registers/:id/close") @RequirePermissions("finance:update") close(@GetCurrentUser() user: CurrentUser, @Param("id") id: string, @Body() dto: CloseCashRegisterDto) { return this.finance.closeRegister(user, id, dto); }
}
