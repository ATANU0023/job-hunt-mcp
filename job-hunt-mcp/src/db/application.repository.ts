import type {
	Application,
	ApplicationRepository,
	ApplicationStatus,
} from "../services/application.service";

/**
 * D1-backed implementation of ApplicationRepository.
 */
export function createApplicationRepository(db: D1Database): ApplicationRepository {
	return {
		async create(data) {
			const result = await db
				.prepare(
					`INSERT INTO applications (
                        user_id,
                        company,
                        role,
                        location,
                        status,
                        job_url,
                        notes,
                        applied_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    RETURNING *`,
				)
				.bind(
					data.userId,
					data.company,
					data.role,
					data.location,
					data.status,
					data.jobUrl,
					data.notes,
					data.appliedAt,
				)
				.first<Application>();

			if (!result) {
				throw new Error("Failed to insert application.");
			}

			return result;
		},

		async findMany(filters) {
			const conditions: string[] = [];
			const params: unknown[] = [];

			if (filters.userId === null) {
				conditions.push("user_id IS NULL");
			} else {
				conditions.push("user_id = ?");
				params.push(filters.userId);
			}

			if (filters.status !== undefined) {
				conditions.push("status = ?");
				params.push(filters.status);
			}

			const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

			const query = `
                SELECT *
                FROM applications
                ${whereClause}
                ORDER BY created_at DESC, id DESC
                LIMIT ? OFFSET ?
            `;

			const { results } = await db
				.prepare(query)
				.bind(...params, filters.limit, filters.offset)
				.all<Application>();

			return results;
		},

		async findById(id, userId) {
			const query =
				userId === null
					? `SELECT * FROM applications WHERE id = ? AND user_id IS NULL`
					: `SELECT * FROM applications WHERE id = ? AND user_id = ?`;

			const stmt =
				userId === null ? db.prepare(query).bind(id) : db.prepare(query).bind(id, userId);

			return await stmt.first<Application>();
		},

		async updateStatus(id: number, userId: string | null, status: ApplicationStatus) {
			const appliedAt = status === "applied" ? new Date().toISOString() : null;

			const query =
				userId === null
					? `UPDATE applications
                       SET status = ?,
                           applied_at = COALESCE(applied_at, ?),
                           updated_at = CURRENT_TIMESTAMP
                       WHERE id = ? AND user_id IS NULL
                       RETURNING *`
					: `UPDATE applications
                       SET status = ?,
                           applied_at = COALESCE(applied_at, ?),
                           updated_at = CURRENT_TIMESTAMP
                       WHERE id = ? AND user_id = ?
                       RETURNING *`;

			const stmt =
				userId === null
					? db.prepare(query).bind(status, appliedAt, id)
					: db.prepare(query).bind(status, appliedAt, id, userId);

			return await stmt.first<Application>();
		},

		async delete(id, userId) {
			const query =
				userId === null
					? `DELETE FROM applications WHERE id = ? AND user_id IS NULL`
					: `DELETE FROM applications WHERE id = ? AND user_id = ?`;

			const stmt =
				userId === null ? db.prepare(query).bind(id) : db.prepare(query).bind(id, userId);

			const result = await stmt.run();
			return (result.meta.changes ?? 0) > 0;
		},
	};
}
