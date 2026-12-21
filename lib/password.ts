import { z } from 'zod';

/** Règle de mot de passe de l'administration (Supabase peut y ajouter ses propres exigences). */
export const passwordSchema = z
  .string()
  .min(12, 'Au moins 12 caractères.')
  .max(128, '128 caractères maximum.')
  .regex(/[A-Za-z]/, 'Ajoutez au moins une lettre.')
  .regex(/[0-9]/, 'Ajoutez au moins un chiffre.');
