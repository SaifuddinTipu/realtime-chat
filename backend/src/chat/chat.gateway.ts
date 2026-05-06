import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RoomsService } from '../rooms/rooms.service';
import { PresenceService } from '../presence/presence.service';
import { Message, MessageDocument } from '../schemas/message.schema';

@WebSocketGateway({ cors: { origin: process.env.CLIENT_URL } })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly roomsService: RoomsService,
    private readonly presenceService: PresenceService,
    @InjectModel(Message.name) private readonly messageModel: Model<MessageDocument>,
  ) {}

  async handleConnection(socket: Socket) {
    const token = socket.handshake.auth?.token;
    try {
      const payload = this.jwtService.verify(token, { secret: this.config.get<string>('JWT_SECRET') });
      socket.data.userId = payload.sub;
      socket.data.username = payload.username;
      const rooms = await this.roomsService.getMyRooms(payload.sub);
      rooms.forEach((room) => socket.join((room as any)._id.toString()));
      socket.join(payload.sub);
      await this.presenceService.setOnline(payload.sub);
      this.server.emit('user:online', { userId: payload.sub });
    } catch {
      socket.disconnect();
    }
  }

  async handleDisconnect(socket: Socket) {
    if (socket.data.userId) {
      await this.presenceService.setOffline(socket.data.userId);
      this.server.emit('user:offline', { userId: socket.data.userId });
    }
  }

  @SubscribeMessage('join-room')
  async handleJoinRoom(@ConnectedSocket() socket: Socket, @MessageBody() data: { roomId: string }) {
    const room = await this.roomsService.findById(data.roomId);
    if (!room) return;
    const isMember = room.memberIds.some((id) => id.toString() === socket.data.userId);
    if (!isMember) return;
    socket.join(data.roomId);
  }

  @SubscribeMessage('send-message')
  async handleMessage(@ConnectedSocket() socket: Socket, @MessageBody() data: { roomId: string; content: string; replyTo?: string }) {
    const room = await this.roomsService.findById(data.roomId);
    if (!room) return;
    const isMember = room.memberIds.some((id) => id.toString() === socket.data.userId);
    if (!isMember) return;

    const message = await this.messageModel.create({
      roomId: new Types.ObjectId(data.roomId),
      senderId: new Types.ObjectId(socket.data.userId),
      content: data.content,
      replyTo: data.replyTo ? new Types.ObjectId(data.replyTo) : null,
    });
    const populated = await message.populate('senderId', 'username avatarUrl');
    this.server.to(data.roomId).emit('new-message', populated);

    const memberIds = room.memberIds.map((id) => id.toString());
    memberIds.forEach((uid) => this.server.to(uid).emit('room:updated', { roomId: data.roomId }));
  }

  @SubscribeMessage('typing')
  handleTyping(@ConnectedSocket() socket: Socket, @MessageBody() data: { roomId: string; isTyping: boolean }) {
    socket.to(data.roomId).emit('user:typing', {
      userId: socket.data.userId,
      username: socket.data.username,
      isTyping: data.isTyping,
      roomId: data.roomId,
    });
  }

  @SubscribeMessage('mark-read')
  async handleMarkRead(@ConnectedSocket() socket: Socket, @MessageBody() data: { roomId: string; messageId: string }) {
    const message = await this.messageModel.findById(data.messageId);
    if (!message) return;
    const alreadyRead = message.readBy.some((r) => r.userId.toString() === socket.data.userId);
    if (!alreadyRead) {
      message.readBy.push({ userId: new Types.ObjectId(socket.data.userId), readAt: new Date() });
      await message.save();
    }
    this.server.to(data.roomId).emit('message:read', { messageId: data.messageId, userId: socket.data.userId });
  }

  @SubscribeMessage('delete-message')
  async handleDeleteMessage(@ConnectedSocket() socket: Socket, @MessageBody() data: { messageId: string }) {
    const message = await this.messageModel.findById(data.messageId);
    if (!message) return;
    if (message.senderId.toString() !== socket.data.userId) return;
    message.deletedAt = new Date();
    await message.save();
    this.server.to(message.roomId.toString()).emit('message:deleted', { messageId: data.messageId });
  }
}
