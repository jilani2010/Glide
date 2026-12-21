import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'
export const links = sqliteTable('links', {
  code: text('code').primaryKey(),
  secret: text('secret').notNull(),
  guest: text('guest'),
  check: text('verify'),
  offer: text('offer').notNull(),
  answer: text('answer'),
  expires: integer('expires').notNull()
})

export const quotas = sqliteTable('quotas', {
  bucket: text('bucket').primaryKey(),
  count: integer('count').notNull(),
  expires: integer('expires').notNull()
})
