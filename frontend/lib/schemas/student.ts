import { z } from 'zod';

export const createGroupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Group name must be at least 2 characters.')
    .max(80, 'Group name must be 80 characters or fewer.'),
});

export type CreateGroupFormValues = z.infer<typeof createGroupSchema>;

export const addGroupMemberSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid email address.')
    .refine(
      (val) => val.endsWith('@student.tce.edu'),
      'Student email must end with @student.tce.edu.'
    ),
});

export type AddGroupMemberFormValues = z.infer<typeof addGroupMemberSchema>;
