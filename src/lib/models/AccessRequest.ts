import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';

export const REQUEST_STATUSES = ['pending', 'accepted', 'rejected'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

const accessRequestSchema = new Schema(
  {
    fromUser: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    toUser: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    post: { type: Schema.Types.ObjectId, ref: 'Post', required: true },
    message: { type: String, required: true, trim: true },
    status: { type: String, enum: REQUEST_STATUSES, default: 'pending' },
  },
  { timestamps: true },
);

/** One pending request per user per post. */
accessRequestSchema.index({ fromUser: 1, post: 1 }, { unique: true });

export type AccessRequestDocument = InferSchemaType<typeof accessRequestSchema>;

const AccessRequest: Model<AccessRequestDocument> =
  (models.AccessRequest as Model<AccessRequestDocument>) ??
  model<AccessRequestDocument>('AccessRequest', accessRequestSchema);

export default AccessRequest;
