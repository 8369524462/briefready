import mongoose, { type InferSchemaType, type HydratedDocument } from 'mongoose';
import type { AuthUser } from '../../shared/schemas.ts';

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 200,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    photoURL: {
      type: String,
      default: '',
      maxlength: 500,
    },
    resetPasswordTokenHash: {
      type: String,
      select: false,
    },
    resetPasswordExpiresAt: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.passwordHash;
        delete ret.resetPasswordTokenHash;
        delete ret.resetPasswordExpiresAt;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export type UserSchemaType = InferSchemaType<typeof userSchema>;
export type UserDocument = HydratedDocument<UserSchemaType>;

export const UserModel =
  (mongoose.models.User as mongoose.Model<UserSchemaType>) ||
  mongoose.model<UserSchemaType>('User', userSchema);

export function toAuthUser(doc: UserDocument): AuthUser {
  return {
    id: doc._id.toString(),
    fullName: doc.fullName,
    email: doc.email,
    photoURL: doc.photoURL || '',
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}
