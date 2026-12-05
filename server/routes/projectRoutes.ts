import { Router } from 'express';
import { z } from 'zod';
import { createProjectSchema, updateProjectSchema } from '../../shared/schemas.ts';
import { ensureDatabaseConnected } from '../config/database.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { ApiError } from '../middleware/errorHandler.ts';
import { ProjectModel, toProjectRecord } from '../models/Project.ts';

export const projectRouter = Router();

projectRouter.use('/projects', requireAuth);

function generateProjectId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `proj_${Date.now()}_${rand}`;
}

projectRouter.get('/projects', async (req: AuthenticatedRequest, res, next) => {
  try {
    await ensureDatabaseConnected();
    const docs = await ProjectModel.find({ userId: req.authUser!.id })
      .sort({ updatedAt: -1 })
      .limit(100);
    res.json({
      projects: docs.map(toProjectRecord),
    });
  } catch (err) {
    next(err);
  }
});

projectRouter.get('/projects/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const projectId = String(req.params.id || '').trim();
    if (!projectId || projectId.length > 128) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid project identifier.');
    }

    await ensureDatabaseConnected();
    const doc = await ProjectModel.findOne({
      id: projectId,
      userId: req.authUser!.id,
    });
    if (!doc) {
      throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project not found or access denied.');
    }

    res.json({ project: toProjectRecord(doc) });
  } catch (err) {
    next(err);
  }
});

projectRouter.post('/projects', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = createProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        parsed.error.issues[0]?.message || 'Invalid project payload.'
      );
    }

    await ensureDatabaseConnected();
    const data = parsed.data;
    const id = data.id || generateProjectId();

    const doc = await ProjectModel.create({
      id,
      userId: req.authUser!.id,
      projectName: data.projectName,
      projectType: data.projectType,
      originalRequest: data.originalRequest,
      additionalContext: data.additionalContext || '',
      status: data.status || 'active',
      analysis: data.analysis,
      userNotes: data.userNotes || '',
    });

    res.status(201).json({
      project: toProjectRecord(doc),
    });
  } catch (err) {
    next(err);
  }
});

projectRouter.post('/projects/import', async (req: AuthenticatedRequest, res, next) => {
  try {
    const schema = z.object({
      projects: z.array(createProjectSchema).min(1).max(25),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        parsed.error.issues[0]?.message || 'Invalid import payload.'
      );
    }

    await ensureDatabaseConnected();
    const imported = [];
    for (const item of parsed.data.projects) {
      const existing = item.id
        ? await ProjectModel.findOne({ id: item.id, userId: req.authUser!.id })
        : null;
      if (existing) {
        imported.push(toProjectRecord(existing));
        continue;
      }
      const doc = await ProjectModel.create({
        id: generateProjectId(),
        userId: req.authUser!.id,
        projectName: item.projectName,
        projectType: item.projectType,
        originalRequest: item.originalRequest,
        additionalContext: item.additionalContext || '',
        status: item.status || 'active',
        analysis: item.analysis,
        userNotes: item.userNotes || '',
      });
      imported.push(toProjectRecord(doc));
    }

    res.status(201).json({
      importedCount: imported.length,
      projects: imported,
    });
  } catch (err) {
    next(err);
  }
});

projectRouter.patch('/projects/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const projectId = String(req.params.id || '').trim();
    if (!projectId || projectId.length > 128) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid project identifier.');
    }

    const parsed = updateProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        parsed.error.issues[0]?.message || 'Invalid project update.'
      );
    }

    const updates: Record<string, unknown> = {};
    if (typeof parsed.data.projectName === 'string') {
      updates.projectName = parsed.data.projectName;
    }
    if (parsed.data.projectType) {
      updates.projectType = parsed.data.projectType;
    }
    if (parsed.data.status) {
      updates.status = parsed.data.status;
    }
    if (parsed.data.analysis) {
      updates.analysis = parsed.data.analysis;
    }
    if (typeof parsed.data.userNotes === 'string') {
      updates.userNotes = parsed.data.userNotes;
    }

    await ensureDatabaseConnected();
    const updated = await ProjectModel.findOneAndUpdate(
      { id: projectId, userId: req.authUser!.id },
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );

    if (!updated) {
      throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project not found or access denied.');
    }

    res.json({
      project: toProjectRecord(updated),
    });
  } catch (err) {
    next(err);
  }
});

projectRouter.delete('/projects/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const projectId = String(req.params.id || '').trim();
    if (!projectId || projectId.length > 128) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid project identifier.');
    }

    await ensureDatabaseConnected();
    const deleted = await ProjectModel.findOneAndDelete({
      id: projectId,
      userId: req.authUser!.id,
    });

    if (!deleted) {
      throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project not found or access denied.');
    }

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});
