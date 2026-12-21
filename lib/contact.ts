import { z } from 'zod';

/** Schéma unique, utilisé côté navigateur ET côté serveur (les bornes correspondent aux contraintes SQL). */
export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Veuillez indiquer votre nom complet.').max(120, 'Nom trop long.'),
  email: z.string().trim().email('Adresse e-mail invalide.').max(200, 'Adresse trop longue.'),
  phone: z
    .string()
    .trim()
    .max(30, 'Numéro trop long.')
    .regex(/^[0-9+()\-.\s]*$/, 'Numéro de téléphone invalide.')
    .optional()
    .or(z.literal('')),
  subject: z.string().trim().min(3, 'Veuillez préciser l’objet du message.').max(200, 'Objet trop long.'),
  body: z
    .string()
    .trim()
    .min(20, 'Votre message doit contenir au moins 20 caractères.')
    .max(5000, 'Votre message ne peut pas dépasser 5 000 caractères.'),
});

export type ContactValues = z.infer<typeof contactSchema>;

/** Charge utile envoyée à /api/contact : champs + pièges anti-robot. */
export const contactPayloadSchema = contactSchema.extend({
  /** Honeypot : champ invisible, doit rester vide. */
  website: z.string().max(200).optional().default(''),
  /** Horodatage (ms) d'affichage du formulaire : un envoi quasi instantané est un robot. */
  startedAt: z.number().int().positive(),
});

export const MIN_FILL_MS = 3000;
export const MAX_FORM_AGE_MS = 24 * 60 * 60 * 1000;
