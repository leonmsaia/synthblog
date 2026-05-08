<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Comment;
use App\Models\Favorite;
use App\Models\GuestbookEntry;
use App\Models\MediaAsset;
use App\Models\Post;
use App\Models\User;
use App\Models\UserSetting;
use App\Services\ActivityService;
use App\Support\ActivityType;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Rich “2005–2008 web” social graph for closed alpha / local demos.
 *
 * Run: `php artisan db:seed --class=DemoSocialSeeder`
 * Requires: APP_ENV=local|staging or ALPHA_DEMO_SEED=true
 */
class DemoSocialSeeder extends Seeder
{
    private const JPEG_1X1 = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAG/AP/Z';

    public function run(): void
    {
        $allow =
            app()->environment('local', 'staging')
            || filter_var(env('ALPHA_DEMO_SEED', false), FILTER_VALIDATE_BOOLEAN);

        if (! $allow) {
            return;
        }

        $activity = app(ActivityService::class);

        $personas = $this->personas();

        DB::transaction(function () use ($activity, $personas): void {
            $users = collect();

            foreach ($personas as $i => $p) {
                $email = $p['username'].'@alpha.synthblog.local';
                if (User::query()->where('username', $p['username'])->exists()) {
                    continue;
                }

                $u = User::factory()->create([
                    'username' => $p['username'],
                    'name' => $p['name'],
                    'email' => $email,
                    'password' => bcrypt('password'),
                    'timezone' => $p['tz'] ?? 'America/Argentina/Buenos_Aires',
                    'language' => ($i % 3 === 0) ? 'es' : 'en',
                ]);

                $profile = $u->profile()->firstOrFail();
                $profile->update([
                    'bio' => $p['bio'],
                    'location' => $p['location'],
                    'website' => $p['website'] ?? null,
                    'theme_config' => $p['theme_config'],
                ]);

                UserSetting::query()->updateOrCreate(
                    ['user_id' => $u->id],
                    [
                        'theme_color' => $p['theme_config']['link_color'] ?? '#0000EE',
                        'background_color' => $p['theme_config']['background_color'] ?? '#E8E8E8',
                        'font_family' => $p['font_slug'] ?? 'verdana',
                        'font_size' => ($i % 2 === 0) ? 'sm' : 'xs',
                        'profile_layout' => $p['layout'] ?? 'classic',
                        'avatar_url' => $p['avatar_url'] ?? null,
                    ],
                );

                $users->push($u);
            }

            if ($users->isEmpty()) {
                return;
            }

            $all = User::query()->whereIn('username', collect($personas)->pluck('username'))->get()->keyBy('username');

            foreach ($personas as $p) {
                $u = $all->get($p['username']);
                if ($u === null) {
                    continue;
                }
                $days = $p['post_spread_days'] ?? 21;
                $nPosts = $p['post_count'] ?? 3;
                for ($k = 0; $k < $nPosts; $k++) {
                    $published = Carbon::now('UTC')->subDays(random_int(0, $days))->subHours(random_int(0, 23));
                    $postedOn = $published->copy()->timezone($u->timezone ?: 'UTC')->toDateString();
                    $caption = $p['captions'][$k % count($p['captions'])];

                    $post = Post::query()->create([
                        'user_id' => $u->id,
                        'posted_on' => $postedOn,
                        'published_at' => $published,
                        'caption' => $caption,
                        'is_hidden' => false,
                    ]);

                    $this->attachDemoImage($u, $post);
                    $activity->log($u, ActivityType::POST_CREATED, $post, null, ['post_id' => $post->id]);
                }
            }

            $userList = $all->values();
            $n = $userList->count();
            for ($i = 0; $i < $n; $i++) {
                $a = $userList[$i];
                $b = $userList[($i + 1) % $n];
                $a->following()->syncWithoutDetaching([$b->id]);
            }

            foreach ($userList as $follower) {
                $targets = $userList->filter(fn (User $u) => $u->id !== $follower->id)
                    ->shuffle()
                    ->take(random_int(2, 5));
                foreach ($targets as $t) {
                    $follower->following()->syncWithoutDetaching([$t->id]);
                }
            }

            foreach ($userList as $fan) {
                $stars = $userList->filter(fn (User $u) => $u->id !== $fan->id)
                    ->shuffle()
                    ->take(random_int(2, 6));
                foreach ($stars as $star) {
                    $fav = Favorite::query()->firstOrCreate([
                        'user_id' => $fan->id,
                        'favorite_user_id' => $star->id,
                    ]);
                    if ($fav->wasRecentlyCreated) {
                        $activity->log($fan, ActivityType::FAVORITED, $fav, $star, [
                            'favorited_username' => $star->username,
                        ]);
                    }
                }
            }

            foreach ($userList as $signer) {
                $hosts = $userList->filter(fn (User $u) => $u->id !== $signer->id)
                    ->shuffle()
                    ->take(random_int(2, 4));
                foreach ($hosts as $host) {
                    $profile = $host->profile()->first();
                    if ($profile === null) {
                        continue;
                    }
                    $body = $this->randomGuestbookLine();
                    $entry = GuestbookEntry::query()->create([
                        'profile_id' => $profile->id,
                        'author_user_id' => $signer->id,
                        'body' => $body,
                    ]);
                    $activity->log($signer, ActivityType::GUESTBOOK_SIGNED, $entry, $host, [
                        'guestbook_entry_id' => $entry->id,
                        'profile_username' => $host->username,
                    ]);
                }
            }

            $posts = Post::query()->whereIn('user_id', $userList->pluck('id'))->inRandomOrder()->take(40)->get();
            foreach ($posts as $post) {
                $authors = $userList->filter(fn (User $u) => $u->id !== $post->user_id)
                    ->shuffle()
                    ->take(random_int(1, 3));
                foreach ($authors as $author) {
                    $line = $this->randomCommentLine();
                    $c = Comment::query()->create([
                        'post_id' => $post->id,
                        'user_id' => $author->id,
                        'body' => $line,
                    ]);
                    $post->loadMissing('user');
                    $activity->log($author, ActivityType::COMMENT_CREATED, $c, $post->user, [
                        'post_id' => $post->id,
                        'post_author_username' => $post->user->username,
                    ]);
                }
            }
        });
    }

    private function attachDemoImage(User $user, Post $post): void
    {
        $disk = (string) config('posts.media_disk', config('filesystems.default', 'public'));
        $uuid = Str::uuid()->toString();
        $dir = sprintf('posts/%d', $user->id);
        $path = sprintf('%s/%s_orig.jpg', $dir, $uuid);
        $bytes = base64_decode(self::JPEG_1X1, true);
        if ($bytes === false) {
            return;
        }
        Storage::disk($disk)->put($path, $bytes, ['visibility' => 'public']);

        MediaAsset::query()->create([
            'user_id' => $user->id,
            'post_id' => $post->id,
            'variant' => MediaAsset::VARIANT_ORIGINAL,
            'disk' => $disk,
            'path' => $path,
            'mime_type' => 'image/jpeg',
            'byte_size' => strlen($bytes),
            'width' => 1,
            'height' => 1,
            'aspect_ratio' => 1.0,
            'orientation' => 'square',
            'metadata' => [],
        ]);
    }

    private function randomGuestbookLine(): string
    {
        $lines = [
            'pasé a saludar ♥ thanks por el add',
            'uy me encanta el layout, besos desde el cyber',
            'firmo antes de que cierre el photolog xd',
            'te dejé comment en la última también',
            'desde el cybercafé, bai bai',
            '★ rated 5/5 retro vibes',
            'tu sidebar ascii está genial',
        ];

        return $lines[array_rand($lines)];
    }

    private function randomCommentLine(): string
    {
        $lines = [
            'esto grita 2006 y me encanta',
            'nice shot',
            'los colores del panel <3',
            'jaja el caption',
            'saved',
            'qué cámara usás?',
        ];

        return $lines[array_rand($lines)];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function personas(): array
    {
        return [
            ['username' => 'neonstatic', 'name' => 'Nina', 'tz' => 'Europe/Berlin', 'location' => 'Berlin', 'bio' => 'night drives + WinAmp skins. trance/hard dance.', 'website' => 'https://example.com', 'layout' => 'wide', 'font_slug' => 'verdana', 'post_count' => 4, 'post_spread_days' => 18, 'captions' => ['las luces del club en b/n', 'otra noche, otro tren', 'rave flyers en la pared', 'bass en el pecho'], 'theme_config' => ['background_color' => '#0a0a12', 'background_type' => 'glitter', 'text_color' => '#e0e0ff', 'link_color' => '#66ccff', 'panel_color' => '#151520', 'border_color' => '#444466', 'font_family' => 'Verdana', 'tagline' => '~~ static in the wires ~~', 'enable_marquee' => true, 'enable_blink' => false, 'ascii_art' => " .-*-.\n< neon >\n `---'", 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'sakuradust', 'name' => 'Mika', 'tz' => 'Asia/Tokyo', 'location' => 'Yokohama', 'bio' => 'scanlations, shoujo tears, green tea.', 'website' => 'https://example.com', 'layout' => 'classic', 'font_slug' => 'georgia', 'post_count' => 5, 'post_spread_days' => 24, 'captions' => ['episodio 24 me destruyó', 'nuevo print del opening', 'cosplay WIP', 'merch que no pedí', 'hana yuki ✿'], 'theme_config' => ['background_color' => '#fff0f5', 'background_type' => 'color', 'text_color' => '#4a2040', 'link_color' => '#c71585', 'panel_color' => '#ffe4f0', 'border_color' => '#dda0dd', 'font_family' => 'Georgia', 'tagline' => 'sakura season in my head', 'enable_marquee' => false, 'enable_blink' => true, 'ascii_art' => '(◕‿◕)♡', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'voidcipher', 'name' => 'Rae', 'tz' => 'America/New_York', 'location' => 'NYC', 'bio' => 'perl, punk, paranoid backups.', 'website' => 'https://example.com', 'layout' => 'compact', 'font_slug' => 'mono', 'post_count' => 3, 'post_spread_days' => 14, 'captions' => ['ssh into nostalgia', '/var/log/feelings', 'compilando el kernel emocional'], 'theme_config' => ['background_color' => '#000000', 'background_type' => 'color', 'text_color' => '#00ff66', 'link_color' => '#00ccff', 'panel_color' => '#0d1110', 'border_color' => '#1f3d2f', 'font_family' => 'Courier New', 'tagline' => 'there is no place like 127.0.0.1', 'enable_marquee' => false, 'enable_blink' => true, 'ascii_art' => '[root@heart]# _', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'velvetmaus', 'name' => 'Lena', 'tz' => 'Europe/London', 'location' => 'London', 'bio' => 'Siouxsie tapes, thrift coats, rain.', 'website' => 'https://example.com', 'layout' => 'classic', 'font_slug' => 'times', 'post_count' => 4, 'post_spread_days' => 20, 'captions' => ['cemetery walk', 'new eyeliner ritual', 'post-punk playlist', 'grey sky diary'], 'theme_config' => ['background_color' => '#1a0a14', 'background_type' => 'color', 'text_color' => '#eeccee', 'link_color' => '#ff6699', 'panel_color' => '#2a1420', 'border_color' => '#553344', 'font_family' => 'Times New Roman', 'tagline' => 'crowned in velvet noise', 'enable_marquee' => true, 'enable_blink' => false, 'ascii_art' => '† goth lite †', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'pixelhush', 'name' => 'Jo', 'tz' => 'America/Los_Angeles', 'location' => 'Portland', 'bio' => 'GBA backlight mods, tea, fog.', 'website' => 'https://example.com', 'layout' => 'compact', 'font_slug' => 'tahoma', 'post_count' => 4, 'post_spread_days' => 16, 'captions' => ['16x16 daydream', 'dithering feelings', 'winter indoor cat', 'CRT test pattern mood'], 'theme_config' => ['background_color' => '#dde8ee', 'background_type' => 'tile', 'text_color' => '#113355', 'link_color' => '#2266cc', 'panel_color' => '#eef6ff', 'border_color' => '#99aacc', 'font_family' => 'Tahoma', 'tagline' => 'low-res heart, hi-res hope', 'enable_marquee' => false, 'enable_blink' => false, 'ascii_art' => '###', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true, 'background_image_url' => 'https://picsum.photos/seed/pixelhush/80/80']],
            ['username' => 'bloggirl2007', 'name' => 'Sofi', 'tz' => 'America/Mexico_City', 'location' => 'CDMX', 'bio' => 'diario, fotos del celu roto, mates.', 'website' => 'https://example.com', 'layout' => 'classic', 'font_slug' => 'arial', 'post_count' => 5, 'post_spread_days' => 22, 'captions' => ['hoy: lluvia + emo playlist', 'foto del espejo del baño', 'antes del recital', 'tarde en el cyber', 'no sé qué poner de caption'], 'theme_config' => ['background_color' => '#f5f0ff', 'background_type' => 'color', 'text_color' => '#2a1a33', 'link_color' => '#6633cc', 'panel_color' => '#efe8ff', 'border_color' => '#aa88cc', 'font_family' => 'Arial', 'tagline' => '★ welcome 2 my photolog ★', 'enable_marquee' => true, 'enable_blink' => true, 'ascii_art' => '~*~ sofi ~*~', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'scenequeen_x', 'name' => 'Ash', 'tz' => 'America/Chicago', 'location' => 'Chicago', 'bio' => 'skinny jeans survivor. myspace angles forever.', 'website' => 'https://example.com', 'layout' => 'wide', 'font_slug' => 'comic-sans', 'post_count' => 4, 'post_spread_days' => 12, 'captions' => ['new hair straightener carnage', 'concert bathroom mirror pic', 'rawr means ilu in dinosaur', 'studded belt inventory'], 'theme_config' => ['background_color' => '#111111', 'background_type' => 'repeat-x', 'text_color' => '#ffccff', 'link_color' => '#ff66ff', 'panel_color' => '#221122', 'border_color' => '#663366', 'font_family' => 'Comic Sans MS', 'tagline' => 'Xx rawr xX', 'enable_marquee' => true, 'enable_blink' => true, 'ascii_art' => '<3~~~', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true, 'background_image_url' => 'https://picsum.photos/seed/scene/600/40']],
            ['username' => 'lagwagonkid', 'name' => 'Dante', 'tz' => 'America/Sao_Paulo', 'location' => 'São Paulo', 'bio' => 'skate, punk rock, zines.', 'website' => 'https://example.com', 'layout' => 'classic', 'font_slug' => 'trebuchet', 'post_count' => 3, 'post_spread_days' => 10, 'captions' => ['pista mojada', 'novo deck', 'ensaio na garagem'], 'theme_config' => ['background_color' => '#e8e0d0', 'background_type' => 'color', 'text_color' => '#332211', 'link_color' => '#cc3300', 'panel_color' => '#f5efe6', 'border_color' => '#887766', 'font_family' => 'Trebuchet MS', 'tagline' => 'ollie over feelings', 'enable_marquee' => false, 'enable_blink' => false, 'ascii_art' => null, 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'softmodem', 'name' => 'Eli', 'tz' => 'Australia/Sydney', 'location' => 'Sydney', 'bio' => 'dial-up dreams, late MSN nights.', 'website' => 'https://example.com', 'layout' => 'compact', 'font_slug' => 'verdana', 'post_count' => 3, 'post_spread_days' => 30, 'captions' => ['modem handshake ASMR', 'desktop clutter confessional', 'burning a mix for someone'], 'theme_config' => ['background_color' => '#003366', 'background_type' => 'color', 'text_color' => '#cceeff', 'link_color' => '#ffff66', 'panel_color' => '#104070', 'border_color' => '#336699', 'font_family' => 'Verdana', 'tagline' => 'you\'ve got mail (feelings)', 'enable_marquee' => true, 'enable_blink' => false, 'ascii_art' => '.::..::.', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'hxc_hope', 'name' => 'Pat', 'tz' => 'America/Toronto', 'location' => 'Toronto', 'bio' => 'two-step in the kitchen, vegan bake sale.', 'website' => 'https://example.com', 'layout' => 'classic', 'font_slug' => 'arial', 'post_count' => 3, 'post_spread_days' => 11, 'captions' => ['basement show flash', 'X on the hand', 'morning voice gone'], 'theme_config' => ['background_color' => '#222222', 'background_type' => 'color', 'text_color' => '#eeeeee', 'link_color' => '#ff4444', 'panel_color' => '#333333', 'border_color' => '#666666', 'font_family' => 'Arial', 'tagline' => 'straight edge blurry photo', 'enable_marquee' => false, 'enable_blink' => true, 'ascii_art' => 'XXX', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'grrlcoder', 'name' => 'Ava', 'tz' => 'Europe/Madrid', 'location' => 'Madrid', 'bio' => 'PHP4 trauma, CSS zen, café con leche.', 'website' => 'https://example.com', 'layout' => 'wide', 'font_slug' => 'georgia', 'post_count' => 4, 'post_spread_days' => 17, 'captions' => ['deploy del viernes', 'tabla mal cerrada = drama', 'git blame al pasado', 'café + refactor'], 'theme_config' => ['background_color' => '#faf8f5', 'background_type' => 'color', 'text_color' => '#2c2c2c', 'link_color' => '#0066cc', 'panel_color' => '#ffffff', 'border_color' => '#cccccc', 'font_family' => 'Georgia', 'tagline' => 'building soft places on hard disks', 'enable_marquee' => false, 'enable_blink' => false, 'ascii_art' => '</>', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'silverink_', 'name' => 'Noah', 'tz' => 'America/Vancouver', 'location' => 'Vancouver', 'bio' => 'fountain pens, fog photos, post-rock.', 'website' => 'https://example.com', 'layout' => 'classic', 'font_slug' => 'times', 'post_count' => 3, 'post_spread_days' => 19, 'captions' => ['ink bleed diary', 'harbour grey', 'slow shutter feelings'], 'theme_config' => ['background_color' => '#d0d8e0', 'background_type' => 'repeat-y', 'text_color' => '#1a1a22', 'link_color' => '#334477', 'panel_color' => '#e8eef5', 'border_color' => '#8899aa', 'font_family' => 'Times New Roman', 'tagline' => 'written in silver light', 'enable_marquee' => true, 'enable_blink' => false, 'ascii_art' => null, 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true, 'background_image_url' => 'https://picsum.photos/seed/silverink/32/200']],
            ['username' => 'turbo_kiki', 'name' => 'Kiki', 'tz' => 'Asia/Seoul', 'location' => 'Seoul', 'bio' => 'PC bangs, bubble tea, DDR high scores.', 'website' => 'https://example.com', 'layout' => 'compact', 'font_slug' => 'tahoma', 'post_count' => 4, 'post_spread_days' => 13, 'captions' => ['LAN party aftermath', 'neon alley', 'new mousepad who dis', 'high score screenshot'], 'theme_config' => ['background_color' => '#120018', 'background_type' => 'glitter', 'text_color' => '#ffeeff', 'link_color' => '#ff99ff', 'panel_color' => '#220028', 'border_color' => '#664466', 'font_family' => 'Tahoma', 'tagline' => 'insert coin to continue', 'enable_marquee' => true, 'enable_blink' => true, 'ascii_art' => '[PLAY]', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'acidpaper', 'name' => 'Theo', 'tz' => 'Europe/Amsterdam', 'location' => 'Amsterdam', 'bio' => 'zines, paste-ups, stolen posters.', 'website' => 'https://example.com', 'layout' => 'wide', 'font_slug' => 'arial', 'post_count' => 3, 'post_spread_days' => 15, 'captions' => ['wet glue night', 'canal reflection', 'wall texture study'], 'theme_config' => ['background_color' => '#f8f0a0', 'background_type' => 'color', 'text_color' => '#331100', 'link_color' => '#cc0000', 'panel_color' => '#fff8cc', 'border_color' => '#aa8833', 'font_family' => 'Arial', 'tagline' => 'paste fast, regret later', 'enable_marquee' => false, 'enable_blink' => false, 'ascii_art' => '~zine~', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'loficassette', 'name' => 'Iris', 'tz' => 'Europe/Paris', 'location' => 'Paris', 'bio' => 'tape hiss, bedroom pop demos.', 'website' => 'https://example.com', 'layout' => 'classic', 'font_slug' => 'georgia', 'post_count' => 4, 'post_spread_days' => 25, 'captions' => ['side A feelings', 'wow flutter Wednesday', 'mic check 1 2', 'rain on the window'], 'theme_config' => ['background_color' => '#3d2b1f', 'background_type' => 'color', 'text_color' => '#eeddcc', 'link_color' => '#ffcc88', 'panel_color' => '#4a3628', 'border_color' => '#887766', 'font_family' => 'Georgia', 'tagline' => 'recorded on cheap ferric', 'enable_marquee' => true, 'enable_blink' => false, 'ascii_art' => '|LOFI|', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'wintermutejr', 'name' => 'Case', 'tz' => 'America/Argentina/Buenos_Aires', 'location' => 'Buenos Aires', 'bio' => 'cyberpunk paperbacks, mate, IRC logs.', 'website' => 'https://example.com', 'layout' => 'compact', 'font_slug' => 'mono', 'post_count' => 3, 'post_spread_days' => 20, 'captions' => ['neuromancer re-read', 'ciber en el barrio', 'matrix screensaver irl'], 'theme_config' => ['background_color' => '#000011', 'background_type' => 'color', 'text_color' => '#aaffcc', 'link_color' => '#00ffaa', 'panel_color' => '#001a14', 'border_color' => '#115544', 'font_family' => 'Courier New', 'tagline' => 'jack in, zone out', 'enable_marquee' => false, 'enable_blink' => true, 'ascii_art' => '0xCOOL', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'hello_kitty_rx', 'name' => 'Cat', 'tz' => 'America/New_York', 'location' => 'Boston', 'bio' => 'cute aggression, pharmacy school, glitter pens.', 'website' => 'https://example.com', 'layout' => 'classic', 'font_slug' => 'comic-sans', 'post_count' => 5, 'post_spread_days' => 14, 'captions' => ['study break meltdown', 'sanrio haul', 'pink highlighter core', 'lab coat selfie', 'sticker bomb laptop'], 'theme_config' => ['background_color' => '#ffe0f0', 'background_type' => 'tile', 'text_color' => '#551133', 'link_color' => '#ff3399', 'panel_color' => '#fff5fb', 'border_color' => '#ff99cc', 'font_family' => 'Comic Sans MS', 'tagline' => 'toxic positivity (real)', 'enable_marquee' => true, 'enable_blink' => true, 'ascii_art' => '(^.^)', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true, 'background_image_url' => 'https://picsum.photos/seed/kittyrx/64/64']],
            ['username' => 'oldwebghost', 'name' => 'River', 'tz' => 'UTC', 'location' => 'nowhere', 'bio' => 'archiving buttons, blinkies, broken iframes.', 'website' => 'https://example.com', 'layout' => 'wide', 'font_slug' => 'times', 'post_count' => 3, 'post_spread_days' => 40, 'captions' => ['404 emotions', 'guestbook fossil', 'under construction forever'], 'theme_config' => ['background_color' => '#c0c0c0', 'background_type' => 'color', 'text_color' => '#000080', 'link_color' => '#0000ff', 'panel_color' => '#dcdcdc', 'border_color' => '#808080', 'font_family' => 'Times New Roman', 'tagline' => 'you are visitor 000042', 'enable_marquee' => true, 'enable_blink' => true, 'ascii_art' => '[WEB1.0]', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'dawnraid', 'name' => 'Sasha', 'tz' => 'Europe/Warsaw', 'location' => 'Warsaw', 'bio' => 'FPS LANs, energy drinks, hoodies.', 'website' => 'https://example.com', 'layout' => 'compact', 'font_slug' => 'verdana', 'post_count' => 4, 'post_spread_days' => 9, 'captions' => ['frags & feelings', 'CRT tournament', 'new mouse sens', 'sleep is for the weak'], 'theme_config' => ['background_color' => '#1a1a1a', 'background_type' => 'color', 'text_color' => '#ffeedd', 'link_color' => '#ff9900', 'panel_color' => '#2a2a2a', 'border_color' => '#554433', 'font_family' => 'Verdana', 'tagline' => 'spawn camping my emotions', 'enable_marquee' => false, 'enable_blink' => false, 'ascii_art' => '>GG<', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'mossgoth', 'name' => 'Fern', 'tz' => 'Europe/Dublin', 'location' => 'Galway', 'bio' => 'peat, fog, Cocteau Twins on repeat.', 'website' => 'https://example.com', 'layout' => 'classic', 'font_slug' => 'georgia', 'post_count' => 3, 'post_spread_days' => 28, 'captions' => ['field recording: wind', 'wool socks season', 'stone wall texture'], 'theme_config' => ['background_color' => '#1c2a1c', 'background_type' => 'color', 'text_color' => '#ddeedd', 'link_color' => '#88cc88', 'panel_color' => '#243224', 'border_color' => '#4a5a4a', 'font_family' => 'Georgia', 'tagline' => 'soft moss, loud heart', 'enable_marquee' => false, 'enable_blink' => false, 'ascii_art' => '@@@', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'flipphoneera', 'name' => 'Mo', 'tz' => 'Africa/Johannesburg', 'location' => 'Cape Town', 'bio' => 'MMS quality only. sunsets & signal bars.', 'website' => 'https://example.com', 'layout' => 'classic', 'font_slug' => 'tahoma', 'post_count' => 3, 'post_spread_days' => 16, 'captions' => ['pixel beach', 'txt breakup poetry', 'charger borrowed'], 'theme_config' => ['background_color' => '#224466', 'background_type' => 'color', 'text_color' => '#ddeeff', 'link_color' => '#ffcc66', 'panel_color' => '#335577', 'border_color' => '#6688aa', 'font_family' => 'Tahoma', 'tagline' => 'sent from my flip phone', 'enable_marquee' => true, 'enable_blink' => false, 'ascii_art' => '[fone]', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'starla_mp3', 'name' => 'Star', 'tz' => 'America/Denver', 'location' => 'Denver', 'bio' => 'burned CDs for crushes, glitter eyelids.', 'website' => 'https://example.com', 'layout' => 'wide', 'font_slug' => 'arial', 'post_count' => 4, 'post_spread_days' => 19, 'captions' => ['track 7 is about you', 'car stereo confessional', 'gas station lights'], 'theme_config' => ['background_color' => '#120810', 'background_type' => 'glitter', 'text_color' => '#ffeef8', 'link_color' => '#ff66aa', 'panel_color' => '#221020', 'border_color' => '#664455', 'font_family' => 'Arial', 'tagline' => 'shuffle my feelings', 'enable_marquee' => true, 'enable_blink' => true, 'ascii_art' => '*★*', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'ctrlaltcry', 'name' => 'Jules', 'tz' => 'Europe/Berlin', 'location' => 'Leipzig', 'bio' => 'Vim tears, chiptune loops, thrift cables.', 'website' => 'https://example.com', 'layout' => 'compact', 'font_slug' => 'mono', 'post_count' => 3, 'post_spread_days' => 21, 'captions' => ['segfault mood', 'chiptune at 3am', 'rubber dome keyboard'], 'theme_config' => ['background_color' => '#0b0b10', 'background_type' => 'color', 'text_color' => '#dcdcff', 'link_color' => '#77aaff', 'panel_color' => '#141420', 'border_color' => '#3a3a55', 'font_family' => 'Courier New', 'tagline' => 'alt+f4 my sadness', 'enable_marquee' => false, 'enable_blink' => true, 'ascii_art' => '^C', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'citrus_club', 'name' => 'Nico', 'tz' => 'America/Santiago', 'location' => 'Santiago', 'bio' => 'indie pop, polaroids, zapatillas gastadas.', 'website' => 'https://example.com', 'layout' => 'classic', 'font_slug' => 'trebuchet', 'post_count' => 4, 'post_spread_days' => 18, 'captions' => ['terrazas after school', 'naranja en el bolsillo', 'demo casero'], 'theme_config' => ['background_color' => '#fff8e1', 'background_type' => 'color', 'text_color' => '#4a3a10', 'link_color' => '#ff8800', 'panel_color' => '#fff2cc', 'border_color' => '#ddaa44', 'font_family' => 'Trebuchet MS', 'tagline' => 'sunburnt mixtape summer', 'enable_marquee' => false, 'enable_blink' => false, 'ascii_art' => null, 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'mirrorball_hurt', 'name' => 'Sky', 'tz' => 'America/New_York', 'location' => 'Philadelphia', 'bio' => 'disco sadness, house venues, cheap film.', 'website' => 'https://example.com', 'layout' => 'wide', 'font_slug' => 'verdana', 'post_count' => 3, 'post_spread_days' => 14, 'captions' => ['strobe apology', 'bathroom glitter', 'afterparty sidewalk'], 'theme_config' => ['background_color' => '#050510', 'background_type' => 'repeat-x', 'text_color' => '#eef2ff', 'link_color' => '#aabbff', 'panel_color' => '#101025', 'border_color' => '#444466', 'font_family' => 'Verdana', 'tagline' => 'dance like it\'s 2007', 'enable_marquee' => true, 'enable_blink' => false, 'ascii_art' => '*', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true, 'background_image_url' => 'https://picsum.photos/seed/disco/800/24']],
            ['username' => 'quiet_firewall', 'name' => 'Sam', 'tz' => 'Asia/Singapore', 'location' => 'Singapore', 'bio' => 'iptables feelings, kopitiam breaks.', 'website' => 'https://example.com', 'layout' => 'compact', 'font_slug' => 'tahoma', 'post_count' => 3, 'post_spread_days' => 26, 'captions' => ['DROP packets not friends', 'humidity % emotional', 'night shift logs'], 'theme_config' => ['background_color' => '#101820', 'background_type' => 'color', 'text_color' => '#d0e0f0', 'link_color' => '#00ccff', 'panel_color' => '#182830', 'border_color' => '#405060', 'font_family' => 'Tahoma', 'tagline' => 'default deny, soft heart', 'enable_marquee' => false, 'enable_blink' => false, 'ascii_art' => '[DENY]', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'ribbonheart', 'name' => 'Meg', 'tz' => 'Europe/Rome', 'location' => 'Rome', 'bio' => 'lolita coord drafts, disposable cameras.', 'website' => 'https://example.com', 'layout' => 'classic', 'font_slug' => 'georgia', 'post_count' => 5, 'post_spread_days' => 17, 'captions' => ['bow crooked on purpose', 'piazza golden hour', 'new socks detail', 'lace trim macro', 'postcard from nonna'], 'theme_config' => ['background_color' => '#fff5fa', 'background_type' => 'color', 'text_color' => '#553344', 'link_color' => '#cc4477', 'panel_color' => '#ffeeff', 'border_color' => '#dd99bb', 'font_family' => 'Georgia', 'tagline' => 'tied up in ribbons', 'enable_marquee' => true, 'enable_blink' => true, 'ascii_art' => '<3', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'tape_delay_dream', 'name' => 'Orin', 'tz' => 'America/Los_Angeles', 'location' => 'Seattle', 'bio' => 'shoegaze pedals, wet pavement photos.', 'website' => 'https://example.com', 'layout' => 'wide', 'font_slug' => 'times', 'post_count' => 3, 'post_spread_days' => 23, 'captions' => ['reverb as coping', 'grey sky gradient', 'pedalboard spaghetti'], 'theme_config' => ['background_color' => '#2a2a33', 'background_type' => 'color', 'text_color' => '#dddde8', 'link_color' => '#aaaaff', 'panel_color' => '#343440', 'border_color' => '#666680', 'font_family' => 'Times New Roman', 'tagline' => 'wash me in delay', 'enable_marquee' => false, 'enable_blink' => true, 'ascii_art' => '~∿~', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'burning_feed', 'name' => 'Lex', 'tz' => 'America/Montevideo', 'location' => 'Montevideo', 'bio' => 'RSS reader romantic, blogs en español.', 'website' => 'https://example.com', 'layout' => 'classic', 'font_slug' => 'arial', 'post_count' => 3, 'post_spread_days' => 31, 'captions' => ['nuevo post en el reader', 'link rot archive', 'mate + xml'], 'theme_config' => ['background_color' => '#f0f4f8', 'background_type' => 'color', 'text_color' => '#1a2a3a', 'link_color' => '#0066bb', 'panel_color' => '#ffffff', 'border_color' => '#aabbcc', 'font_family' => 'Arial', 'tagline' => 'syndicate my soft thoughts', 'enable_marquee' => false, 'enable_blink' => false, 'ascii_art' => 'RSS', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'plastic_prayer', 'name' => 'Rue', 'tz' => 'America/Phoenix', 'location' => 'Phoenix', 'bio' => 'mall goth clearance rack, desert night drives.', 'website' => 'https://example.com', 'layout' => 'compact', 'font_slug' => 'trebuchet', 'post_count' => 4, 'post_spread_days' => 12, 'captions' => ['parking lot sunset', 'spiked bracelet upgrade', 'AC blasting sadness'], 'theme_config' => ['background_color' => '#1a0a20', 'background_type' => 'color', 'text_color' => '#eeddee', 'link_color' => '#cc88ff', 'panel_color' => '#261030', 'border_color' => '#553366', 'font_family' => 'Trebuchet MS', 'tagline' => 'prayers in plastic beads', 'enable_marquee' => true, 'enable_blink' => false, 'ascii_art' => '†', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'ocean_tab', 'name' => 'Blue', 'tz' => 'Pacific/Auckland', 'location' => 'Auckland', 'bio' => 'Firefox tabs like feelings, too many.', 'website' => 'https://example.com', 'layout' => 'wide', 'font_slug' => 'verdana', 'post_count' => 3, 'post_spread_days' => 27, 'captions' => ['restore session: heart', 'waveform wallpaper', 'salt air laptop'], 'theme_config' => ['background_color' => '#e0f2ff', 'background_type' => 'repeat-x', 'text_color' => '#0a2a44', 'link_color' => '#0088cc', 'panel_color' => '#f5fbff', 'border_color' => '#88bbdd', 'font_family' => 'Verdana', 'tagline' => 'too many open tabs', 'enable_marquee' => false, 'enable_blink' => false, 'ascii_art' => null, 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true, 'background_image_url' => 'https://picsum.photos/seed/ocean/720/30']],
            ['username' => 'emberscribe', 'name' => 'Vega', 'tz' => 'America/Bogota', 'location' => 'Bogotá', 'bio' => 'fotos borrosas, poesía en notepad.', 'website' => 'https://example.com', 'layout' => 'classic', 'font_slug' => 'georgia', 'post_count' => 4, 'post_spread_days' => 15, 'captions' => ['lluvia en el vidrio', 'última página del cuaderno', 'flash apagado', 'verde bus nocturno'], 'theme_config' => ['background_color' => '#221100', 'background_type' => 'color', 'text_color' => '#ffddbb', 'link_color' => '#ff9944', 'panel_color' => '#331a10', 'border_color' => '#775533', 'font_family' => 'Georgia', 'tagline' => 'escribo con el borde quemado', 'enable_marquee' => true, 'enable_blink' => true, 'ascii_art' => '·.·', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'glitch_angel', 'name' => 'Yuki', 'tz' => 'Asia/Hong_Kong', 'location' => 'Hong Kong', 'bio' => 'digicam corruption aesthetic, neon bruises.', 'website' => 'https://example.com', 'layout' => 'compact', 'font_slug' => 'tahoma', 'post_count' => 4, 'post_spread_days' => 11, 'captions' => ['jpeg artifacts = emotion', 'mtr glow', 'night market blur'], 'theme_config' => ['background_color' => '#0d0221', 'background_type' => 'glitter', 'text_color' => '#e8e0ff', 'link_color' => '#aa77ff', 'panel_color' => '#160a33', 'border_color' => '#5533aa', 'font_family' => 'Tahoma', 'tagline' => 'corrupted but cute', 'enable_marquee' => true, 'enable_blink' => true, 'ascii_art' => '*:*', 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
            ['username' => 'slow_roast', 'name' => 'Harper', 'tz' => 'America/Anchorage', 'location' => 'Anchorage', 'bio' => 'film soup experiments, cabin socks.', 'website' => 'https://example.com', 'layout' => 'classic', 'font_slug' => 'times', 'post_count' => 3, 'post_spread_days' => 35, 'captions' => ['snow grain', 'coffee ring scans', 'long exposure heart'], 'theme_config' => ['background_color' => '#d8d0c8', 'background_type' => 'color', 'text_color' => '#2a2218', 'link_color' => '#884422', 'panel_color' => '#ece6de', 'border_color' => '#998877', 'font_family' => 'Times New Roman', 'tagline' => 'develop me slowly', 'enable_marquee' => false, 'enable_blink' => false, 'ascii_art' => null, 'show_recent_photos' => true, 'show_friends' => true, 'show_guestbook_preview' => true]],
        ];
    }
}
