import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoomsService } from './rooms.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('rooms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a room' })
  create(@CurrentUser() user: any, @Body() body: { name: string; description?: string; isPrivate?: boolean }) {
    return this.roomsService.createRoom(user.userId, body.name, body.description ?? '', body.isPrivate ?? false);
  }

  @Get()
  @ApiOperation({ summary: 'Get my rooms' })
  mine(@CurrentUser() user: any) {
    return this.roomsService.getMyRooms(user.userId);
  }

  @Post(':id/join')
  @ApiOperation({ summary: 'Join a room' })
  join(@Param('id') id: string, @CurrentUser() user: any) {
    return this.roomsService.joinRoom(user.userId, id);
  }

  @Delete(':id/leave')
  @ApiOperation({ summary: 'Leave a room' })
  leave(@Param('id') id: string, @CurrentUser() user: any) {
    return this.roomsService.leaveRoom(user.userId, id);
  }

  @Get(':id/messages')
  @ApiOperation({ summary: 'Get room messages' })
  messages(@Param('id') id: string, @CurrentUser() user: any, @Query('before') before?: string, @Query('limit') limit?: number) {
    return this.roomsService.getRoomMessages(id, user.userId, before, limit);
  }
}
