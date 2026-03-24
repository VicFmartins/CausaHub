import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { OrganizationScope } from '../common/decorators/organization-scope.decorator';
import { User } from '../entities/user.entity';
import { ListUsersQueryDto } from './dto/list-users.query.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @OrganizationScope('query', 'organizationId', {
    requireAdmin: true,
  })
  @ApiOperation({ summary: 'List users from an organization' })
  findAll(
    @CurrentUser() user: User,
    @Query() query: ListUsersQueryDto,
  ) {
    return this.usersService.findAll(user, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one user if you are the same user or an admin' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ) {
    return this.usersService.findOneForActor(user, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update your own user, or manage another user as an admin' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() user: User,
  ) {
    return this.usersService.updateForActor(user, id, dto);
  }
}
