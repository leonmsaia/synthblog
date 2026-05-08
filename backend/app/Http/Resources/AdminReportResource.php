<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Report;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Report */
class AdminReportResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'target_type' => $this->target_type,
            'target_id' => (int) $this->target_id,
            'reason' => $this->reason,
            'message' => $this->message,
            'status' => $this->status,
            'created_at' => $this->created_at?->toIso8601String(),
            'reporter' => $this->whenLoaded('reporter', function () {
                $r = $this->reporter;

                return $r === null ? null : [
                    'id' => $r->id,
                    'username' => $r->username,
                    'email' => $r->email,
                ];
            }),
        ];
    }
}
