<?php

declare(strict_types=1);

namespace App\Exceptions;

use Exception;
use Symfony\Component\HttpFoundation\Response;

/**
 * Thrown when a user would exceed their allowed posts for a local calendar day.
 */
class DailyPostLimitExceededException extends Exception
{
    public function __construct(
        public readonly string $limitDate,
        public readonly int $maxAllowed,
    ) {
        parent::__construct('Daily post limit reached for this calendar day.');
    }

    public function getStatusCode(): int
    {
        return Response::HTTP_TOO_MANY_REQUESTS;
    }
}
