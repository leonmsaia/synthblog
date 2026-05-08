<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Admin;

use App\Domains\Moderation\Actions\DismissReportAction;
use App\Domains\Moderation\Actions\ListReportsForAdminAction;
use App\Domains\Moderation\Actions\ReviewReportAction;
use App\Http\Controllers\Controller;
use App\Http\Resources\AdminReportResource;
use App\Models\Report;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AdminReportController extends Controller
{
    public function index(Request $request, ListReportsForAdminAction $action): AnonymousResourceCollection
    {
        $perPage = $this->perPage($request);
        $page = max(1, (int) $request->query('page', 1));
        $status = $request->query('status');
        $status = is_string($status) ? $status : null;

        return AdminReportResource::collection(
            $action->execute($status, $perPage, $page),
        );
    }

    public function review(Request $request, Report $report, ReviewReportAction $action): AdminReportResource
    {
        return new AdminReportResource($action->execute($request->user(), $report));
    }

    public function dismiss(Request $request, Report $report, DismissReportAction $action): AdminReportResource
    {
        return new AdminReportResource($action->execute($request->user(), $report));
    }

    private function perPage(Request $request): int
    {
        $v = (int) $request->query('per_page', 20);

        return min(100, max(1, $v));
    }
}
