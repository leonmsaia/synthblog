<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('profile_visits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('profile_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('visitor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('ip_hash', 64);
            $table->timestamp('created_at')->useCurrent();

            $table->index(['profile_user_id', 'created_at']);
            $table->index(['profile_user_id', 'visitor_user_id']);
            $table->index(['profile_user_id', 'ip_hash']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('profile_visits');
    }
};
