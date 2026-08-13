import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';

const tagSchema = new Schema({
  /** Normalised so that "Machine Learning" and "machine learning" are one tag. */
  name: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
});

export type TagDocument = InferSchemaType<typeof tagSchema>;

const Tag: Model<TagDocument> =
  (models.Tag as Model<TagDocument>) ?? model<TagDocument>('Tag', tagSchema);

export default Tag;
