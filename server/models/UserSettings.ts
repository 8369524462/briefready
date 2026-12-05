import mongoose, { type HydratedDocument, type InferSchemaType } from 'mongoose';
import { PROJECT_TYPES, type UserSettings } from '../../shared/schemas.ts';

const userSettingsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    theme: {
      type: String,
      enum: ['light', 'dark', 'system'],
      default: 'system',
    },
    defaultProjectType: {
      type: String,
      enum: PROJECT_TYPES,
      default: 'Website',
    },
    preferredLanguage: {
      type: String,
      default: 'English',
      trim: true,
      maxlength: 40,
    },
    emailNotifications: {
      type: Boolean,
      default: true,
    },
    defaultDashboardView: {
      type: String,
      enum: ['overview', 'projects', 'analysis'],
      default: 'overview',
    },
  },
  {
    timestamps: true,
  }
);

export type UserSettingsSchemaType = InferSchemaType<typeof userSettingsSchema>;
export type UserSettingsDocument = HydratedDocument<UserSettingsSchemaType>;

export const UserSettingsModel =
  (mongoose.models.UserSettings as mongoose.Model<UserSettingsSchemaType>) ||
  mongoose.model<UserSettingsSchemaType>('UserSettings', userSettingsSchema);

export function toUserSettingsDto(doc: UserSettingsDocument): UserSettings {
  return {
    userId: doc.userId.toString(),
    theme: (doc.theme as UserSettings['theme']) || 'system',
    defaultProjectType: (doc.defaultProjectType as UserSettings['defaultProjectType']) || 'Website',
    preferredLanguage: doc.preferredLanguage || 'English',
    emailNotifications: typeof doc.emailNotifications === 'boolean' ? doc.emailNotifications : true,
    defaultDashboardView:
      (doc.defaultDashboardView as UserSettings['defaultDashboardView']) || 'overview',
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}
