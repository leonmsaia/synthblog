<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('post_daily_limits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            //
            // Local calendar day; increment posts_count when publishing. Non-Gold users: enforce posts_count <= 1 in app code.
            //
            $table->date('limit_date');
            $table->unsignedInteger('posts_count')->default(0);
            $table->timestamps();

            $table->unique(['user_id', 'limit_date']);
            $table->index('user_id');
            $table->index('limit_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('post_daily_limits');
    }
};
