CREATE TABLE sessions (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE workflows (id TEXT PRIMARY KEY, session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE, name TEXT NOT NULL, department TEXT NOT NULL, description TEXT NOT NULL, current_version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX workflows_session_idx ON workflows(session_id, updated_at);
--> statement-breakpoint
CREATE TABLE versions (workflow_id TEXT NOT NULL REFERENCES workflows(id) ON DELETE CASCADE, version INTEGER NOT NULL, snapshot TEXT NOT NULL CHECK(json_valid(snapshot)), note TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY(workflow_id,version));
--> statement-breakpoint
CREATE TABLE executions (id TEXT PRIMARY KEY, workflow_id TEXT NOT NULL REFERENCES workflows(id) ON DELETE CASCADE, version INTEGER NOT NULL, scenario TEXT NOT NULL, results TEXT NOT NULL CHECK(json_valid(results)), created_at TEXT NOT NULL, FOREIGN KEY(workflow_id,version) REFERENCES versions(workflow_id,version));
--> statement-breakpoint
CREATE INDEX executions_workflow_idx ON executions(workflow_id,created_at);
