<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('posts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            //
            // Calendar date in the application timezone (used with post_daily_limits for “one post per day” rules).
            //
            $table->date('posted_on');
            $table->text('caption')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index('user_id');
            $table->index('posted_on');
            $table->index('created_at');
            $table->index(['user_id', 'posted_on']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('posts');
    }
};
