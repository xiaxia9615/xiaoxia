<?php

declare(strict_types=1);

namespace Tests\Feature\Compliance;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TradingDisabledTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['trading.enabled' => false]);
    }

    public function test_pay_submit_returns_403_when_disabled(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/pay/submit', ['order_id' => 1])
            ->assertStatus(403)
            ->assertJsonPath('code', 403);
    }

    public function test_skill_call_returns_403_when_disabled(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/skills/1/call', ['input' => 'test'])
            ->assertStatus(403)
            ->assertJsonPath('code', 403);
    }

    public function test_skill_gateway_returns_403_when_disabled(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/skills/gateway', ['prompt' => 'test'])
            ->assertStatus(403)
            ->assertJsonPath('code', 403);
    }
}
