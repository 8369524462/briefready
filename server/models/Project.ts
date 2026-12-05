import mongoose, { type HydratedDocument, type InferSchemaType } from 'mongoose';
import { PROJECT_TYPES, type AnalysisResult, type ProjectRecord } from '../../shared/schemas.ts';

const projectSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 128,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    projectName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    projectType: {
      type: String,
      enum: PROJECT_TYPES,
      required: true,
    },
    originalRequest: {
      type: String,
      required: true,
      maxlength: 20000,
    },
    additionalContext: {
      type: String,
      default: '',
      maxlength: 10000,
    },
    status: {
      type: String,
      enum: ['draft', 'active', 'archived'],
      default: 'active',
    },
    analysis: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    userNotes: {
      type: String,
      default: '',
      maxlength: 15000,
    },
  },
  {
    timestamps: true,
  }
);

projectSchema.index({ userId: 1, updatedAt: -1 });

export type ProjectSchemaType = InferSchemaType<typeof projectSchema>;
export type ProjectDocument = HydratedDocument<ProjectSchemaType>;

export const ProjectModel =
  (mongoose.models.Project as mongoose.Model<ProjectSchemaType>) ||
  mongoose.model<ProjectSchemaType>('Project', projectSchema);

export function toProjectRecord(doc: ProjectDocument): ProjectRecord {
  return {
    id: doc.id,
    userId: doc.userId.toString(),
    projectName: doc.projectName,
    projectType: doc.projectType as ProjectRecord['projectType'],
    originalRequest: doc.originalRequest,
    additionalContext: doc.additionalContext || '',
    status: (doc.status as ProjectRecord['status']) || 'active',
    analysis: doc.analysis as AnalysisResult,
    userNotes: doc.userNotes || '',
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}
