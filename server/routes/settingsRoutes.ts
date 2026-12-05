import { Router } from 'express';
import { userSettingsInputSchema } from '../../shared/schemas.ts';
import { ensureDatabaseConnected } from '../config/database.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { ApiError } from '../middleware/errorHandler.ts';
import { toUserSettingsDto, UserSettingsModel } from '../models/UserSettings.ts';

export const settingsRouter = Router();

settingsRouter.use('/settings', requireAuth);

settingsRouter.get('/settings', async (req: AuthenticatedRequest, res, next) => {
  try {
    await ensureDatabaseConnected();
    let doc = await UserSettingsModel.findOne({ userId: req.authUser!.id });
    if (!doc) {
      doc = await UserSettingsModel.create({
        userId: req.authUser!.id,
        theme: 'system',
        defaultProjectType: 'Website',
        preferredLanguage: 'English',
        emailNotifications: true,
        defaultDashboardView: 'overview',
      });
    }
    res.json({ settings: toUserSettingsDto(doc) });
  } catch (err) {
    next(err);
  }
});

settingsRouter.put('/settings', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = userSettingsInputSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        parsed.error.issues[0]?.message || 'Invalid settings payload.'
      );
    }

    await ensureDatabaseConnected();
    const updated = await UserSettingsModel.findOneAndUpdate(
      { userId: req.authUser!.id },
      {
        $set: {
          theme: parsed.data.theme,
          defaultProjectType: parsed.data.defaultProjectType,
          preferredLanguage: parsed.data.preferredLanguage,
          emailNotifications: parsed.data.emailNotifications,
          defaultDashboardView: parsed.data.defaultDashboardView,
        },
      },
      { returnDocument: 'after', upsert: true, runValidators: true }
    );

    res.json({ settings: toUserSettingsDto(updated) });
  } catch (err) {
    next(err);
  }
});
