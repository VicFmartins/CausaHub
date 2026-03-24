import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { OrganizationScope } from '../common/decorators/organization-scope.decorator';
import { User } from '../entities/user.entity';
import { CreateDonationDto } from './dto/create-donation.dto';
import { CreateDonorDto } from './dto/create-donor.dto';
import { DonationQueryDto } from './dto/donation-query.dto';
import { DonorQueryDto } from './dto/donor-query.dto';
import { UpdateDonorDto } from './dto/update-donor.dto';
import { DonorsService } from './donors.service';

@ApiTags('donors')
@ApiBearerAuth()
@Controller()
export class DonorsController {
  constructor(private readonly donorsService: DonorsService) {}

  @Post('donors')
  @OrganizationScope('body', 'organizationId', {
    required: true,
    allowViewer: false,
  })
  @ApiOperation({ summary: 'Create a donor' })
  createDonor(@Body() dto: CreateDonorDto, @CurrentUser() user: User) {
    return this.donorsService.createDonor(dto, user);
  }

  @Get('donors')
  @OrganizationScope('query', 'organizationId')
  @ApiOperation({ summary: 'List donors available to the current user' })
  findAllDonors(@Query() query: DonorQueryDto, @CurrentUser() user: User) {
    return this.donorsService.findAllDonors(query, user);
  }

  @Get('donors/:id')
  @ApiOperation({ summary: 'Get a donor by id' })
  @ApiParam({ name: 'id', type: String })
  findOneDonor(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: User) {
    return this.donorsService.findOneDonor(id, user);
  }

  @Patch('donors/:id')
  @ApiOperation({ summary: 'Update a donor' })
  @ApiParam({ name: 'id', type: String })
  updateDonor(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDonorDto,
    @CurrentUser() user: User,
  ) {
    return this.donorsService.updateDonor(id, dto, user);
  }

  @Delete('donors/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete a donor' })
  @ApiParam({ name: 'id', type: String })
  removeDonor(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: User) {
    return this.donorsService.removeDonor(id, user);
  }

  @Post('donations')
  @OrganizationScope('body', 'organizationId', {
    required: true,
    allowViewer: false,
  })
  @ApiOperation({ summary: 'Create a donation' })
  createDonation(@Body() dto: CreateDonationDto, @CurrentUser() user: User) {
    return this.donorsService.createDonation(dto, user);
  }

  @Get('donations')
  @OrganizationScope('query', 'organizationId')
  @ApiOperation({ summary: 'List donations with tenant-safe filters' })
  findAllDonations(@Query() query: DonationQueryDto, @CurrentUser() user: User) {
    return this.donorsService.findAllDonations(query, user);
  }

  @Get('donations/summary')
  @OrganizationScope('query', 'organizationId')
  @ApiOperation({ summary: 'Get aggregated donation metrics' })
  getDonationsSummary(@Query() query: DonationQueryDto, @CurrentUser() user: User) {
    return this.donorsService.getDonationsSummary(query, user);
  }
}
