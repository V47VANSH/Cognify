import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';

const messageSchema = new Schema(
  {
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, trim: true, maxlength: 4000 },
    sentAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const chatSchema = new Schema(
  {
    participants: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
      index: true,
    },
    messages: { type: [messageSchema], default: [] },
  },
  { timestamps: true },
);

export type ChatDocument = InferSchemaType<typeof chatSchema>;
export type ChatMessage = ChatDocument['messages'][number];

const Chat: Model<ChatDocument> =
  (models.Chat as Model<ChatDocument>) ?? model<ChatDocument>('Chat', chatSchema);

export default Chat;
