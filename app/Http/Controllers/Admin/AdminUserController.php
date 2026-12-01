<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modules\System\Services\AuditService;
use App\Modules\User\Services\AdminUserService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminUserController extends Controller
{
    /** 禁止封禁的超级管理员 ID */
    private const SUPER_ADMIN_IDS = [1, 2];

    /**
     * API 用户列表：返回 JSON 分页数据，供前端后台使用。
     */
    public function apiIndex(AdminUserService $service)
    {
        $users = $service->paginateUsers();

        $list = collect($users->items())->map(fn ($user): array => [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'is_admin' => (bool) $user->is_admin,
            'is_active' => (bool) $user->is_active,
            'created_at' => $user->created_at?->toDateTimeString(),
        ])->all();

        return response()->json([
            'code' => 0,
            'msg' => 'ok',
            'data' => [
                'list' => $list,
                'total' => $users->total(),
                'current_page' => $users->currentPage(),
                'last_page' => $users->lastPage(),
                'per_page' => $users->perPage(),
            ],
        ]);
    }

    /**
     * 用户详情（JSON API，供 React SPA Admin 后台使用）。
     */
    public function apiShow(int $id): JsonResponse
    {
        $user = User::query()->find($id);

        if (! $user) {
            return response()->json([
                'code' => 1,
                'msg' => '用户不存在',
                'data' => null,
            ], 404);
        }

        return response()->json([
            'code' => 0,
            'msg' => 'ok',
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'avatar' => $user->avatar,
                'sex' => $user->sex,
                'is_admin' => (bool) $user->is_admin,
                'is_finance' => (bool) $user->is_finance,
                'is_super_admin' => (bool) $user->is_super_admin,
                'is_developer' => (bool) $user->is_developer,
                'developer_status' => $user->developer_status,
                'is_active' => (bool) $user->is_active,
                'referrer_id' => $user->referrer_id,
                'created_at' => $user->created_at?->toDateTimeString(),
                'updated_at' => $user->updated_at?->toDateTimeString(),
            ],
        ]);
    }

    /**
     * 编辑用户角色（is_admin / is_finance / is_developer / is_super_admin）。
     *
     * 防呆：禁止修改 ID 为 1 和 2 的超级管理员角色。
     */
    public function apiUpdateRoles(Request $request, AuditService $auditService, int $id): JsonResponse
    {
        if (in_array($id, self::SUPER_ADMIN_IDS, true)) {
            return response()->json([
                'code' => 1,
                'msg' => '禁止修改超级管理员角色',
                'data' => [],
            ], 403);
        }

        $data = $request->validate([
            'is_admin' => 'boolean',
            'is_finance' => 'boolean',
            'is_developer' => 'boolean',
            'is_super_admin' => 'boolean',
        ]);

        $user = User::query()->find($id);
        if (! $user) {
            return response()->json([
                'code' => 1,
                'msg' => '用户不存在',
                'data' => [],
            ], 404);
        }

        $oldRoles = [
            'is_admin' => (bool) $user->is_admin,
            'is_finance' => (bool) $user->is_finance,
            'is_developer' => (bool) $user->is_developer,
            'is_super_admin' => (bool) $user->is_super_admin,
        ];

        foreach (['is_admin', 'is_finance', 'is_developer', 'is_super_admin'] as $field) {
            if (array_key_exists($field, $data)) {
                $user->{$field} = (bool) $data[$field];
            }
        }
        $user->save();

        $newRoles = [
            'is_admin' => (bool) $user->is_admin,
            'is_finance' => (bool) $user->is_finance,
            'is_developer' => (bool) $user->is_developer,
            'is_super_admin' => (bool) $user->is_super_admin,
        ];

        $auditService->log(
            (int) $request->user()?->id,
            'admin.user.update_roles',
            'user',
            $user->id,
            ['name' => $user->name, 'old' => $oldRoles, 'new' => $newRoles],
        );

        return response()->json([
            'code' => 0,
            'msg' => "用户 {$user->name} 角色已更新",
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'is_admin' => (bool) $user->is_admin,
                'is_finance' => (bool) $user->is_finance,
                'is_developer' => (bool) $user->is_developer,
                'is_super_admin' => (bool) $user->is_super_admin,
            ],
        ]);
    }

    /**
     * 封禁/解封用户（切换 is_active 状态）。
     *
     * 防呆：禁止封禁 ID 为 1 和 2 的超级管理员账号。
     */
    public function apiToggleBan(Request $request, AuditService $auditService, int $id): JsonResponse
    {
        if (in_array($id, self::SUPER_ADMIN_IDS, true)) {
            return response()->json([
                'code' => 1,
                'msg' => '禁止操作超级管理员账号',
                'data' => [],
            ], 403);
        }

        $user = User::query()->find($id);

        if (! $user) {
            return response()->json([
                'code' => 1,
                'msg' => '用户不存在',
                'data' => [],
            ], 404);
        }

        $user->is_active = ! $user->is_active;
        $user->save();

        $action = $user->is_active ? '解封' : '封禁';

        $auditService->log(
            (int) $request->user()?->id,
            'admin.user.toggle_ban',
            'user',
            $user->id,
            ['name' => $user->name, 'is_active' => $user->is_active],
        );

        return response()->json([
            'code' => 0,
            'msg' => "用户 {$user->name} 已{$action}",
            'data' => [
                'id' => $user->id,
                'is_active' => (bool) $user->is_active,
            ],
        ]);
    }
}
