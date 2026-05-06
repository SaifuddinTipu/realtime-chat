import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { Message, MessageSchema } from '../schemas/message.schema';
import { RoomsModule } from '../rooms/rooms.module';
import { PresenceModule } from '../presence/presence.module';
import { ChatGateway } from './chat.gateway';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Message.name, schema: MessageSchema }]),
    JwtModule.register({}),
    RoomsModule,
    PresenceModule,
  ],
  providers: [ChatGateway],
})
export class ChatModule {}
