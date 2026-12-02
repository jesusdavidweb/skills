---
name: dokploy-production
description: Use when shipping, troubleshooting or verifying a specific Dokploy-managed production deployment (service config, routing, secrets, persistent data, post-deploy checks). Prefer docker-dokploy for general Docker/Compose design.
---
# Dokploy production deployments

Use this skill for changes that affect a Dokploy production deployment, deployment failures, or post-deploy verification. Apply the general Docker and Dokploy practices in `docker-dokploy` and the production-change safeguards in `production-change` alongside the target project's requirements.

## Triggers

- A change affects a production deployment managed by Dokploy and Docker Compose.
- A Dokploy deployment fails or needs post-deploy verification.
- The user asks about production routing, service configuration, or persistent deployment data in a Dokploy-managed project.

## Workflow

### Before changing deployment configuration

1. Read the target repository's root `AGENTS.md`, deployment documentation, and production Compose file.
2. Inspect `git status` and preserve unrelated worktree changes.
3. Confirm the project's intended production deployment target and workflow. Do not reintroduce retired scripts, host-managed proxies, duplicate production Compose files, or alternate deployment targets.
4. Identify credentials and secret files used by the deployment. Keep them out of Git, logs, command output, and chat; never print secret contents.
5. Identify persistent data paths and preserve them unless the user explicitly requests a data migration.

### Dokploy service configuration

- Verify the configured repository, source branch, Auto Deploy setting, and Compose path against project documentation and the live Dokploy service when available.
- Verify domain and path routing against the intended service names and ports. Preserve required path prefixes.
- Do not publish databases, workers, or other internal-only services through the public proxy.
- Use the project's example environment file as an inventory for application variables. Never commit production values.
- Configure file-based secrets through Dokploy's supported file or volume mount mechanism. Verify the mount destination and Compose source agree, without exposing credential contents.
- Confirm which services consume each secret, including manually run or profile-gated services when applicable.

### Deployment and verification

1. Validate the production Compose configuration using the available production environment file without printing secret values:

   ```bash
   docker compose --env-file production.env -f docker-compose.yml config --quiet
   ```

   Validate relevant Compose profiles separately. If the production environment file is unavailable, use a safe local environment with dummy values for required variables. Do not put real credentials in command arguments or outputs.
2. Run relevant existing build, typecheck, and test commands for the affected apps. A Compose syntax check alone does not verify a deployment.
3. Follow the project's approved release and deployment workflow. Confirm whether Dokploy Auto Deploy or an operator-triggered deployment is expected; do not use an undocumented alternate host deployment mechanism.
4. Inspect Dokploy deployment status and affected service logs. Confirm required services are healthy, migrations completed successfully, and internal-only services remain private.
5. Verify the project's public URLs and health endpoints. For redeploys, confirm persistent data remains present using the project's documented checks.

### Failure handling

- If container creation reports a missing secret or bind source, check that the Dokploy mount exists and its destination exactly matches the Compose source. Correct the mount or Compose path; do not add credentials to the repository.
- If an image builds but a service fails to start, inspect that service's logs and generated or preview Compose before changing application code.
- For migration or database errors, check database health, credentials, mounted data paths, and migration logs. Do not delete, recreate, or relocate persistent data as a troubleshooting shortcut.

## Guardrails

- Treat the target repository's current deployment documentation and configuration as evidence; verify project-specific settings before acting.
- Do not expose internal services or alter persistent data paths as a troubleshooting shortcut.
- Never claim production success based only on a local build or Compose validation.
- Do not claim Dokploy health, logs, URLs, or retained data were checked unless the evidence was actually observed.

## Verification

Report each relevant check separately as passed, failed, or not performed:

- Compose validation, including relevant profiles.
- Relevant build, typecheck, and test results.
- Dokploy deployment status and service health, when access is available.
- Public URL checks and persistent-data checks for redeploys, when access is available.

## Expected output

Summarize the change or failure, the evidence gathered, which checks passed or failed, which checks could not be performed, and any required operator follow-up. A successful build is not proof of a successful production deployment.
