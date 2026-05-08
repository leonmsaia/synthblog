<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $table->boolean('is_hidden')->default(false)->after('is_commentable');
            $table->string('hidden_reason')->nullable()->after('is_hidden');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_banned')->default(false)->after('is_admin');
            $table->timestamp('banned_until')->nullable()->after('is_banned');
            $table->string('ban_reason')->nullable()->after('banned_until');
        });

        Schema::table('comments', function (Blueprint $table) {
            $table->boolean('is_hidden')->default(false)->after('body');
        });

        Schema::table('guestbook_entries', function (Blueprint $table) {
            $table->boolean('is_hidden')->default(false)->after('body');
        });
    }

    public function down(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $table->dropColumn(['is_hidden', 'hidden_reason']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['is_banned', 'banned_until', 'ban_reason']);
        });

        Schema::table('comments', function (Blueprint $table) {
            $table->dropColumn('is_hidden');
        });

        Schema::table('guestbook_entries', function (Blueprint $table) {
            $table->dropColumn('is_hidden');
        });
    }
};
