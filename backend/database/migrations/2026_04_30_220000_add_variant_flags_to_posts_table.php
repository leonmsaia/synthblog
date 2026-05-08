<?php

use App\Models\Post;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $table->boolean('variants_generated')->default(false)->after('published_at');
            $table->boolean('variants_failed')->default(false)->after('variants_generated');
        });

        Post::query()
            ->whereExists(function ($q): void {
                $q->selectRaw('1')
                    ->from('media_assets as ma')
                    ->whereColumn('ma.post_id', 'posts.id')
                    ->where('ma.variant', 'thumb');
            })
            ->whereExists(function ($q): void {
                $q->selectRaw('1')
                    ->from('media_assets as ma2')
                    ->whereColumn('ma2.post_id', 'posts.id')
                    ->where('ma2.variant', 'medium');
            })
            ->update(['variants_generated' => true]);
    }

    public function down(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $table->dropColumn(['variants_generated', 'variants_failed']);
        });
    }
};
