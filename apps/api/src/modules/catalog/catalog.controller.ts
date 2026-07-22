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
import { CatalogService } from "./catalog.service";
import { CreateCategoryDto } from "./dto/create-category.dto";
import { CreatePresentationDto } from "./dto/create-presentation.dto";
import { CreateProductDto } from "./dto/create-product.dto";
import { CreateUnitDto } from "./dto/create-unit.dto";
import { ProductQueryDto } from "./dto/product-query.dto";
import { UpdateCategoryDto } from "./dto/update-category.dto";
import { UpdateProductDto } from "./dto/update-product.dto";
import { UpdateUnitDto } from "./dto/update-unit.dto";

@ApiTags("catalog")
@ApiBearerAuth()
@RequireModule("CATALOG")
@UseGuards(
  JwtAuthGuard,
  CompanyContextGuard,
  PermissionsGuard,
  CompanyModuleGuard,
)
@Controller("catalog")
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get("categories")
  @RequirePermissions("products:read")
  categories(@GetCurrentUser() user: CurrentUser) {
    return this.catalogService.listCategories(user.companyId);
  }

  @Post("categories")
  @RequirePermissions("products:create")
  createCategory(
    @GetCurrentUser() user: CurrentUser,
    @Body() dto: CreateCategoryDto,
  ) {
    return this.catalogService.createCategory(user, dto);
  }

  @Patch("categories/:id")
  @RequirePermissions("products:update")
  updateCategory(
    @GetCurrentUser() user: CurrentUser,
    @Param("id") id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.catalogService.updateCategory(user, id, dto);
  }

  @Get("units")
  @RequirePermissions("products:read")
  units(@GetCurrentUser() user: CurrentUser) {
    return this.catalogService.listUnits(user.companyId);
  }

  @Post("units")
  @RequirePermissions("products:create")
  createUnit(@GetCurrentUser() user: CurrentUser, @Body() dto: CreateUnitDto) {
    return this.catalogService.createUnit(user, dto);
  }

  @Patch("units/:id")
  @RequirePermissions("products:update")
  updateUnit(
    @GetCurrentUser() user: CurrentUser,
    @Param("id") id: string,
    @Body() dto: UpdateUnitDto,
  ) {
    return this.catalogService.updateUnit(user, id, dto);
  }

  @Get("products")
  @RequirePermissions("products:read")
  products(
    @GetCurrentUser() user: CurrentUser,
    @Query() query: ProductQueryDto,
  ) {
    return this.catalogService.findProducts(user.companyId, query);
  }

  @Get("barcodes/:code")
  @RequirePermissions("sales:create")
  barcode(@GetCurrentUser() user: CurrentUser, @Param("code") code: string) {
    return this.catalogService.resolveBarcode(user.companyId, code);
  }

  @Get("products/:id")
  @RequirePermissions("products:read")
  product(@GetCurrentUser() user: CurrentUser, @Param("id") id: string) {
    return this.catalogService.findProduct(user.companyId, id);
  }

  @Post("products")
  @RequirePermissions("products:create")
  createProduct(
    @GetCurrentUser() user: CurrentUser,
    @Body() dto: CreateProductDto,
  ) {
    return this.catalogService.createProduct(user, dto);
  }

  @Patch("products/:id")
  @RequirePermissions("products:update")
  updateProduct(
    @GetCurrentUser() user: CurrentUser,
    @Param("id") id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.catalogService.updateProduct(user, id, dto);
  }

  @Post("products/:id/presentations")
  @RequirePermissions("products:update")
  addPresentation(
    @GetCurrentUser() user: CurrentUser,
    @Param("id") id: string,
    @Body() dto: CreatePresentationDto,
  ) {
    return this.catalogService.addPresentation(user, id, dto);
  }
}
