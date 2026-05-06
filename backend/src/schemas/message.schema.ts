import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type MessageDocument = Message & Document;

@Schema({ timestamps: true })
export class Message {
  @Prop({ type: Types.ObjectId, ref: 'Room', required: true })
  roomId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  senderId: Types.ObjectId;

  @Prop({ maxlength: 5000 })
  content: string;

  @Prop({ enum: ['text', 'image', 'system'], default: 'text' })
  type: string;

  @Prop({ type: Types.ObjectId, ref: 'Message', default: null })
  replyTo: Types.ObjectId;

  @Prop({
    type: [{ userId: { type: Types.ObjectId, ref: 'User' }, readAt: Date }],
    default: [],
  })
  readBy: { userId: Types.ObjectId; readAt: Date }[];

  @Prop({ default: null })
  deletedAt: Date;
}

export const MessageSchema = SchemaFactory.createForClass(Message);
MessageSchema.index({ roomId: 1, createdAt: -1 });
