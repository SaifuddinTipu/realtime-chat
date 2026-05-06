import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ForbiddenException } from '@nestjs/common';
import { Types } from 'mongoose';
import { RoomsService } from '../rooms/rooms.service';
import { Room } from '../schemas/room.schema';
import { Message } from '../schemas/message.schema';

const userId = new Types.ObjectId().toString();
const roomId = new Types.ObjectId().toString();

const mockRoom = (memberIds: Types.ObjectId[] = []) => ({
  _id: new Types.ObjectId(roomId),
  memberIds,
  findById: jest.fn(),
});

describe('RoomsService', () => {
  let service: RoomsService;
  let roomModel: any;
  let messageModel: any;

  beforeEach(async () => {
    roomModel = {
      create: jest.fn(),
      find: jest.fn(),
      findById: jest.fn(),
      findByIdAndUpdate: jest.fn(),
    };

    messageModel = {
      find: jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([]),
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RoomsService,
        { provide: getModelToken(Room.name), useValue: roomModel },
        { provide: getModelToken(Message.name), useValue: messageModel },
      ],
    }).compile();

    service = module.get<RoomsService>(RoomsService);
  });

  it('getRoomMessages() throws ForbiddenException if user not in memberIds', async () => {
    const room = {
      memberIds: [new Types.ObjectId()],
    };
    roomModel.findById.mockResolvedValue(room);
    await expect(service.getRoomMessages(roomId, userId)).rejects.toThrow(ForbiddenException);
  });

  it('joinRoom() uses $addToSet so duplicate joins are safe', async () => {
    roomModel.findByIdAndUpdate.mockResolvedValue({});
    await service.joinRoom(userId, roomId);
    expect(roomModel.findByIdAndUpdate).toHaveBeenCalledWith(
      roomId,
      expect.objectContaining({ $addToSet: expect.anything() }),
      expect.any(Object),
    );
  });

  it('leaveRoom() uses $pull operator', async () => {
    roomModel.findByIdAndUpdate.mockResolvedValue({});
    await service.leaveRoom(userId, roomId);
    expect(roomModel.findByIdAndUpdate).toHaveBeenCalledWith(
      roomId,
      expect.objectContaining({ $pull: expect.anything() }),
      expect.any(Object),
    );
  });
});
