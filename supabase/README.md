# Supabase CLI

This folder is managed by the [Supabase CLI](https://supabase.com/docs/guides/cli).

**Schema source of truth:** Prisma (`prisma/schema.prisma` + `prisma/migrations/`).  
Apply migrations to your linked Supabase project with:

```bash
npm run db:migrate:deploy
npm run db:seed
```

Do not use `supabase db push` unless you intentionally want Supabase-native migrations instead of Prisma.
