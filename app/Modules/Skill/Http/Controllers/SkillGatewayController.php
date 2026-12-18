<?php

declare(strict_types=1);

namespace App\Modules\Skill\Http\Controllers;

use App\Modules\Skill\Actions\ExecuteSkillAction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use RuntimeException;

final class SkillGatewayController
{
    public function __construct(
        private readonly ExecuteSkillAction $action,
    ) {}

    public function __invoke(Request $request): JsonResponse
    {
        if (! config('trading.enabled')) {
            return response()->json(['code' => 403, 'message' => '技能计费功能暂未开放'], 403);
        }

        $prompt = (string) $request->input('prompt', '');
        if ($prompt === '') {
            return response()->json(['code' => 1, 'message' => 'prompt 不能为空'], 400);
        }

        // 幂等键：优先取 Idempotency-Key 请求头，其次 request_id 字段。
        // 缺省时传 null，即不做幂等保护（保持原有行为，不伪造键导致误判重复）。
        $requestId = $request->header('Idempotency-Key') ?? $request->input('request_id');
        $requestId = is_string($requestId) && $requestId !== '' ? substr($requestId, 0, 64) : null;

        try {
            $result = $this->action->execute((int) $request->user()->id, $prompt, $requestId);

            return response()->json(['code' => 0, 'message' => 'success', 'data' => $result]);
        } catch (RuntimeException $e) {
            return response()->json(['code' => 1, 'message' => $e->getMessage()], 400);
        } catch (\Throwable $e) {
            Log::error('skill gateway failed', ['error' => $e->getMessage()]);

            return response()->json(['code' => 1, 'message' => '系统繁忙，请稍后重试'], 500);
        }
    }
}
