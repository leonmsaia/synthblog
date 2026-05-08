<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('media_assets', function (Blueprint $table) {
            $table->string('variant', 32)->nullable()->after('post_id');
        });

        DB::table('media_assets')->whereNull('variant')->update(['variant' => 'original']);

        Schema::table('media_assets', function (Blueprint $table) {
            $table->unique(['post_id', 'variant']);
        });
    }

    public function down(): void
    {
        Schema::table('media_assets', function (Blueprint $table) {
            $table->dropUnique(['post_id', 'variant']);
            $table->dropColumn('variant');
        });
    }
};
