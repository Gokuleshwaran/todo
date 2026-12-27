import { Router } from 'express';
import { saveSettingsSchema, type SaveSettingsInput } from '@todo/shared';
import { getAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { getSettings, saveSettings } from '../services/settings';

export const settingsRouter = Router();

settingsRouter.get('/settings', async (req, res) => {
  const { supabase } = getAuth(req);
  const data = await getSettings(supabase);
  res.json({ data });
});

settingsRouter.put('/settings', validate({ body: saveSettingsSchema }), async (req, res) => {
  const { supabase } = getAuth(req);
  const data = await saveSettings(supabase, req.body as SaveSettingsInput);
  res.json({ data });
});
