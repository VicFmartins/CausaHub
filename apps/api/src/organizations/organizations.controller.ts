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
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { OrganizationScope } from '../common/decorators/organization-scope.decorator';
import { User } from '../entities/user.entity';
import { AddOrganizationMemberDto } from './dto/add-organization-member.dto';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { InviteOrganizationMemberDto } from './dto/invite-organization-member.dto';
import { UpdateOrganizationMemberDto } from './dto/update-organization-member.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { OrganizationsService } from './organizations.service';

@ApiTags('organizations')
@ApiBearerAuth()
@Controller('organizations')
export class OrganizationsController {
  constructor(
    private readonly organizationsService: OrganizationsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create an organization and assign the current user as admin' })
  create(
    @Body() dto: CreateOrganizationDto,
    @CurrentUser() user: User,
  ) {
    return this.organizationsService.create(dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'List organizations available to the current user' })
  findAll(@CurrentUser() user: User) {
    return this.organizationsService.findAll(user);
  }

  @Get(':id')
  @OrganizationScope('params', 'id')
  @ApiParam({ name: 'id', type: String })
  @ApiOperation({ summary: 'Get one organization by id' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ) {
    return this.organizationsService.findOneForActor(id, user);
  }

  @Patch(':id')
  @OrganizationScope('params', 'id', { requireAdmin: true, allowViewer: false })
  @ApiParam({ name: 'id', type: String })
  @ApiOperation({ summary: 'Update organization profile fields' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrganizationDto,
    @CurrentUser() user: User,
  ) {
    return this.organizationsService.update(id, dto, user);
  }

  @Get(':id/members')
  @OrganizationScope('params', 'id', { requireAdmin: true, allowViewer: false })
  @ApiParam({ name: 'id', type: String })
  @ApiOperation({ summary: 'List organization members' })
  listMembers(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ) {
    return this.organizationsService.listMembers(id, user);
  }

  @Post(':id/members')
  @OrganizationScope('params', 'id', { requireAdmin: true, allowViewer: false })
  @ApiParam({ name: 'id', type: String })
  @ApiOperation({ summary: 'Add an existing user to the organization' })
  addMember(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddOrganizationMemberDto,
    @CurrentUser() user: User,
  ) {
    return this.organizationsService.addMember(id, dto, user);
  }

  @Post(':id/invitations')
  @OrganizationScope('params', 'id', { requireAdmin: true, allowViewer: false })
  @ApiParam({ name: 'id', type: String })
  @ApiOperation({ summary: 'Invite an existing user to the organization by e-mail' })
  inviteMember(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: InviteOrganizationMemberDto,
    @CurrentUser() user: User,
  ) {
    return this.organizationsService.inviteMember(id, dto, user);
  }

  @Patch(':id/members/:userId')
  @OrganizationScope('params', 'id', { requireAdmin: true, allowViewer: false })
  @ApiParam({ name: 'id', type: String })
  @ApiParam({ name: 'userId', type: String })
  @ApiOperation({ summary: 'Update an organization member role' })
  updateMemberRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: UpdateOrganizationMemberDto,
    @CurrentUser() user: User,
  ) {
    return this.organizationsService.updateMemberRole(id, userId, dto, user);
  }

  @Delete(':id/members/:userId')
  @OrganizationScope('params', 'id', { requireAdmin: true, allowViewer: false })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'id', type: String })
  @ApiParam({ name: 'userId', type: String })
  @ApiOperation({ summary: 'Remove an organization member' })
  removeMember(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @CurrentUser() user: User,
  ) {
    return this.organizationsService.removeMember(id, userId, user);
  }
}
