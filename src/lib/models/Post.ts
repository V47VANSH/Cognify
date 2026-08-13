import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';

/** `announcement` offers a dataset; `request` asks the community for one. */
export const POST_TYPES = ['announcement', 'request'] as const;
export type PostType = (typeof POST_TYPES)[number];

/** `public` links are visible to everyone; `restricted` links require approval. */
export const ACCESS_LEVELS = ['public', 'restricted'] as const;
export type AccessLevel = (typeof ACCESS_LEVELS)[number];

const dataLinkSchema = new Schema(
  {
    url: { type: String, required: true, trim: true },
    /** Users explicitly granted access to this link, in addition to the author. */
    allowedUsers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    /** Set when the link was contributed by someone answering a `request` post. */
    contributedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: true, timestamps: true },
);

const postSchema = new Schema(
  {
    heading: { type: String, required: true, trim: true },
    content: { type: String, required: true, trim: true },
    type: { type: String, enum: POST_TYPES, required: true },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tags: [{ type: Schema.Types.ObjectId, ref: 'Tag', index: true }],
    accessLevel: { type: String, enum: ACCESS_LEVELS, default: 'public' },
    /** Optional preview of the dataset, stored as a data URL. */
    dataSample: { type: String },
    dataLinks: { type: [dataLinkSchema], default: [] },
  },
  { timestamps: true },
);

export type PostDocument = InferSchemaType<typeof postSchema>;
export type DataLink = PostDocument['dataLinks'][number];

const Post: Model<PostDocument> =
  (models.Post as Model<PostDocument>) ?? model<PostDocument>('Post', postSchema);

export default Post;
