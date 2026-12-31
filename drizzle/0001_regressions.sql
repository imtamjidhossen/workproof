CREATE TABLE regressions (id TEXT PRIMARY KEY, workflow_id TEXT NOT NULL REFERENCES workflows(id) ON DELETE CASCADE, baseline INTEGER NOT NULL, target INTEGER NOT NULL, scenario TEXT NOT NULL, result TEXT NOT NULL CHECK(json_valid(result)), created_at TEXT NOT NULL, FOREIGN KEY(workflow_id,baseline) REFERENCES versions(workflow_id,version), FOREIGN KEY(workflow_id,target) REFERENCES versions(workflow_id,version));
--> statement-breakpoint
CREATE INDEX regressions_workflow_idx ON regressions(workflow_id,created_at);
