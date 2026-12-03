# Backup and recovery

The local Compose volume persists across normal stops. Rehearse recovery against disposable MySQL instances before any operational cutover. Keep logical backups and raw logs in approved, access-controlled storage. They may contain licensed metadata, draft technical claims and audit records. MySQL backups cover catalog records, evidence and Flyway history. Maintain a separate authorized inventory of CAD files, manifests and hashes. Preserve original CAD independently of MySQL.

## Rehearse locally

With Node.js 24 and Docker Compose installed, run from the repository root.

```sh
docker compose up --build --wait
node scripts/mysql-recovery-check.mjs
```

The check uses the running backend image and the digest-pinned MySQL from Compose. It creates two databases on a dedicated internal Docker network, without publishing ports or mounting the Compose database volume. It generates credentials in process memory, migrates an empty source to V3, writes a synthetic audit marker, runs the V4 upgrade, and transfers a logical snapshot in memory to the second empty instance. It checks the migrated history, selected counts, evidence, model references, audit marker and the SHA-256 of the normalized full-schema dump. It starts the backend against the restored database to exercise Flyway validation and health, then cleans up the temporary containers and network. The drill caps in-memory Docker command output and is intended for the seeded local data.

Run with `--integration` to validate the Spring and catalog JUnit suites against the restored schema. This mode uses a dedicated bridge network so Maven can resolve the public dependencies. The transient databases still have no host listeners, corporate data or project volume mounts.

## Operate an approved backup

Use a dedicated connection profile provided by the approved secrets store. Scope the backup identity to the required schema and use a separate restore identity restricted to the isolated target. Use encrypted storage with private filesystem permissions. Confirm that the database uses transactional tables, and suspend concurrent schema changes during the export. Use an identical or explicitly tested MySQL version on the target.

On a host with Bash and matching MySQL command-line clients, set `BACKUP_CNF` and `RESTORE_CNF` to locally protected MySQL options files, `SOURCE_SCHEMA` and `TARGET_SCHEMA` to the reviewed schema names, and `ENCRYPTED_BACKUP_DIRECTORY` to the approved destination. Each connection profile should specify its host and use TLS certificate verification for a shared environment. Run the export with the backup identity.

```sh
set -eu
umask 077
snapshot="$(mktemp "$ENCRYPTED_BACKUP_DIRECTORY/form.XXXXXX")"
if ! mysqldump --defaults-extra-file="$BACKUP_CNF" --single-transaction --quick \
  --skip-lock-tables --no-tablespaces --set-gtid-purged=OFF --skip-dump-date \
  --hex-blob --order-by-primary "$SOURCE_SCHEMA" > "$snapshot"; then
  mv "$snapshot" "$snapshot.incomplete"
  exit 1
fi
sha256sum "$snapshot" > "$snapshot.sha256"
```

Record the database image and application versions, Flyway history, scope, timestamp, snapshot checksum and encrypted destination in the operational inventory. Also record the exact CAD manifest and hash set associated with the catalog. Restrict backups and their inventory to approved operators and follow the retention policy.

## Restore to a new, isolated target

Confirm the connection profile points to the new database server, then verify the dump checksum and check that the target schema is empty. The dump contains DDL. Use a restore account whose grants cannot modify production schemas.

```sh
set -eu
sha256sum -c "$snapshot.sha256"
tables="$(mysql --defaults-extra-file="$RESTORE_CNF" --batch --skip-column-names \
  "$TARGET_SCHEMA" --execute='SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE()')"
test "$tables" = 0
mysql --defaults-extra-file="$RESTORE_CNF" "$TARGET_SCHEMA" < "$snapshot"
mysql --defaults-extra-file="$RESTORE_CNF" "$TARGET_SCHEMA" \
  --execute='SELECT version, checksum, success FROM flyway_schema_history ORDER BY installed_rank'
```

Verify migration versions and checksums, expected table counts, provenance, audit history and catalog assets. Run Flyway validation, aggregate health and application smoke checks against the restored database before any cutover review. On verification failure, retain diagnostic evidence and keep the previous database active. Corporate recovery point and recovery time objectives, encryption and retention controls, and an approved cutover procedure remain organizational decisions.

### Local recovery evidence

On 2026-12-02 the rehearsal migrated an empty MySQL 8.4.13 server through V1–V3 and upgraded it to V4 with the baseline records intact. It restored the 58,399-byte normalized snapshot into a separate fresh schema and verified the original SHA-256 after Flyway validation. Six engineering integration cases passed over the restored schema. The local sample took 46 s in total, including 19 s for isolated restore startup and validation. Treat this as seeded-data timing. Define recovery objectives against an approved workload before shared use.
