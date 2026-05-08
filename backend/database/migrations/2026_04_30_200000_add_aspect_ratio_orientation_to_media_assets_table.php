<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('media_assets', function (Blueprint $table) {
            $table->decimal('aspect_ratio', 10, 6)->nullable()->after('height');
            $table->string('orientation', 16)->nullable()->after('aspect_ratio');
        });
    }

    public function down(): void
    {
        Schema::table('media_assets', function (Blueprint $table) {
            $table->dropColumn(['aspect_ratio', 'orientation']);
        });
    }
};
