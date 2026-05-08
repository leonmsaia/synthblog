<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domains\Posts\Services\DailyPostLimitService;
use App\Models\Subscription;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class DailyPostLimitServiceTest extends TestCase
{
    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    #[Test]
    public function it_uses_user_timezone_for_local_date(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-04-30 04:00:00', 'UTC'));

        $user = new User([
            'timezone' => 'America/New_York',
            'is_gold' => false,
        ]);

        $service = new DailyPostLimitService;

        $this->assertSame(
            '2026-04-29',
            $service->localDateForUser($user, Carbon::now()),
        );
    }

    #[Test]
    public function it_falls_back_to_app_timezone_when_user_timezone_invalid(): void
    {
        config(['app.timezone' => 'UTC']);
        Carbon::setTestNow(Carbon::parse('2026-04-30 12:00:00', 'UTC'));

        $user = new User([
            'timezone' => 'Not/A_Real_Zone',
            'is_gold' => false,
        ]);

        $service = new DailyPostLimitService;

        $this->assertSame('2026-04-30', $service->localDateForUser($user, Carbon::now()));
    }

    #[Test]
    public function regular_user_max_is_one(): void
    {
        $user = new User(['is_gold' => false]);
        $service = new DailyPostLimitService;

        $this->assertSame(1, $service->maxPostsPerDay($user));
    }

    #[Test]
    public function gold_user_max_comes_from_config(): void
    {
        config(['posts.daily_post_limits.gold' => 7]);

        $user = new User(['is_gold' => true]);
        $service = new DailyPostLimitService;

        $this->assertSame(7, $service->maxPostsPerDay($user));
    }

    #[Test]
    public function active_subscription_plan_drives_limit_and_gold_status(): void
    {
        config(['posts.daily_post_limits.gold' => 9]);

        $user = new User(['is_gold' => false]);
        $user->setRelation('subscriptions', new Collection([
            new Subscription([
                'plan_key' => 'gold',
                'status' => 'active',
                'current_period_end' => now()->addDay(),
            ]),
        ]));

        $service = new DailyPostLimitService;

        $this->assertTrue($user->isGold());
        $this->assertSame(9, $service->maxPostsPerDay($user));
    }
}
