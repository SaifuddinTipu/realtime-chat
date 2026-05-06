import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Room, RoomDocument } from '../schemas/room.schema';
import { Message, MessageDocument } from '../schemas/message.schema';

@Injectable()
export class RoomsService {
  constructor(
    @InjectModel(Room.name) private readonly roomModel: Model<RoomDocument>,
    @InjectModel(Message.name) private readonly messageModel: Model<MessageDocument>,
  ) {}

  async createRoom(userId: string, name: string, description: string, isPrivate: boolean) {
    const room = await this.roomModel.create({
      name,
      description,
      isPrivate,
      createdBy: new Types.ObjectId(userId),
      memberIds: [new Types.ObjectId(userId)],
    });
    return room;
  }

  async joinRoom(userId: string, roomId: string) {
    return this.roomModel.findByIdAndUpdate(
      roomId,
      { $addToSet: { memberIds: new Types.ObjectId(userId) } },
      { new: true },
    );
  }

  async leaveRoom(userId: string, roomId: string) {
    return this.roomModel.findByIdAndUpdate(
      roomId,
      { $pull: { memberIds: new Types.ObjectId(userId) } as any },
      { new: true },
    );
  }

  async getMyRooms(userId: string) {
    return this.roomModel.find({ memberIds: new Types.ObjectId(userId) });
  }

  async getRoomMessages(roomId: string, userId: string, before?: string, limit = 50) {
    const room = await this.roomModel.findById(roomId);
    if (!room) throw new NotFoundException('Room not found');
    const isMember = room.memberIds.some((id) => id.toString() === userId);
    if (!isMember) throw new ForbiddenException('You are not a member of this room');

    const query: any = { roomId: new Types.ObjectId(roomId), deletedAt: null };
    if (before) query.createdAt = { $lt: new Date(before) };

    return this.messageModel
      .find(query)
      .populate('senderId', 'username avatarUrl')
      .sort({ createdAt: 1 })
      .limit(limit);
  }

  async findById(roomId: string) {
    return this.roomModel.findById(roomId);
  }
}
