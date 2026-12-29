import {
  pgTable,
  serial,
  varchar,
  text,
  integer,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';

// 카테고리 테이블
export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  color: varchar('color', { length: 7 }).notNull().default('#6B7280'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => new Date()),
});

// 기사 테이블
export const articles = pgTable(
  'articles',
  {
    id: serial('id').primaryKey(),
    guid: varchar('guid', { length: 500 }).notNull().unique(),
    originalTitle: varchar('original_title', { length: 500 }),
    originalSummary: text('original_summary'),
    translatedTitle: varchar('translated_title', { length: 500 }),
    translatedSummary: text('translated_summary'),
    sourceUrl: varchar('source_url', { length: 1000 }),
    sourceName: varchar('source_name', { length: 100 }),
    author: varchar('author', { length: 200 }),
    imageUrl: varchar('image_url', { length: 1000 }),
    categoryId: integer('category_id').references(() => categories.id, {
      onDelete: 'set null',
    }),
    publishedAt: timestamp('published_at'),
    fetchedAt: timestamp('fetched_at').defaultNow(),
    notionPageId: varchar('notion_page_id', { length: 200 }),
    createdAt: timestamp('created_at').defaultNow(),
    // 삭제 표시 (행을 남겨 다음 수집 때 다시 들어오지 않게 함)
    deletedAt: timestamp('deleted_at'),
  },
  (table) => [
    // 카테고리 필터, 발행일 정렬용 인덱스
    index('articles_category_id_idx').on(table.categoryId),
    index('articles_published_at_idx').on(table.publishedAt),
  ]
);
