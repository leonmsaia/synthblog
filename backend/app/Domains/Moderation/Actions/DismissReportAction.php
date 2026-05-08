<?php

declare(strict_types=1);

namespace App\Domains\Moderation\Actions;

use App\Domains\Admin\Support\AdminAudit;
use App\Models\Report;
use App\Models\User;

class DismissReportAction
{
    public function execute(User $actor, Report $report): Report
    {
        $report->forceFill(['status' => Report::STATUS_DISMISSED])->save();

        AdminAudit::log($actor, 'moderation_report_dismissed', 'report', $report->id, [
            'target_type' => $report->target_type,
            'target_id' => $report->target_id,
        ]);

        return $report->fresh();
    }
}
