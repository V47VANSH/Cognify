import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';

export const USER_ROLES = ['individual', 'organization'] as const;
export type UserRole = (typeof USER_ROLES)[number];

const userSchema = new Schema(
  {
    /** Clerk's user id — the link between the session and this document. */
    clerkId: { type: String, required: true, unique: true, index: true },
    username: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    firstName: { type: String, trim: true },
    lastName: { type: String, trim: true },
    role: { type: String, enum: USER_ROLES, default: 'individual' },
    /** Topics this user is interested in; drives the personalised feed. */
    tags: [{ type: Schema.Types.ObjectId, ref: 'Tag' }],
  },
  { timestamps: true },
);

export type UserDocument = InferSchemaType<typeof userSchema>;

const User: Model<UserDocument> =
  (models.User as Model<UserDocument>) ?? model<UserDocument>('User', userSchema);

export default User;
