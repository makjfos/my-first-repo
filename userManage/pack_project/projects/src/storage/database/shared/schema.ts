import { pgTable, serial, timestamp, varchar, text, boolean, integer } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

// 健康检查表（系统表，保留）
export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// 组织表
export const organizations = pgTable("organizations", {
	id: serial().primaryKey(),
	name: varchar("name", { length: 100 }).notNull(),
	code: varchar("code", { length: 50 }).notNull().unique(),
	description: text("description"),
	region: varchar("region", { length: 100 }),
	status: varchar("status", { length: 20 }).default("enabled").notNull(), // enabled, disabled, expired
	expire_date: timestamp("expire_date", { withTimezone: true }),
	created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	updated_at: timestamp("updated_at", { withTimezone: true }),
});

// 学校表
export const schools = pgTable("schools", {
	id: serial().primaryKey(),
	name: varchar("name", { length: 100 }).notNull(),
	code: varchar("code", { length: 50 }).notNull().unique(),
	parent_org_id: integer("parent_org_id").references(() => organizations.id),
	description: text("description"),
	region: varchar("region", { length: 100 }),
	status: varchar("status", { length: 20 }).default("enabled").notNull(), // enabled, disabled, expired
	expire_date: timestamp("expire_date", { withTimezone: true }),
	created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	updated_at: timestamp("updated_at", { withTimezone: true }),
});

// 用户表
export const users = pgTable("users", {
	id: serial().primaryKey(),
	name: varchar("name", { length: 100 }).notNull(),
	account: varchar("account", { length: 200 }).notNull().unique(),
	password: varchar("password", { length: 255 }).notNull(),
	org_id: integer("org_id").references(() => organizations.id),
	school_id: integer("school_id").references(() => schools.id),
	role: varchar("role", { length: 50 }).default("user").notNull(), // super_admin, admin, user
	status: varchar("status", { length: 20 }).default("enabled").notNull(), // enabled, disabled, expired
	expire_date: timestamp("expire_date", { withTimezone: true }),
	created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	updated_at: timestamp("updated_at", { withTimezone: true }),
});

// TypeScript 类型导出
export type Organization = typeof organizations.$inferSelect;
export type School = typeof schools.$inferSelect;
export type User = typeof users.$inferSelect;
