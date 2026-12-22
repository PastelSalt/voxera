<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // The one change allowed is the foreign key clearing `actor_user_id` when a user row is removed.
        if (DB::getDriverName() === 'pgsql') {
            DB::unprepared(<<<'SQL'
                CREATE OR REPLACE FUNCTION voxera_audit_append_only() RETURNS trigger AS $$
                BEGIN
                    IF TG_OP = 'UPDATE' THEN
                        IF NEW.actor_user_id IS NULL AND (to_jsonb(NEW) - 'actor_user_id') = (to_jsonb(OLD) - 'actor_user_id') THEN
                            RETURN NEW;
                        END IF;
                    END IF;
                    RAISE EXCEPTION 'audit_logs is append-only';
                END $$ LANGUAGE plpgsql;
                CREATE TRIGGER audit_logs_append_only BEFORE UPDATE OR DELETE ON audit_logs
                    FOR EACH ROW EXECUTE FUNCTION voxera_audit_append_only();
                CREATE TRIGGER audit_logs_no_truncate BEFORE TRUNCATE ON audit_logs
                    FOR EACH STATEMENT EXECUTE FUNCTION voxera_audit_append_only();
                SQL);

            return;
        }
        DB::unprepared("CREATE TRIGGER audit_logs_no_delete BEFORE DELETE ON audit_logs
            BEGIN SELECT RAISE(ABORT, 'audit_logs is append-only'); END");
        DB::unprepared("CREATE TRIGGER audit_logs_no_update BEFORE UPDATE ON audit_logs
            WHEN NOT (NEW.actor_user_id IS NULL AND NEW.action = OLD.action AND NEW.subject_id IS OLD.subject_id
                AND NEW.reason IS OLD.reason AND NEW.created_at = OLD.created_at)
            BEGIN SELECT RAISE(ABORT, 'audit_logs is append-only'); END");
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::unprepared('DROP TRIGGER audit_logs_append_only ON audit_logs; DROP TRIGGER audit_logs_no_truncate ON audit_logs;
                DROP FUNCTION voxera_audit_append_only();');

            return;
        }
        DB::unprepared('DROP TRIGGER audit_logs_no_delete');
        DB::unprepared('DROP TRIGGER audit_logs_no_update');
    }
};
